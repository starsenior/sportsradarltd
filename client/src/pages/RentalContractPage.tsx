import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SignatureCanvas from '@/components/SignatureCanvas';
import RentalPaymentForm from '@/components/RentalPaymentForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Check, 
  FileText, 
  CreditCard, 
  PenTool,
  Package,
  Shield,
  AlertTriangle,
  Loader2
} from 'lucide-react';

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

interface ContractData {
  productId: number;
  productProductId: string;
  rentalProductId: number;
  rentalType: 'daily' | 'weekly';
  startDate: string;
  rentalDays: number;
  endDate: string;
  dailyRate: number;
  weeklyRate: number;
  deposit: number;
  subtotal: number;
  purchasePrice: number;
  productName: string;
  productImage: string;
  selectedAccessories: Array<{
    bundleId: number;
    accessoryProductId: number;
    accessoryName: string;
    accessoryImage: string;
    dailyRate: number;
    weeklyRate: number;
    subtotal: number;
  }>;
  totalSubtotal: number;
  grandTotal: number;
}

export default function RentalContractPage() {
  const { productId } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  
  const [contractData, setContractData] = useState<ContractData | null>(null);
  const [step, setStep] = useState<'terms' | 'signature' | 'payment'>('terms');
  
  // Form state
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [damageInspectionInitials, setDamageInspectionInitials] = useState('');
  const [financialObligationsInitials, setFinancialObligationsInitials] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [signatureType, setSignatureType] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem('rentalContractData');
    if (stored) {
      setContractData(JSON.parse(stored));
    } else {
      setLocation(`/rent/${productId}`);
    }
  }, [productId, setLocation]);

  const createRentalOrder = trpc.rental.createOrder.useMutation({
    onSuccess: (data) => {
      toast.success('Rental contract signed successfully!');
      sessionStorage.removeItem('rentalDetails');
      sessionStorage.removeItem('rentalContractData');
      setLocation(`/rental-confirmation/${data.orderId}`);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create rental order');
      setIsSubmitting(false);
    },
  });

  const handleTermsAccept = () => {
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
    setStep('signature');
  };

  const handleSignatureComplete = () => {
    const finalSignature = signatureType === 'draw' ? signatureData : typedSignature;
    if (!finalSignature) {
      toast.error('Please provide your signature');
      return;
    }
    setStep('payment');
  };

  const handlePaymentComplete = async (paymentData: { paymentIntentId: string; cardLast4: string; cardBrand: string }) => {
    if (!contractData || !user) return;
    
    setIsSubmitting(true);
    
    const finalSignature = signatureType === 'draw' ? signatureData : typedSignature;
    
    createRentalOrder.mutate({
      rentalProductId: contractData.rentalProductId,
      startDate: contractData.startDate,
      endDate: contractData.endDate,
      rentalType: contractData.rentalType,
      totalAmount: contractData.grandTotal.toString(),
      depositAmount: contractData.deposit.toString(),
      termsAccepted: true,
      termsVersion: RENTAL_TERMS_VERSION,
      damageInspectionInitials,
      financialObligationsInitials,
      signature: finalSignature || '',
      signatureType,
      paymentIntentId: paymentData.paymentIntentId,
      cardLast4: paymentData.cardLast4,
      cardBrand: paymentData.cardBrand,
      selectedAccessories: contractData.selectedAccessories.map(a => ({
        accessoryProductId: a.accessoryProductId,
        accessoryName: a.accessoryName,
        subtotal: a.subtotal.toString(),
      })),
    });
  };

  const handleBack = () => {
    if (step === 'signature') {
      setStep('terms');
    } else if (step === 'payment') {
      setStep('signature');
    } else {
      setLocation(`/rent/${productId}/accessories`);
    }
  };

  if (!contractData) {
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

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8">
        <Button variant="ghost" className="mb-4" onClick={handleBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
              <Check className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Product</span>
          </div>
          <div className="w-16 h-0.5 bg-primary mx-2" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
              <Check className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Accessories</span>
          </div>
          <div className="w-16 h-0.5 bg-primary mx-2" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
              3
            </div>
            <span className="text-sm font-medium">Contract</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {step === 'terms' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Rental Agreement
                  </CardTitle>
                  <CardDescription>
                    Please read and accept the rental terms and conditions
                  </CardDescription>
                </CardHeader>
                <CardContent>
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
                          <li>• Rental fees and security deposit of ${contractData.deposit.toFixed(2)}</li>
                          <li>• Late return charges at ${contractData.dailyRate.toFixed(2)}/day - charged automatically after 3 days overdue</li>
                          <li>• Damage charges up to the full replacement value (${contractData.purchasePrice.toFixed(2)})</li>
                          <li>• Non-return charges: deposit forfeiture + full replacement cost if not shipped within 14 days</li>
                          <li>• <strong>Equipment MUST be shipped on or before {new Date(contractData.endDate).toLocaleDateString()}</strong> to avoid late charges</li>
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

                  <Button size="lg" onClick={handleTermsAccept} className="w-full">
                    Continue to Signature
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 'signature' && (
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
                    <Button variant="outline" onClick={handleBack}>
                      Back
                    </Button>
                    <Button size="lg" onClick={handleSignatureComplete} className="flex-1">
                      Continue to Payment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {step === 'payment' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Payment
                  </CardTitle>
                  <CardDescription>
                    Complete your rental payment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RentalPaymentForm
                    amount={contractData.grandTotal}
                    onPaymentComplete={handlePaymentComplete}
                    disabled={isSubmitting}
                  />
                  
                  {isSubmitting && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processing your rental...</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Rental Contract Items</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Main Product */}
                <Badge variant="outline" className="mb-2">Main Equipment</Badge>
                <div className="flex items-start gap-3 mb-4">
                  {contractData.productImage && (
                    <div className="w-16 h-16 bg-white rounded border overflow-hidden flex-shrink-0">
                      <img
                        src={contractData.productImage}
                        alt={contractData.productName}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{contractData.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {contractData.rentalDays} days • {contractData.rentalType} rate
                    </p>
                    <p className="text-sm font-medium mt-1">
                      ${contractData.subtotal.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Accessories */}
                {contractData.selectedAccessories.length > 0 && (
                  <>
                    <Separator className="my-4" />
                    <Badge variant="outline" className="mb-2">Accessories</Badge>
                    {contractData.selectedAccessories.map((accessory, idx) => (
                      <div key={idx} className="flex items-start gap-3 mb-3">
                        {accessory.accessoryImage && (
                          <div className="w-12 h-12 bg-white rounded border overflow-hidden flex-shrink-0">
                            <img
                              src={accessory.accessoryImage}
                              alt={accessory.accessoryName}
                              className="w-full h-full object-contain p-1"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="text-sm">{accessory.accessoryName}</p>
                          <p className="text-sm font-medium">
                            +${accessory.subtotal.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                <Separator className="my-4" />

                {/* Totals */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Rental Total</span>
                    <span>${contractData.totalSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Security Deposit</span>
                    <span>${contractData.deposit.toFixed(2)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total Due Today</span>
                    <span className="text-primary">${contractData.grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Items Count */}
                <div className="mt-4">
                  <Badge className="w-full justify-center py-2">
                    {1 + contractData.selectedAccessories.length} item{contractData.selectedAccessories.length > 0 ? 's' : ''} in contract
                  </Badge>
                </div>

                {/* Rental Period */}
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground">Rental Period</p>
                  <p className="text-sm font-medium">
                    {new Date(contractData.startDate).toLocaleDateString()} - {new Date(contractData.endDate).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ({contractData.rentalDays} days)
                  </p>
                </div>

                {/* Return Reminder */}
                <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                    Return Deadline
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Equipment must be shipped by {new Date(contractData.endDate).toLocaleDateString()} to avoid late fees.
                  </p>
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
