import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getTrackingData } from "@/lib/tracking";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SignatureCanvas from "@/components/SignatureCanvas";
import ShippingSpeedComparison from "@/components/ShippingSpeedComparison";
import { TAX_RATES, SHIPPING_INFO } from "../../../shared/constants";
import { 
  ArrowLeft, 
  ArrowRight, 
  FileText, 
  PenTool, 
  CreditCard, 
  AlertTriangle, 
  Shield, 
  Calendar, 
  Package,
  Check,
  Loader2
} from "lucide-react";

const HEAR_ABOUT_OPTIONS = [
  "Google Search",
  "Social Media",
  "Friend/Colleague Referral",
  "Trade Show/Event",
  "Online Advertisement",
  "Other"
];

const RENTAL_TERMS_VERSION = '2026.01.01';

const RENTAL_TERMS = `
EQUIPMENT RENTAL AGREEMENT

This Equipment Rental Agreement ("Agreement") is entered into between Sports Radar Ltd ("Lessor") and the Customer identified below ("Lessee").

1. EQUIPMENT RENTAL
Lessor agrees to rent to Lessee the equipment described in this contract for the rental period specified. The equipment remains the property of Lessor at all times.

2. EQUIPMENT CONDITION DISCLAIMER
Rental equipment may exhibit minor cosmetic wear consistent with normal use, including but not limited to:
• Light surface scratches or scuff marks
• Minor paint chips or finish wear
• Small dents that do not affect functionality
• Normal wear on buttons, switches, or controls
• Fading or discoloration from normal use

Such cosmetic imperfections do not constitute damage and do not affect the equipment's performance or functionality. Equipment is thoroughly tested and certified to be in full working condition before each rental.

═══════════════════════════════════════════════════════════════════════════════
              SECTION REQUIRING INITIALS - DAMAGE INSPECTION
═══════════════════════════════════════════════════════════════════════════════

3. MANDATORY SAME-DAY DAMAGE INSPECTION AND REPORTING

*** LESSEE MUST INITIAL THIS SECTION ***

Upon receiving the rental equipment, Lessee MUST inspect the equipment ON THE SAME DAY OF DELIVERY. If Lessee discovers any damage not already documented by Lessor in this contract, Lessee is REQUIRED to:

(a) Upload photographs of ALL damage through the rental portal WITHIN 12 HOURS of delivery
(b) Provide a written description of each damage item observed
(c) Complete this process THE SAME DAY the equipment is received

*** CRITICAL WARNING ***
FAILURE TO REPORT: If Lessee fails to inspect, photograph, and report any damage within 12 HOURS of delivery, Lessee ACCEPTS the equipment in its current condition and will be held FULLY RESPONSIBLE for ALL damage found upon return.

═══════════════════════════════════════════════════════════════════════════════

4. RENTAL PERIOD
The rental period begins on the Start Date and ends on the End Date specified in this contract. Equipment must be returned by the end of the rental period.

5. CARE AND USE OF EQUIPMENT
• Lessee shall use the equipment only for its intended purpose
• Lessee shall not modify, alter, or tamper with the equipment
• Lessee shall keep the equipment in a safe and secure location
• Lessee is responsible for any damage, loss, or theft of the equipment during the rental period

6. RETURN OF EQUIPMENT
• Equipment must be returned in the same condition as received, normal wear excepted
• Lessee is responsible for shipping costs to return the equipment
• A prepaid return shipping label will be provided
• Equipment must be properly packaged for safe transport
• *** IMPORTANT: Equipment MUST be shipped on or before the End Date to avoid extended rental charges ***

═══════════════════════════════════════════════════════════════════════════════
              SECTION REQUIRING INITIALS - FINANCIAL OBLIGATIONS
═══════════════════════════════════════════════════════════════════════════════

7. FINANCIAL TERMS

*** LESSEE MUST INITIAL THIS SECTION ***

A. RENTAL FEES AND DEPOSIT
   • Rental fees are due at the time of contract signing
   • A security deposit is required and will be held until equipment is returned in good condition
   • Deposit will be refunded within 5 business days after satisfactory return inspection

B. LATE RETURN CHARGES
   • Equipment MUST be shipped on or before the End Date to avoid late charges
   • Equipment shipped after the End Date will incur late fees at the DAILY RATE for each day past the End Date until shipped
   • After 3 days overdue, Lessor will charge the card on file for accumulated late fees without further notice
   • Late charges will continue to accrue daily until equipment is shipped

C. DAMAGE CHARGES
   • Lessee is responsible for any damage beyond normal wear and tear
   • Damage charges will be assessed based on repair or replacement costs
   • Damage charges will be deducted from the security deposit
   • If damage exceeds the deposit amount, the card on file will be charged for the difference

D. NON-RETURN / FAILURE TO RETURN EQUIPMENT
   • If equipment is not shipped within 14 days after the End Date, it will be considered NON-RETURNED
   • Non-returned equipment will result in:
     - Forfeiture of the ENTIRE security deposit
     - Charge to the card on file for the FULL REPLACEMENT VALUE of the equipment
     - Potential collection action and/or criminal theft charges
     - Reporting to credit bureaus if amounts remain unpaid
   
   CHARGING TIMELINE:
     - Day 1-3 after End Date: Daily late fees charged (daily rate per day)
     - Day 4-14 after End Date: Accumulated late fees charged automatically to card on file
     - Day 15+: Full replacement value charged to card on file, deposit forfeited

E. CREDIT CARD AUTHORIZATION
   By signing this agreement, Lessee authorizes Lessor to charge the credit card on file for:
   • Initial rental fees and security deposit at time of contract signing
   • Late return fees (daily rate per day overdue) - charged automatically after 3 days overdue
   • Damage repair or replacement charges as assessed upon return inspection
   • FULL EQUIPMENT REPLACEMENT VALUE if equipment is not shipped within 14 days after End Date
   • Any other charges incurred under this agreement
   
   Lessee acknowledges that all charges are automatic and no additional authorization will be requested.

═══════════════════════════════════════════════════════════════════════════════

8. INSURANCE
Lessee is responsible for insuring the equipment during the rental period. Lessor is not responsible for any loss or damage to Lessee's property.

9. LIABILITY
Lessor shall not be liable for any injuries, damages, or losses arising from the use of the equipment. Lessee assumes all risks associated with the use of the equipment.

10. INDEMNIFICATION
Lessee agrees to indemnify and hold harmless Lessor from any claims, damages, or expenses arising from Lessee's use of the equipment.

11. TERMINATION
Either party may terminate this agreement with written notice. Early termination by Lessee does not entitle Lessee to a refund of rental fees already paid.

12. GOVERNING LAW
This agreement shall be governed by the laws of the State of Florida.

13. SHIPPING DISCLAIMER
Lessor is not responsible for delays caused by shipping carriers. Lessee should allow adequate time for delivery and return shipping.

14. FORCE MAJEURE
Neither party shall be liable for delays or failures in performance resulting from circumstances beyond their reasonable control.

15. ASSIGNMENT
Lessee may not assign or transfer this agreement without prior written consent from Lessor.

16. MODIFICATIONS
This agreement may only be modified in writing signed by both parties.

17. SEVERABILITY
If any provision of this agreement is found to be unenforceable, the remaining provisions shall continue in full force and effect.

18. ENTIRE AGREEMENT
This agreement constitutes the entire understanding between the parties and supersedes all prior agreements.

19. ELECTRONIC SIGNATURE
The parties agree that this Agreement may be executed electronically and that electronic signatures shall have the same legal effect as original signatures.

By signing below, Lessee acknowledges having read, understood, and agreed to all terms and conditions of this Equipment Rental Agreement.
`;

// Declare Square types
declare global {
  interface Window {
    Square?: any;
  }
}

type CheckoutStep = 'info' | 'rental-contract' | 'rental-signature' | 'payment';

export default function Checkout() {
  const { 
    items, 
    totalPrice, 
    clearCart,
    rentalItems,
    clearRentalItems,
    totalRentalSubtotal,
    totalRentalDeposit,
    totalRentalGrandTotal,
    hasRentals,
    hasPurchases,
    combinedItemCount
  } = useCart();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [squareLoaded, setSquareLoaded] = useState(false);
  const [paymentCard, setPaymentCard] = useState<any>(null);
  const cardContainerRef = useRef<HTMLDivElement>(null);

  // Checkout step management
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('info');

  // Customer info
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [country, setCountry] = useState("United States");
  const [phone, setPhone] = useState("");
  const [hearAbout, setHearAbout] = useState("");
  const [hearAboutOther, setHearAboutOther] = useState("");
  const [emailMarketing, setEmailMarketing] = useState(true);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [promoError, setPromoError] = useState("");
  const [taxId, setTaxId] = useState("");
  const [selectedShipping, setSelectedShipping] = useState<any>(null);
  const [purchaseInsurance, setPurchaseInsurance] = useState(false);

  // Rental contract state
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [damageInspectionInitials, setDamageInspectionInitials] = useState('');
  const [financialObligationsInitials, setFinancialObligationsInitials] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [signatureType, setSignatureType] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState('');

  const { data: squareConfig } = trpc.square.getConfig.useQuery();
  const processPaymentMutation = trpc.orders.processPayment.useMutation();
  const createRentalOrder = trpc.rental.createOrder.useMutation();
  const utils = trpc.useUtils();

  const handleApplyPromo = async () => {
    if (!promoCode) {
      setPromoError("Please enter a promo code");
      return;
    }
    if (!email && promoCode.toUpperCase().startsWith('REVIEW')) {
      setPromoError("Please enter your email address first");
      return;
    }
    try {
      const result = await utils.promoCodes.validate.fetch({
        code: promoCode,
        orderAmount: totalPrice,
        customerEmail: email || undefined
      });
      if (result.valid && result.promoCode) {
        setAppliedPromo(result.promoCode);
        setPromoError("");
        toast.success(`Promo code applied! You saved $${result.promoCode.discountAmount.toFixed(2)}`);
      } else {
        setPromoError(result.error || "Invalid promo code");
      }
    } catch (error: any) {
      setPromoError(error.message || "Failed to validate promo code");
    }
  };

  // Fetch shipping rates when address is complete
  const canFetchRates = zipCode && city && state && country && hasPurchases;
  const { data: shippingRates, isLoading: ratesLoading } = trpc.shipping.getRates.useQuery(
    {
      destinationZip: zipCode,
      destinationCountry: country === "United States" ? "US" : country,
      destinationState: state,
      destinationCity: city,
      customerPhone: phone,
      customerEmail: email,
      cartItems: items.map(item => ({ productId: item.productId, quantity: item.quantity })),
      orderTotal: totalPrice,
    },
    {
      enabled: !!canFetchRates && items.length > 0,
      refetchOnWindowFocus: false,
    }
  );

  const isUSA = country === "United States";
  // Check if all items have freeShipping flag set (for domestic orders only)
  const hasAllFreeShippingItems = items.every(item => item.freeShipping === true);
  // Show free shipping option only for domestic orders with all free shipping items
  const showFreeShipping = isUSA && hasAllFreeShippingItems;
  
  const shippingCost: number = selectedShipping 
    ? selectedShipping.cost 
    : (showFreeShipping ? 0 : 0);
  
  const insuranceCost = purchaseInsurance && selectedShipping ? selectedShipping.insuranceCost : 0;
  const taxRate = isUSA && state ? (TAX_RATES[state as keyof typeof TAX_RATES] || 0) : 0;
  const taxAmount = totalPrice * taxRate;
  
  let promoDiscount = 0;
  if (appliedPromo) {
    if (appliedPromo.discountType === 'percentage') {
      promoDiscount = totalPrice * (appliedPromo.discountValue / 100);
      if (appliedPromo.maxDiscount) {
        promoDiscount = Math.min(promoDiscount, appliedPromo.maxDiscount);
      }
    } else {
      promoDiscount = appliedPromo.discountValue;
    }
  }
  
  // Calculate totals
  const purchaseTotal = totalPrice + shippingCost + insuranceCost + taxAmount - promoDiscount;
  const grandTotal = purchaseTotal + totalRentalGrandTotal;

  useEffect(() => {
    if (combinedItemCount === 0) {
      setLocation("/cart");
    }
  }, [combinedItemCount, setLocation]);

  // Load Square Web Payments SDK
  useEffect(() => {
    if (!squareConfig?.applicationId) return;

    const script = document.createElement("script");
    script.src = "https://web.squarecdn.com/v1/square.js";
    script.async = true;
    script.onload = () => {
      setSquareLoaded(true);
    };
    script.onerror = () => {
      toast.error("Failed to load payment system. Please refresh the page.");
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [squareConfig?.applicationId]);

  // Initialize Square payment form
  useEffect(() => {
    if (!squareLoaded || !squareConfig?.applicationId || !window.Square || paymentCard) return;
    if (currentStep !== 'payment') return;

    const initializeSquare = async () => {
      try {
        const payments = window.Square.payments(squareConfig.applicationId);
        const card = await payments.card();
        await card.attach(cardContainerRef.current);
        setPaymentCard(card);
      } catch (error) {
        console.error("Square initialization error:", error);
        toast.error("Failed to initialize payment form. Please refresh the page.");
      }
    };

    initializeSquare();
  }, [squareLoaded, squareConfig?.applicationId, paymentCard, currentStep]);

  // Handle step navigation
  const handleContinueToContract = () => {
    if (!email || !firstName || !lastName || !address || !city || !zipCode || !phone || !country) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (isUSA && !state) {
      toast.error("Please select a state");
      return;
    }
    if (!hearAbout) {
      toast.error("Please tell us how you heard about us");
      return;
    }
    if (hearAbout === "Other" && !hearAboutOther) {
      toast.error("Please specify how you heard about us");
      return;
    }
    if (hasPurchases && !selectedShipping) {
      toast.error("Please select a shipping method");
      return;
    }

    if (hasRentals) {
      setCurrentStep('rental-contract');
    } else {
      setCurrentStep('payment');
    }
  };

  const handleAcceptTerms = () => {
    if (!termsAccepted) {
      toast.error('Please accept the terms and conditions');
      return;
    }
    if (!damageInspectionInitials || damageInspectionInitials.length < 2) {
      toast.error('Please initial the Damage Inspection section');
      return;
    }
    if (!financialObligationsInitials || financialObligationsInitials.length < 2) {
      toast.error('Please initial the Financial Obligations section');
      return;
    }
    setCurrentStep('rental-signature');
  };

  const handleSignatureComplete = () => {
    const finalSignature = signatureType === 'draw' ? signatureData : typedSignature;
    if (!finalSignature) {
      toast.error('Please provide your signature');
      return;
    }
    setCurrentStep('payment');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!paymentCard) {
      toast.error("Payment system is still loading. Please wait a moment.");
      return;
    }

    setIsProcessing(true);

    try {
      // Tokenize payment card
      const result = await paymentCard.tokenize();
      
      if (result.status === "OK") {
        const paymentToken = result.token;

        // Process purchase items if any
        if (hasPurchases) {
          await processPaymentMutation.mutateAsync({
            paymentToken,
            customerEmail: email,
            customerName: `${firstName} ${lastName}`,
            customerPhone: phone,
            shippingAddress: `${address}, ${city}, ${state ? state + ' ' : ''}${zipCode}, ${country}`,
            items: items.map(item => ({
              productId: item.productId,
              productName: item.name,
              productPrice: item.price,
              quantity: item.quantity
            })),
            subtotal: totalPrice,
            shipping: shippingCost,
            tax: taxAmount,
            promoCode: appliedPromo?.code,
            promoDiscount: promoDiscount,
            total: purchaseTotal,
            hearAboutUs: hearAbout === "Other" ? hearAboutOther : hearAbout,
            emailMarketingOptIn: emailMarketing,
            shippingCarrier: selectedShipping?.carrier,
            shippingService: selectedShipping?.serviceName,
            shippingGuaranteed: selectedShipping?.isGuaranteed,
            estimatedDeliveryDays: selectedShipping?.estimatedDays,
            signatureRequired: true,
            insurancePurchased: purchaseInsurance,
            insuranceAmount: purchaseInsurance ? totalPrice : 0,
            insuranceCost: insuranceCost,
            taxId: country !== "United States" ? taxId : undefined,
            ...getTrackingData()
          });
        }

        // Process rental items if any
        if (hasRentals) {
          const finalSignature = signatureType === 'draw' ? signatureData : typedSignature;
          
          // Create rental orders for each rental item
          for (const rental of rentalItems) {
            await createRentalOrder.mutateAsync({
              rentalProductId: rental.rentalProductId,
              startDate: rental.startDate,
              endDate: rental.endDate,
              rentalType: rental.rentalType,
              totalAmount: (rental.subtotal + rental.accessories.reduce((sum, a) => sum + a.subtotal, 0) + rental.deposit).toString(),
              depositAmount: rental.deposit.toString(),
              termsAccepted: true,
              termsVersion: RENTAL_TERMS_VERSION,
              damageInspectionInitials,
              financialObligationsInitials,
              signature: finalSignature || '',
              signatureType,
              paymentIntentId: paymentToken,
              cardLast4: result.details?.card?.last4 || '****',
              cardBrand: result.details?.card?.brand || 'Card',
              selectedAccessories: rental.accessories.map(a => ({
                accessoryProductId: a.accessoryProductId,
                accessoryName: a.accessoryName,
                subtotal: a.subtotal.toString(),
              })),
            });
          }
        }

        toast.success("Order placed successfully!");
        clearCart();
        clearRentalItems();
        
        if (hasRentals && !hasPurchases) {
          setLocation(`/rental-confirmation/success`);
        } else {
          setLocation(`/order-confirmation?success=true`);
        }
      } else {
        const errorMessages = result.errors?.map((error: any) => error.message).join(", ");
        toast.error(`Payment failed: ${errorMessages || "Unknown error"}`);
      }
    } catch (error: any) {
      console.error("Payment processing failed:", error);
      toast.error(error.message || "Payment processing failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (combinedItemCount === 0) {
    return null;
  }

  // Determine step progress
  const getStepNumber = () => {
    if (currentStep === 'info') return 1;
    if (currentStep === 'rental-contract' || currentStep === 'rental-signature') return 2;
    return hasRentals ? 3 : 2;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      <main className="flex-1 container py-4 sm:py-6 md:py-8">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-4 sm:mb-6 md:mb-8">Checkout</h1>

        {/* Progress Steps */}
        {hasRentals && (
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                getStepNumber() > 1 ? 'bg-primary text-primary-foreground' : 'bg-primary text-primary-foreground'
              }`}>
                {getStepNumber() > 1 ? <Check className="h-4 w-4" /> : '1'}
              </div>
              <span className="text-sm font-medium">Information</span>
            </div>
            <div className={`w-16 h-0.5 mx-2 ${getStepNumber() > 1 ? 'bg-primary' : 'bg-muted'}`} />
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                getStepNumber() > 2 ? 'bg-primary text-primary-foreground' : 
                getStepNumber() === 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>
                {getStepNumber() > 2 ? <Check className="h-4 w-4" /> : '2'}
              </div>
              <span className={`text-sm ${getStepNumber() >= 2 ? 'font-medium' : 'text-muted-foreground'}`}>Rental Contract</span>
            </div>
            <div className={`w-16 h-0.5 mx-2 ${getStepNumber() > 2 ? 'bg-primary' : 'bg-muted'}`} />
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                getStepNumber() === 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>
                3
              </div>
              <span className={`text-sm ${getStepNumber() === 3 ? 'font-medium' : 'text-muted-foreground'}`}>Payment</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          <div className="lg:col-span-2 order-2 lg:order-1">
            {/* Step 1: Customer Information */}
            {currentStep === 'info' && (
              <form onSubmit={(e) => { e.preventDefault(); handleContinueToContract(); }} className="space-y-6">
                <Card>
                  <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="text-base sm:text-lg">Contact Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0 sm:pt-0">
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="firstName">First Name *</Label>
                        <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Last Name *</Label>
                        <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone *</Label>
                      <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="text-base sm:text-lg">Shipping Address</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0 sm:pt-0">
                    <div>
                      <Label htmlFor="address">Street Address *</Label>
                      <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required />
                    </div>
                    <div>
                      <Label htmlFor="country">Country *</Label>
                      <Select value={country} onValueChange={setCountry} required>
                        <SelectTrigger id="country">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="United States">United States</SelectItem>
                          <SelectItem value="Canada">Canada</SelectItem>
                          <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                          <SelectItem value="Australia">Australia</SelectItem>
                          <SelectItem value="Germany">Germany</SelectItem>
                          <SelectItem value="France">France</SelectItem>
                          <SelectItem value="Japan">Japan</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">City *</Label>
                        <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} required />
                      </div>
                      {isUSA ? (
                        <div>
                          <Label htmlFor="state">State *</Label>
                          <Select value={state} onValueChange={setState} required>
                            <SelectTrigger id="state">
                              <SelectValue placeholder="Select state" />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.keys(TAX_RATES).map(st => (
                                <SelectItem key={st} value={st}>{st}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ) : (
                        <div>
                          <Label htmlFor="state">State/Province *</Label>
                          <Input id="state" value={state} onChange={(e) => setState(e.target.value)} placeholder="State or Province" required />
                        </div>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="zipCode">{isUSA ? "ZIP Code" : "Postal Code"} *</Label>
                      <Input id="zipCode" value={zipCode} onChange={(e) => setZipCode(e.target.value)} required />
                    </div>
                    {!isUSA && (
                      <div>
                        <Label htmlFor="taxId">Tax ID / VAT Number (Optional)</Label>
                        <Input 
                          id="taxId" 
                          value={taxId} 
                          onChange={(e) => setTaxId(e.target.value)} 
                          placeholder="For customs purposes only"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Shipping Options - Only for purchase items */}
                {hasPurchases && (
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-base sm:text-lg">Shipping Method</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                      {!canFetchRates ? (
                        <p className="text-sm text-muted-foreground">Enter shipping address to see available options</p>
                      ) : ratesLoading ? (
                        <p className="text-sm text-muted-foreground">Loading shipping options...</p>
                      ) : shippingRates && shippingRates.length > 0 ? (
                        <div className="space-y-4">
                          {/* Shipping Speed Comparison Chart */}
                          <ShippingSpeedComparison
                            rates={shippingRates}
                            selectedRate={selectedShipping}
                            onSelectRate={setSelectedShipping}
                            handlingDays={shippingRates[0]?.handlingDays || 2}
                            showFreeShipping={showFreeShipping}
                          />
                          
                          {/* Shipping Information Notes */}
                          <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800 space-y-1">
                            <p className="flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              <span>Items may ship in one box or multiple boxes depending on order size.</span>
                            </p>
                            {shippingRates[0]?.hasBuildToOrder && (
                              <p className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>Build-to-order items require additional processing time.</span>
                              </p>
                            )}
                            <p className="text-blue-600">
                              <strong>Need it faster?</strong> Call {SHIPPING_INFO.expeditedContact?.phone || '(352) 503-6825'} or email {SHIPPING_INFO.expeditedContact?.email || 'sales@sportsradarltd.com'} for expedited processing.
                            </p>
                            <p className="text-muted-foreground italic">
                              Same-day processing cutoff: {SHIPPING_INFO.sameDayCutoff || '10:00 AM EST'}. Most 1-day orders process within 24 hours.
                            </p>
                          </div>
                          
                          {selectedShipping && (
                            <div className="border-t pt-3">
                              <div className="flex items-start space-x-2">
                                <Checkbox
                                  id="insurance"
                                  checked={purchaseInsurance}
                                  onCheckedChange={(checked) => setPurchaseInsurance(checked as boolean)}
                                />
                                <div className="flex-1">
                                  <Label htmlFor="insurance" className="text-sm font-medium cursor-pointer">
                                    Purchase Shipping Insurance (${selectedShipping.insuranceCost?.toFixed(2) || '0.00'})
                                  </Label>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-red-600">No shipping options available for this address</p>
                      )}
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="text-base sm:text-lg">Additional Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0 sm:pt-0">
                    <div>
                      <Label htmlFor="hearAbout">How did you hear about us? *</Label>
                      <Select value={hearAbout} onValueChange={setHearAbout} required>
                        <SelectTrigger id="hearAbout">
                          <SelectValue placeholder="Select an option" />
                        </SelectTrigger>
                        <SelectContent>
                          {HEAR_ABOUT_OPTIONS.map(option => (
                            <SelectItem key={option} value={option}>{option}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {hearAbout === "Other" && (
                      <div>
                        <Label htmlFor="hearAboutOther">Please specify</Label>
                        <Input id="hearAboutOther" value={hearAboutOther} onChange={(e) => setHearAboutOther(e.target.value)} required />
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <Checkbox id="emailMarketing" checked={emailMarketing} onCheckedChange={(checked) => setEmailMarketing(checked as boolean)} />
                      <Label htmlFor="emailMarketing" className="text-sm font-normal">
                        I would like to receive promotional emails and updates
                      </Label>
                    </div>
                  </CardContent>
                </Card>

                <Button type="submit" size="lg" className="w-full">
                  {hasRentals ? 'Continue to Rental Contract' : 'Continue to Payment'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            )}

            {/* Step 2a: Rental Contract Terms */}
            {currentStep === 'rental-contract' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Rental Agreement
                  </CardTitle>
                  <CardDescription>
                    Please read and accept the rental terms for your rental items
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Rental Items Summary */}
                  <div className="mb-6 p-4 bg-muted rounded-lg">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Items Covered by This Contract
                    </h4>
                    {rentalItems.map((rental) => (
                      <div key={rental.id} className="flex items-center gap-3 mb-2">
                        {rental.image && (
                          <img src={rental.image} alt={rental.name} className="w-10 h-10 object-contain bg-white rounded border" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-sm">{rental.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(rental.startDate).toLocaleDateString()} - {new Date(rental.endDate).toLocaleDateString()} ({rental.rentalDays} days)
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Terms Display */}
                  <div className="bg-muted p-4 rounded-lg max-h-96 overflow-y-auto mb-6 font-mono text-sm whitespace-pre-wrap">
                    {RENTAL_TERMS}
                  </div>

                  {/* Damage Inspection Initials */}
                  <div className="mb-6 p-4 border-2 border-amber-500 rounded-lg bg-amber-50 dark:bg-amber-900/20">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-semibold text-amber-800 dark:text-amber-200 mb-2">
                          Damage Inspection Section - Initials Required
                        </p>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mb-3">
                          By initialing below, you acknowledge that you must inspect and report any damage within 12 hours of delivery.
                        </p>
                        <div className="flex items-center gap-2">
                          <Label htmlFor="damageInitials" className="text-sm font-medium">Your Initials:</Label>
                          <Input
                            id="damageInitials"
                            value={damageInspectionInitials}
                            onChange={(e) => setDamageInspectionInitials(e.target.value.toUpperCase())}
                            placeholder="XX"
                            className="w-20 text-center font-bold uppercase"
                            maxLength={3}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Financial Obligations Initials */}
                  <div className="mb-6 p-4 border-2 border-red-500 rounded-lg bg-red-50 dark:bg-red-900/20">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-red-600 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-semibold text-red-800 dark:text-red-200 mb-2">
                          Financial Obligations Section - Initials Required
                        </p>
                        <ul className="text-sm text-red-700 dark:text-red-300 mb-3 space-y-1">
                          <li>• Rental fees and security deposit of ${totalRentalDeposit.toFixed(2)}</li>
                          <li>• Late return charges - charged automatically after 3 days overdue</li>
                          <li>• Damage charges up to the full replacement value</li>
                          <li>• Non-return charges: deposit forfeiture + full replacement cost if not shipped within 14 days</li>
                          <li>• Authorization to charge your card automatically for all applicable fees</li>
                        </ul>
                        <div className="flex items-center gap-2">
                          <Label htmlFor="financialInitials" className="text-sm font-medium">Your Initials:</Label>
                          <Input
                            id="financialInitials"
                            value={financialObligationsInitials}
                            onChange={(e) => setFinancialObligationsInitials(e.target.value.toUpperCase())}
                            placeholder="XX"
                            className="w-20 text-center font-bold uppercase"
                            maxLength={3}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Terms Acceptance */}
                  <div className="flex items-start gap-3 mb-6">
                    <Checkbox
                      id="termsAccepted"
                      checked={termsAccepted}
                      onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                    />
                    <div>
                      <Label htmlFor="termsAccepted" className="font-semibold cursor-pointer">
                        I have read and agree to the Equipment Rental Agreement
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        By checking this box, you acknowledge that you have read, understood, and agree to all terms and conditions.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setCurrentStep('info')}>
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button size="lg" onClick={handleAcceptTerms} className="flex-1">
                      Continue to Signature
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 2b: Rental Signature */}
            {currentStep === 'rental-signature' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PenTool className="h-5 w-5" />
                    Electronic Signature
                  </CardTitle>
                  <CardDescription>
                    Sign the rental agreement electronically
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <div className="flex gap-4 mb-4">
                      <Button
                        variant={signatureType === 'draw' ? 'default' : 'outline'}
                        onClick={() => setSignatureType('draw')}
                      >
                        Draw Signature
                      </Button>
                      <Button
                        variant={signatureType === 'type' ? 'default' : 'outline'}
                        onClick={() => setSignatureType('type')}
                      >
                        Type Signature
                      </Button>
                    </div>

                    {signatureType === 'draw' ? (
                      <SignatureCanvas
                        onSignatureChange={setSignatureData}
                        width={500}
                        height={200}
                      />
                    ) : (
                      <div>
                        <Label htmlFor="typedSig">Type your full legal name</Label>
                        <Input
                          id="typedSig"
                          value={typedSignature}
                          onChange={(e) => setTypedSignature(e.target.value)}
                          placeholder="Your Full Name"
                          className="mt-2 text-2xl font-signature h-16"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setCurrentStep('rental-contract')}>
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button size="lg" onClick={handleSignatureComplete} className="flex-1">
                      Continue to Payment
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Payment */}
            {currentStep === 'payment' && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <Card>
                  <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <CreditCard className="h-5 w-5" />
                      Payment Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                    <div 
                      ref={cardContainerRef} 
                      id="card-container"
                      className="min-h-[80px] sm:min-h-[100px] p-3 sm:p-4 border rounded-md bg-white"
                    />
                    {!squareLoaded && (
                      <p className="text-sm text-muted-foreground mt-2">Loading payment form...</p>
                    )}
                    
                    {/* Prepaid card warning for rentals */}
                    {hasRentals && (
                      <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-amber-800 dark:text-amber-200">
                            <strong>Note:</strong> Prepaid cards are not accepted for rental orders. 
                            This card will be saved for future charges including late fees and damage charges.
                          </p>
                        </div>
                      </div>
                    )}
                    
                    <p className="text-xs text-muted-foreground mt-4">
                      Your payment information is securely processed by Square. We never store your card details.
                    </p>
                  </CardContent>
                </Card>

                <div className="flex gap-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setCurrentStep(hasRentals ? 'rental-signature' : 'info')}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    size="lg" 
                    className="flex-1" 
                    disabled={isProcessing || !squareLoaded}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      `Pay $${grandTotal.toFixed(2)}`
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="order-1 lg:order-2">
            <Card className="sticky top-20">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-base sm:text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0 sm:pt-0">
                {/* Rental Items */}
                {hasRentals && (
                  <>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Rental Items</span>
                    </div>
                    {rentalItems.map((rental) => (
                      <div key={rental.id} className="flex justify-between text-xs sm:text-sm">
                        <div className="flex-1">
                          <span className="line-clamp-1">{rental.name}</span>
                          <span className="text-muted-foreground block text-xs">
                            {rental.rentalDays} days
                          </span>
                        </div>
                        <span>${(rental.subtotal + rental.accessories.reduce((sum, a) => sum + a.subtotal, 0)).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span>Security Deposits</span>
                      <span>${totalRentalDeposit.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium border-t pt-2">
                      <span>Rental Total</span>
                      <span>${totalRentalGrandTotal.toFixed(2)}</span>
                    </div>
                  </>
                )}

                {/* Purchase Items */}
                {hasPurchases && (
                  <>
                    {hasRentals && <Separator className="my-3" />}
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Purchase Items</span>
                    </div>
                    {items.map(item => (
                      <div key={item.productId} className="flex justify-between text-xs sm:text-sm">
                        <span>{item.name} × {item.quantity}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="border-t pt-2 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal</span>
                        <span>${totalPrice.toFixed(2)}</span>
                      </div>
                      {selectedShipping && (
                        <div className="flex justify-between text-sm">
                          <span>Shipping</span>
                          <span>${shippingCost.toFixed(2)}</span>
                        </div>
                      )}
                      {purchaseInsurance && selectedShipping && (
                        <div className="flex justify-between text-sm">
                          <span>Insurance</span>
                          <span>${insuranceCost.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span>Tax ({(taxRate * 100).toFixed(1)}%)</span>
                        <span>${taxAmount.toFixed(2)}</span>
                      </div>
                      {appliedPromo && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Discount ({appliedPromo.code})</span>
                          <span>-${promoDiscount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-medium border-t pt-2">
                        <span>Purchase Total</span>
                        <span>${purchaseTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </>
                )}

                {/* Promo Code - Only for purchases */}
                {hasPurchases && currentStep === 'info' && (
                  <div className="border-t pt-3 space-y-2">
                    {!appliedPromo ? (
                      <div className="space-y-2">
                        <Label htmlFor="promoCode" className="text-sm">Promo Code</Label>
                        <div className="flex gap-2">
                          <Input
                            id="promoCode"
                            value={promoCode}
                            onChange={(e) => {
                              setPromoCode(e.target.value.toUpperCase());
                              setPromoError("");
                            }}
                            placeholder="Enter code"
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleApplyPromo}
                          >
                            Apply
                          </Button>
                        </div>
                        {promoError && <p className="text-xs text-red-600">{promoError}</p>}
                      </div>
                    ) : (
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-green-600">Promo: {appliedPromo.code}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setAppliedPromo(null);
                            setPromoCode("");
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Grand Total */}
                <div className="border-t pt-3">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${grandTotal.toFixed(2)}</span>
                  </div>
                  {hasRentals && (
                    <p className="text-xs text-muted-foreground mt-1">
                      * Rental deposits are refundable upon equipment return
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
