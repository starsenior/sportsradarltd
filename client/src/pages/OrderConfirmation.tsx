import { useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function OrderConfirmation() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(useSearch());
  const orderId = searchParams.get("orderId");

  useEffect(() => {
    if (!orderId) {
      setLocation("/");
    }
  }, [orderId, setLocation]);

  if (!orderId) return null;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      <main className="flex-1 container py-16">
        <div className="max-w-2xl mx-auto text-center">
          <CheckCircle className="h-20 w-20 text-green-600 mx-auto mb-6" />
          
          <h1 className="text-4xl font-bold mb-4">Order Confirmed!</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Thank you for your order. We'll send you a confirmation email shortly.
          </p>

          <Card className="text-left mb-8">
            <CardHeader>
              <CardTitle>What's Next?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">1. Order Processing</h3>
                <p className="text-sm text-muted-foreground">
                  Your order will be processed within 2 business days.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">2. Shipping Notification</h3>
                <p className="text-sm text-muted-foreground">
                  You'll receive an email with tracking information once your order ships.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">3. Delivery</h3>
                <p className="text-sm text-muted-foreground">
                  Your order will arrive within 5-7 business days via ground shipping.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4 justify-center">
            <Button size="lg" asChild>
              <a href="/">Continue Shopping</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="/contact">Contact Us</a>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
