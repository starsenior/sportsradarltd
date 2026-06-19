import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  Package,
  AlertTriangle,
  DollarSign,
  Mail,
  FileText,
  CheckCircle,
  HelpCircle
} from 'lucide-react';

export default function RentalProductPage() {
  const { productId } = useParams();
  const [, setLocation] = useLocation();
  
  const [rentalType, setRentalType] = useState<'daily' | 'weekly'>('daily');
  const [startDate, setStartDate] = useState('');
  const [rentalDays, setRentalDays] = useState(1);
  const [specsOpen, setSpecsOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    message: '',
  });

  // Fetch product data
  const { data: product, isLoading: productLoading } = trpc.products.getByProductId.useQuery({
    productId: productId || '',
  });

  // Fetch rental product data
  const { data: rentalProducts } = trpc.rental.getProducts.useQuery();
  const rentalProduct = rentalProducts?.find(rp => rp.productId === product?.id);

  // Quote request mutation
  const requestQuote = trpc.rental.requestQuote.useMutation({
    onSuccess: () => {
      toast.success('Quote request sent! We will contact you shortly with a detailed quote.');
      setShowQuoteDialog(false);
      setQuoteForm({ name: '', email: '', phone: '', company: '', message: '' });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit quote request');
    },
  });

  const handleQuoteSubmit = () => {
    if (!quoteForm.name || !quoteForm.email) {
      toast.error('Please fill in your name and email');
      return;
    }
    
    requestQuote.mutate({
      productId: product?.id || 0,
      productName: product?.name || '',
      customerName: quoteForm.name,
      customerEmail: quoteForm.email,
      customerPhone: quoteForm.phone || undefined,
      companyName: quoteForm.company || undefined,
      startDate: startDate || undefined,
      rentalDays: rentalDays,
      rentalType,
      estimatedTotal: pricing.total,
      message: quoteForm.message || undefined,
    });
  };

  // Calculate pricing
  const calculatePricing = () => {
    if (!rentalProduct) return { subtotal: 0, deposit: 0, total: 0, dailyRate: 0, weeklyRate: 0, purchasePrice: 0 };
    
    const dailyRate = Number(rentalProduct.dailyRate);
    const weeklyRate = Number(rentalProduct.weeklyRate);
    const deposit = Number(rentalProduct.minimumDeposit);
    const purchasePrice = Number(rentalProduct.purchasePrice);
    
    let subtotal = 0;
    if (rentalType === 'weekly') {
      const weeks = Math.ceil(rentalDays / 7);
      subtotal = weeks * weeklyRate;
    } else {
      subtotal = rentalDays * dailyRate;
    }
    
    return {
      subtotal,
      deposit,
      total: subtotal + deposit,
      dailyRate,
      weeklyRate,
      purchasePrice,
    };
  };

  const pricing = calculatePricing();

  // Calculate end date
  const calculateEndDate = () => {
    if (!startDate) return '';
    const start = new Date(startDate);
    start.setDate(start.getDate() + rentalDays);
    return start.toISOString().split('T')[0];
  };

  const handleContinue = () => {
    if (!startDate || rentalDays < 1) return;
    
    // Store rental details in sessionStorage and navigate to accessories page
    const rentalDetails = {
      productId: product?.id,
      productProductId: productId,
      rentalProductId: rentalProduct?.id,
      rentalType,
      startDate,
      rentalDays,
      endDate: calculateEndDate(),
      dailyRate: pricing.dailyRate,
      weeklyRate: pricing.weeklyRate,
      deposit: pricing.deposit,
      subtotal: pricing.subtotal,
      purchasePrice: pricing.purchasePrice,
      productName: product?.name,
      productImage: product?.images?.[0],
    };
    
    sessionStorage.setItem('rentalDetails', JSON.stringify(rentalDetails));
    setLocation(`/rent/${productId}/accessories`);
  };

  if (productLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Skeleton className="h-96 w-full" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!product || !rentalProduct) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Product Not Available for Rental</h2>
                <p className="text-muted-foreground mb-4">
                  This product is not currently available for rental.
                </p>
                <Button onClick={() => setLocation('/rentals')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Rentals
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
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8">
        <Button variant="ghost" className="mb-4" onClick={() => setLocation('/rentals')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Rentals
        </Button>

        {/* Product Information Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Product Image */}
          <div className="space-y-4">
            {product.images && product.images.length > 0 && (
              <>
                <div className="w-full rounded-lg bg-white flex items-center justify-center p-4 sm:p-6 md:p-8" style={{ minHeight: '250px', maxHeight: '400px' }}>
                  <img
                    src={product.images[selectedImageIndex]}
                    alt={product.name}
                    className="max-w-full object-contain"
                    style={{ maxHeight: '350px' }}
                  />
                </div>
                {product.images.length > 1 && (
                  <div className="flex gap-2 justify-center">
                    {product.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`w-16 h-16 rounded border-2 overflow-hidden transition-all ${
                          selectedImageIndex === idx
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-muted hover:border-muted-foreground/50'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${product.name} view ${idx + 1}`}
                          className="w-full h-full object-contain bg-white"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Product Details */}
          <div>
            <h1 className="text-3xl font-bold mb-2">
              {rentalProduct?.pageTitle || product.name}
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              {rentalProduct?.pageSubtitle || 'Equipment Rental'}
            </p>
            
            {/* Custom Description or Default */}
            {(rentalProduct?.customDescription || product.fullDescription || product.shortDescription) && (
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {rentalProduct?.customDescription || product.fullDescription || product.shortDescription}
                </p>
              </div>
            )}

            {/* Custom Rental Features */}
            {rentalProduct?.rentalFeatures && (() => {
              try {
                const features = typeof rentalProduct.rentalFeatures === 'string' 
                  ? JSON.parse(rentalProduct.rentalFeatures) 
                  : rentalProduct.rentalFeatures;
                if (features && features.length > 0) {
                  return (
                    <div className="mb-6">
                      <h3 className="font-semibold mb-2">Rental Benefits</h3>
                      <ul className="space-y-2">
                        {features.map((feature: string, idx: number) => (
                          <li key={idx} className="flex items-start text-sm">
                            <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                }
              } catch (e) { /* ignore parse errors */ }
              return null;
            })()}

            {/* Expandable Specifications - conditionally shown */}
            {(rentalProduct?.showSpecifications !== false) && product.specifications && Object.keys(product.specifications).length > 0 && (
              <Collapsible open={specsOpen} onOpenChange={setSpecsOpen} className="mb-6">
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span className="font-semibold">Specifications</span>
                    {specsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <Card>
                    <CardContent className="pt-4">
                      <dl className="space-y-2">
                        {Object.entries(product.specifications).map(([key, value]) => (
                          <div key={key} className="flex justify-between border-b pb-2 text-sm">
                            <dt className="font-medium text-foreground">{key}:</dt>
                            <dd className="text-muted-foreground text-right">{String(value)}</dd>
                          </div>
                        ))}
                      </dl>
                    </CardContent>
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Product Features (from product, not rental-specific) */}
            {product.features && product.features.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Product Features</h3>
                <ul className="space-y-1">
                  {product.features.map((feature: string, idx: number) => (
                    <li key={idx} className="flex items-start text-sm">
                      <span className="text-primary font-bold mr-2">•</span>
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Custom Rental Terms */}
            {rentalProduct?.rentalTerms && (
              <div className="mb-6 p-4 bg-muted/50 rounded-lg border">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Rental Terms
                </h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {rentalProduct.rentalTerms}
                </p>
              </div>
            )}

            {/* Custom FAQs */}
            {rentalProduct?.rentalFaqs && (() => {
              try {
                const faqs = typeof rentalProduct.rentalFaqs === 'string' 
                  ? JSON.parse(rentalProduct.rentalFaqs) 
                  : rentalProduct.rentalFaqs;
                if (faqs && faqs.length > 0) {
                  return (
                    <div className="mb-6">
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <HelpCircle className="h-4 w-4" />
                        Frequently Asked Questions
                      </h3>
                      <div className="space-y-3">
                        {faqs.map((faq: { question: string; answer: string }, idx: number) => (
                          <Collapsible key={idx}>
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" className="w-full justify-between text-left h-auto py-2 px-3">
                                <span className="font-medium text-sm">{faq.question}</span>
                                <ChevronDown className="h-4 w-4 flex-shrink-0" />
                              </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="px-3 pb-2">
                              <p className="text-sm text-muted-foreground">{faq.answer}</p>
                            </CollapsibleContent>
                          </Collapsible>
                        ))}
                      </div>
                    </div>
                  );
                }
              } catch (e) { /* ignore parse errors */ }
              return null;
            })()}
          </div>
        </div>

        <Separator className="my-8" />

        {/* Rental Details Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Rental Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Pricing Display */}
            <div className="flex items-center gap-4 mb-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
              <div className="text-2xl font-bold text-primary">
                ${pricing.dailyRate.toFixed(2)}/day
              </div>
              <div className="text-lg text-muted-foreground">
                or ${pricing.weeklyRate.toFixed(2)}/week
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Rental Type */}
              <div>
                <Label>Rental Type</Label>
                <Select
                  value={rentalType}
                  onValueChange={(value: 'daily' | 'weekly') => setRentalType(value)}
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily Rental (${pricing.dailyRate.toFixed(2)}/day)</SelectItem>
                    <SelectItem value="weekly">Weekly Rental (${pricing.weeklyRate.toFixed(2)}/week)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Start Date */}
              <div>
                <Label htmlFor="startDate">Start Date *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-2"
                />
              </div>

              {/* Duration */}
              <div>
                <Label htmlFor="rentalDays">
                  {rentalType === 'weekly' ? 'Number of Weeks' : 'Number of Days'} *
                </Label>
                <Input
                  id="rentalDays"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={rentalType === 'weekly' ? Math.ceil(rentalDays / 7).toString() : rentalDays.toString()}
                  onChange={(e) => {
                    // Allow empty string for editing, filter non-numeric
                    const rawValue = e.target.value.replace(/[^0-9]/g, '');
                    if (rawValue === '') {
                      // Keep minimum of 1 when field is cleared
                      setRentalDays(rentalType === 'weekly' ? 7 : 1);
                      return;
                    }
                    let value = parseInt(rawValue, 10);
                    // Clamp to valid range
                    if (value < 1) value = 1;
                    if (rentalType === 'weekly') {
                      if (value > 52) value = 52; // Max 52 weeks
                      setRentalDays(value * 7);
                    } else {
                      if (value > 365) value = 365;
                      setRentalDays(value);
                    }
                  }}
                  className="mt-2"
                />
              </div>
            </div>

            {/* Rental Period Summary */}
            {startDate && (
              <div className="mt-6 p-4 bg-muted rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Rental Period</p>
                    <p className="font-semibold">
                      {new Date(startDate).toLocaleDateString()} - {new Date(calculateEndDate()).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-muted-foreground">({rentalDays} days total)</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Estimated Total</p>
                    <p className="text-2xl font-bold text-primary">${pricing.total.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      Rental: ${pricing.subtotal.toFixed(2)} + Deposit: ${pricing.deposit.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Continue Button */}
            <div className="mt-6 flex justify-end">
              <Button 
                size="lg" 
                onClick={handleContinue}
                disabled={!startDate || rentalDays < 1}
              >
                {rentalProduct?.customCta || 'Continue to Accessories'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Security Deposit Info */}
        <div className="mt-6 p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-start gap-3">
            <DollarSign className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-800 dark:text-blue-200">Security Deposit Required</p>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                A refundable security deposit of ${pricing.deposit.toFixed(2)} is required. 
                This will be refunded within 5 business days after the equipment is returned in good condition.
              </p>
            </div>
          </div>
        </div>

        {/* Full Replacement Value Info */}
        <div className="mt-4 p-4 border rounded-lg bg-amber-50 dark:bg-amber-900/20">
          <div className="flex items-start gap-3">
            <Package className="h-5 w-5 text-amber-600 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 dark:text-amber-200">Equipment Value</p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Full replacement value: ${pricing.purchasePrice?.toFixed(2) || 'N/A'}. 
                You are responsible for the equipment during the rental period. 
                Non-return or damage may result in charges up to the full replacement value.
              </p>
            </div>
          </div>
        </div>

        {/* Request Quote Section */}
        <Card className="mt-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary" />
                <div>
                  <p className="font-semibold">Need a Detailed Quote?</p>
                  <p className="text-sm text-muted-foreground">
                    Request a personalized quote with all rental details for your records or approval.
                  </p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setShowQuoteDialog(true)}>
                <Mail className="mr-2 h-4 w-4" />
                Request Quote
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quote Request Dialog */}
        <Dialog open={showQuoteDialog} onOpenChange={setShowQuoteDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Request a Rental Quote</DialogTitle>
              <DialogDescription>
                Fill in your details and we'll send you a detailed quote for this rental.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              {/* Quote Summary */}
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-semibold mb-2">{product?.name}</p>
                <div className="text-sm space-y-1">
                  <p>Duration: {rentalDays} days ({rentalType} rate)</p>
                  {startDate && (
                    <p>Period: {new Date(startDate).toLocaleDateString()} - {new Date(calculateEndDate()).toLocaleDateString()}</p>
                  )}
                  <p className="font-semibold text-primary">Estimated Total: ${pricing.total.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">
                    (Rental: ${pricing.subtotal.toFixed(2)} + Deposit: ${pricing.deposit.toFixed(2)})
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quoteName">Name *</Label>
                  <Input
                    id="quoteName"
                    value={quoteForm.name}
                    onChange={(e) => setQuoteForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Your name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="quoteEmail">Email *</Label>
                  <Input
                    id="quoteEmail"
                    type="email"
                    value={quoteForm.email}
                    onChange={(e) => setQuoteForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="your@email.com"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quotePhone">Phone</Label>
                  <Input
                    id="quotePhone"
                    value={quoteForm.phone}
                    onChange={(e) => setQuoteForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="quoteCompany">Company</Label>
                  <Input
                    id="quoteCompany"
                    value={quoteForm.company}
                    onChange={(e) => setQuoteForm(prev => ({ ...prev, company: e.target.value }))}
                    placeholder="Company name"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="quoteMessage">Additional Notes</Label>
                <Textarea
                  id="quoteMessage"
                  value={quoteForm.message}
                  onChange={(e) => setQuoteForm(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Any special requirements or questions..."
                  rows={3}
                  className="mt-1"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowQuoteDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleQuoteSubmit} disabled={requestQuote.isPending}>
                {requestQuote.isPending ? 'Sending...' : 'Send Quote Request'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>

      <Footer />
    </div>
  );
}
