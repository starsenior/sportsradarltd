import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CustomerDashboard from "@/components/CustomerDashboard";
import { User, Package, ShoppingCart, Loader2, Eye, EyeOff } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { useState, useEffect } from "react";

export default function Account() {
  // All hooks at the top
  const { user, isLoading } = useAuth();
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailOptIn, setEmailOptIn] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loginError, setLoginError] = useState("");
  
  // 2FA state
  const [show2FA, setShow2FA] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [verifyError, setVerifyError] = useState("");
  
  const { data: customer } = trpc.customers.getByEmail.useQuery(
    { email: user?.email || "" },
    { enabled: !!user?.email }
  );
  const { data: orders } = trpc.orders.getByCustomer.useQuery(
    { customerId: customer?.id || 0 },
    { enabled: !!customer?.id }
  );
  const updatePreferences = trpc.customers.updateMarketingPreference.useMutation();
  const update2FAPreference = trpc.auth.update2FAPreference.useMutation();
  const { addItem } = useCart();
  
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: (data) => {
      if (data.needs2FA && data.userId) {
        // Show 2FA verification form
        setUserId(data.userId);
        setShow2FA(true);
        setLoginError("");
        toast.success("Verification code sent to your email!");
      } else if (data.token) {
        // Direct login (shouldn't happen with current setup, but handle it)
        sessionStorage.setItem('auth_token', data.token);
        toast.success("Login successful!");
        setLoginError("");
        window.location.reload();
      }
    },
    onError: (error) => {
      setLoginError("Invalid email or password");
    },
  });
  
  const verify2FAMutation = trpc.auth.verify2FA.useMutation({
    onSuccess: (data) => {
      if (data.token) {
        sessionStorage.setItem('auth_token', data.token);
        toast.success("Login successful!");
        setVerifyError("");
        window.location.reload();
      }
    },
    onError: (error) => {
      setVerifyError(error.message || "Invalid verification code");
    },
  });
  
  const resend2FAMutation = trpc.auth.resend2FA.useMutation({
    onSuccess: () => {
      toast.success("New verification code sent!");
      setVerifyError("");
    },
    onError: (error) => {
      toast.error("Failed to resend code. Please try again.");
    },
  });
  
  useEffect(() => {
    if (customer) {
      setEmailOptIn(customer.emailMarketingOptIn ?? true);
    }
  }, [customer]);
  
  useEffect(() => {
    if (user) {
      setTwoFactorEnabled(user.twoFactorEnabled ?? false);
    }
  }, [user]);

  const utils = trpc.useUtils();

  const handleReorder = async (orderId: number) => {
    try {
      const items = await utils.orders.getOrderItems.fetch({ orderId });
      
      if (!items || items.length === 0) {
        toast.error("No items found in this order");
        return;
      }

      for (const item of items) {
        const product = await utils.products.getById.fetch({ id: item.productId });
        if (product) {
          addItem({
            productId: item.productId,
            name: item.productName,
            price: parseFloat(item.price),
            quantity: item.quantity,
            image: product.images?.[0] || '',
            category: product.category
          });
        }
      }

      toast.success(`Added ${items.length} item(s) to your cart!`);
    } catch (error) {
      toast.error("Failed to reorder. Please try again.");
    }
  };

  const handleEmailToggle = async (checked: boolean) => {
    setEmailOptIn(checked);
    if (customer) {
      await updatePreferences.mutateAsync({
        customerId: customer.id,
        optIn: checked
      });
      toast.success(checked ? "Email marketing enabled" : "Email marketing disabled");
    }
  };
  
  const handle2FAToggle = async (checked: boolean) => {
    setTwoFactorEnabled(checked);
    await update2FAPreference.mutateAsync({ enabled: checked });
    toast.success(checked ? "Two-factor authentication enabled" : "Two-factor authentication disabled");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ email: loginEmail, password: loginPassword });
  };
  
  const handleVerify2FA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    verify2FAMutation.mutate({ userId, code: twoFactorCode });
  };
  
  const handleResend2FA = () => {
    if (!userId) return;
    resend2FAMutation.mutate({ userId });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8">
          <div className="text-center">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    // Show 2FA verification form if needed
    if (show2FA && userId) {
      return (
        <div className="min-h-screen flex flex-col bg-background text-foreground">
          <Header />
          <main className="flex-1 container py-16">
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center">
                <User className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <CardTitle className="text-3xl">Verify Your Identity</CardTitle>
                <CardDescription>
                  Enter the 6-digit code sent to {loginEmail}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleVerify2FA} className="space-y-4">
                  {verifyError && (
                    <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
                      {verifyError}
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="2fa-code">Verification Code</Label>
                    <Input
                      id="2fa-code"
                      type="text"
                      placeholder="Enter 6-digit code"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value)}
                      maxLength={6}
                      required
                      autoComplete="off"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={verify2FAMutation.isPending || twoFactorCode.length !== 6}
                  >
                    {verify2FAMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Verify & Sign In
                  </Button>
                  
                  <div className="text-center space-y-2">
                    <Button
                      type="button"
                      variant="link"
                      onClick={handleResend2FA}
                      disabled={resend2FAMutation.isPending}
                      className="text-sm"
                    >
                      {resend2FAMutation.isPending ? "Sending..." : "Resend Code"}
                    </Button>
                    <div>
                      <Button
                        type="button"
                        variant="link"
                        onClick={() => {
                          setShow2FA(false);
                          setUserId(null);
                          setTwoFactorCode("");
                          setVerifyError("");
                        }}
                        className="text-sm"
                      >
                        Back to Login
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          </main>
          <Footer />
        </div>
      );
    }
    
    // Show login form
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <User className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-3xl">Customer Login</CardTitle>
              <CardDescription>
                Sign in to view your orders and manage your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                {loginError && (
                  <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
                    {loginError}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="customer-email">Email</Label>
                  <Input
                    id="customer-email"
                    type="email"
                    placeholder="Enter your email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    autoComplete="new-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customer-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="customer-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="sr-only">
                        {showPassword ? "Hide password" : "Show password"}
                      </span>
                    </Button>
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>

                <div className="mt-4 space-y-2 text-center text-sm">
                  <div>
                    <Link href="/forgot-password" className="text-primary hover:underline">
                      Forgot Password?
                    </Link>
                  </div>
                  <div>
                    <Link href="/forgot-user-id" className="text-primary hover:underline">
                      Forgot User ID?
                    </Link>
                  </div>
                </div>
              </form>
              <p className="text-sm text-muted-foreground text-center mt-4">
                Don't have an account? Create one during checkout or by registering a product.
              </p>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        <CustomerDashboard customer={customer} user={user} />
      </main>
      <Footer />
    </div>
  );
}
