import { useState } from 'react';
import { useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Mail, 
  Eye, 
  Edit, 
  FileText,
  Users,
  ShieldCheck,
  ShoppingCart,
  Building2,
  RefreshCw,
  Save,
  Database,
  Loader2,
  Plus,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Link } from 'wouter';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { COMPANY_INFO } from '@shared/constants';

function buildPreviewCompanyInfo(
  companySettings: {
    logoUrl?: string | null;
    companyName?: string | null;
    tagline?: string | null;
    addressStreet?: string | null;
    addressCity?: string | null;
    addressState?: string | null;
    addressZip?: string | null;
    phone?: string | null;
    phoneFormatted?: string | null;
    emailSignature?: string | null;
  } | null | undefined,
  useLive: boolean
) {
  const settings = useLive ? companySettings : null;
  const street = settings?.addressStreet || COMPANY_INFO.address.street;
  const city = settings?.addressCity || COMPANY_INFO.address.city;
  const state = settings?.addressState || COMPANY_INFO.address.state;
  const zip = settings?.addressZip || COMPANY_INFO.address.zip;

  return {
    logoUrl: settings?.logoUrl || COMPANY_INFO.logo,
    companyName: settings?.companyName || COMPANY_INFO.name,
    tagline: settings?.tagline || COMPANY_INFO.tagline,
    fullAddress: `${street}, ${city}, ${state} ${zip}`,
    phone: settings?.phoneFormatted || settings?.phone || COMPANY_INFO.phoneFormatted,
    emailSignature: settings?.emailSignature || COMPANY_INFO.emailSignature,
  };
}

interface EmailTemplate {
  id: number;
  templateId: string;
  name: string;
  description: string | null;
  category: string;
  subject: string;
  bodyHtml: string;
  headerHtml: string | null;
  footerHtml: string | null;
  variables: string | null;
  senderPurpose: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categoryIcons = {
  rental: FileText,
  order: ShoppingCart,
  admin: ShieldCheck,
  customer: Users,
};

const categoryColors = {
  rental: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  order: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  customer: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
};

const categoryDescriptions = {
  rental: 'Emails related to equipment rentals, contracts, and returns',
  order: 'Emails related to product orders, invoices, and shipping',
  admin: 'Internal notifications sent to administrators',
  customer: 'General customer communication emails (account, password, registration)',
};

const senderPurposeOptions = [
  { value: 'orders', label: 'Orders (orders@)' },
  { value: 'rentals', label: 'Rentals (rentals@)' },
  { value: 'support', label: 'Support (support@)' },
  { value: 'admin', label: 'Admin (admin@)' },
  { value: 'noreply', label: 'No Reply (noreply@)' },
  { value: 'info', label: 'Info (info@)' },
];

export default function AdminEmailTemplates() {
  const [, setLocation] = useLocation();
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [activeTab, setActiveTab] = useState('rental');
  const [useLiveCompanyData, setUseLiveCompanyData] = useState(true);
  // Using sonner toast
  
  // Edit form state
  const [editSubject, setEditSubject] = useState('');
  const [editBodyHtml, setEditBodyHtml] = useState('');
  const [editSenderPurpose, setEditSenderPurpose] = useState('');

  // Fetch email templates from database
  const { data: templates, isLoading, refetch } = trpc.emailTemplates.getAll.useQuery();
  
  // Fetch company emails for sender mapping
  const { data: companyEmails } = trpc.companyEmails.getAll.useQuery();

  // Fetch company settings for email preview branding
  const { data: companySettings } = trpc.companySettings.get.useQuery();
  
  // Seed default templates mutation
  const seedMutation = trpc.emailTemplates.seedDefaults.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.inserted} templates added, ${data.skipped} already existed`);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
  
  // Update template mutation
  const updateMutation = trpc.emailTemplates.update.useMutation({
    onSuccess: () => {
      toast.success('Email template has been saved successfully');
      setShowEditor(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
  
  // Delete template mutation
  const deleteMutation = trpc.emailTemplates.delete.useMutation({
    onSuccess: () => {
      toast.success('Email template has been deleted');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleViewTemplate = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    setShowPreview(true);
  };

  const handleEditTemplate = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    setEditSubject(template.subject);
    setEditBodyHtml(template.bodyHtml);
    setEditSenderPurpose(template.senderPurpose || '');
    setShowEditor(true);
  };
  
  const handleSaveTemplate = () => {
    if (!selectedTemplate) return;
    
    updateMutation.mutate({
      id: selectedTemplate.id,
      subject: editSubject,
      bodyHtml: editBodyHtml,
      senderPurpose: editSenderPurpose || undefined,
    });
  };
  
  const handleDeleteTemplate = (template: EmailTemplate) => {
    if (confirm(`Are you sure you want to delete "${template.name}"?`)) {
      deleteMutation.mutate({ id: template.id });
    }
  };
  
  const getSenderEmail = (purpose: string | null) => {
    if (!purpose || !companyEmails) return 'Default sender';
    const email = companyEmails.find(e => e.purpose === purpose);
    return email ? `${email.displayName || email.purpose} <${email.email}>` : purpose;
  };

  const groupedTemplates = templates?.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {} as Record<string, EmailTemplate[]>) || {};
  
  const parseVariables = (vars: string | null): string[] => {
    if (!vars) return [];
    try {
      return JSON.parse(vars);
    } catch {
      return [];
    }
  };
  
  // Generate preview HTML with sample data
  const generatePreviewHtml = (template: EmailTemplate) => {
    let html = template.bodyHtml;
    const { logoUrl, companyName, tagline, fullAddress, phone, emailSignature } =
      buildPreviewCompanyInfo(companySettings, useLiveCompanyData);

    // Replace common variables with sample data
    const sampleData: Record<string, string> = {
      customerName: 'John Smith',
      orderNumber: 'ORD-2026-001234',
      orderDate: 'January 1, 2026',
      contractNumber: 'RNT-2026-000567',
      trackingNumber: '1Z999AA10123456784',
      trackingCarrier: 'UPS',
      trackingUrl: '#',
      estimatedDelivery: 'January 5, 2026',
      total: '$1,299.00',
      subtotal: '$1,199.00',
      shipping: '$50.00',
      tax: '$50.00',
      items: '<ul><li>SR4000 Radar Gun - $999.00</li><li>Carrying Case - $200.00</li></ul>',
      equipment: '<ul><li>SR4000 Radar Gun (S/N: SR4K-12345)</li></ul>',
      shippingAddress: '123 Main Street<br>Anytown, FL 34601<br>United States',
      billingAddress: '123 Main Street<br>Anytown, FL 34601<br>United States',
      paymentMethod: 'Visa ending in 4242',
      returnDate: 'January 15, 2026',
      startDate: 'January 1, 2026',
      endDate: 'January 15, 2026',
      rentalRate: '$150.00/day',
      depositAmount: '$500.00',
      totalAmount: '$2,750.00',
      daysOverdue: '3',
      dailyLateFee: '$50.00',
      totalLateFees: '$150.00',
      totalOwed: '$2,900.00',
      replacementCost: '$1,500.00',
      chargeDate: 'January 20, 2026',
      chargeAmount: '$150.00',
      refundAmount: '$500.00',
      code: '847291',
      expirationMinutes: '10',
      resetUrl: '#',
      loginUrl: '#',
      productName: 'SR4000 Radar Gun',
      serialNumber: 'SR4K-12345',
      purchaseDate: 'December 15, 2025',
      warrantyExpiration: 'December 15, 2027',
      assessmentResult: 'Minor cosmetic damage — unit remains fully operational',
      damageCharge: '$150.00',
      chargeReason: 'Scratched housing from improper storage during transport',
      appealDeadline: 'February 15, 2026',
      damageDescription: 'Scratched outer housing and bent antenna mount',
      endReason: 'Equipment returned on schedule',
      totalCharges: '$2,750.00',
      depositStatus: 'Deposit refund processing — expect within 5–7 business days',
    };
    
    Object.entries(sampleData).forEach(([key, value]) => {
      html = html.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });
    
    // Wrap in email template
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    h2 { color: #1a365d; }
    h3 { color: #2d3748; }
    h4 { color: #4a5568; margin-top: 20px; }
    .order-details { background: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .order-summary { border-top: 1px solid #e2e8f0; margin-top: 15px; padding-top: 15px; }
    .total { font-size: 1.2em; font-weight: bold; color: #1a365d; }
    .highlight-box { padding: 15px; border-radius: 8px; margin: 20px 0; }
    .highlight-box.info { background: #ebf8ff; border-left: 4px solid #3182ce; }
    .highlight-box.warning { background: #fffaf0; border-left: 4px solid #dd6b20; }
    .highlight-box.danger { background: #fff5f5; border-left: 4px solid #e53e3e; }
    .highlight-box.success { background: #f0fff4; border-left: 4px solid #38a169; }
    .button { display: inline-block; background: #3182ce; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; }
    .button.secondary { background: #718096; }
    .code-box { text-align: center; margin: 30px 0; }
    .code { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1a365d; background: #f7fafc; padding: 20px; border-radius: 8px; }
    .muted { color: #718096; font-size: 0.9em; }
    ul { margin: 10px 0; padding-left: 20px; }
    blockquote { border-left: 3px solid #e2e8f0; padding-left: 15px; margin: 15px 0; font-style: italic; }
  </style>
</head>
<body>
  <div style="text-align: center; margin-bottom: 30px;">
    <img src="${logoUrl}" alt="${companyName}" style="max-width: 200px;" />
  </div>
  ${html}
  <hr style="margin: 40px 0; border: none; border-top: 1px solid #e2e8f0;" />
  <div style="text-align: center; color: #718096; font-size: 0.85em;">
    <p><strong>${companyName}</strong></p>
    <p>${tagline}</p>
    <p>${fullAddress}</p>
    <p>Phone: ${phone}</p>
    <p style="margin-top: 15px;">${emailSignature}</p>
  </div>
</body>
</html>
    `;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-6xl mx-auto">
          <Skeleton className="h-8 w-48 mb-6" />
          <div className="grid gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => setLocation('/admin')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin
          </Button>
        </div>

        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Mail className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Email Templates</h1>
          </div>
          <Button
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
          >
            {seedMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Database className="h-4 w-4 mr-2" />
            )}
            {templates && templates.length > 0 ? 'Reseed Templates' : 'Load Default Templates'}
          </Button>
        </div>
        <p className="text-muted-foreground mb-6">
          Manage email templates for all business communications. Edit subject lines, content, and sender addresses.
        </p>

        {/* Info Card */}
        <Card className="mb-6 border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-800 dark:text-blue-200">Database-Backed Templates</p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  All email templates are stored in the database and can be customized. 
                  Changes take effect immediately for all future emails.
                </p>
                <div className="mt-3 flex gap-4">
                  <Link href="/admin/company-settings" className="text-sm text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1">
                    <Building2 className="h-4 w-4" />
                    Company Settings
                  </Link>
                  <Link href="/admin/company-emails" className="text-sm text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    Sender Emails
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Template Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {['rental', 'order', 'admin', 'customer'].map((cat) => {
            const Icon = categoryIcons[cat as keyof typeof categoryIcons];
            const count = groupedTemplates[cat]?.length || 0;
            return (
              <Card key={cat} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab(cat)}>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${categoryColors[cat as keyof typeof categoryColors]}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{count}</p>
                      <p className="text-sm text-muted-foreground capitalize">{cat}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Tabs for categories */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="rental" className="gap-2">
              <FileText className="h-4 w-4" />
              Rental ({groupedTemplates.rental?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="order" className="gap-2">
              <ShoppingCart className="h-4 w-4" />
              Order ({groupedTemplates.order?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="customer" className="gap-2">
              <Users className="h-4 w-4" />
              Customer ({groupedTemplates.customer?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="admin" className="gap-2">
              <ShieldCheck className="h-4 w-4" />
              Admin ({groupedTemplates.admin?.length || 0})
            </TabsTrigger>
          </TabsList>

          {['rental', 'order', 'customer', 'admin'].map((category) => (
            <TabsContent key={category} value={category}>
              <Card className="mb-4">
                <CardHeader className="pb-2">
                  <CardDescription>{categoryDescriptions[category as keyof typeof categoryDescriptions]}</CardDescription>
                </CardHeader>
              </Card>
              
              <div className="grid gap-4">
                {(groupedTemplates[category] || []).map((template) => {
                  const Icon = categoryIcons[template.category as keyof typeof categoryIcons] || Mail;
                  const variables = parseVariables(template.variables);
                  return (
                    <Card key={template.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4 flex-1">
                            <div className={`p-2 rounded-lg ${categoryColors[template.category as keyof typeof categoryColors] || 'bg-gray-100'}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold">{template.name}</h3>
                                <Badge variant="outline" className="text-xs">
                                  {template.templateId}
                                </Badge>
                                {!template.isActive && (
                                  <Badge variant="secondary" className="text-xs">Inactive</Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mb-2">
                                {template.description}
                              </p>
                              <p className="text-xs text-muted-foreground mb-1">
                                <strong>Subject:</strong> {template.subject}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                <strong>Sender:</strong> {getSenderEmail(template.senderPurpose)}
                              </p>
                              {variables.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {variables.slice(0, 5).map((v) => (
                                    <Badge key={v} variant="secondary" className="text-xs">
                                      {`{{${v}}}`}
                                    </Badge>
                                  ))}
                                  {variables.length > 5 && (
                                    <Badge variant="secondary" className="text-xs">
                                      +{variables.length - 5} more
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewTemplate(template)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Preview
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditTemplate(template)}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteTemplate(template)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                
                {(!groupedTemplates[category] || groupedTemplates[category].length === 0) && (
                  <Card>
                    <CardContent className="pt-6 text-center">
                      <p className="text-muted-foreground mb-4">No templates in this category</p>
                      <Button onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
                        {seedMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Database className="h-4 w-4 mr-2" />
                        )}
                        Load Default Templates
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Preview Dialog */}
        <Dialog open={showPreview} onOpenChange={setShowPreview}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                {selectedTemplate?.name} Preview
              </DialogTitle>
              <DialogDescription>
                {selectedTemplate?.description}
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-auto border rounded-lg bg-gray-100">
              {selectedTemplate && (
                <iframe
                  srcDoc={generatePreviewHtml(selectedTemplate)}
                  className="w-full h-[600px] bg-white"
                  title="Email Preview"
                  sandbox="allow-same-origin"
                />
              )}
            </div>
            <div className="flex justify-between items-center pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                This preview uses sample data. Actual emails will contain real customer information.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => {
                  setShowPreview(false);
                  if (selectedTemplate) handleEditTemplate(selectedTemplate);
                }}>
                  <Edit className="h-4 w-4 mr-1" />
                  Edit Template
                </Button>
                <Button variant="outline" onClick={() => setShowPreview(false)}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Editor Dialog */}
        <Dialog open={showEditor} onOpenChange={setShowEditor}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="h-5 w-5" />
                Edit: {selectedTemplate?.name}
              </DialogTitle>
              <DialogDescription>
                Customize the email template content and settings
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex-1 overflow-auto space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject Line</Label>
                  <Input
                    id="subject"
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                    placeholder="Email subject with {{variables}}"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sender">Sender Email</Label>
                  <Select value={editSenderPurpose} onValueChange={setEditSenderPurpose}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select sender email" />
                    </SelectTrigger>
                    <SelectContent>
                      {senderPurposeOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="body">Email Body (HTML)</Label>
                <Textarea
                  id="body"
                  value={editBodyHtml}
                  onChange={(e) => setEditBodyHtml(e.target.value)}
                  placeholder="Email body HTML content"
                  className="min-h-[300px] font-mono text-sm"
                />
              </div>
              
              {selectedTemplate && parseVariables(selectedTemplate.variables).length > 0 && (
                <div className="space-y-2">
                  <Label>Available Variables</Label>
                  <div className="flex flex-wrap gap-1">
                    {parseVariables(selectedTemplate.variables).map((v) => (
                      <Badge 
                        key={v} 
                        variant="secondary" 
                        className="text-xs cursor-pointer hover:bg-primary hover:text-primary-foreground"
                        onClick={() => {
                          navigator.clipboard.writeText(`{{${v}}}`);
                          toast.success(`{{${v}}} copied to clipboard`);
                        }}
                      >
                        {`{{${v}}}`}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">Click a variable to copy it</p>
                </div>
              )}
            </div>
            
            <DialogFooter className="border-t pt-4">
              <Button variant="outline" onClick={() => setShowEditor(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveTemplate}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
