import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Package, ShieldCheck, ShoppingCart, Calendar, MapPin, CreditCard, AlertCircle, CheckCircle2, Clock, Truck, Wrench, DollarSign, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

// RMA Section Component
function RmaSection({ email }: { email?: string }) {
  const { data: rmas = [], isLoading } = trpc.rma.getMyRmas.useQuery(undefined, {
    enabled: !!email,
  });

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; label: string }> = {
      submitted: { variant: "outline", label: "Submitted" },
      received: { variant: "secondary", label: "Received" },
      evaluating: { variant: "secondary", label: "Under Evaluation" },
      pending_payment: { variant: "destructive", label: "Payment Required" },
      paid: { variant: "default", label: "Paid" },
      repairing: { variant: "secondary", label: "Repairing" },
      completed: { variant: "default", label: "Repair Complete" },
      shipping: { variant: "default", label: "Shipping" },
      delivered: { variant: "default", label: "Delivered" },
      cancelled: { variant: "destructive", label: "Cancelled" },
    };
    const config = statusConfig[status] || { variant: "outline", label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatCurrency = (amount: string | number | null) => {
    if (!amount) return "$0.00";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
      typeof amount === 'string' ? parseFloat(amount) : amount
    );
  };

  if (isLoading) {
    return <div className="text-center py-4 text-sm text-muted-foreground">Loading RMA requests...</div>;
  }

  if (rmas.length === 0) {
    return (
      <div className="text-center py-6">
        <Wrench className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
        <h3 className="text-sm font-semibold mb-1">No RMA requests</h3>
        <p className="text-xs text-muted-foreground mb-2">Need to return or repair a product? Submit an RMA request.</p>
        <Link href="/support/rma">
          <Button size="sm">Request RMA</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-80 overflow-y-auto">
      {rmas.map((rma) => (
        <div key={rma.id} className="border rounded-lg p-3">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="font-semibold text-sm">RMA #{rma.rmaNumber}</h3>
              <p className="text-xs text-muted-foreground">Submitted {formatDate(rma.createdAt)}</p>
            </div>
            {getStatusBadge(rma.status)}
          </div>

          {/* Items */}
          <div className="text-xs mb-2">
            <p className="font-medium text-muted-foreground mb-1">Items:</p>
            {rma.items.map((item, idx) => (
              <div key={idx} className="ml-2">
                • {item.modelNumber} (Qty: {item.quantity}) - {item.itemStatus || 'Pending'}
              </div>
            ))}
          </div>

          {/* Estimate/Charges Info */}
          {rma.status === 'evaluating' && rma.evaluatedAt && (
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded p-2 mb-2">
              <div className="flex items-center gap-1 text-blue-800 dark:text-blue-200 text-xs font-medium">
                <CheckCircle2 className="h-3 w-3" />
                Evaluation Complete
              </div>
              {rma.evaluationNotes && (
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">{rma.evaluationNotes}</p>
              )}
            </div>
          )}

          {/* Payment Required */}
          {rma.status === 'pending_payment' && (
            <div className="bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded p-2 mb-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1 text-orange-800 dark:text-orange-200 text-xs font-medium">
                    <DollarSign className="h-3 w-3" />
                    Payment Required: {formatCurrency(rma.totalCharges)}
                  </div>
                  {rma.chargeItems.length > 0 && (
                    <div className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                      {rma.chargeItems.map((ci, idx) => (
                        <div key={idx}>• {ci.description}: {formatCurrency(ci.totalPrice)}</div>
                      ))}
                    </div>
                  )}
                </div>
                {rma.paymentUrl && (
                  <Button size="sm" variant="default" className="bg-orange-600 hover:bg-orange-700" asChild>
                    <a href={rma.paymentUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Pay Now
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Warranty Status */}
          {rma.isWarrantyCovered !== null && (
            <div className={`text-xs mb-2 ${rma.isWarrantyCovered ? 'text-green-600' : 'text-orange-600'}`}>
              {rma.isWarrantyCovered ? '✓ Covered under warranty' : '⚠ Not covered under warranty'}
            </div>
          )}

          {/* Tracking Info */}
          {rma.trackingNumber && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded p-2 mb-2">
              <div className="flex items-center gap-1 text-green-800 dark:text-green-200 text-xs font-medium">
                <Truck className="h-3 w-3" />
                Shipped Back to You
              </div>
              <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                {rma.trackingCarrier}: {rma.trackingNumber}
              </p>
            </div>
          )}

          {/* Timeline */}
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            {rma.receivedAt && <span>Received: {formatDate(rma.receivedAt)}</span>}
            {rma.repairedAt && <span>• Repaired: {formatDate(rma.repairedAt)}</span>}
            {rma.shippedDate && <span>• Shipped: {formatDate(rma.shippedDate)}</span>}
            {rma.deliveredDate && <span>• Delivered: {formatDate(rma.deliveredDate)}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

interface CustomerDashboardProps {
  customer: any;
  user: any;
}

export default function CustomerDashboard({ customer, user }: CustomerDashboardProps) {
  const { data: orders = [] } = trpc.orders.getByCustomer.useQuery(
    { customerId: customer?.id || 0 },
    { enabled: !!customer?.id }
  );
  
  const { data: registrations = [] } = trpc.registrations.getByCustomer.useQuery(
    undefined,
    { enabled: !!user }
  );
  
  const { addItem } = useCart();
  const utils = trpc.useUtils();

  // Calculate warranty status
  const getWarrantyStatus = (purchaseDate: string, warrantyYears: number = 1) => {
    const purchase = new Date(purchaseDate);
    const warrantyEnd = new Date(purchase);
    warrantyEnd.setFullYear(warrantyEnd.getFullYear() + warrantyYears);
    
    const now = new Date();
    const daysRemaining = Math.floor((warrantyEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining < 0) {
      return { status: 'expired', daysRemaining: 0, endDate: warrantyEnd, color: 'text-destructive' };
    } else if (daysRemaining <= 30) {
      return { status: 'expiring', daysRemaining, endDate: warrantyEnd, color: 'text-orange-600' };
    } else {
      return { status: 'active', daysRemaining, endDate: warrantyEnd, color: 'text-green-600' };
    }
  };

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
            productId: typeof product.productId === 'string' ? parseInt(product.productId) : product.productId,
            name: product.name,
            price: parseFloat(product.price),
            image: product.images ? JSON.parse(product.images)[0] : '',
            category: product.category || '',
            quantity: item.quantity,
          });
        }
      }
      
      toast.success(`Added ${items.length} item(s) to cart`);
    } catch (error) {
      toast.error("Failed to reorder items");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const incompleteRegistrations = registrations.filter(r => r.status === 'incomplete');

  return (
    <div className="space-y-4">
      {/* Welcome Section with Manage Account Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-1">Welcome back, {user.name}!</h1>
          <p className="text-sm text-muted-foreground">Manage your orders, registered products, and warranty information</p>
        </div>
        <div className="flex gap-2">
          <Link href="/account/settings">
            <Button variant="default" size="sm">
              Manage Account
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => {
            sessionStorage.removeItem('auth_token');
            window.location.href = '/account';
          }}>
            Sign Out
          </Button>
        </div>
      </div>

      {/* Incomplete Registrations Alert Banner */}
      {incompleteRegistrations.length > 0 && (
        <div className="bg-orange-50 dark:bg-orange-950 border-2 border-orange-200 dark:border-orange-800 rounded-lg p-3">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <AlertCircle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-orange-900 dark:text-orange-100 mb-1">
                {incompleteRegistrations.length} Product Registration{incompleteRegistrations.length > 1 ? 's' : ''} Incomplete
              </h3>
              <p className="text-xs text-orange-800 dark:text-orange-200 mb-2">
                You have {incompleteRegistrations.length} product registration{incompleteRegistrations.length > 1 ? 's' : ''} waiting for proof of purchase. 
                Upload your receipt or invoice to activate your warranty coverage.
              </p>
              <Link href="/my-registrations">
                <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white">
                  Upload Proof of Purchase Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-2 pb-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Orders</p>
                <p className="text-base font-bold">{orders.length}</p>
              </div>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-2 pb-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Registered Products</p>
                <p className="text-base font-bold">{registrations.length}</p>
              </div>
              <Package className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-2 pb-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active Warranties</p>
                <p className="text-base font-bold">
                  {registrations.filter(r => getWarrantyStatus(r.purchaseDate).status !== 'expired').length}
                </p>
              </div>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Registered Products & Warranty Status */}
      <Card>
        <CardHeader className="py-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4" />
                Registered Products & Warranty Status
              </CardTitle>
              <CardDescription className="text-xs">View your registered products and warranty coverage</CardDescription>
            </div>
            <div className="flex gap-2">
              <Link href="/my-registrations">
                <Button variant="outline" size="sm" className="text-xs px-2 py-1 h-7">View All</Button>
              </Link>
              <Link href="/register-product">
                <Button variant="default" size="sm" className="text-xs px-3 py-1 h-7">Register New Product</Button>
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent className="py-3">
          {registrations.length === 0 ? (
            <div className="text-center py-6">
              <Package className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
              <h3 className="text-sm font-semibold mb-1">No registered products yet</h3>
              <p className="text-xs text-muted-foreground mb-2">Register your products to activate warranty coverage</p>
              <Link href="/register-product">
                <Button>Register Your First Product</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {registrations.map((registration: any) => {
                const warranty = getWarrantyStatus(registration.purchaseDate);
                return (
                  <div key={registration.id} className="border rounded-lg p-3">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-sm">{registration.modelNumber}</h3>
                          {warranty.status === 'active' && (
                            <Badge className="bg-green-100 text-green-800 border-green-200">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Active Warranty
                            </Badge>
                          )}
                          {warranty.status === 'expiring' && (
                            <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                              <Clock className="h-3 w-3 mr-1" />
                              Expiring Soon
                            </Badge>
                          )}
                          {warranty.status === 'expired' && (
                            <Badge variant="destructive">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Expired
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Registration: {registration.registrationNumber}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      <div className="space-y-2">
                        {registration.serialNumber && (
                          <div className="flex items-start gap-2">
                            <Package className="h-4 w-4 mt-0.5 text-muted-foreground" />
                            <div>
                              <p className="text-muted-foreground">Serial Number</p>
                              <p className="font-medium">{registration.serialNumber}</p>
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-start gap-2">
                          <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Purchase Date</p>
                            <p className="font-medium">{formatDate(registration.purchaseDate)}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Purchased From</p>
                            <p className="font-medium">{registration.purchaseLocation}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <ShieldCheck className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Warranty Status</p>
                            <p className={`font-medium ${warranty.color}`}>
                              {warranty.status === 'active' && `Active (${warranty.daysRemaining} days remaining)`}
                              {warranty.status === 'expiring' && `Expiring in ${warranty.daysRemaining} days`}
                              {warranty.status === 'expired' && 'Expired'}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-2">
                          <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Warranty Expires</p>
                            <p className="font-medium">{formatDate(warranty.endDate.toISOString())}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-2">
                          <Package className="h-4 w-4 mt-0.5 text-muted-foreground" />
                          <div>
                            <p className="text-muted-foreground">Primary Use</p>
                            <p className="font-medium">{registration.primaryUse}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {registration.proofOfPurchaseUrl && (
                      <div className="mt-3 pt-3 border-t">
                        <a 
                          href={registration.proofOfPurchaseUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          View Proof of Purchase →
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* RMA Requests */}
      <Card>
        <CardHeader className="py-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4" />
                RMA Requests
              </CardTitle>
              <CardDescription className="text-xs">Track your return and repair requests</CardDescription>
            </div>
            <Link href="/support/rma">
              <Button variant="default" size="sm" className="text-xs px-3 py-1 h-7">Request New RMA</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="py-3">
          <RmaSection email={user?.email} />
        </CardContent>
      </Card>

      {/* Order History */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShoppingCart className="h-4 w-4" />
            Order History
          </CardTitle>
          <CardDescription className="text-xs">View and track your recent orders</CardDescription>
        </CardHeader>
        <CardContent className="py-3">
          {orders.length === 0 ? (
            <div className="text-center py-6">
              <ShoppingCart className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
              <h3 className="text-sm font-semibold mb-1">No orders yet</h3>
              <p className="text-xs text-muted-foreground mb-2">Start shopping to see your order history</p>
              <Link href="/products">
                <Button>Browse Products</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {orders.map((order: any) => (
                <div key={order.id} className="border rounded-lg p-3">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-sm">Order {order.orderNumber}</h3>
                      <p className="text-xs text-muted-foreground">
                        Placed on {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <Badge variant={
                      order.status === 'delivered' ? 'default' :
                      order.status === 'shipped' ? 'secondary' :
                      order.status === 'processing' ? 'outline' :
                      'destructive'
                    }>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs mb-2">
                    <div className="flex items-start gap-2">
                      <CreditCard className="h-4 w-4 mt-0.5 text-muted-foreground" />
                      <div>
                        <p className="text-muted-foreground">Total Amount</p>
                        <p className="font-medium text-sm">{formatCurrency(order.total)}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                      <div>
                        <p className="text-muted-foreground">Shipping Address</p>
                        <p className="font-medium">
                          {order.shippingAddress1}, {order.shippingCity}, {order.shippingState} {order.shippingZip}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Order Timeline - Shipped and Delivered Status */}
                  {(order.shippedAt || order.deliveredAt) && (
                    <div className="mb-3 p-3 bg-muted/50 rounded-md">
                      <div className="flex items-center gap-4 text-xs">
                        {order.shippedAt && (
                          <div className="flex items-center gap-2">
                            <Truck className="h-4 w-4 text-blue-600" />
                            <div>
                              <p className="font-medium">Shipped</p>
                              <p className="text-muted-foreground">{formatDate(order.shippedAt)}</p>
                            </div>
                          </div>
                        )}
                        {order.deliveredAt && (
                          <>
                            <div className="flex-1 border-t border-dashed border-muted-foreground/30" />
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                              <div>
                                <p className="font-medium">Delivered</p>
                                <p className="text-muted-foreground">{formatDate(order.deliveredAt)}</p>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {order.trackingNumber && (() => {
                    // Generate tracking URL based on carrier
                    const generateTrackingUrl = (carrier: string, trackingNumber: string) => {
                      const carrierLower = carrier?.toLowerCase() || '';
                      if (carrierLower.includes('ups')) {
                        return `https://www.ups.com/track?tracknum=${encodeURIComponent(trackingNumber)}`;
                      }
                      if (carrierLower.includes('usps') || carrierLower.includes('postal')) {
                        return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(trackingNumber)}`;
                      }
                      if (carrierLower.includes('fedex')) {
                        return `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(trackingNumber)}`;
                      }
                      if (carrierLower.includes('dhl')) {
                        return `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(trackingNumber)}`;
                      }
                      return `https://www.google.com/search?q=${encodeURIComponent(carrier)}+tracking+${encodeURIComponent(trackingNumber)}`;
                    };

                    const normalizeCarrierName = (carrier: string) => {
                      const carrierLower = carrier?.toLowerCase() || '';
                      if (carrierLower.includes('ups')) return 'UPS';
                      if (carrierLower.includes('usps') || carrierLower.includes('postal')) return 'USPS';
                      if (carrierLower.includes('fedex')) return 'FedEx';
                      if (carrierLower.includes('dhl')) return 'DHL';
                      return carrier;
                    };

                    const trackingUrl = generateTrackingUrl(order.trackingCarrier, order.trackingNumber);
                    const carrierName = normalizeCarrierName(order.trackingCarrier);

                    return (
                      <div className="mb-3 p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                          <Truck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">Package Shipped</p>
                        </div>
                        <p className="text-sm text-blue-800 dark:text-blue-200 mb-1">
                          <strong>Carrier:</strong> {carrierName}
                        </p>
                        <p className="text-sm text-blue-800 dark:text-blue-200 mb-1">
                          <strong>Tracking #:</strong> <span className="font-mono">{order.trackingNumber}</span>
                        </p>
                        {order.deliveryDate && (
                          <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
                            <strong>Delivered:</strong> {formatDate(order.deliveryDate)}
                          </p>
                        )}
                        {!order.deliveryDate && <div className="mb-3" />}
                        <Button 
                          variant="default" 
                          size="sm"
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          asChild
                        >
                          <a 
                            href={trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Truck className="mr-2 h-4 w-4" />
                            Track Package
                          </a>
                        </Button>
                      </div>
                    );
                  })()}

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleReorder(order.id)}
                    >
                      Reorder
                    </Button>
                    {/* Tracking button moved to tracking info box above */}
                    {false && order.trackingNumber && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        asChild
                      >
                        <a 
                          href="#"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Track Package
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
