import { useState, useEffect } from "react";
import AddressesTab from "@/components/AddressesTab";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Loader2, User, Lock, Package, FileText, Shield, MapPin } from "lucide-react";
import { Link } from "wouter";
import { useLocation } from "wouter";

export default function AccountSettings() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  
  // Profile form state
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  
  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Security settings state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(user?.twoFactorEnabled ?? false);
  const [emailOptIn, setEmailOptIn] = useState(false);

  // Fetch user's orders
  const { data: orders, isLoading: ordersLoading } = trpc.orders.getByCustomer.useQuery(
    {} as any,
    { enabled: !!user }
  );

  // Fetch user's registrations
  const { data: registrations, isLoading: registrationsLoading } = trpc.registrations.getByCustomer.useQuery(
    {} as any,
    { enabled: !!user }
  );
  
  // Fetch customer data for email preferences
  const { data: customer } = trpc.customers.getByEmail.useQuery(
    { email: user?.email || "" },
    { enabled: !!user?.email }
  );
  
  // Update 2FA preference mutation
  const update2FAPreference = trpc.auth.update2FAPreference.useMutation({
    onSuccess: () => {
      toast.success(twoFactorEnabled ? "Two-factor authentication enabled" : "Two-factor authentication disabled");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update 2FA preference");
    },
  });
  
  // Update email marketing preference mutation
  const updateEmailPreference = trpc.customers.updateMarketingPreference.useMutation({
    onSuccess: () => {
      toast.success(emailOptIn ? "Email marketing enabled" : "Email marketing disabled");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update email preference");
    },
  });
  
  // Initialize email opt-in from customer data
  useEffect(() => {
    if (customer) {
      setEmailOptIn(customer.emailMarketingOptIn ?? true);
    }
  }, [customer]);
  
  // Initialize 2FA from user data
  useEffect(() => {
    if (user) {
      setTwoFactorEnabled(user.twoFactorEnabled ?? false);
    }
  }, [user]);

  // Update profile mutation
  const updateProfileMutation = trpc.auth.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully!");
      window.location.reload(); // Reload to update auth context
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  // Password change state
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [pendingPasswordChange, setPendingPasswordChange] = useState<{
    currentPassword: string;
    newPassword: string;
  } | null>(null);

  // Request password change mutation (step 1)
  const requestPasswordChangeMutation = trpc.auth.requestPasswordChange.useMutation({
    onSuccess: () => {
      setShow2FADialog(true);
      toast.success("Verification code sent to your email");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to request password change");
    },
  });

  // Complete password change mutation (step 2)
  const completePasswordChangeMutation = trpc.auth.completePasswordChange.useMutation({
    onSuccess: () => {
      setShow2FADialog(false);
      setVerificationCode("");
      setPendingPasswordChange(null);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully! A confirmation email has been sent.");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to change password");
    },
  });

  // Resend password change 2FA code
  const resendPasswordChange2FAMutation = trpc.auth.resendPasswordChange2FA.useMutation({
    onSuccess: () => {
      toast.success("New verification code sent to your email");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to resend code");
    },
  });

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updates: any = {};
    if (name !== user?.name) updates.name = name;
    if (email !== user?.email) updates.email = email;
    if (phone !== user?.phone) updates.phone = phone;

    if (Object.keys(updates).length === 0) {
      toast.info("No changes to save");
      return;
    }

    updateProfileMutation.mutate(updates);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    // Validate password strength
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      toast.error("Password must contain uppercase, lowercase, number, and special character");
      return;
    }

    // Store pending change and request 2FA
    setPendingPasswordChange({ currentPassword, newPassword });
    requestPasswordChangeMutation.mutate({
      currentPassword,
      newPassword,
    });
  };

  const handleVerify2FA = () => {
    if (!user || !pendingPasswordChange || verificationCode.length !== 6) {
      toast.error("Please enter the 6-digit verification code");
      return;
    }

    completePasswordChangeMutation.mutate({
      userId: user.id,
      code: verificationCode,
      newPassword: pendingPasswordChange.newPassword,
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    setLocation("/account");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Account Settings</h1>
            <Button
              variant="outline"
              onClick={() => {
                sessionStorage.removeItem('token');
                setLocation('/');
                toast.success('Signed out successfully');
              }}
            >
              Sign Out
            </Button>
          </div>

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="profile">
                <User className="h-4 w-4 mr-2" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="security">
                <Shield className="h-4 w-4 mr-2" />
                Security
              </TabsTrigger>

              <TabsTrigger value="orders">
                <Package className="h-4 w-4 mr-2" />
                Orders
              </TabsTrigger>
              <TabsTrigger value="registrations">
                <FileText className="h-4 w-4 mr-2" />
                Registrations
              </TabsTrigger>
              <TabsTrigger value="addresses">
                <MapPin className="h-4 w-4 mr-2" />
                Addresses
              </TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>
                    Update your personal information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        disabled={updateProfileMutation.isPending}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        disabled={updateProfileMutation.isPending}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(555) 123-4567"
                        disabled={updateProfileMutation.isPending}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                    >
                      {updateProfileMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <div className="space-y-6">
                {/* Account Information */}
                <Card>
                  <CardHeader>
                    <CardTitle>Account Information</CardTitle>
                    <CardDescription>
                      Your login credentials and account details
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium">Email (Username)</Label>
                        <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Account Created</Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Password Change */}
                <Card>
                  <CardHeader>
                    <CardTitle>Change Password</CardTitle>
                    <CardDescription>
                      Update your password to keep your account secure
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <Input
                          id="currentPassword"
                          type="password"
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          disabled={requestPasswordChangeMutation.isPending}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password (min 8 characters)"
                          disabled={requestPasswordChangeMutation.isPending}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm new password"
                          disabled={requestPasswordChangeMutation.isPending}
                          required
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={requestPasswordChangeMutation.isPending}
                      >
                        {requestPasswordChangeMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Changing...
                          </>
                        ) : (
                          "Change Password"
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Two-Factor Authentication */}
                <Card>
                  <CardHeader>
                    <CardTitle>Two-Factor Authentication</CardTitle>
                    <CardDescription>
                      Add an extra layer of security to your account
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <label className="text-sm font-medium">Enable 2FA</label>
                        <p className="text-sm text-muted-foreground">
                          Require a verification code sent to your email when logging in
                        </p>
                      </div>
                      <Switch
                        checked={twoFactorEnabled}
                        onCheckedChange={async (checked) => {
                          setTwoFactorEnabled(checked);
                          await update2FAPreference.mutateAsync({ enabled: checked });
                        }}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Email Preferences</CardTitle>
                    <CardDescription>
                      Manage your email communication preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <label className="text-sm font-medium">Marketing Emails</label>
                          <p className="text-sm text-muted-foreground">
                            Receive updates about new products and promotions
                          </p>
                        </div>
                        <Switch
                          checked={emailOptIn}
                          onCheckedChange={async (checked) => {
                            if (!customer?.id) {
                              toast.error('Customer record not found. Please contact support.');
                              return;
                            }
                            setEmailOptIn(checked);
                            try {
                              await updateEmailPreference.mutateAsync({
                                customerId: customer.id,
                                optIn: checked,
                              });
                            } catch (error: any) {
                              toast.error(error.message || 'Failed to update preference');
                              setEmailOptIn(!checked); // Revert on error
                            }
                          }}
                        />
                      </div>
                      <Link href="/unsubscribe" className="text-sm text-muted-foreground hover:underline block">
                        Unsubscribe from all emails
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>



            {/* Orders Tab */}
            <TabsContent value="orders">
              <Card>
                <CardHeader>
                  <CardTitle>Order History</CardTitle>
                  <CardDescription>
                    View all your past orders
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {ordersLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : !orders || orders.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      No orders yet
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order: any) => (
                        <div
                          key={order.id}
                          className="border rounded-lg p-4 space-y-2"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">Order #{order.orderNumber}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">${parseFloat(order.total).toFixed(2)}</p>
                              <p className="text-sm text-muted-foreground capitalize">
                                {order.status}
                              </p>
                            </div>
                          </div>
                          {order.trackingNumber && (
                            <p className="text-sm">
                              <span className="font-medium">Tracking:</span>{" "}
                              <span className="font-mono">{order.trackingNumber}</span>
                              {order.trackingCarrier && (
                                <span className="text-muted-foreground"> ({order.trackingCarrier})</span>
                              )}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Addresses Tab */}
            <TabsContent value="addresses">
              <AddressesTab />
            </TabsContent>

            {/* Registrations Tab */}
            <TabsContent value="registrations">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Product Registrations</CardTitle>
                      <CardDescription>
                        View all your registered products
                      </CardDescription>
                    </div>
                    <Link href="/register-product">
                      <Button>
                        <FileText className="h-4 w-4 mr-2" />
                        Register New Product
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {registrationsLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : !registrations || registrations.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">
                        No registered products yet
                      </p>
                      <Link href="/register-product">
                        <Button variant="outline">
                          <FileText className="h-4 w-4 mr-2" />
                          Register Your First Product
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {registrations.map((reg: any) => (
                        <div
                          key={reg.id}
                          className="border rounded-lg p-4 space-y-2"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">{reg.productName}</p>
                              <p className="text-sm text-muted-foreground">
                                Registered: {new Date(reg.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              {reg.serialNumber && (
                                <p className="text-sm font-mono">{reg.serialNumber}</p>
                              )}
                              <p className="text-sm text-muted-foreground">
                                {reg.proofOfPurchaseUrl ? "✓ Complete" : "⚠ Pending Proof"}
                              </p>
                            </div>
                          </div>
                          {reg.purchaseDate && (
                            <p className="text-sm">
                              <span className="font-medium">Purchase Date:</span>{" "}
                              {new Date(reg.purchaseDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />

      {/* 2FA Verification Dialog */}
      <Dialog open={show2FADialog} onOpenChange={setShow2FADialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify Your Identity</DialogTitle>
            <DialogDescription>
              We've sent a 6-digit verification code to your email. Please enter it below to complete the password change.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="code">Verification Code</Label>
              <Input
                id="code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
                className="text-center text-2xl tracking-widest"
              />
            </div>
          </div>
          <div className="flex items-center justify-between py-2">
            <Button
              variant="link"
              onClick={() => resendPasswordChange2FAMutation.mutate()}
              disabled={resendPasswordChange2FAMutation.isPending}
              className="text-sm px-0"
            >
              {resendPasswordChange2FAMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                  Sending...
                </>
              ) : (
                "Resend Code"
              )}
            </Button>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShow2FADialog(false);
                setVerificationCode("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleVerify2FA}
              disabled={completePasswordChangeMutation.isPending || verificationCode.length !== 6}
            >
              {completePasswordChangeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
