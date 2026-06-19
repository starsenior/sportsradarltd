import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Gift, Calendar, CheckCircle, XCircle, Send, Users } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

// Manual Customer Selection Component
function ManualCustomerSelection() {
  const [selectedCustomers, setSelectedCustomers] = useState<number[]>([]);
  const { data: eligibleCustomers, refetch } = trpc.reviewRequests.getEligibleCustomers.useQuery();
  const sendRequestsMutation = trpc.reviewRequests.sendManualRequests.useMutation({
    onSuccess: (result) => {
      toast.success(`Review requests sent: ${result.sent} successful, ${result.failed} failed`);
      if (result.errors.length > 0) {
        result.errors.forEach(error => toast.error(error));
      }
      setSelectedCustomers([]);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to send review requests: ${error.message}`);
    },
  });

  const handleToggleCustomer = (customerId: number) => {
    setSelectedCustomers(prev => 
      prev.includes(customerId) 
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  const handleSelectAll = () => {
    if (!eligibleCustomers) return;
    const selectableCustomers = eligibleCustomers.filter(
      c => !c.hasLeftReview && !c.emailedWithin30Days
    );
    setSelectedCustomers(selectableCustomers.map(c => c.id));
  };

  const handleDeselectAll = () => {
    setSelectedCustomers([]);
  };

  const handleSendRequests = async () => {
    if (selectedCustomers.length === 0) {
      toast.error("Please select at least one customer");
      return;
    }

    if (!confirm(`Send review request emails to ${selectedCustomers.length} customer(s)?`)) {
      return;
    }

    await sendRequestsMutation.mutateAsync({ customerIds: selectedCustomers });
  };

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Manual Customer Selection
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="space-x-2">
            <Button size="sm" variant="outline" onClick={handleSelectAll}>
              Select All Eligible
            </Button>
            <Button size="sm" variant="outline" onClick={handleDeselectAll}>
              Deselect All
            </Button>
          </div>
          <Button 
            onClick={handleSendRequests} 
            disabled={selectedCustomers.length === 0 || sendRequestsMutation.isPending}
          >
            <Send className="h-4 w-4 mr-2" />
            Send to {selectedCustomers.length} Customer{selectedCustomers.length !== 1 ? 's' : ''}
          </Button>
        </div>

        {!eligibleCustomers ? (
          <div className="text-center py-8 text-muted-foreground">Loading customers...</div>
        ) : eligibleCustomers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No customers found.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Select</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Last Email Sent</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eligibleCustomers.map((customer) => {
                  const isDisabled = customer.hasLeftReview || customer.emailedWithin30Days;
                  const isSelected = selectedCustomers.includes(customer.id);

                  return (
                    <TableRow 
                      key={customer.id}
                      className={isDisabled ? "opacity-50" : ""}
                    >
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleCustomer(customer.id)}
                          disabled={isDisabled}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{customer.name}</TableCell>
                      <TableCell>{customer.email}</TableCell>
                      <TableCell>
                        {customer.lastEmailSent
                          ? new Date(customer.lastEmailSent).toLocaleDateString()
                          : "Never"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {customer.hasLeftReview && (
                            <Badge className="bg-green-100 text-green-800 border-green-300">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Has Review
                            </Badge>
                          )}
                          {customer.emailedWithin30Days && (
                            <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">
                              <Mail className="h-3 w-3 mr-1" />
                              Emailed Recently
                            </Badge>
                          )}
                          {!customer.hasLeftReview && !customer.emailedWithin30Days && (
                            <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                              Eligible
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminReviewRequests() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [discountPercent, setDiscountPercent] = useState("15");
  const [isSaving, setIsSaving] = useState(false);

  const { data: settings, refetch: refetchSettings } = trpc.siteSettings.get.useQuery(
    { key: "reviewDiscountPercent" },
    { enabled: user?.role === 'admin' }
  );

  const { data: customers } = trpc.customers.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });

  const updateSettingMutation = trpc.siteSettings.update.useMutation({
    onSuccess: () => {
      toast.success("Review discount percentage updated successfully");
      refetchSettings();
    },
    onError: (error) => {
      toast.error(`Failed to update setting: ${error.message}`);
    },
  });

  const handleSaveSettings = async () => {
    const percent = parseInt(discountPercent);
    if (isNaN(percent) || percent < 5 || percent > 50) {
      toast.error("Discount percentage must be between 5% and 50%");
      return;
    }

    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync({
        key: "reviewDiscountPercent",
        value: percent.toString(),
        description: "Discount percentage offered for customer reviews"
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Filter customers who have received review requests
  const customersWithReviewRequests = customers?.filter(c => c.reviewRequestSent) || [];
  const customersWithActiveDiscounts = customersWithReviewRequests.filter(c => 
    !c.reviewDiscountUsed && 
    c.reviewDiscountExpiresAt && 
    new Date(c.reviewDiscountExpiresAt) > new Date()
  );
  const customersWhoUsedDiscount = customersWithReviewRequests.filter(c => c.reviewDiscountUsed);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16">
          <div className="text-center">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16">
          <div className="max-w-md mx-auto text-center space-y-6">
            <h1 className="text-3xl font-bold mb-4">Access Denied</h1>
            <p className="text-muted-foreground mb-4">You must be an administrator to access this page.</p>
            <Button size="lg" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      <main className="flex-1 container py-8">
        <div className="mb-6">
          <Button variant="outline" asChild>
            <Link href="/admin">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Admin Dashboard
            </Link>
          </Button>
        </div>

        <h1 className="text-3xl font-bold mb-8">Review Request Management</h1>

        {/* Settings Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Review Discount Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="discountPercent">Discount Percentage for Reviews</Label>
              <div className="flex gap-4 items-end mt-2">
                <div className="flex-1 max-w-xs">
                  <Input
                    id="discountPercent"
                    type="number"
                    min="5"
                    max="50"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    placeholder="20"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Customers receive this discount for leaving a review (5-50%)
                  </p>
                </div>
                <Button onClick={handleSaveSettings} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-semibold mb-2">How It Works:</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Orders marked as "delivered" trigger review requests exactly 14 days later</li>
                <li>Customers receive an email with a unique discount code (REVIEW{discountPercent}-XXXXXXXX)</li>
                <li>Discount codes expire 30 days after being sent</li>
                <li>Codes can only be used once per customer</li>
                <li>Automated cron job runs daily to process eligible orders</li>
              </ol>
            </div>
          </CardContent>
        </Card>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8 scale-[0.6] origin-top">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Requests Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Mail className="h-8 w-8 text-blue-500" />
                <div className="text-3xl font-bold">{customersWithReviewRequests.length}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Discounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Gift className="h-8 w-8 text-green-500" />
                <div className="text-3xl font-bold">{customersWithActiveDiscounts.length}</div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Unused & not expired</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Discounts Redeemed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-8 w-8 text-purple-500" />
                <div className="text-3xl font-bold">{customersWhoUsedDiscount.length}</div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {customersWithReviewRequests.length > 0 
                  ? `${((customersWhoUsedDiscount.length / customersWithReviewRequests.length) * 100).toFixed(1)}% conversion rate`
                  : "No data yet"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Review Requests Table */}
        <Card className="scale-[0.6] origin-top">
          <CardHeader>
            <CardTitle>Review Request History</CardTitle>
          </CardHeader>
          <CardContent>
            {customersWithReviewRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No review requests have been sent yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Discount Code</TableHead>
                      <TableHead>Sent Date</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customersWithReviewRequests.map((customer) => {
                      const isExpired = customer.reviewDiscountExpiresAt && new Date(customer.reviewDiscountExpiresAt) < new Date();
                      const isUsed = customer.reviewDiscountUsed;
                      const isActive = !isUsed && !isExpired;

                      return (
                        <TableRow key={customer.id}>
                          <TableCell className="font-medium">{customer.name}</TableCell>
                          <TableCell>{customer.email}</TableCell>
                          <TableCell className="font-mono text-sm">{customer.reviewDiscountCode || "N/A"}</TableCell>
                          <TableCell>
                            {customer.reviewRequestSent 
                              ? new Date(customer.reviewRequestSent).toLocaleDateString()
                              : "N/A"}
                          </TableCell>
                          <TableCell>
                            {customer.reviewDiscountExpiresAt
                              ? new Date(customer.reviewDiscountExpiresAt).toLocaleDateString()
                              : "N/A"}
                          </TableCell>
                          <TableCell>
                            {isUsed ? (
                              <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Redeemed
                              </Badge>
                            ) : isExpired ? (
                              <Badge className="bg-gray-100 text-gray-800 border-gray-300">
                                <XCircle className="h-3 w-3 mr-1" />
                                Expired
                              </Badge>
                            ) : isActive ? (
                              <Badge className="bg-green-100 text-green-800 border-green-300">
                                <Calendar className="h-3 w-3 mr-1" />
                                Active
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-800">Unknown</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manual Customer Selection */}
        <ManualCustomerSelection />

        {/* Cron Job Setup Info */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Automated Processing Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Review requests are sent automatically via a cron job. See <code className="bg-muted px-2 py-1 rounded">CRON_SETUP.md</code> for setup instructions.
            </p>
            <div className="bg-muted p-4 rounded-lg">
              <p className="font-mono text-sm">
                0 9 * * * cd /home/ubuntu/sportsradarltd-website && node cron-review-requests.mjs
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Runs daily at 9 AM to process orders delivered 10-14 days ago
              </p>
            </div>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
