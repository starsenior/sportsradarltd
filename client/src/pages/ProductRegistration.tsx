import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { CheckCircle, Upload, FileText, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ProductRegistration() {
  const { user } = useAuth();
  const { data: customer } = trpc.customers.getByEmail.useQuery(
    { email: user?.email || "" },
    { enabled: !!user?.email }
  );
  
  // Fetch registrable products for dropdown
  const { data: registrableProducts } = trpc.registrableProducts.getAll.useQuery();
  
  const [step, setStep] = useState<'form' | 'upload' | 'complete'>('form');
  const [registrationData, setRegistrationData] = useState<{
    registrationNumber: string;
    customerId: number;
    registrationId: number;
  } | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [accountDialog, setAccountDialog] = useState<{
    show: boolean;
    type: 'wrong_password' | 'new_account' | null;
    message: string;
  }>({ show: false, type: null, message: '' });
  const [proofError, setProofError] = useState<string>('');

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    password: "",
    modelNumber: "",
    serialNumber: "",
    purchaseDate: "",
    purchaseLocation: "",
    orderNumber: "",
    primaryUse: "",
    marketingOptIn: true,
    proofOfPurchase: null as File | null,
  });

  // Auto-populate form with user data when logged in
  useEffect(() => {
    if (user && customer) {
      const nameParts = (user.name || '').split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      setFormData(prev => ({
        ...prev,
        firstName,
        lastName,
        email: user.email || '',
        phone: customer.phone || '',
        // Note: customer schema doesn't have address fields
        // address: customer.address || '',
        // city: customer.city || '',
        // state: customer.state || '',
        // zipCode: customer.zipCode || '',
      }));
    }
  }, [user, customer]);

  const createRegistrationMutation = trpc.registrations.create.useMutation({
    onSuccess: (data) => {
      // FIRST: Check if there's an account status issue - if so, show dialog and STOP
      if (data.accountStatus && data.accountStatus !== 'existing_match') {
        if (data.accountStatus === 'existing_wrong_password') {
          setAccountDialog({
            show: true,
            type: 'wrong_password',
            message: data.message || 'An account with this email already exists. Please log in first.'
          });
        } else if (data.accountStatus === 'new_account') {
          setAccountDialog({
            show: true,
            type: 'new_account',
            message: data.message || 'No account found. Would you like to create one?'
          });
        }
        // DON'T change step - stay on registration form
        return;
      }
      
      // ONLY reach here if credentials matched or account was created
      if (!data.success) {
        toast.error(data.message || 'Registration failed');
        return;
      }
      
      setRegistrationData({
        registrationNumber: data.registrationNumber!,
        customerId: data.customerId!,
        registrationId: data.registrationId!,
      });
      
      // Always go to complete since proof is required
      setStep("complete");
      toast.success("Registration complete! Check your email for confirmation.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit registration");
    },
  });

  const uploadProofMutation = trpc.registrations.uploadProof.useMutation({
    onSuccess: () => {
      setStep("complete");
      toast.success("Registration complete! Check your email for confirmation.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to upload proof of purchase");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate proof of purchase is required
    if (!formData.proofOfPurchase) {
      setProofError("Proof of purchase is required");
      // Scroll to the proof of purchase field
      document.getElementById('proofOfPurchase')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    
    // Clear proof error if file is present
    setProofError('');
    
    // Validate password length
    if (formData.password && formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    
    // Convert proof of purchase to base64
    if (formData.proofOfPurchase) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        createRegistrationMutation.mutate({
          ...formData,
          proofOfPurchaseData: base64,
          proofOfPurchaseFileName: formData.proofOfPurchase!.name,
          proofOfPurchaseContentType: formData.proofOfPurchase!.type,
        });
      };
      reader.readAsDataURL(formData.proofOfPurchase);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProofFile(e.target.files[0]);
    }
  };

  const handleUploadProof = async () => {
    if (!proofFile || !registrationData) return;

    // Convert file to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;

      uploadProofMutation.mutate({
        registrationId: registrationData.registrationId,
        fileData: base64, // Send full base64 string with prefix
        fileName: proofFile.name,
        contentType: proofFile.type,
      });
    };
    reader.readAsDataURL(proofFile);
  };

  if (step === "complete") {
    return (
      <>
        <Header />
        <div className="container mx-auto py-12">
        <Card className="max-w-2xl mx-auto text-center">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-500" />
            </div>
            <CardTitle className="text-3xl">Registration Complete!</CardTitle>
            <CardDescription className="text-lg mt-2">
              Registration Number: <strong>{registrationData?.registrationNumber}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">
              Thank you for registering your Sports Radar Ltd product. Your warranty is now fully activated.
              A confirmation email has been sent to your email address.
            </p>
            <Button onClick={() => window.location.href = "/"}>Return to Home</Button>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </>
    );
  }

  if (step === "upload") {
    return (
      <>
        <Header />
        <div className="container mx-auto py-12">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">Upload Proof of Purchase</CardTitle>
            <CardDescription>
              Registration Number: <strong>{registrationData?.registrationNumber}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                <div>
                  <Label htmlFor="proof">Proof of Purchase (Receipt, Invoice, or Confirmation)</Label>
                  <p className="text-sm text-muted-foreground mb-2">Accepted formats: PDF, JPG, JPEG, PNG, GIF, BMP, WEBP</p>
                  <div className="mt-2">
                    <Input
                      id="proof"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.webp"
                      onChange={handleFileChange}
                      className="cursor-pointer"
                    />
                </div>
                {proofFile && (
                  <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    {proofFile.name}
                  </p>
                )}
              </div>

              <div className="flex gap-4">
                <Button
                  onClick={handleUploadProof}
                  disabled={!proofFile || uploadProofMutation.isPending}
                  className="flex-1"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {uploadProofMutation.isPending ? "Uploading..." : "Upload & Complete"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    toast.info("Registration saved! Upload proof of purchase from your account to activate warranty.");
                    setTimeout(() => window.location.href = "/account", 2000);
                  }}
                >
                  Skip for Now
                </Button>
              </div>

              <p className="text-sm text-muted-foreground">
                <strong>Accepted formats:</strong> PDF documents, JPG, JPEG, PNG, GIF, BMP, or WEBP images.<br/>
                You can upload your proof of purchase later by contacting customer support with your registration number.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto py-12">
      <Card className="max-w-3xl mx-auto">
        <CardHeader>
          <CardTitle className="text-3xl">Product Registration</CardTitle>
          <CardDescription>
            Register your Sports Radar Ltd product to activate your warranty and receive product updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Account Creation */}
            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border-2 border-blue-200 dark:border-blue-800">
              <h3 className="text-lg font-semibold mb-2 text-blue-900 dark:text-blue-100">Create Your Account</h3>
              <p className="text-sm text-blue-700 dark:text-blue-300 mb-4">
                New customers: Create a password to access your account and track your registered products.
              </p>
              <div>
                <Label htmlFor="password">Password (for new customers) *</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Must include: A-Z, a-z, 0-9, special char"
                  minLength={8}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <div className="text-xs text-muted-foreground mt-2 space-y-1">
                  <p className="font-semibold">Password must contain:</p>
                  <ul className="list-disc list-inside space-y-0.5">
                    <li>At least 8 characters</li>
                    <li>One uppercase letter (A-Z)</li>
                    <li>One lowercase letter (a-z)</li>
                    <li>One number (0-9)</li>
                    <li>One special character (!@#$%^&*...)</li>
                  </ul>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Already have an account? Your existing password will be used.
                </p>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Address</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="address">Street Address *</Label>
                  <Input
                    id="address"
                    required
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="zipCode">ZIP Code *</Label>
                    <Input
                      id="zipCode"
                      required
                      value={formData.zipCode}
                      onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Product Information */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Product Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="modelNumber">Model Number *</Label>
                  {registrableProducts && registrableProducts.length > 0 ? (
                    <select
                      id="modelNumber"
                      required
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={formData.modelNumber}
                      onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                    >
                      <option value="">Select a product...</option>
                      {registrableProducts.map((product: any) => (
                        <option key={product.id} value={product.modelNumber}>
                          {product.modelNumber} - {product.category}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="modelNumber"
                      required
                      placeholder="e.g., SR4000"
                      value={formData.modelNumber}
                      onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                    />
                  )}
                </div>
                <div>
                  <Label htmlFor="serialNumber">Serial Number (Optional)</Label>
                  <Input
                    id="serialNumber"
                    placeholder="Enter if available"
                    value={formData.serialNumber}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="purchaseDate">Purchase Date *</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    required
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="purchaseLocation">Store Name *</Label>
                  <Input
                    id="purchaseLocation"
                    required
                    placeholder="Store name or website"
                    value={formData.purchaseLocation}
                    onChange={(e) => setFormData({ ...formData, purchaseLocation: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="orderNumber">Order Number *</Label>
                  <Input
                    id="orderNumber"
                    required
                    placeholder="Your order or invoice number"
                    value={formData.orderNumber}
                    onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Additional Information</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="primaryUse">Primary Use *</Label>
                  <Input
                    id="primaryUse"
                    required
                    placeholder="e.g., Baseball coaching, Law enforcement"
                    value={formData.primaryUse}
                    onChange={(e) => setFormData({ ...formData, primaryUse: e.target.value })}
                  />
                </div>
                <div>
                <Label htmlFor="proofOfPurchase" className={proofError ? "text-destructive" : ""}>
                  Proof of Purchase *
                </Label>
                <p className="text-sm text-muted-foreground">
                  Upload receipt, invoice, or sales confirmation (PDF, JPG, PNG, GIF, BMP, WEBP) - Required
                </p>
                  <Input
                    id="proofOfPurchase"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.webp"
                    required
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setFormData({ ...formData, proofOfPurchase: file });
                      // Clear error when file is selected
                      if (file) {
                        setProofError('');
                      }
                    }}
                    className={`cursor-pointer ${proofError ? 'border-destructive' : ''}`}
                  />
                  {proofError && (
                    <p className="text-sm text-destructive mt-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      {proofError}
                    </p>
                  )}
                  {formData.proofOfPurchase && (
                    <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {formData.proofOfPurchase.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={createRegistrationMutation.isPending}
            >
              {createRegistrationMutation.isPending ? "Submitting..." : "Submit Registration"}
            </Button>

            <div className="flex items-center space-x-2 mt-4">
              <input
                type="checkbox"
                id="marketingOptIn"
                checked={formData.marketingOptIn}
                onChange={(e) => setFormData({ ...formData, marketingOptIn: e.target.checked })}
                className="rounded border-gray-300"
              />
              <Label htmlFor="marketingOptIn" className="text-sm">
                I would like to receive product updates and promotional emails from Sports Radar Ltd
              </Label>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account Status Dialog */}
      <Dialog open={accountDialog.show} onOpenChange={(open) => setAccountDialog({ ...accountDialog, show: open })}>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-amber-500" />
              <DialogTitle>
                {accountDialog.type === 'wrong_password' ? 'Account Exists' : 'No Account Found'}
              </DialogTitle>
            </div>
            <DialogDescription className="pt-4">
              {accountDialog.message}
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter className="flex-col sm:flex-row gap-2">
            {accountDialog.type === 'wrong_password' ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setAccountDialog({ show: false, type: null, message: '' })}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    window.location.href = '/account';
                  }}
                >
                  Go to Login
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    // Clear form for re-entry
                    setFormData({
                      ...formData,
                      email: '',
                      password: ''
                    });
                    setAccountDialog({ show: false, type: null, message: '' });
                    toast.info('Please enter your existing account credentials');
                  }}
                >
                  Change Email
                </Button>
                <Button
                  onClick={() => {
                    // Close dialog and create account with confirmation flag
                    setAccountDialog({ show: false, type: null, message: '' });
                    
                    // Re-submit with confirmNewAccount flag
                    if (formData.proofOfPurchase) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        const base64 = reader.result as string;
                        createRegistrationMutation.mutate({
                          ...formData,
                          proofOfPurchaseData: base64,
                          proofOfPurchaseFileName: formData.proofOfPurchase!.name,
                          proofOfPurchaseContentType: formData.proofOfPurchase!.type,
                          confirmNewAccount: true,
                        });
                      };
                      reader.readAsDataURL(formData.proofOfPurchase);
                    } else {
                      createRegistrationMutation.mutate({
                        ...formData,
                        confirmNewAccount: true,
                      });
                    }
                  }}
                >
                  Create New Account
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    <Footer />
  </>
  );
}
