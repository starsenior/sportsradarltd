import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle, Upload, FileText, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

export default function Registration() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: customer } = trpc.customers.getByEmail.useQuery(
    { email: user?.email || "" },
    { enabled: !!user?.email }
  );
  
  // Fetch registrable products for dropdown
  const { data: registrableProducts, isLoading: productsLoading } = trpc.registrableProducts.getAll.useQuery();
  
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

      // If we get here, account status is OK - proceed with registration
      setRegistrationData({
        registrationNumber: data.registrationNumber,
        customerId: data.customerId,
        registrationId: data.registrationId,
      });
      setStep('upload');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create registration');
    },
  });

  const uploadProofMutation = trpc.registrations.uploadProof.useMutation({
    onSuccess: () => {
      toast.success('Registration completed successfully!');
      setStep('complete');
      // Redirect to my-registrations after 2 seconds
      setTimeout(() => setLocation('/my-registrations'), 2000);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload proof of purchase');
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked,
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setProofError('File size must be less than 10MB');
        return;
      }
      // Validate file type
      const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        setProofError('Only PDF, JPG, PNG, and GIF files are allowed');
        return;
      }
      setProofError('');
      setProofFile(file);
    }
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.modelNumber || !formData.serialNumber) {
      toast.error('Please fill in all required fields');
      return;
    }

    createRegistrationMutation.mutate({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      zipCode: formData.zipCode,
      password: formData.password,
      modelNumber: formData.modelNumber,
      serialNumber: formData.serialNumber,
      purchaseDate: formData.purchaseDate,
      purchaseLocation: formData.purchaseLocation,
      orderNumber: formData.orderNumber,
      primaryUse: formData.primaryUse,
      marketingOptIn: formData.marketingOptIn,
    });
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!proofFile || !registrationData) {
      toast.error('Please select a file to upload');
      return;
    }

    uploadProofMutation.mutate({
      registrationId: registrationData.registrationId,
      file: proofFile,
    });
  };

  const handleSkipProof = () => {
    setStep('complete');
    setTimeout(() => setLocation('/my-registrations'), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEO 
        title="Product Registration - Sports Radar Ltd"
        description="Register your Sports Radar Ltd product to activate warranty coverage and receive product updates."
        keywords="product registration, warranty registration, register product"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 sm:py-5">
          <div className="container">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold mb-1">Product Registration</h1>
            <p className="text-xs sm:text-sm text-blue-100">
              Register your product to activate warranty coverage and receive product updates
            </p>
          </div>
        </section>

        <div className="container mx-auto py-6">
          <div className="max-w-3xl mx-auto">
            {step === 'form' && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-lg">Register Your Product</CardTitle>
                  <CardDescription className="text-sm">
                    Complete this form to register your Sports Radar Ltd product
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitRegistration} className="space-y-4">
                    {/* Personal Information */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-sm border-b pb-1">Personal Information</h3>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="firstName" className="text-xs">First Name *</Label>
                          <Input
                            id="firstName"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleInputChange}
                            required
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName" className="text-xs">Last Name *</Label>
                          <Input
                            id="lastName"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleInputChange}
                            required
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="email" className="text-xs">Email Address *</Label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            required
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone" className="text-xs">Phone Number</Label>
                          <Input
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="address" className="text-xs">Address</Label>
                        <Input
                          id="address"
                          name="address"
                          value={formData.address}
                          onChange={handleInputChange}
                          className="h-8 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-3">
                        <div className="col-span-2">
                          <Label htmlFor="city" className="text-xs">City</Label>
                          <Input
                            id="city"
                            name="city"
                            value={formData.city}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="state" className="text-xs">State</Label>
                          <Input
                            id="state"
                            name="state"
                            value={formData.state}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="zipCode" className="text-xs">ZIP Code</Label>
                          <Input
                            id="zipCode"
                            name="zipCode"
                            value={formData.zipCode}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="password" className="text-xs">Create Password (for future logins)</Label>
                        <Input
                          id="password"
                          name="password"
                          type="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>

                    {/* Product Information */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-sm border-b pb-1">Product Information</h3>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="modelNumber" className="text-xs">Model Number *</Label>
                          <Select
                            value={formData.modelNumber}
                            onValueChange={(value) => setFormData(prev => ({ ...prev, modelNumber: value }))}
                          >
                            <SelectTrigger className="h-8 text-sm">
                              <SelectValue placeholder={productsLoading ? "Loading..." : "Select a model"} />
                            </SelectTrigger>
                            <SelectContent>
                              {registrableProducts?.map((product) => (
                                <SelectItem key={product.id} value={product.modelNumber}>
                                  {product.modelNumber}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="serialNumber" className="text-xs">Serial Number *</Label>
                          <Input
                            id="serialNumber"
                            name="serialNumber"
                            value={formData.serialNumber}
                            onChange={handleInputChange}
                            required
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="purchaseDate" className="text-xs">Purchase Date</Label>
                          <Input
                            id="purchaseDate"
                            name="purchaseDate"
                            type="date"
                            value={formData.purchaseDate}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="purchaseLocation" className="text-xs">Where did you purchase?</Label>
                          <Input
                            id="purchaseLocation"
                            name="purchaseLocation"
                            value={formData.purchaseLocation}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="orderNumber" className="text-xs">Order Number (if available)</Label>
                          <Input
                            id="orderNumber"
                            name="orderNumber"
                            value={formData.orderNumber}
                            onChange={handleInputChange}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label htmlFor="primaryUse" className="text-xs">Primary Use</Label>
                          <Select
                            value={formData.primaryUse}
                            onValueChange={(value) => setFormData(prev => ({ ...prev, primaryUse: value }))}
                          >
                            <SelectTrigger className="h-8 text-sm">
                              <SelectValue placeholder="Select primary use" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="sports">Sports Training</SelectItem>
                              <SelectItem value="law_enforcement">Law Enforcement</SelectItem>
                              <SelectItem value="traffic">Traffic Enforcement</SelectItem>
                              <SelectItem value="industrial">Industrial Safety</SelectItem>
                              <SelectItem value="research">Research</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <Button 
                      type="submit" 
                      size="lg" 
                      className="w-full"
                      disabled={createRegistrationMutation.isPending}
                    >
                      {createRegistrationMutation.isPending ? 'Registering...' : 'Continue to Proof of Purchase'}
                    </Button>

                    {/* Marketing Opt-in - Below Submit Button */}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <input
                        id="marketingOptIn"
                        name="marketingOptIn"
                        type="checkbox"
                        checked={formData.marketingOptIn}
                        onChange={handleInputChange}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="marketingOptIn" className="cursor-pointer text-xs text-muted-foreground">
                        Yes, I'd like to receive product updates and special offers
                      </Label>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {step === 'upload' && registrationData && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-lg">Upload Proof of Purchase</CardTitle>
                  <CardDescription className="text-sm">
                    Registration Number: {registrationData.registrationNumber}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitProof} className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-900">
                        Please upload a copy of your receipt or proof of purchase to complete the registration.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="proofFile" className="text-sm">Upload File (PDF, JPG, PNG, GIF - Max 10MB)</Label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-blue-500 transition-colors">
                        <input
                          id="proofFile"
                          type="file"
                          onChange={handleFileChange}
                          accept=".pdf,.jpg,.jpeg,.png,.gif"
                          className="hidden"
                        />
                        <label htmlFor="proofFile" className="cursor-pointer">
                          <Upload className="h-6 w-6 mx-auto mb-2 text-gray-400" />
                          <p className="text-sm font-medium">Click to upload or drag and drop</p>
                          <p className="text-xs text-gray-500">PDF, JPG, PNG or GIF (max 10MB)</p>
                        </label>
                      </div>
                      {proofFile && (
                        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                          <FileText className="h-4 w-4 text-green-600" />
                          <span className="text-sm text-green-900">{proofFile.name}</span>
                        </div>
                      )}
                      {proofError && (
                        <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span className="text-sm text-red-900">{proofError}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3">
                      <Button 
                        type="submit" 
                        size="lg" 
                        className="flex-1"
                        disabled={!proofFile || uploadProofMutation.isPending}
                      >
                        {uploadProofMutation.isPending ? 'Uploading...' : 'Complete Registration'}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="lg"
                        onClick={handleSkipProof}
                      >
                        Skip for Now
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {step === 'complete' && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-6">
                  <div className="text-center space-y-3">
                    <CheckCircle className="h-10 w-10 text-green-600 mx-auto" />
                    <h2 className="text-xl font-bold text-green-900">Registration Complete!</h2>
                    <p className="text-green-800 text-sm">
                      Your product has been successfully registered. You'll receive a confirmation email shortly.
                    </p>
                    <p className="text-xs text-green-700">
                      Redirecting to your registrations...
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Account Status Dialog */}
      <Dialog open={accountDialog.show} onOpenChange={(open) => {
        if (!open) setAccountDialog({ show: false, type: null, message: '' });
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account Information</DialogTitle>
          </DialogHeader>
          <DialogDescription className="py-4">
            {accountDialog.message}
          </DialogDescription>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setAccountDialog({ show: false, type: null, message: '' })}
            >
              Close
            </Button>
            {accountDialog.type === 'wrong_password' && (
              <Button onClick={() => setLocation('/login')}>
                Go to Login
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
