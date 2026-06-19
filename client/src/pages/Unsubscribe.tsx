import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Unsubscribe() {
  const [email, setEmail] = useState("");
  const [unsubscribed, setUnsubscribed] = useState(false);
  const updatePreferences = trpc.customers.updateMarketingPreference.useMutation();

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const customer = await trpc.customers.getByEmail.useQuery({ email }).data;
    if (!customer) {
      toast.error("Email address not found");
      return;
    }

    await updatePreferences.mutateAsync({
      customerId: customer.id,
      optIn: false
    });

    setUnsubscribed(true);
    toast.success("You have been unsubscribed from marketing emails");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-16">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Unsubscribe from Emails</CardTitle>
            </CardHeader>
            <CardContent>
              {unsubscribed ? (
                <div className="text-center py-8">
                  <p className="text-lg font-medium mb-4">You've been unsubscribed</p>
                  <p className="text-muted-foreground mb-6">
                    You will no longer receive marketing emails from Sports Radar Ltd.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    You will still receive order confirmations and shipping updates for your purchases.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleUnsubscribe} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Email Address</label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Unsubscribe
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    You can resubscribe at any time from your account settings.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
