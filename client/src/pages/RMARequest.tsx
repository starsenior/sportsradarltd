import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Plus, Trash2, Upload, CheckCircle, Package, FileText, AlertCircle, Printer, Phone, Info, Eye } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { COMPANY_INFO } from "../../../shared/constants";
import { generateId } from "@/lib/utils";

interface RmaItem {
  id: string;
  productType: 'registered' | 'other';
  registrableProductId?: number;
  modelNumber: string;
  serialNumber: string;
  quantity: number;
  problemDescription: string;
  customProductName?: string;
  images: { file: File; preview: string }[];
}

export default function RMARequest() {
  const { user, isLoading: authLoading } = useAuth();
  const [step, setStep] = useState<'form' | 'complete'>('form');
  const [rmaResult, setRmaResult] = useState<{ rmaNumber: string; rmaId: number } | null>(null);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [showPhoneNumber, setShowPhoneNumber] = useState(false);
  
  // Fetch registrable products for dropdown
  const { data: registrableProducts } = trpc.rma.getRegistrableProducts.useQuery();
  
  // Contact info
  const [contactInfo, setContactInfo] = useState({
    email: user?.email || "",
    phone: "",
  });
  
  // Billing address
  const [billingAddress, setBillingAddress] = useState({
    name: user?.name || "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    zip: "",
    country: "USA",
  });
  
  // Shipping address (return address)
  const [shippingAddress, setShippingAddress] = useState({
    name: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    zip: "",
    country: "USA",
  });
  
  // RMA Items
  const [items, setItems] = useState<RmaItem[]>([{
    id: generateId(),
    productType: 'registered',
    modelNumber: "",
    serialNumber: "",
    quantity: 1,
    problemDescription: "",
    images: [],
  }]);

  const submitMutation = trpc.rma.submitRequest.useMutation({
    onSuccess: (data) => {
      setRmaResult(data);
      setStep('complete');
      toast.success(`RMA ${data.rmaNumber} submitted successfully!`);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit RMA request");
    },
  });

  const uploadImageMutation = trpc.rma.uploadImage.useMutation();

  const addItem = () => {
    setItems([...items, {
      id: generateId(),
      productType: 'registered',
      modelNumber: "",
      serialNumber: "",
      quantity: 1,
      problemDescription: "",
      images: [],
    }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, updates: Partial<RmaItem>) => {
    setItems(items.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  const MAX_IMAGES_PER_ITEM = 4;
  const EMAIL_FRIENDLY_MAX_SIZE = 800;

  const resizeImage = (file: File): Promise<{ file: File; preview: string }> => {
    return new Promise((resolve) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      img.onload = () => {
        let { width, height } = img;
        if (width > EMAIL_FRIENDLY_MAX_SIZE || height > EMAIL_FRIENDLY_MAX_SIZE) {
          if (width > height) {
            height = (height / width) * EMAIL_FRIENDLY_MAX_SIZE;
            width = EMAIL_FRIENDLY_MAX_SIZE;
          } else {
            width = (width / height) * EMAIL_FRIENDLY_MAX_SIZE;
            height = EMAIL_FRIENDLY_MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (blob) {
            const resizedFile = new File([blob], file.name, { type: 'image/jpeg' });
            resolve({ file: resizedFile, preview: canvas.toDataURL('image/jpeg', 0.85) });
          } else {
            resolve({ file, preview: URL.createObjectURL(file) });
          }
        }, 'image/jpeg', 0.85);
      };
      img.onerror = () => resolve({ file, preview: URL.createObjectURL(file) });
      img.src = URL.createObjectURL(file);
    });
  };

  const handleImageUpload = async (itemId: string, files: FileList | null) => {
    if (!files) return;
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const remainingSlots = MAX_IMAGES_PER_ITEM - item.images.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_IMAGES_PER_ITEM} images allowed per item`);
      return;
    }
    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    const resizedImages = await Promise.all(filesToProcess.map(file => resizeImage(file)));
    updateItem(itemId, { images: [...item.images, ...resizedImages] });
  };

  const removeImage = (itemId: string, imageIndex: number) => {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const newImages = [...item.images];
    URL.revokeObjectURL(newImages[imageIndex].preview);
    newImages.splice(imageIndex, 1);
    updateItem(itemId, { images: newImages });
  };

  const handleProductSelect = (itemId: string, productId: string) => {
    const product = registrableProducts?.find(p => p.id === parseInt(productId));
    if (product) {
      updateItem(itemId, {
        registrableProductId: product.id,
        modelNumber: product.modelNumber,
        productType: 'registered',
      });
    }
  };

  const validateForm = (): boolean => {
    if (!contactInfo.email || !contactInfo.phone) {
      toast.error("Please fill in all contact information");
      return false;
    }
    if (!billingAddress.name || !billingAddress.address1 || !billingAddress.city || 
        !billingAddress.state || !billingAddress.zip) {
      toast.error("Please fill in all billing address fields");
      return false;
    }
    const shipping = sameAsShipping ? billingAddress : shippingAddress;
    if (!sameAsShipping && (!shipping.name || !shipping.address1 || !shipping.city || 
        !shipping.state || !shipping.zip)) {
      toast.error("Please fill in all shipping address fields");
      return false;
    }
    for (const item of items) {
      if (item.productType === 'registered' && !item.registrableProductId) {
        toast.error("Please select a product for all items");
        return false;
      }
      if (item.productType === 'other' && !item.modelNumber) {
        toast.error("Please enter a model number for custom products");
        return false;
      }
      if (!item.problemDescription || item.problemDescription.length < 10) {
        toast.error("Please provide a detailed problem description (at least 10 characters)");
        return false;
      }
      if (item.productType === 'other' && !item.customProductName) {
        toast.error("Please enter the product name for custom products");
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    const shipping = sameAsShipping ? billingAddress : shippingAddress;
    
    try {
      const result = await submitMutation.mutateAsync({
        email: contactInfo.email,
        phone: contactInfo.phone,
        billingName: billingAddress.name,
        billingAddress1: billingAddress.address1,
        billingAddress2: billingAddress.address2 || undefined,
        billingCity: billingAddress.city,
        billingState: billingAddress.state,
        billingZip: billingAddress.zip,
        billingCountry: billingAddress.country,
        shippingName: shipping.name,
        shippingAddress1: shipping.address1,
        shippingAddress2: shipping.address2 || undefined,
        shippingCity: shipping.city,
        shippingState: shipping.state,
        shippingZip: shipping.zip,
        shippingCountry: shipping.country,
        items: items.map(item => ({
          productType: item.productType,
          registrableProductId: item.registrableProductId,
          modelNumber: item.modelNumber,
          serialNumber: item.serialNumber || undefined,
          quantity: item.quantity,
          problemDescription: item.problemDescription,
          customProductName: item.customProductName,
        })),
      });
      
      // Upload images
      for (const item of items) {
        for (const image of item.images) {
          const reader = new FileReader();
          reader.onload = async () => {
            const base64 = (reader.result as string).split(',')[1];
            await uploadImageMutation.mutateAsync({
              rmaId: result.rmaId,
              fileName: image.file.name,
              fileData: base64,
              mimeType: image.file.type,
              description: `Image for ${item.modelNumber}`,
            });
          };
          reader.readAsDataURL(image.file);
        }
      }
    } catch (error) {
      // Error handled by mutation
    }
  };

  const printRmaForm = () => window.print();

  if (step === 'complete' && rmaResult) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 container py-4">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center py-3">
              <div className="mx-auto w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-2">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <CardTitle className="text-lg">RMA Request Submitted</CardTitle>
              <CardDescription>
                Your RMA number is: <span className="font-bold text-lg text-primary">{rmaResult.rmaNumber}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 py-2">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                <h3 className="font-semibold text-blue-900 mb-1 flex items-center gap-2 text-xs">
                  <Package className="w-3 h-3" />
                  Return Instructions
                </h3>
                <ol className="list-decimal list-inside space-y-0.5 text-blue-800 text-xs">
                  <li><strong>Write your RMA number ({rmaResult.rmaNumber}) clearly on the outside of the box</strong></li>
                  <li>Print and include a copy of this form with your return</li>
                  <li>Pack the product securely in its original packaging if available</li>
                  <li>Ship to:
                    <div className="ml-4 mt-0.5 font-medium">
                      Sports Radar Ltd - RMA Dept - {rmaResult.rmaNumber}<br />
                      {COMPANY_INFO.address.street}<br />
                      {COMPANY_INFO.address.city}, {COMPANY_INFO.address.state} {COMPANY_INFO.address.zip}
                    </div>
                  </li>
                </ol>
              </div>
              
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
                <h3 className="font-semibold text-amber-900 mb-1 flex items-center gap-2 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  Important Notes
                </h3>
                <ul className="list-disc list-inside space-y-0.5 text-amber-800 text-xs">
                  <li>Repairs have a 90-day warranty</li>
                  <li>You will be contacted with an estimate before any repairs begin</li>
                  <li>Track your RMA status in your <Link href="/account" className="underline font-medium">Account Dashboard</Link></li>
                </ul>
              </div>
              
              <div className="flex gap-2 justify-center print:hidden">
                <Button onClick={printRmaForm} variant="outline" size="sm">
                  <Printer className="w-3 h-3 mr-1" />
                  Print
                </Button>
                <Button onClick={() => window.location.href = '/account'} size="sm">
                  <FileText className="w-3 h-3 mr-1" />
                  View in Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 container py-3">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-2">
            <h1 className="text-xl font-bold text-gray-900">Request RMA</h1>
            <p className="text-gray-600 text-xs">Return Merchandise Authorization for repair or replacement</p>
          </div>

          {/* Important Advisory Notice */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-2 mb-2">
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 text-xs mb-0.5">Before Submitting an RMA</h3>
                <p className="text-blue-800 text-xs">
                  Please call our office at{" "}
                  {showPhoneNumber ? (
                    <strong>{COMPANY_INFO.phoneFormatted}</strong>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowPhoneNumber(true)}
                      className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 underline font-semibold"
                    >
                      <Eye className="w-3 h-3" />
                      Click to reveal phone number
                    </button>
                  )}{" "}
                  for technical assistance before sending your item(s) back to us. 
                  Our technicians may be able to resolve your issue over the phone. If a return is necessary, we will advise you to complete this form.
                </p>
              </div>
            </div>
          </div>

          {/* Warranty & Charges Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 mb-2">
            <div className="flex items-start gap-2">
              <Info className="w-3 h-3 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-800">
                <p className="font-semibold mb-0.5">Warranty & Repair Charges</p>
                <ul className="space-y-0.5">
                  <li>• If damages are <strong>not covered under manufacturer warranty</strong> or are <strong>outside the warranty period</strong>, repair charges will be assessed.</li>
                  <li>• We will email you an invoice to pay before repairs are completed.</li>
                  <li>• <strong>Trade-In Option:</strong> If the item cannot be repaired, we offer a <strong>$75.00 trade-in credit</strong> toward the purchase of a new unit at list price.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Login Prompt for Non-Logged-In Users */}
          {!authLoading && !user && (
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-2 mb-2">
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <p className="font-medium text-gray-900">Have an account?</p>
                  <p className="text-gray-600">Sign in to track your RMA status and view history.</p>
                </div>
                <div className="flex gap-2">
                  <Link href="/account">
                    <Button variant="outline" size="sm" className="h-7 text-xs">Sign In</Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-2">
            {/* Contact & Address - Compact Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {/* Contact Information */}
              <Card>
                <CardHeader className="py-1.5 px-2">
                  <CardTitle className="text-xs">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 px-2 pb-2 pt-0">
                  <div>
                    <Label htmlFor="email" className="text-xs">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={contactInfo.email}
                      onChange={(e) => setContactInfo({ ...contactInfo, email: e.target.value })}
                      required
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone" className="text-xs">Phone *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={contactInfo.phone}
                      onChange={(e) => setContactInfo({ ...contactInfo, phone: e.target.value })}
                      required
                      className="h-7 text-xs"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Billing Address */}
              <Card>
                <CardHeader className="py-1.5 px-2">
                  <CardTitle className="text-xs">Billing Address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 px-2 pb-2 pt-0">
                  <div>
                    <Label htmlFor="billingName" className="text-xs">Full Name *</Label>
                    <Input
                      id="billingName"
                      value={billingAddress.name}
                      onChange={(e) => setBillingAddress({ ...billingAddress, name: e.target.value })}
                      required
                      className="h-7 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="billingAddress1" className="text-xs">Address *</Label>
                    <Input
                      id="billingAddress1"
                      value={billingAddress.address1}
                      onChange={(e) => setBillingAddress({ ...billingAddress, address1: e.target.value })}
                      required
                      className="h-7 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <div>
                      <Label htmlFor="billingCity" className="text-xs">City *</Label>
                      <Input
                        id="billingCity"
                        value={billingAddress.city}
                        onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                        required
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingState" className="text-xs">State *</Label>
                      <Input
                        id="billingState"
                        value={billingAddress.state}
                        onChange={(e) => setBillingAddress({ ...billingAddress, state: e.target.value })}
                        required
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="billingZip" className="text-xs">ZIP *</Label>
                      <Input
                        id="billingZip"
                        value={billingAddress.zip}
                        onChange={(e) => setBillingAddress({ ...billingAddress, zip: e.target.value })}
                        required
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Return Shipping Address */}
            <Card>
              <CardHeader className="py-1.5 px-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs">Return Shipping Address</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sameAsShipping"
                      checked={sameAsShipping}
                      onCheckedChange={(checked) => setSameAsShipping(checked as boolean)}
                    />
                    <Label htmlFor="sameAsShipping" className="text-xs cursor-pointer">Same as billing</Label>
                  </div>
                </div>
              </CardHeader>
              {!sameAsShipping && (
                <CardContent className="px-2 pb-2 pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-1.5">
                    <div className="md:col-span-2">
                      <Label htmlFor="shippingName" className="text-xs">Full Name *</Label>
                      <Input
                        id="shippingName"
                        value={shippingAddress.name}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, name: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="shippingAddress1" className="text-xs">Address *</Label>
                      <Input
                        id="shippingAddress1"
                        value={shippingAddress.address1}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, address1: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="shippingCity" className="text-xs">City *</Label>
                      <Input
                        id="shippingCity"
                        value={shippingAddress.city}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="shippingState" className="text-xs">State *</Label>
                      <Input
                        id="shippingState"
                        value={shippingAddress.state}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="shippingZip" className="text-xs">ZIP *</Label>
                      <Input
                        id="shippingZip"
                        value={shippingAddress.zip}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, zip: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="shippingCountry" className="text-xs">Country *</Label>
                      <Input
                        id="shippingCountry"
                        value={shippingAddress.country}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                        required={!sameAsShipping}
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
            
            {/* Products */}
            <Card>
              <CardHeader className="py-1.5 px-2">
                <CardTitle className="text-xs">Products for Return</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-2 pb-2 pt-0">
                {items.map((item, index) => (
                  <div key={item.id} className="border rounded-lg p-2 relative bg-gray-50">
                    {items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute top-1 right-1 h-5 w-5 text-red-500 hover:text-red-700"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-1.5 mb-1.5">
                      <div>
                        <Label className="text-xs">Product *</Label>
                        <Select
                          value={item.productType === 'other' ? "other" : (item.registrableProductId?.toString() || "")}
                          onValueChange={(value) => {
                            if (value === "other") {
                              updateItem(item.id, { productType: 'other', registrableProductId: undefined, modelNumber: "" });
                            } else {
                              handleProductSelect(item.id, value);
                            }
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {registrableProducts?.map((product) => (
                              <SelectItem key={product.id} value={product.id.toString()}>
                                {product.modelNumber}
                              </SelectItem>
                            ))}
                            <SelectItem value="other">Other (not listed)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {item.productType === 'other' && (
                        <>
                          <div>
                            <Label className="text-xs">Model # *</Label>
                            <Input
                              value={item.modelNumber}
                              onChange={(e) => updateItem(item.id, { modelNumber: e.target.value })}
                              className="h-7 text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Product Name *</Label>
                            <Input
                              value={item.customProductName || ""}
                              onChange={(e) => updateItem(item.id, { customProductName: e.target.value })}
                              className="h-7 text-xs"
                            />
                          </div>
                        </>
                      )}
                      
                      <div>
                        <Label className="text-xs">Serial #</Label>
                        <Input
                          value={item.serialNumber}
                          onChange={(e) => updateItem(item.id, { serialNumber: e.target.value })}
                          placeholder="If available"
                          className="h-7 text-xs"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-xs">Qty *</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, { quantity: parseInt(e.target.value) || 1 })}
                          className="h-7 text-xs w-16"
                        />
                      </div>
                    </div>
                    
                    <div className="mb-1.5">
                      <Label className="text-xs">Problem Description * (min 10 characters)</Label>
                      <Textarea
                        value={item.problemDescription}
                        onChange={(e) => updateItem(item.id, { problemDescription: e.target.value })}
                        placeholder="Describe the issue in detail"
                        rows={2}
                        className="text-xs"
                      />
                    </div>
                    
                    {/* Image Upload - Compact */}
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <Label className="text-xs">Photos (optional, max 4)</Label>
                        <span className="text-xs text-muted-foreground">{item.images.length}/4</span>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {item.images.map((image, imgIndex) => (
                          <div key={imgIndex} className="relative w-12 h-12">
                            <img src={image.preview} alt="" className="w-full h-full object-cover rounded border" />
                            <button
                              type="button"
                              onClick={() => removeImage(item.id, imgIndex)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
                            >×</button>
                          </div>
                        ))}
                        {item.images.length < MAX_IMAGES_PER_ITEM && (
                          <label className="w-12 h-12 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center cursor-pointer hover:border-primary">
                            <Upload className="w-3 h-3 text-gray-400" />
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => handleImageUpload(item.id, e.target.files)}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                <Button type="button" variant="outline" onClick={addItem} size="sm" className="w-full h-7 text-xs">
                  <Plus className="w-3 h-3 mr-1" />
                  Add Another Product
                </Button>
              </CardContent>
            </Card>
            
            {/* Submit */}
            <div className="flex flex-col items-end gap-1">
              <Button type="submit" disabled={submitMutation.isPending} size="sm">
                {submitMutation.isPending ? "Submitting..." : "Submit RMA Request"}
              </Button>
              {!user && (
                <p className="text-xs text-muted-foreground text-right max-w-sm">
                  Don't have an account? One will be created for you using the email address provided above. You'll receive login instructions via email.
                </p>
              )}
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
