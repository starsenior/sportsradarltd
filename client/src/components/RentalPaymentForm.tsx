import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CreditCard, AlertTriangle, CheckCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc';

// Declare Square types
declare global {
  interface Window {
    Square: {
      payments: (appId: string, locationId?: string) => Promise<SquarePayments>;
    };
  }
}

interface SquarePayments {
  card: (options?: any) => Promise<SquareCard>;
  verifyBuyer: (sourceId: string, verificationDetails: any) => Promise<{ token: string }>;
}

interface SquareCard {
  attach: (element: HTMLElement | string) => Promise<void>;
  tokenize: () => Promise<{ status: string; token?: string; errors?: Array<{ message: string }> }>;
  destroy: () => void;
}

interface RentalPaymentFormProps {
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  onPaymentMethodSaved: (data: {
    customerId: string;
    cardId: string;
    cardLast4: string;
    cardBrand: string;
  }) => void;
  onError: (error: string) => void;
}

export default function RentalPaymentForm({
  customerEmail,
  customerName,
  customerPhone,
  onPaymentMethodSaved,
  onError,
}: RentalPaymentFormProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCard, setSavedCard] = useState<{ last4: string; brand: string } | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [cardReady, setCardReady] = useState(false);
  
  const cardRef = useRef<HTMLDivElement>(null);
  const cardInstanceRef = useRef<SquareCard | null>(null);
  const paymentsRef = useRef<SquarePayments | null>(null);
  
  const createCustomer = trpc.rentalPayment.createCustomer.useMutation();
  const saveCard = trpc.rentalPayment.saveCard.useMutation();

  // Load Square SDK script
  const loadSquareSDK = useCallback((): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.Square) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://web.squarecdn.com/v1/square.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Square SDK'));
      document.body.appendChild(script);
    });
  }, []);

  // Initialize Square payments
  const initializePayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // First create/get the Square customer
      const customerResult = await createCustomer.mutateAsync({
        customerEmail,
        customerName,
        phone: customerPhone,
      });
      setCustomerId(customerResult.customerId);
      
      // Load Square SDK
      await loadSquareSDK();
      
      // Initialize Square payments
      const applicationId = import.meta.env.VITE_SQUARE_APPLICATION_ID;
      const locationId = import.meta.env.VITE_SQUARE_LOCATION_ID || '';
      
      if (!applicationId) {
        throw new Error('Square Application ID not configured');
      }
      
      const payments = await window.Square.payments(applicationId, locationId);
      paymentsRef.current = payments;
      
      // Create card payment method
      const card = await payments.card({
        style: {
          '.input-container': {
            borderColor: '#e5e7eb',
            borderRadius: '8px',
          },
          '.input-container.is-focus': {
            borderColor: '#3b82f6',
          },
          '.input-container.is-error': {
            borderColor: '#ef4444',
          },
          '.message-text': {
            color: '#6b7280',
          },
          '.message-icon': {
            color: '#6b7280',
          },
          '.message-text.is-error': {
            color: '#ef4444',
          },
          '.message-icon.is-error': {
            color: '#ef4444',
          },
          input: {
            backgroundColor: '#ffffff',
            color: '#1f2937',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          },
          'input::placeholder': {
            color: '#9ca3af',
          },
        },
      });
      
      if (cardRef.current) {
        await card.attach(cardRef.current);
        cardInstanceRef.current = card;
        setCardReady(true);
      }
    } catch (err: any) {
      console.error('Failed to initialize Square payments:', err);
      setError(err.message || 'Failed to initialize payment form');
      onError(err.message || 'Failed to initialize payment form');
    } finally {
      setIsLoading(false);
    }
  }, [customerEmail, customerName, customerPhone, loadSquareSDK, createCustomer, onError]);

  useEffect(() => {
    if (customerEmail && customerName) {
      initializePayments();
    }
    
    return () => {
      if (cardInstanceRef.current) {
        cardInstanceRef.current.destroy();
        cardInstanceRef.current = null;
      }
    };
  }, [customerEmail, customerName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cardInstanceRef.current || !customerId) {
      setError('Payment form not ready');
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    
    try {
      // Tokenize the card
      const tokenResult = await cardInstanceRef.current.tokenize();
      
      if (tokenResult.status !== 'OK' || !tokenResult.token) {
        const errorMessage = tokenResult.errors?.map(e => e.message).join(', ') || 'Card tokenization failed';
        setError(errorMessage);
        onError(errorMessage);
        setIsProcessing(false);
        return;
      }
      
      // Optional: Verify buyer for 3D Secure (SCA)
      let verificationToken: string | undefined;
      if (paymentsRef.current) {
        try {
          const verificationResult = await paymentsRef.current.verifyBuyer(tokenResult.token, {
            amount: '0.00', // For card-on-file, we use $0
            currencyCode: 'USD',
            intent: 'STORE',
            billingContact: {
              email: customerEmail,
              givenName: customerName.split(' ')[0],
              familyName: customerName.split(' ').slice(1).join(' ') || undefined,
            },
          });
          verificationToken = verificationResult.token;
        } catch (verifyErr) {
          // Verification is optional, continue without it
          console.warn('Buyer verification skipped:', verifyErr);
        }
      }
      
      // Save the card on file
      const saveResult = await saveCard.mutateAsync({
        customerId,
        cardNonce: tokenResult.token,
        verificationToken,
      });
      
      if (!saveResult.success) {
        setError(saveResult.error || 'Failed to save card');
        onError(saveResult.error || 'Failed to save card');
        setIsProcessing(false);
        return;
      }
      
      // Success!
      setSavedCard({ last4: saveResult.cardLast4!, brand: saveResult.cardBrand! });
      onPaymentMethodSaved({
        customerId,
        cardId: saveResult.cardId!,
        cardLast4: saveResult.cardLast4!,
        cardBrand: saveResult.cardBrand!,
      });
    } catch (err: any) {
      const errorMessage = err.message || 'An unexpected error occurred';
      setError(errorMessage);
      onError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Initializing payment...</span>
      </div>
    );
  }

  if (error && !cardReady) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          {error}
          <Button variant="link" className="ml-2 p-0 h-auto" onClick={initializePayments}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (savedCard) {
    return (
      <div className="p-4 border rounded-lg bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
        <div className="flex items-center gap-3">
          <CheckCircle className="h-6 w-6 text-green-600" />
          <div>
            <p className="font-semibold text-green-800 dark:text-green-200">
              Payment Method Saved
            </p>
            <p className="text-sm text-green-700 dark:text-green-300">
              {savedCard.brand} ending in {savedCard.last4}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border rounded-lg bg-card">
        <div 
          ref={cardRef} 
          id="card-container" 
          className="min-h-[120px]"
        />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            <strong>Note:</strong> Prepaid cards are not accepted for equipment rentals. 
            This card will be saved for future charges including late fees and damage charges.
          </p>
        </div>
      </div>

      <Button
        type="submit"
        disabled={!cardReady || isProcessing}
        className="w-full"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Validating Card...
          </>
        ) : (
          <>
            <CreditCard className="mr-2 h-4 w-4" />
            Save Payment Method
          </>
        )}
      </Button>
    </form>
  );
}
