import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SignatureCanvas from '@/components/SignatureCanvas';
import RentalPaymentForm from '@/components/RentalPaymentForm';
import ShippingSpeedComparison from '@/components/ShippingSpeedComparison';
import { SHIPPING_INFO } from '../../../shared/constants';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  FileText, 
  CreditCard, 
  PenTool,
  Calendar,
  Package,
  Shield,
  AlertTriangle,
  Loader2,
  Truck
} from 'lucide-react';

const RENTAL_TERMS_VERSION = '2026.01.01';

// Note: These terms match the server-side contract PDF. Company info is from shared/constants.ts
// If you move locations, update COMPANY_INFO.jurisdiction in shared/constants.ts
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

Such cosmetic imperfections do not constitute damage and do not affect the equipment's performance or functionality. Equipment is thoroughly tested and certified to be in full working condition before each rental. Any significant pre-existing damage will be documented with photographs by Lessor and noted in this contract prior to shipment.

═══════════════════════════════════════════════════════════════════════════════
              SECTION REQUIRING INITIALS - DAMAGE INSPECTION
═══════════════════════════════════════════════════════════════════════════════

3. MANDATORY SAME-DAY DAMAGE INSPECTION AND REPORTING

*** LESSEE MUST INITIAL THIS SECTION ***

Upon receiving the rental equipment, Lessee MUST inspect the equipment ON THE SAME DAY OF DELIVERY. If Lessee discovers any damage not already documented by Lessor in this contract, Lessee is REQUIRED to:

(a) Upload photographs of ALL damage through the rental portal WITHIN 12 HOURS of delivery
(b) Provide a written description of each damage item observed
(c) Complete this process THE SAME DAY the equipment is received

The system will automatically record the date and timestamp of all uploaded photographs.

AUTO-VERIFICATION: If photographs are uploaded within 12 hours of the confirmed delivery timestamp, the equipment will be automatically marked as "Received with Pre-Existing Damage" and Lessee will NOT be held responsible for those specific documented damages.

*** CRITICAL WARNING ***
FAILURE TO REPORT: If Lessee fails to inspect, photograph, and report any damage within 12 HOURS of delivery, Lessee ACCEPTS the equipment in its current condition and will be held FULLY RESPONSIBLE for ALL damage found upon return, regardless of when such damage may have actually occurred.

RETURN INSPECTION: Upon return, Lessor will inspect the equipment and compare its condition against:
(a) Lessor's pre-shipment photographs and documentation
(b) Lessee's photographs uploaded upon receipt (if any)

Lessee remains responsible for any NEW damage discovered upon return that differs from or exceeds the damage documented in either party's photographs.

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

═══════════════════════════════════════════════════════════════════════════════
              SECTION REQUIRING INITIALS - FINANCIAL OBLIGATIONS
═══════════════════════════════════════════════════════════════════════════════

7. FINANCIAL OBLIGATIONS AND CHARGES

*** LESSEE MUST INITIAL THIS SECTION ***

By initialing below, Lessee acknowledges and agrees to the following financial terms:

A. RENTAL FEES AND DEPOSIT
   • Lessee agrees to pay the rental fees as specified in this contract
   • A security deposit is required and will be held until equipment is returned in acceptable condition
   • Deposit will be refunded within 5 business days after equipment passes return inspection

B. LATE RETURN CHARGES
   • Equipment returned after the End Date will incur late fees at the DAILY RATE for each day overdue
   • After 3 days overdue, Lessor may charge the card on file for accumulated late fees without further notice
   • Extended late returns (beyond 7 days) may incur additional administrative fees

C. DAMAGE CHARGES
   • Lessee is liable for any damage to the equipment beyond normal wear
   • Damage charges will be assessed based on repair or replacement costs
   • Damage charges will be deducted from the security deposit
   • If damage exceeds the deposit amount, Lessee agrees to pay the additional costs immediately
   • Maximum liability is limited to the full replacement value of the equipment

D. NON-RETURN / FAILURE TO RETURN EQUIPMENT
   • If equipment is not returned within 14 days after the End Date, it will be considered NON-RETURNED
   • Non-returned equipment will result in:
     - Forfeiture of the ENTIRE security deposit
     - Charge to the card on file for the FULL REPLACEMENT VALUE of the equipment
     - Potential collection action and/or criminal theft charges
     - Reporting to credit bureaus if amounts remain unpaid

E. CREDIT CARD AUTHORIZATION
   By signing this agreement, Lessee authorizes Lessor to charge the credit card on file for:
   • Initial rental fees and security deposit
   • Late return fees (daily rate per day overdue)
   • Damage repair or replacement charges
   • Full equipment replacement value if not returned
   • Any other charges incurred under this agreement

═══════════════════════════════════════════════════════════════════════════════

8. LIMITATION OF LIABILITY
Lessor shall not be liable for any indirect, incidental, special, or consequential damages arising from the use of the equipment, including but not limited to loss of profits, business interruption, or loss of data. Lessor's total liability under this Agreement shall not exceed the rental fees actually paid by Lessee. Lessee acknowledges that the equipment is provided "as-is" for the rental period and Lessor makes no warranties, express or implied, regarding the equipment's fitness for any particular purpose beyond its standard intended use.

9. INDEMNIFICATION
Lessee agrees to indemnify, defend, and hold harmless Lessor, its officers, directors, employees, agents, and affiliates from and against any and all claims, damages, losses, costs, and expenses (including reasonable attorneys' fees) arising out of or related to: (a) Lessee's use of the equipment; (b) any breach of this Agreement by Lessee; (c) any injury to persons or damage to property caused by the equipment while in Lessee's possession; or (d) any violation of applicable laws by Lessee in connection with the equipment.

10. INSURANCE
Lessee acknowledges that the equipment is not covered by Lessor's insurance while in Lessee's possession. Lessee is solely responsible for obtaining adequate insurance coverage for the equipment against loss, theft, damage, and liability during the rental period. Upon request, Lessee shall provide proof of such insurance to Lessor. Failure to maintain adequate insurance does not relieve Lessee of liability for loss or damage to the equipment.

11. PROHIBITED USES
Lessee shall NOT use the equipment for any of the following purposes:
• Any illegal activity or in violation of any federal, state, or local laws
• Unauthorized speed enforcement or traffic monitoring without proper legal authority
• Any use that could result in harm to persons or property
• Commercial subletting or re-rental to third parties
• Any use outside the United States without prior written consent from Lessor
• Tampering with, reverse engineering, or attempting to modify the equipment's software or hardware
• Any use in hazardous environments not specified in the equipment's operating manual
Violation of these prohibited uses shall constitute a material breach of this Agreement and may result in immediate termination, forfeiture of deposit, and additional legal action.

12. COMPLIANCE WITH LAWS
Lessee shall comply with all applicable federal, state, and local laws, regulations, and ordinances in connection with the use of the equipment. Lessee is solely responsible for obtaining any permits, licenses, or authorizations required for the intended use of the equipment. Lessor makes no representations regarding the legality of any particular use of the equipment in Lessee's jurisdiction.

13. INSPECTION RIGHTS
Lessor reserves the right to inspect the equipment at any reasonable time during the rental period upon reasonable notice to Lessee. Lessee shall make the equipment available for inspection upon request. If inspection reveals misuse, damage, or violation of this Agreement, Lessor may immediately terminate this Agreement and recover the equipment.

14. SHIPPING DISCLAIMER
Lessor is not responsible for delays caused by shipping carriers, weather conditions, natural disasters, or other circumstances beyond Lessor's control. Estimated delivery dates are not guaranteed. Lessee should plan accordingly and allow buffer time for shipping. Risk of loss transfers to Lessee upon delivery to the carrier for shipment to Lessee, and transfers back to Lessor upon delivery to the carrier for return shipment.

15. FORCE MAJEURE
Neither party shall be liable for any failure or delay in performing their obligations under this Agreement due to circumstances beyond their reasonable control, including but not limited to acts of God, natural disasters, war, terrorism, riots, embargoes, acts of civil or military authorities, fire, floods, accidents, strikes, or shortages of transportation, facilities, fuel, energy, labor, or materials.

16. ASSIGNMENT
Lessee may not assign, transfer, or sublease this Agreement or the equipment, in whole or in part, without the prior written consent of Lessor. Any attempted assignment without such consent shall be void and constitute a material breach of this Agreement.

17. SEVERABILITY
If any provision of this Agreement is held to be invalid, illegal, or unenforceable by a court of competent jurisdiction, such provision shall be modified to the minimum extent necessary to make it valid and enforceable, or if modification is not possible, shall be severed from this Agreement. The remaining provisions shall continue in full force and effect.

18. WAIVER
The failure of either party to enforce any provision of this Agreement shall not constitute a waiver of that party's right to enforce that provision or any other provision in the future. Any waiver must be in writing and signed by the waiving party to be effective.

19. NOTICES
All notices required or permitted under this Agreement shall be in writing and shall be deemed delivered when: (a) delivered personally; (b) sent by confirmed email; (c) sent by certified or registered mail, return receipt requested; or (d) sent by overnight courier with tracking confirmation. Notices shall be sent to the addresses specified in this contract or to such other address as either party may designate in writing.

20. GOVERNING LAW AND JURISDICTION
This Agreement shall be governed by and construed in accordance with the laws of the State of Florida, United States of America, without regard to its conflict of laws principles. Any disputes arising under or in connection with this Agreement shall be subject to the exclusive jurisdiction of the state and federal courts located in Citrus County, Florida. The parties hereby consent to the personal jurisdiction of such courts and waive any objection to venue therein.

21. ENTIRE AGREEMENT
This Agreement constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior and contemporaneous agreements, representations, and understandings, whether written or oral. This Agreement may not be modified or amended except by a written instrument signed by both parties.

22. ELECTRONIC SIGNATURE
The parties agree that this Agreement may be executed electronically and that electronic signatures shall have the same legal effect as original signatures. Lessee acknowledges that by providing an electronic signature below, Lessee is entering into a legally binding agreement.

By signing below, Lessee acknowledges having read, understood, and agreed to all terms and conditions of this Equipment Rental Agreement. Lessee confirms that they have the legal authority to enter into this Agreement and to bind any organization on whose behalf they are signing.
`;

interface RentalCheckoutState {
  step: number;
  // Step 1: Rental Details
  rentalType: 'daily' | 'weekly';
  startDate: string;
  rentalDays: number;
  // Delivery date and transit time
  requestedDeliveryDate: string;
  estimatedTransitDays: number | null;
  transitTimeLoading: boolean;
  // Step 2: Customer Info
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  companyName: string;
  // Shipping Address
  shippingAddress1: string;
  shippingAddress2: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;
  shippingCountry: string;
  // Step 3: Terms & Initials
  termsAccepted: boolean;
  damageInspectionInitials: string; // Initials for 12-hour damage inspection section
  financialObligationsInitials: string; // Initials for financial obligations section
  // Step 4: Signature
  signature: { type: 'drawn' | 'typed'; data: string } | null;
  // Selected shipping option
  selectedShipping: any | null;
  // Step 5: Payment
  stripeCustomerId: string;
  stripePaymentMethodId: string;
  cardLast4: string;
  cardBrand: string;
  paymentSaved: boolean;
}

export default function RentalCheckout() {
  const { productId } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  
  const [state, setState] = useState<RentalCheckoutState>({
    step: 1,
    rentalType: 'daily',
    startDate: '',
    rentalDays: 1,
    requestedDeliveryDate: '',
    estimatedTransitDays: null,
    transitTimeLoading: false,
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: '',
    companyName: '',
    shippingAddress1: '',
    shippingAddress2: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    shippingCountry: 'USA',
    termsAccepted: false,
    damageInspectionInitials: '',
    financialObligationsInitials: '',
    signature: null,
    selectedShipping: null,
    stripeCustomerId: '',
    stripePaymentMethodId: '',
    cardLast4: '',
    cardBrand: '',
    paymentSaved: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Fetch product and rental product data
  const { data: product, isLoading: productLoading } = trpc.products.getByProductId.useQuery({
    productId: productId || '',
  });

  const { data: rentalProducts } = trpc.rental.getProducts.useQuery();
  
  const rentalProduct = rentalProducts?.find(rp => rp.productId === product?.id);

  // Fetch transit time when zip code changes
  const { data: transitTimes, refetch: refetchTransitTimes } = trpc.rental.getTransitTime.useQuery(
    { destinationZip: state.shippingZip },
    { 
      enabled: state.shippingZip.length >= 5,
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  // Fetch shipping rates when address is complete
  const canFetchShippingRates = state.shippingZip.length >= 5 && state.shippingCity && state.shippingState && product;
  const { data: shippingRates, isLoading: shippingRatesLoading } = trpc.shipping.getRates.useQuery(
    {
      destinationZip: state.shippingZip,
      destinationCountry: state.shippingCountry === 'USA' ? 'US' : state.shippingCountry,
      destinationState: state.shippingState,
      destinationCity: state.shippingCity,
      customerPhone: state.customerPhone,
      customerEmail: state.customerEmail,
      cartItems: product ? [{ productId: product.id, quantity: 1 }] : [],
      orderTotal: product ? Number(product.price) : 0,
    },
    {
      enabled: !!canFetchShippingRates,
      refetchOnWindowFocus: false,
    }
  );

  // Update estimated transit days when transit times are fetched
  useEffect(() => {
    if (transitTimes && transitTimes.length > 0) {
      // Use UPS Ground as default transit time
      const groundService = transitTimes.find(t => t.service === '03') || transitTimes[transitTimes.length - 1];
      setState(prev => ({
        ...prev,
        estimatedTransitDays: groundService?.businessDaysInTransit || null,
        transitTimeLoading: false,
      }));
    }
  }, [transitTimes]);

  // Calculate minimum delivery date based on transit time
  const getMinDeliveryDate = () => {
    const today = new Date();
    const transitDays = state.estimatedTransitDays || 5; // Default to 5 days if unknown
    const minDate = new Date(today);
    // Add transit days plus 1 business day for processing
    let daysToAdd = transitDays + 1;
    while (daysToAdd > 0) {
      minDate.setDate(minDate.getDate() + 1);
      // Skip weekends
      if (minDate.getDay() !== 0 && minDate.getDay() !== 6) {
        daysToAdd--;
      }
    }
    return minDate.toISOString().split('T')[0];
  };

  // Create rental order mutation
  const createRentalOrder = trpc.rental.createCustomerOrder.useMutation({
    onSuccess: (data) => {
      toast.success('Rental order created successfully!');
      setLocation(`/rental-confirmation/${data.orderNumber}`);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create rental order');
      setIsSubmitting(false);
    },
  });

  // Calculate pricing
  const calculatePricing = () => {
    if (!rentalProduct) return { subtotal: 0, deposit: 0, shippingCost: 0, total: 0, dailyRate: 0, weeklyRate: 0 };
    
    const dailyRate = Number(rentalProduct.dailyRate);
    const weeklyRate = Number(rentalProduct.weeklyRate);
    const deposit = Number(rentalProduct.minimumDeposit);
    const shippingCost = state.selectedShipping?.cost || 0;
    
    let subtotal = 0;
    if (state.rentalType === 'weekly') {
      const weeks = Math.ceil(state.rentalDays / 7);
      subtotal = weeks * weeklyRate;
    } else {
      subtotal = state.rentalDays * dailyRate;
    }
    
    return {
      subtotal,
      deposit,
      shippingCost,
      total: subtotal + deposit + shippingCost,
      dailyRate,
      weeklyRate,
    };
  };

  const pricing = calculatePricing();

  // Calculate end date
  const calculateEndDate = () => {
    if (!state.startDate) return '';
    const start = new Date(state.startDate);
    start.setDate(start.getDate() + state.rentalDays);
    return start.toISOString().split('T')[0];
  };

  // Validation
  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!state.startDate && state.rentalDays > 0;
      case 2:
        return !!(
          state.customerName &&
          state.customerEmail &&
          state.customerPhone &&
          state.shippingAddress1 &&
          state.shippingCity &&
          state.shippingState &&
          state.shippingZip &&
          state.selectedShipping
        );
      case 3:
        return state.termsAccepted && 
               state.damageInspectionInitials.length >= 2 && 
               state.financialObligationsInitials.length >= 2;
      case 4:
        return !!state.signature;
      case 5:
        return state.paymentSaved;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (validateStep(state.step)) {
      setState(prev => ({ ...prev, step: prev.step + 1 }));
    } else {
      toast.error('Please complete all required fields');
    }
  };

  const handleBack = () => {
    setState(prev => ({ ...prev, step: prev.step - 1 }));
  };

  const handleSubmit = async () => {
    if (!validateStep(5) || !product || !rentalProduct) {
      toast.error('Please complete all steps');
      return;
    }

    if (!state.paymentSaved || !state.stripeCustomerId || !state.stripePaymentMethodId) {
      toast.error('Please save a valid payment method');
      return;
    }

    setIsSubmitting(true);

    try {
      await createRentalOrder.mutateAsync({
        productId: product.id,
        rentalProductId: rentalProduct.id,
        rentalType: state.rentalType,
        startDate: state.startDate,
        rentalDays: state.rentalDays,
        customerName: state.customerName,
        customerEmail: state.customerEmail,
        customerPhone: state.customerPhone,
        companyName: state.companyName || undefined,
        shippingAddress: {
          address1: state.shippingAddress1,
          address2: state.shippingAddress2 || undefined,
          city: state.shippingCity,
          state: state.shippingState,
          zip: state.shippingZip,
          country: state.shippingCountry,
        },
        // Delivery date and transit time
        requestedDeliveryDate: state.requestedDeliveryDate || undefined,
        estimatedTransitDays: state.estimatedTransitDays || undefined,
        // Shipping selection
        shippingCarrier: state.selectedShipping?.carrier,
        shippingService: state.selectedShipping?.serviceName,
        shippingCost: state.selectedShipping?.cost || 0,
        shippingGuaranteed: state.selectedShipping?.isGuaranteed || state.selectedShipping?.guaranteed || false,
        signatureType: state.signature!.type,
        signatureData: state.signature!.data,
        termsVersion: RENTAL_TERMS_VERSION,
        damageInspectionInitials: state.damageInspectionInitials,
        financialObligationsInitials: state.financialObligationsInitials,
        stripeCustomerId: state.stripeCustomerId,
        stripePaymentMethodId: state.stripePaymentMethodId,
        cardLast4: state.cardLast4,
        cardBrand: state.cardBrand,
      });
    } catch (error) {
      // Error handled in mutation
    }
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
                <Button onClick={() => setLocation('/products')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Products
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const steps = [
    { number: 1, title: 'Rental Details', icon: Calendar },
    { number: 2, title: 'Your Information', icon: Package },
    { number: 3, title: 'Terms & Conditions', icon: FileText },
    { number: 4, title: 'Sign Contract', icon: PenTool },
    { number: 5, title: 'Payment', icon: CreditCard },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8">
        <Button variant="ghost" className="mb-4" onClick={() => setLocation(`/product/${productId}`)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Product
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Progress Steps */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                {steps.map((step, idx) => (
                  <div key={step.number} className="flex items-center">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                      state.step > step.number
                        ? 'bg-green-500 border-green-500 text-white'
                        : state.step === step.number
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-muted-foreground text-muted-foreground'
                    }`}>
                      {state.step > step.number ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <step.icon className="h-5 w-5" />
                      )}
                    </div>
                    {idx < steps.length - 1 && (
                      <div className={`w-full h-1 mx-2 ${
                        state.step > step.number ? 'bg-green-500' : 'bg-muted'
                      }`} style={{ minWidth: '40px' }} />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2">
                {steps.map(step => (
                  <span key={step.number} className={`text-xs ${
                    state.step >= step.number ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {step.title}
                  </span>
                ))}
              </div>
            </div>

            {/* Step Content */}
            <Card>
              <CardHeader>
                <CardTitle>{steps[state.step - 1].title}</CardTitle>
                <CardDescription>
                  {state.step === 1 && 'Select your rental duration and start date'}
                  {state.step === 2 && 'Enter your contact and shipping information'}
                  {state.step === 3 && 'Review and accept the rental terms and conditions'}
                  {state.step === 4 && 'Sign the rental agreement electronically'}
                  {state.step === 5 && 'Enter your payment information to complete the rental'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Step 1: Rental Details */}
                {state.step === 1 && (
                  <div className="space-y-6">
                    <div>
                      <Label>Rental Type</Label>
                      <Select
                        value={state.rentalType}
                        onValueChange={(value: 'daily' | 'weekly') => 
                          setState(prev => ({ ...prev, rentalType: value }))
                        }
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">Daily Rental (${Number(rentalProduct.dailyRate).toFixed(2)}/day)</SelectItem>
                          <SelectItem value="weekly">Weekly Rental (${Number(rentalProduct.weeklyRate).toFixed(2)}/week)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="startDate">Start Date *</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={state.startDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setState(prev => ({ ...prev, startDate: e.target.value }))}
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="rentalDays">
                        {state.rentalType === 'weekly' ? 'Number of Weeks' : 'Number of Days'} *
                      </Label>
                      <Input
                        id="rentalDays"
                        type="number"
                        min={1}
                        max={365}
                        value={state.rentalType === 'weekly' ? Math.ceil(state.rentalDays / 7) : state.rentalDays}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 1;
                          setState(prev => ({ 
                            ...prev, 
                            rentalDays: prev.rentalType === 'weekly' ? value * 7 : value 
                          }));
                        }}
                        className="mt-2"
                      />
                    </div>

                    {state.startDate && (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm">
                          <strong>Rental Period:</strong> {new Date(state.startDate).toLocaleDateString()} - {new Date(calculateEndDate()).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          ({state.rentalDays} days total)
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 2: Customer Information */}
                {state.step === 2 && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="customerName">Full Name *</Label>
                        <Input
                          id="customerName"
                          value={state.customerName}
                          onChange={(e) => setState(prev => ({ ...prev, customerName: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="companyName">Company Name</Label>
                        <Input
                          id="companyName"
                          value={state.companyName}
                          onChange={(e) => setState(prev => ({ ...prev, companyName: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="customerEmail">Email *</Label>
                        <Input
                          id="customerEmail"
                          type="email"
                          value={state.customerEmail}
                          onChange={(e) => setState(prev => ({ ...prev, customerEmail: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="customerPhone">Phone *</Label>
                        <Input
                          id="customerPhone"
                          type="tel"
                          value={state.customerPhone}
                          onChange={(e) => setState(prev => ({ ...prev, customerPhone: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                    </div>

                    <Separator />
                    <h3 className="font-semibold">Shipping Address</h3>

                    <div>
                      <Label htmlFor="shippingAddress1">Address Line 1 *</Label>
                      <Input
                        id="shippingAddress1"
                        value={state.shippingAddress1}
                        onChange={(e) => setState(prev => ({ ...prev, shippingAddress1: e.target.value }))}
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="shippingAddress2">Address Line 2</Label>
                      <Input
                        id="shippingAddress2"
                        value={state.shippingAddress2}
                        onChange={(e) => setState(prev => ({ ...prev, shippingAddress2: e.target.value }))}
                        className="mt-2"
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="col-span-2">
                        <Label htmlFor="shippingCity">City *</Label>
                        <Input
                          id="shippingCity"
                          value={state.shippingCity}
                          onChange={(e) => setState(prev => ({ ...prev, shippingCity: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingState">State *</Label>
                        <Input
                          id="shippingState"
                          value={state.shippingState}
                          onChange={(e) => setState(prev => ({ ...prev, shippingState: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="shippingZip">ZIP *</Label>
                        <Input
                          id="shippingZip"
                          value={state.shippingZip}
                          onChange={(e) => setState(prev => ({ ...prev, shippingZip: e.target.value }))}
                          className="mt-2"
                        />
                      </div>
                    </div>

                    {/* Shipping Options Section */}
                    <Separator className="my-6" />
                    <h3 className="font-semibold flex items-center gap-2">
                      <Truck className="h-4 w-4" />
                      Shipping Options
                    </h3>
                    
                    {!canFetchShippingRates ? (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Enter your complete shipping address above to see available shipping options.
                        </p>
                      </div>
                    ) : shippingRatesLoading ? (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Loading shipping options...</p>
                      </div>
                    ) : shippingRates && shippingRates.length > 0 ? (
                      <div className="space-y-4">
                        {/* Shipping Speed Comparison Chart */}
                        <ShippingSpeedComparison
                          rates={shippingRates}
                          selectedRate={state.selectedShipping}
                          onSelectRate={(rate) => {
                            setState(prev => ({
                              ...prev,
                              selectedShipping: rate,
                              estimatedTransitDays: rate.estimatedDays || rate.deliveryDays || null,
                            }));
                          }}
                          handlingDays={shippingRates[0]?.handlingDays || 2}
                          showFreeShipping={false}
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

                        {/* Delivery Date Selection */}
                        {state.selectedShipping && (
                          <div className="space-y-4 pt-4 border-t">
                            <h4 className="font-medium flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Requested Delivery Date
                            </h4>
                            <div>
                              <Label htmlFor="requestedDeliveryDate">When would you like to receive the equipment?</Label>
                              <Input
                                id="requestedDeliveryDate"
                                type="date"
                                value={state.requestedDeliveryDate}
                                min={getMinDeliveryDate()}
                                onChange={(e) => setState(prev => ({ ...prev, requestedDeliveryDate: e.target.value }))}
                                className="mt-2"
                              />
                              <p className="text-sm text-muted-foreground mt-2">
                                Earliest available delivery: {new Date(getMinDeliveryDate()).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                              </p>
                            </div>

                            {state.requestedDeliveryDate && state.estimatedTransitDays && (
                              <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                                <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                                  <Check className="h-4 w-4" />
                                  <span className="font-medium">Delivery Scheduled</span>
                                </div>
                                <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                                  Your equipment will be shipped to arrive by {new Date(state.requestedDeliveryDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">No shipping options available for this address. Please verify your address or contact us.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Terms & Conditions */}
                {state.step === 3 && (
                  <div className="space-y-6">
                    <div className="border rounded-lg p-4 max-h-96 overflow-y-auto bg-muted/30">
                      <pre className="whitespace-pre-wrap text-sm font-sans">
                        {RENTAL_TERMS}
                      </pre>
                    </div>

                    {/* Initials Section - Damage Inspection */}
                    <div className="p-4 border-2 border-orange-400 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-6 w-6 text-orange-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-bold text-orange-800 dark:text-orange-200 mb-2">
                            REQUIRED: Initial for 12-Hour Damage Inspection Requirement
                          </p>
                          <p className="text-sm text-orange-700 dark:text-orange-300 mb-3">
                            By entering your initials below, you acknowledge that you MUST inspect the equipment 
                            and upload photos of any damage <strong>within 12 hours of delivery</strong>. Failure to do so 
                            means you accept the equipment as-is and will be responsible for ALL damage upon return.
                          </p>
                          <div className="flex items-center gap-3">
                            <Label htmlFor="damageInspectionInitials" className="font-semibold whitespace-nowrap">
                              Your Initials:
                            </Label>
                            <Input
                              id="damageInspectionInitials"
                              value={state.damageInspectionInitials}
                              onChange={(e) => setState(prev => ({ ...prev, damageInspectionInitials: e.target.value.toUpperCase() }))}
                              placeholder="e.g., JD"
                              maxLength={5}
                              className="w-24 uppercase font-bold text-center"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Initials Section - Financial Obligations */}
                    <div className="p-4 border-2 border-red-400 rounded-lg bg-red-50 dark:bg-red-900/20">
                      <div className="flex items-start gap-3">
                        <CreditCard className="h-6 w-6 text-red-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-bold text-red-800 dark:text-red-200 mb-2">
                            REQUIRED: Initial for Financial Obligations
                          </p>
                          <p className="text-sm text-red-700 dark:text-red-300 mb-2">
                            By entering your initials below, you acknowledge and agree to:
                          </p>
                          <ul className="text-sm text-red-700 dark:text-red-300 mb-3 list-disc list-inside space-y-1">
                            <li>Rental fees and security deposit of <strong>${pricing.deposit.toFixed(2)}</strong></li>
                            <li>Late return charges at <strong>${Number(rentalProduct.dailyRate).toFixed(2)}/day</strong></li>
                            <li>Damage charges up to the <strong>full replacement value</strong></li>
                            <li>Non-return charges including <strong>deposit forfeiture and full replacement cost</strong></li>
                            <li>Authorization to charge your card for all applicable fees</li>
                          </ul>
                          <div className="flex items-center gap-3">
                            <Label htmlFor="financialObligationsInitials" className="font-semibold whitespace-nowrap">
                              Your Initials:
                            </Label>
                            <Input
                              id="financialObligationsInitials"
                              value={state.financialObligationsInitials}
                              onChange={(e) => setState(prev => ({ ...prev, financialObligationsInitials: e.target.value.toUpperCase() }))}
                              placeholder="e.g., JD"
                              maxLength={5}
                              className="w-24 uppercase font-bold text-center"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Terms Acceptance Checkbox */}
                    <div className="flex items-start space-x-3 p-4 border rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                      <Checkbox
                        id="termsAccepted"
                        checked={state.termsAccepted}
                        onCheckedChange={(checked) => 
                          setState(prev => ({ ...prev, termsAccepted: checked as boolean }))
                        }
                      />
                      <div>
                        <Label htmlFor="termsAccepted" className="font-semibold cursor-pointer">
                          I have read and agree to the Equipment Rental Agreement
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          By checking this box, you acknowledge that you have read, understood, and agree 
                          to be bound by all terms and conditions of this rental agreement.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
                      <div className="flex items-start gap-3">
                        <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="font-semibold text-blue-800 dark:text-blue-200">Security Deposit</p>
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            A security deposit of ${pricing.deposit.toFixed(2)} will be charged and held 
                            until the equipment is returned in good condition. The deposit will be refunded 
                            within 5 business days after inspection.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Signature */}
                {state.step === 4 && (
                  <div className="space-y-6">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-2">Contract Summary</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Product:</span>
                        <span>{product.name}</span>
                        <span className="text-muted-foreground">Rental Period:</span>
                        <span>{state.rentalDays} days</span>
                        <span className="text-muted-foreground">Start Date:</span>
                        <span>{new Date(state.startDate).toLocaleDateString()}</span>
                        <span className="text-muted-foreground">End Date:</span>
                        <span>{new Date(calculateEndDate()).toLocaleDateString()}</span>
                        <span className="text-muted-foreground">Total Amount:</span>
                        <span className="font-semibold">${pricing.total.toFixed(2)}</span>
                      </div>
                    </div>

                    <SignatureCanvas
                      onSignatureChange={(sig) => setState(prev => ({ ...prev, signature: sig }))}
                      customerName={state.customerName}
                    />

                    <div className="p-4 border rounded-lg bg-green-50 dark:bg-green-900/20">
                      <p className="text-sm text-green-800 dark:text-green-200">
                        <strong>Legal Notice:</strong> Your electronic signature will be legally binding 
                        under the Electronic Signatures in Global and National Commerce Act (E-SIGN Act). 
                        Your IP address ({typeof window !== 'undefined' ? 'will be recorded' : 'N/A'}) and 
                        timestamp will be captured for verification purposes.
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 5: Payment */}
                {state.step === 5 && (
                  <div className="space-y-6">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-2">Payment Summary</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Rental Fee:</span>
                        <span>${pricing.subtotal.toFixed(2)}</span>
                        <span className="text-muted-foreground">Security Deposit (refundable):</span>
                        <span>${pricing.deposit.toFixed(2)}</span>
                        <span className="text-muted-foreground font-semibold">Total Due Today:</span>
                        <span className="font-semibold">${pricing.total.toFixed(2)}</span>
                      </div>
                    </div>

                    <RentalPaymentForm
                      customerEmail={state.customerEmail}
                      customerName={state.customerName}
                      onPaymentMethodSaved={(data) => {
                        setState(prev => ({
                          ...prev,
                          stripeCustomerId: data.customerId,
                          stripePaymentMethodId: data.paymentMethodId,
                          cardLast4: data.cardLast4,
                          cardBrand: data.cardBrand,
                          paymentSaved: true,
                        }));
                      }}
                      onError={(error) => {
                        toast.error(error);
                      }}
                    />

                    <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
                      <div className="flex items-start gap-3">
                        <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="font-semibold text-blue-800 dark:text-blue-200">Card on File Authorization</p>
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            Your card will be securely saved and may be charged for late fees, damage charges, 
                            or equipment replacement costs as outlined in the rental agreement you signed.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex justify-between mt-8 pt-6 border-t">
                  {state.step > 1 ? (
                    <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                  ) : (
                    <div />
                  )}

                  {state.step < 5 ? (
                    <Button onClick={handleNext} disabled={!validateStep(state.step)}>
                      Continue
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  ) : (
                    <Button 
                      onClick={handleSubmit} 
                      disabled={!validateStep(5) || isSubmitting}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing Payment...
                        </>
                      ) : (
                        <>
                          <CreditCard className="mr-2 h-4 w-4" />
                          Complete Rental & Pay ${pricing.total.toFixed(2)}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Product Image Gallery */}
                {product.images && product.images.length > 0 && (
                  <div className="mb-4">
                    {/* Main Image */}
                    <div className="aspect-square bg-muted rounded-lg overflow-hidden mb-2">
                      <img
                        src={product.images[selectedImageIndex]}
                        alt={product.name}
                        className="w-full h-full object-contain p-2"
                      />
                    </div>
                    {/* Thumbnail Gallery */}
                    {product.images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-2">
                        {product.images.map((img: string, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedImageIndex(idx)}
                            className={`flex-shrink-0 w-14 h-14 rounded border-2 overflow-hidden transition-all ${
                              selectedImageIndex === idx
                                ? 'border-primary ring-2 ring-primary/20'
                                : 'border-muted hover:border-muted-foreground/50'
                            }`}
                          >
                            <img
                              src={img}
                              alt={`${product.name} view ${idx + 1}`}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Product Info */}
                <div className="mb-4">
                  <h3 className="font-semibold text-lg">{product.name}</h3>
                  <p className="text-sm text-muted-foreground">Equipment Rental</p>
                </div>

                <Separator className="my-4" />

                {/* Pricing Breakdown */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>
                      {state.rentalType === 'weekly' 
                        ? `${Math.ceil(state.rentalDays / 7)} week(s) × $${pricing.weeklyRate?.toFixed(2)}`
                        : `${state.rentalDays} day(s) × $${pricing.dailyRate?.toFixed(2)}`
                      }
                    </span>
                    <span>${pricing.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Security Deposit (refundable)</span>
                    <span>${pricing.deposit.toFixed(2)}</span>
                  </div>
                  {state.selectedShipping && (
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1">
                        <Truck className="h-3 w-3" />
                        Shipping ({state.selectedShipping.serviceName})
                      </span>
                      <span>${pricing.shippingCost.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator className="my-2" />
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total Due Today</span>
                    <span>${pricing.total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Rental Period */}
                {state.startDate && (
                  <div className="mt-4 p-3 bg-muted rounded-lg text-sm">
                    <p className="font-medium">Rental Period</p>
                    <p className="text-muted-foreground">
                      {new Date(state.startDate).toLocaleDateString()} - {new Date(calculateEndDate()).toLocaleDateString()}
                    </p>
                  </div>
                )}

                {/* Delivery Info */}
                {state.requestedDeliveryDate && state.estimatedTransitDays && (
                  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg text-sm">
                    <p className="font-medium text-blue-700 dark:text-blue-300 flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Delivery Information
                    </p>
                    <p className="text-blue-600 dark:text-blue-400 mt-1">
                      Requested delivery: {new Date(state.requestedDeliveryDate).toLocaleDateString()}
                    </p>
                    <p className="text-blue-500 dark:text-blue-500 text-xs mt-1">
                      Est. transit: {state.estimatedTransitDays} business days
                    </p>
                  </div>
                )}

                {/* Trust Badges */}
                <div className="mt-6 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Shield className="h-4 w-4 text-green-600" />
                    <span>Secure Payment</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-green-600" />
                    <span>Fully Tested Equipment</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="h-4 w-4 text-green-600" />
                    <span>Free Return Shipping Label</span>
                  </div>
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
