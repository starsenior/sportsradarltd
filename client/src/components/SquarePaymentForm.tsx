import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface SquarePaymentFormProps {
  amount: number;
  onPaymentSuccess: (token: string) => void;
  onPaymentError: (error: string) => void;
  isProcessing: boolean;
}

export default function SquarePaymentForm({
  amount,
  onPaymentSuccess,
  onPaymentError,
  isProcessing
}: SquarePaymentFormProps) {
  const [isLoading, setIsLoading] = useState(true);
  const cardRef = useRef<HTMLDivElement>(null);
  const paymentsRef = useRef<any>(null);
  const cardPaymentRef = useRef<any>(null);

  useEffect(() => {
    const initializeSquare = async () => {
      try {
        // Load Square Web SDK
        if (!(window as any).Square) {
          const script = document.createElement("script");
          script.src = "https://web.squarecdn.com/v1/square.js";
          script.async = true;
          script.onload = () => initPayments();
          document.body.appendChild(script);
        } else {
          initPayments();
        }
      } catch (error) {
        console.error("Failed to load Square SDK:", error);
        onPaymentError("Failed to load payment form");
        setIsLoading(false);
      }
    };

    const initPayments = async () => {
      try {
        const applicationId = import.meta.env.VITE_SQUARE_APPLICATION_ID;
        
        if (!applicationId) {
          throw new Error("Square Application ID not configured");
        }

        const payments = (window as any).Square.payments(applicationId, import.meta.env.VITE_SQUARE_LOCATION_ID || "");
        paymentsRef.current = payments;

        const card = await payments.card();
        await card.attach(cardRef.current);
        cardPaymentRef.current = card;

        setIsLoading(false);
      } catch (error) {
        console.error("Failed to initialize Square payments:", error);
        onPaymentError("Failed to initialize payment form");
        setIsLoading(false);
      }
    };

    initializeSquare();

    return () => {
      if (cardPaymentRef.current) {
        cardPaymentRef.current.destroy();
      }
    };
  }, [onPaymentError]);

  const handlePayment = async () => {
    if (!cardPaymentRef.current) {
      onPaymentError("Payment form not initialized");
      return;
    }

    try {
      const result = await cardPaymentRef.current.tokenize();
      
      if (result.status === "OK") {
        onPaymentSuccess(result.token);
      } else {
        let errorMessage = "Payment failed";
        if (result.errors) {
          errorMessage = result.errors.map((e: any) => e.message).join(", ");
        }
        onPaymentError(errorMessage);
      }
    } catch (error) {
      console.error("Payment tokenization failed:", error);
      onPaymentError("Payment processing failed");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading payment form...</span>
          </div>
        ) : (
          <>
            <div ref={cardRef} id="card-container" className="min-h-[120px]" />
            <div className="text-sm text-muted-foreground">
              <p className="font-semibold">Total: ${amount.toFixed(2)}</p>
              <p className="mt-2">Your payment is secure and encrypted</p>
            </div>
            <Button 
              type="button"
              onClick={handlePayment}
              disabled={isProcessing}
              className="w-full"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing Payment...
                </>
              ) : (
                `Pay $${amount.toFixed(2)}`
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
