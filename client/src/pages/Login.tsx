import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";

export default function Login() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [userId, setUserId] = useState<number | null>(null);
  const [needs2FA, setNeeds2FA] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: (data) => {
      if (data.needs2FA) {
        // Show 2FA verification form
        setNeeds2FA(true);
        setUserId(data.userId);
        toast.success("Verification code sent to your email!");
        setError("");
      } else if (data.token) {
        // Old flow for backward compatibility (shouldn't happen with 2FA enabled)
        sessionStorage.setItem('auth_token', data.token);
        toast.success("Login successful!");
        setError("");
        setLocation("/admin");
      }
    },
    onError: (error) => {
      setError("Wrong credentials? You might be looking for accounts login.");
    },
  });

  const utils = trpc.useUtils();

  const verify2FAMutation = trpc.auth.verify2FA.useMutation({
    onSuccess: async (data) => {
      // Store JWT token in sessionStorage
      if (data.token) {
        sessionStorage.setItem('auth_token', data.token);
      }
      toast.success("Login successful!");
      setError("");
      
      // Invalidate auth query to force refresh
      await utils.auth.me.invalidate();
      
      // Small delay to ensure auth context updates
      setTimeout(() => {
        setLocation("/admin");
      }, 100);
    },
    onError: (error) => {
      setError(error.message);
    },
  });

  const resend2FAMutation = trpc.auth.resend2FA.useMutation({
    onSuccess: () => {
      toast.success("New verification code sent!");
      setTwoFactorCode("");
    },
    onError: (error) => {
      toast.error("Failed to resend code");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (needs2FA) {
      // Verify 2FA code
      if (userId && twoFactorCode.length === 6) {
        verify2FAMutation.mutate({ userId, code: twoFactorCode });
      } else {
        setError("Please enter the 6-digit code");
      }
    } else {
      // Initial login
      loginMutation.mutate({ email, password });
    }
  };

  const handleResendCode = () => {
    if (userId) {
      resend2FAMutation.mutate({ userId });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-16 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{needs2FA ? "Verify Your Identity" : "Admin Login"}</CardTitle>
            <CardDescription>
              {needs2FA ? "Enter the 6-digit code sent to your email" : "Sign in to access the admin dashboard"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
                  {error}{" "}
                  {!needs2FA && (
                    <Link href="/account" className="underline font-semibold">
                      Customer Login
                    </Link>
                  )}
                </div>
              )}
              
              {needs2FA ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="code">Verification Code</Label>
                    <Input
                      id="code"
                      type="text"
                      placeholder="Enter 6-digit code"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                      disabled={verify2FAMutation.isPending}
                      maxLength={6}
                      className="text-center text-2xl tracking-widest font-mono"
                      autoFocus
                    />
                    <p className="text-sm text-muted-foreground text-center">
                      Check your email for the verification code
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={verify2FAMutation.isPending || twoFactorCode.length !== 6}
                  >
                    {verify2FAMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      "Verify Code"
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleResendCode}
                    disabled={resend2FAMutation.isPending}
                  >
                    {resend2FAMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      "Resend Code"
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setNeeds2FA(false);
                      setTwoFactorCode("");
                      setUserId(null);
                      setError("");
                    }}
                  >
                    Back to Login
                  </Button>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loginMutation.isPending}
                      autoComplete="new-email"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loginMutation.isPending}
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
                    {loginMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>
                </>
              )}

              {!needs2FA && (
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
              )}
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
