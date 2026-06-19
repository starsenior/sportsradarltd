import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Building2, Mail, ArrowLeft, Save, Plus, Pencil, Trash2, Eye, Upload, Truck, Clock } from "lucide-react";
import { useLocation } from "wouter";

// Logo Upload Button Component
function LogoUploadButton({ onUpload }: { onUpload: (url: string) => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const uploadMutation = trpc.companySettings.uploadLogo.useMutation({
    onSuccess: (data) => {
      onUpload(data.url);
      toast.success('Logo uploaded successfully!');
    },
    onError: (error) => {
      console.error('Upload error:', error);
      toast.error('Failed to upload logo');
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      uploadMutation.mutate({
        filename: file.name,
        contentType: file.type,
        data: base64.split(',')[1], // Remove data:image/xxx;base64, prefix
      });
    };
    reader.readAsDataURL(file);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploadMutation.isPending}
      >
        {uploadMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
      </Button>
    </>
  );
}

// Default shipping policy content
const DEFAULT_SHIPPING_POLICY = `## Free Shipping on Most Items

We offer **free ground shipping** on all radar guns and displays within the continental United States. Accessories and smaller items may have a nominal shipping charge based on weight and destination.

## Processing Time

Orders are typically processed and shipped within **2 business days** of payment confirmation. During peak seasons or for custom orders, processing may take up to 5 business days. You will receive an email notification with tracking information once your order ships.

## Shipping Methods & Delivery Times

| Method | Delivery Time |
|--------|---------------|
| Ground Shipping (Free) | 5-7 business days |
| 2-Day Shipping | 2 business days (additional fee) |
| Overnight Shipping | 1 business day (additional fee) |

Expedited shipping options are available at checkout for an additional fee. Delivery times are estimates and may vary based on carrier performance and destination.

## International Shipping

We ship internationally to most countries. Delivery times vary by destination (typically 7-21 business days). Customers are responsible for any customs duties, taxes, or import fees imposed by their country.

## Order Tracking

Once your order ships, you will receive an email with tracking information. You can also track your order by logging into your account and viewing your order history.`;

export default function AdminCompanySettings() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  
  // Check if user is logged in and is admin
  const { data: currentUser, isLoading: authLoading } = trpc.auth.me.useQuery();
  
  // Fetch company settings
  const { data: companySettings, isLoading: settingsLoading } = trpc.companySettings.get.useQuery();
  
  // Fetch company emails
  const { data: companyEmails, isLoading: emailsLoading } = trpc.companyEmails.getAll.useQuery();
  
  // Fetch shipping policy from site settings
  const { data: shippingPolicySetting } = trpc.settings.get.useQuery({ key: 'shipping_policy' });
  const { data: hoursOfOperationSetting } = trpc.settings.get.useQuery({ key: 'hours_of_operation' });
  
  // Company settings form state
  const [formData, setFormData] = useState({
    companyName: "",
    tagline: "",
    website: "",
    logoUrl: "",
    founded: "",
    addressStreet: "",
    addressCity: "",
    addressCounty: "",
    addressState: "",
    addressStateFullName: "",
    addressZip: "",
    addressCountry: "",
    phone: "",
    phoneFormatted: "",
    jurisdictionState: "",
    jurisdictionCounty: "",
    emailSignature: "",
    socialLinks: {
      facebook: "",
      twitter: "",
      instagram: "",
      linkedin: "",
      youtube: "",
    },
  });
  
  // Shipping policy state
  const [shippingPolicy, setShippingPolicy] = useState(DEFAULT_SHIPPING_POLICY);
  
  // Hours of operation state
  const [hoursOfOperation, setHoursOfOperation] = useState({
    monday: { open: "09:00", close: "17:00", closed: false },
    tuesday: { open: "09:00", close: "17:00", closed: false },
    wednesday: { open: "09:00", close: "17:00", closed: false },
    thursday: { open: "09:00", close: "17:00", closed: false },
    friday: { open: "09:00", close: "17:00", closed: false },
    saturday: { open: "", close: "", closed: true },
    sunday: { open: "", close: "", closed: true },
    timezone: "EST",
    notes: "",
  });
  
  // Email form state
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<any>(null);
  const [emailFormData, setEmailFormData] = useState({
    purpose: "",
    email: "",
    displayName: "",
    description: "",
    isActive: true,
  });

  // Initialize form data when settings load
  useEffect(() => {
    if (companySettings) {
      let socialLinks = { facebook: "", twitter: "", instagram: "", linkedin: "", youtube: "" };
      try {
        if (companySettings.socialLinks) {
          socialLinks = JSON.parse(companySettings.socialLinks);
        }
      } catch (e) {
        console.error("Failed to parse social links:", e);
      }
      
      setFormData({
        companyName: companySettings.companyName || "",
        tagline: companySettings.tagline || "",
        website: companySettings.website || "",
        logoUrl: companySettings.logoUrl || "",
        founded: companySettings.founded || "",
        addressStreet: companySettings.addressStreet || "",
        addressCity: companySettings.addressCity || "",
        addressCounty: companySettings.addressCounty || "",
        addressState: companySettings.addressState || "",
        addressStateFullName: companySettings.addressStateFullName || "",
        addressZip: companySettings.addressZip || "",
        addressCountry: companySettings.addressCountry || "",
        phone: companySettings.phone || "",
        phoneFormatted: companySettings.phoneFormatted || "",
        jurisdictionState: companySettings.jurisdictionState || "",
        jurisdictionCounty: companySettings.jurisdictionCounty || "",
        emailSignature: companySettings.emailSignature || "",
        socialLinks,
      });
    }
  }, [companySettings]);
  
  // Initialize shipping policy when loaded
  useEffect(() => {
    if (shippingPolicySetting?.settingValue) {
      setShippingPolicy(shippingPolicySetting.settingValue);
    }
  }, [shippingPolicySetting]);
  
  // Initialize hours of operation when loaded
  useEffect(() => {
    if (hoursOfOperationSetting?.settingValue) {
      try {
        const parsed = JSON.parse(hoursOfOperationSetting.settingValue);
        setHoursOfOperation(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Failed to parse hours of operation:", e);
      }
    }
  }, [hoursOfOperationSetting]);

  // Mutations
  const updateSettingsMutation = trpc.companySettings.update.useMutation({
    onSuccess: () => {
      toast.success("Company settings updated successfully!");
      utils.companySettings.get.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update settings");
    },
  });
  
  const updateSiteSettingMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      toast.success("Settings saved successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to save settings");
    },
  });

  const createEmailMutation = trpc.companyEmails.create.useMutation({
    onSuccess: () => {
      toast.success("Email address added successfully!");
      utils.companyEmails.getAll.invalidate();
      setEmailDialogOpen(false);
      resetEmailForm();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add email");
    },
  });

  const updateEmailMutation = trpc.companyEmails.update.useMutation({
    onSuccess: () => {
      toast.success("Email address updated successfully!");
      utils.companyEmails.getAll.invalidate();
      setEmailDialogOpen(false);
      resetEmailForm();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update email");
    },
  });

  const deleteEmailMutation = trpc.companyEmails.delete.useMutation({
    onSuccess: () => {
      toast.success("Email address deleted successfully!");
      utils.companyEmails.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete email");
    },
  });

  const resetEmailForm = () => {
    setEditingEmail(null);
    setEmailFormData({
      purpose: "",
      email: "",
      displayName: "",
      description: "",
      isActive: true,
    });
  };

  const handleSaveSettings = () => {
    if (!companySettings?.id) {
      toast.error("No settings found to update");
      return;
    }

    updateSettingsMutation.mutate({
      id: companySettings.id,
      ...formData,
      socialLinks: JSON.stringify(formData.socialLinks),
    });
  };
  
  const handleSaveShippingPolicy = () => {
    updateSiteSettingMutation.mutate({
      key: 'shipping_policy',
      value: shippingPolicy,
      description: 'Shipping policy content displayed on the Policies page',
    });
  };
  
  const handleSaveHoursOfOperation = () => {
    updateSiteSettingMutation.mutate({
      key: 'hours_of_operation',
      value: JSON.stringify(hoursOfOperation),
      description: 'Business hours of operation',
    });
  };

  const handleEditEmail = (email: any) => {
    setEditingEmail(email);
    setEmailFormData({
      purpose: email.purpose,
      email: email.email,
      displayName: email.displayName || "",
      description: email.description || "",
      isActive: email.isActive,
    });
    setEmailDialogOpen(true);
  };

  const handleSaveEmail = () => {
    if (!emailFormData.purpose || !emailFormData.email) {
      toast.error("Purpose and email are required");
      return;
    }

    if (editingEmail) {
      updateEmailMutation.mutate({
        id: editingEmail.id,
        ...emailFormData,
      });
    } else {
      createEmailMutation.mutate(emailFormData);
    }
  };

  const handleDeleteEmail = (id: number) => {
    if (confirm("Are you sure you want to delete this email address?")) {
      deleteEmailMutation.mutate({ id });
    }
  };
  
  const updateDayHours = (day: string, field: string, value: string | boolean) => {
    setHoursOfOperation(prev => ({
      ...prev,
      [day]: {
        ...prev[day as keyof typeof prev] as any,
        [field]: value,
      },
    }));
  };
  
  // Simple markdown to HTML converter for preview
  const renderMarkdownPreview = (markdown: string) => {
    let html = markdown
      // Headers
      .replace(/^## (.+)$/gm, '<h3 class="text-xl font-semibold mb-3 mt-6">$1</h3>')
      .replace(/^# (.+)$/gm, '<h2 class="text-2xl font-bold mb-4">$1</h2>')
      // Bold
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      // Tables
      .replace(/\|(.+)\|/g, (match) => {
        const cells = match.split('|').filter(c => c.trim());
        if (cells.every(c => c.trim().match(/^-+$/))) {
          return ''; // Skip separator row
        }
        const cellHtml = cells.map(c => `<td class="px-4 py-2 border">${c.trim()}</td>`).join('');
        return `<tr>${cellHtml}</tr>`;
      })
      // Paragraphs
      .replace(/^(?!<[ht]|<tr)(.+)$/gm, '<p class="text-muted-foreground leading-relaxed mb-4">$1</p>');
    
    // Wrap table rows
    html = html.replace(/(<tr>[\s\S]*?<\/tr>)+/g, (match) => {
      return `<table class="w-full border-collapse mb-4"><tbody>${match}</tbody></table>`;
    });
    
    return html;
  };

  // Loading state
  if (authLoading || settingsLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  // Auth check
  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>This page is only accessible to administrators</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setLocation("/admin")} className="w-full">
                Go to Admin Dashboard
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 container py-8">
        {/* Back to Admin Button */}
        <Button
          variant="ghost"
          onClick={() => setLocation("/admin")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Dashboard
        </Button>

        <h1 className="text-3xl font-bold mb-2">Company Settings</h1>
        <p className="text-muted-foreground mb-8">
          Manage your company information, policies, and email addresses
        </p>

        <Tabs defaultValue="company" className="max-w-5xl">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="company">
              <Building2 className="h-4 w-4 mr-2" />
              Company Info
            </TabsTrigger>
            <TabsTrigger value="hours">
              <Clock className="h-4 w-4 mr-2" />
              Hours
            </TabsTrigger>
            <TabsTrigger value="shipping">
              <Truck className="h-4 w-4 mr-2" />
              Shipping Policy
            </TabsTrigger>
            <TabsTrigger value="emails">
              <Mail className="h-4 w-4 mr-2" />
              Emails
            </TabsTrigger>
          </TabsList>

          {/* Company Info Tab */}
          <TabsContent value="company" className="space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Company name, tagline, and branding</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="Sports Radar Ltd"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="founded">Founded Year</Label>
                    <Input
                      id="founded"
                      value={formData.founded}
                      onChange={(e) => setFormData({ ...formData, founded: e.target.value })}
                      placeholder="1998"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tagline">Tagline</Label>
                  <Input
                    id="tagline"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    placeholder="Professional Speed Measurement Systems"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="website">Website URL</Label>
                    <Input
                      id="website"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      placeholder="https://sportsradarltd.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="logoUrl">Company Logo</Label>
                    <div className="flex gap-2">
                      <Input
                        id="logoUrl"
                        value={formData.logoUrl}
                        onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                        placeholder="https://sportsradarltd.com/logo.png"
                        className="flex-1"
                      />
                      <LogoUploadButton 
                        onUpload={(url) => setFormData({ ...formData, logoUrl: url })}
                      />
                    </div>
                    {formData.logoUrl && (
                      <div className="mt-2 p-2 border rounded-lg bg-muted/50">
                        <img 
                          src={formData.logoUrl} 
                          alt="Company Logo Preview" 
                          className="max-h-16 object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailSignature">Email Signature</Label>
                  <Input
                    id="emailSignature"
                    value={formData.emailSignature}
                    onChange={(e) => setFormData({ ...formData, emailSignature: e.target.value })}
                    placeholder="The Sports Radar Ltd Team"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Address */}
            <Card>
              <CardHeader>
                <CardTitle>Business Address</CardTitle>
                <CardDescription>Physical location and mailing address</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="addressStreet">Street Address</Label>
                  <Input
                    id="addressStreet"
                    value={formData.addressStreet}
                    onChange={(e) => setFormData({ ...formData, addressStreet: e.target.value })}
                    placeholder="123 Main Street"
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="addressCity">City</Label>
                    <Input
                      id="addressCity"
                      value={formData.addressCity}
                      onChange={(e) => setFormData({ ...formData, addressCity: e.target.value })}
                      placeholder="Homosassa"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressCounty">County</Label>
                    <Input
                      id="addressCounty"
                      value={formData.addressCounty}
                      onChange={(e) => setFormData({ ...formData, addressCounty: e.target.value })}
                      placeholder="Citrus"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressState">State (Abbr)</Label>
                    <Input
                      id="addressState"
                      value={formData.addressState}
                      onChange={(e) => setFormData({ ...formData, addressState: e.target.value })}
                      placeholder="FL"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressZip">ZIP Code</Label>
                    <Input
                      id="addressZip"
                      value={formData.addressZip}
                      onChange={(e) => setFormData({ ...formData, addressZip: e.target.value })}
                      placeholder="34448"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="addressStateFullName">State (Full Name)</Label>
                    <Input
                      id="addressStateFullName"
                      value={formData.addressStateFullName}
                      onChange={(e) => setFormData({ ...formData, addressStateFullName: e.target.value })}
                      placeholder="Florida"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressCountry">Country</Label>
                    <Input
                      id="addressCountry"
                      value={formData.addressCountry}
                      onChange={(e) => setFormData({ ...formData, addressCountry: e.target.value })}
                      placeholder="USA"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact */}
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
                <CardDescription>Phone numbers and legal jurisdiction</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone (International)</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1-352-503-6825"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneFormatted">Phone (Formatted)</Label>
                    <Input
                      id="phoneFormatted"
                      value={formData.phoneFormatted}
                      onChange={(e) => setFormData({ ...formData, phoneFormatted: e.target.value })}
                      placeholder="(352) 503-6825"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="jurisdictionState">Jurisdiction State</Label>
                    <Input
                      id="jurisdictionState"
                      value={formData.jurisdictionState}
                      onChange={(e) => setFormData({ ...formData, jurisdictionState: e.target.value })}
                      placeholder="Florida"
                    />
                    <p className="text-xs text-muted-foreground">Used in legal contracts</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="jurisdictionCounty">Jurisdiction County</Label>
                    <Input
                      id="jurisdictionCounty"
                      value={formData.jurisdictionCounty}
                      onChange={(e) => setFormData({ ...formData, jurisdictionCounty: e.target.value })}
                      placeholder="Citrus"
                    />
                    <p className="text-xs text-muted-foreground">Used in legal contracts</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Social Media */}
            <Card>
              <CardHeader>
                <CardTitle>Social Media Links</CardTitle>
                <CardDescription>Links to your social media profiles</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="facebook">Facebook</Label>
                    <Input
                      id="facebook"
                      value={formData.socialLinks.facebook}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        socialLinks: { ...formData.socialLinks, facebook: e.target.value }
                      })}
                      placeholder="https://facebook.com/yourpage"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="twitter">Twitter/X</Label>
                    <Input
                      id="twitter"
                      value={formData.socialLinks.twitter}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        socialLinks: { ...formData.socialLinks, twitter: e.target.value }
                      })}
                      placeholder="https://twitter.com/yourhandle"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="instagram">Instagram</Label>
                    <Input
                      id="instagram"
                      value={formData.socialLinks.instagram}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        socialLinks: { ...formData.socialLinks, instagram: e.target.value }
                      })}
                      placeholder="https://instagram.com/yourhandle"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="linkedin">LinkedIn</Label>
                    <Input
                      id="linkedin"
                      value={formData.socialLinks.linkedin}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        socialLinks: { ...formData.socialLinks, linkedin: e.target.value }
                      })}
                      placeholder="https://linkedin.com/company/yourcompany"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="youtube">YouTube</Label>
                    <Input
                      id="youtube"
                      value={formData.socialLinks.youtube}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        socialLinks: { ...formData.socialLinks, youtube: e.target.value }
                      })}
                      placeholder="https://youtube.com/@yourchannel"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button 
                onClick={handleSaveSettings}
                disabled={updateSettingsMutation.isPending}
                size="lg"
              >
                {updateSettingsMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </TabsContent>

          {/* Hours of Operation Tab */}
          <TabsContent value="hours" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Hours of Operation</CardTitle>
                <CardDescription>Set your business hours for each day of the week</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {days.map((day) => {
                    const dayData = hoursOfOperation[day as keyof typeof hoursOfOperation] as { open: string; close: string; closed: boolean };
                    return (
                      <div key={day} className="flex items-center gap-4 p-3 border rounded-lg">
                        <div className="w-28 font-medium capitalize">{day}</div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!dayData.closed}
                            onCheckedChange={(checked) => updateDayHours(day, 'closed', !checked)}
                          />
                          <span className="text-sm text-muted-foreground w-14">
                            {dayData.closed ? 'Closed' : 'Open'}
                          </span>
                        </div>
                        {!dayData.closed && (
                          <>
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">From:</Label>
                              <Input
                                type="time"
                                value={dayData.open}
                                onChange={(e) => updateDayHours(day, 'open', e.target.value)}
                                className="w-32"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">To:</Label>
                              <Input
                                type="time"
                                value={dayData.close}
                                onChange={(e) => updateDayHours(day, 'close', e.target.value)}
                                className="w-32"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Input
                      id="timezone"
                      value={hoursOfOperation.timezone}
                      onChange={(e) => setHoursOfOperation({ ...hoursOfOperation, timezone: e.target.value })}
                      placeholder="EST"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hoursNotes">Additional Notes</Label>
                    <Input
                      id="hoursNotes"
                      value={hoursOfOperation.notes}
                      onChange={(e) => setHoursOfOperation({ ...hoursOfOperation, notes: e.target.value })}
                      placeholder="e.g., Closed on major holidays"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Preview */}
            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>How your hours will appear to customers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                  {days.map((day) => {
                    const dayData = hoursOfOperation[day as keyof typeof hoursOfOperation] as { open: string; close: string; closed: boolean };
                    return (
                      <div key={day} className="flex justify-between text-sm">
                        <span className="capitalize font-medium">{day}</span>
                        <span className="text-muted-foreground">
                          {dayData.closed ? 'Closed' : `${dayData.open} - ${dayData.close}`}
                        </span>
                      </div>
                    );
                  })}
                  {hoursOfOperation.timezone && (
                    <div className="pt-2 border-t text-xs text-muted-foreground">
                      All times are in {hoursOfOperation.timezone}
                    </div>
                  )}
                  {hoursOfOperation.notes && (
                    <div className="text-xs text-muted-foreground italic">
                      {hoursOfOperation.notes}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            <div className="flex justify-end">
              <Button 
                onClick={handleSaveHoursOfOperation}
                disabled={updateSiteSettingMutation.isPending}
                size="lg"
              >
                {updateSiteSettingMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Save Hours
              </Button>
            </div>
          </TabsContent>

          {/* Shipping Policy Tab */}
          <TabsContent value="shipping" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Editor */}
              <Card>
                <CardHeader>
                  <CardTitle>Edit Shipping Policy</CardTitle>
                  <CardDescription>Use Markdown formatting for headings, bold text, and tables</CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={shippingPolicy}
                    onChange={(e) => setShippingPolicy(e.target.value)}
                    className="min-h-[500px] font-mono text-sm"
                    placeholder="Enter your shipping policy content..."
                  />
                  <div className="mt-4 text-xs text-muted-foreground space-y-1">
                    <p><strong>Formatting tips:</strong></p>
                    <p>• Use ## for section headings</p>
                    <p>• Use **text** for bold</p>
                    <p>• Use | col1 | col2 | for tables</p>
                  </div>
                </CardContent>
              </Card>
              
              {/* Live Preview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Live Preview
                  </CardTitle>
                  <CardDescription>See how your policy will appear on the website</CardDescription>
                </CardHeader>
                <CardContent>
                  <div 
                    className="prose prose-sm max-w-none min-h-[500px] p-4 border rounded-lg bg-background overflow-auto"
                    dangerouslySetInnerHTML={{ __html: renderMarkdownPreview(shippingPolicy) }}
                  />
                </CardContent>
              </Card>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline"
                onClick={() => setShippingPolicy(DEFAULT_SHIPPING_POLICY)}
              >
                Reset to Default
              </Button>
              <Button 
                onClick={handleSaveShippingPolicy}
                disabled={updateSiteSettingMutation.isPending}
                size="lg"
              >
                {updateSiteSettingMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Save Shipping Policy
              </Button>
            </div>
          </TabsContent>

          {/* Email Addresses Tab */}
          <TabsContent value="emails" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Email Addresses</CardTitle>
                  <CardDescription>Manage email addresses for different purposes</CardDescription>
                </div>
                <Dialog open={emailDialogOpen} onOpenChange={(open) => {
                  setEmailDialogOpen(open);
                  if (!open) resetEmailForm();
                }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Email
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingEmail ? "Edit Email Address" : "Add Email Address"}</DialogTitle>
                      <DialogDescription>
                        Configure an email address for a specific purpose
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="purpose">Purpose</Label>
                        <Input
                          id="purpose"
                          value={emailFormData.purpose}
                          onChange={(e) => setEmailFormData({ ...emailFormData, purpose: e.target.value })}
                          placeholder="e.g., orders, support, sales"
                          disabled={!!editingEmail}
                        />
                        <p className="text-xs text-muted-foreground">
                          Unique identifier (e.g., info, admin, support, sales, rentals, orders, noreply)
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="emailAddress">Email Address</Label>
                        <Input
                          id="emailAddress"
                          type="email"
                          value={emailFormData.email}
                          onChange={(e) => setEmailFormData({ ...emailFormData, email: e.target.value })}
                          placeholder="orders@sportsradarltd.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="displayName">Display Name</Label>
                        <Input
                          id="displayName"
                          value={emailFormData.displayName}
                          onChange={(e) => setEmailFormData({ ...emailFormData, displayName: e.target.value })}
                          placeholder="Sports Radar Orders"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={emailFormData.description}
                          onChange={(e) => setEmailFormData({ ...emailFormData, description: e.target.value })}
                          placeholder="Used for order confirmations and shipping updates"
                          rows={2}
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="isActive"
                          checked={emailFormData.isActive}
                          onCheckedChange={(checked) => setEmailFormData({ ...emailFormData, isActive: checked })}
                        />
                        <Label htmlFor="isActive">Active</Label>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleSaveEmail}
                        disabled={createEmailMutation.isPending || updateEmailMutation.isPending}
                      >
                        {(createEmailMutation.isPending || updateEmailMutation.isPending) && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {editingEmail ? "Update" : "Add"} Email
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {emailsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : companyEmails && companyEmails.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Purpose</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Display Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {companyEmails.map((email: any) => (
                        <TableRow key={email.id}>
                          <TableCell className="font-medium">{email.purpose}</TableCell>
                          <TableCell>{email.email}</TableCell>
                          <TableCell>{email.displayName || "-"}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              email.isActive 
                                ? "bg-green-100 text-green-800" 
                                : "bg-gray-100 text-gray-800"
                            }`}>
                              {email.isActive ? "Active" : "Inactive"}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditEmail(email)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteEmail(email.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No email addresses configured. Click "Add Email" to get started.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Email Purpose Reference */}
            <Card>
              <CardHeader>
                <CardTitle>Email Purpose Reference</CardTitle>
                <CardDescription>Common email purposes and their uses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">info</p>
                    <p className="text-muted-foreground">General inquiries and information requests</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">support</p>
                    <p className="text-muted-foreground">Customer support and technical assistance</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">sales</p>
                    <p className="text-muted-foreground">Sales inquiries and quotes</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">orders</p>
                    <p className="text-muted-foreground">Order confirmations and shipping updates</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">rentals</p>
                    <p className="text-muted-foreground">Rental inquiries and contracts</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="font-medium">noreply</p>
                    <p className="text-muted-foreground">Automated system notifications</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
