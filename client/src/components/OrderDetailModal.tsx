import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Package, X, Truck, AlertCircle } from "lucide-react";
import MultiTrackingManager from "@/components/MultiTrackingManager";

interface OrderDetailModalProps {
  orderId: number | null;
  onClose: () => void;
}

export default function OrderDetailModal({ orderId, onClose }: OrderDetailModalProps) {
  const [cancelItemDialog, setCancelItemDialog] = useState<{ open: boolean; itemId: number | null }>({ open: false, itemId: null });
  const [cancelOrderDialog, setCancelOrderDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [shipItemDialog, setShipItemDialog] = useState<{ open: boolean; itemId: number | null }>({ open: false, itemId: null });
  const [shipmentTracking, setShipmentTracking] = useState("");

  const { data: order, refetch } = trpc.orders.getById.useQuery(
    { orderId: orderId! },
    { enabled: !!orderId }
  );

  const { data: orderItems } = trpc.orders.getOrderItems.useQuery(
    { orderId: orderId! },
    { enabled: !!orderId }
  );

  // Cancel order item mutation not implemented in backend
  // const cancelOrderItemMutation = trpc.orders.cancelOrderItem.useMutation({
  //   onSuccess: () => {
  //     toast.success("Item cancelled and refund processed");
  //     refetch();
  //     setCancelItemDialog({ open: false, itemId: null });
  //     setCancelReason("");
  //   },
  //   onError: (error: any) => {
  //     toast.error(`Error cancelling item: ${error.message}`);
  //   },
  // });

  const cancelOrderMutation = trpc.orders.cancelOrder.useMutation({
    onSuccess: () => {
      toast.success("Order cancelled and full refund processed");
      refetch();
      setCancelOrderDialog(false);
      setCancelReason("");
      onClose();
    },
    onError: (error: any) => {
      toast.error(`Error cancelling order: ${error.message}`);
    },
  });

  const markItemShippedMutation = trpc.orders.markItemShipped.useMutation({
    onSuccess: () => {
      toast.success("Item marked as shipped");
      refetch();
      setShipItemDialog({ open: false, itemId: null });
      setShipmentTracking("");
    },
    onError: (error: any) => {
      toast.error(`Error marking item as shipped: ${error.message}`);
    },
  });

  const handleCancelItem = () => {
    if (!cancelItemDialog.itemId || !cancelReason.trim()) {
      toast.error("Please provide a cancellation reason");
      return;
    }
    // cancelOrderItemMutation.mutate({
    //   orderItemId: cancelItemDialog.itemId,
    //   reason: cancelReason,
    // });
    toast.error("Cancel item feature not implemented yet");
  };

  const handleCancelOrder = () => {
    if (!orderId || !cancelReason.trim()) {
      toast.error("Please provide a cancellation reason");
      return;
    }
    cancelOrderMutation.mutate({
      orderId,
      reason: cancelReason,
    });
  };

  const handleMarkItemShipped = () => {
    if (!shipItemDialog.itemId) return;
    markItemShippedMutation.mutate({
      orderItemId: shipItemDialog.itemId,
      trackingNumber: shipmentTracking || undefined,
    });
  };

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
      processing: "bg-blue-100 text-blue-800 border-blue-300",
      shipped: "bg-green-100 text-green-800 border-green-300",
      cancelled: "bg-red-100 text-red-800 border-red-300",
    };
    return (
      <Badge className={`${statusColors[status] || "bg-gray-100 text-gray-800"} border`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (!order) return null;

  return (
    <>
      <Dialog open={!!orderId} onOpenChange={() => onClose()}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Order Details - {order.orderNumber}</span>
              {getStatusBadge(order.status)}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Order Summary */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Customer</p>
                <p className="font-medium">{order.shippingName}</p>
                {/* <p className="text-sm">{order.customerEmail}</p> */}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Order Date</p>
                <p className="font-medium">{new Date(order.createdAt).toLocaleDateString()}</p>
                <p className="text-sm text-muted-foreground mt-2">Payment Status</p>
                <p className="font-medium capitalize">{order.paymentStatus}</p>
              </div>
            </div>

            {/* Order Items */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Package className="h-4 w-4" />
                Order Items
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderItems?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-medium">{item.productName}</p>
                            <p className="text-xs text-muted-foreground">SKU: {item.sku}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${parseFloat(item.price).toFixed(2)}</TableCell>
                      <TableCell>
                        {item.cancelled ? (
                          <Badge variant="destructive">Cancelled</Badge>
                        ) : (
                          <Badge variant="secondary">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {!item.cancelled && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setCancelItemDialog({ open: true, itemId: item.id })}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Order Totals */}
            <div className="border-t pt-4">
              <div className="flex justify-between mb-2">
                <span>Subtotal:</span>
                <span>${parseFloat(order.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Tax:</span>
                <span>${parseFloat(order.tax).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Shipping:</span>
                <span>${parseFloat(order.shippingCost).toFixed(2)}</span>
              </div>
              {order.refundAmount && parseFloat(order.refundAmount) > 0 && (
                <div className="flex justify-between mb-2 text-red-600">
                  <span>Refunded:</span>
                  <span>-${parseFloat(order.refundAmount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total:</span>
                <span>${parseFloat(order.total).toFixed(2)}</span>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-semibold mb-2">Shipping Address</h4>
              <p>{order.shippingName}</p>
              <p>{order.shippingAddress1}</p>
              {order.shippingAddress2 && <p>{order.shippingAddress2}</p>}
              <p>{order.shippingCity}, {order.shippingState} {order.shippingZip}</p>
              <p>{order.shippingCountry}</p>
            </div>

            {/* Multi-Tracking Manager */}
            {order.status !== 'cancelled' && order.deliveryMethod === 'shipped' && (
              <div className="border-t pt-4">
                <MultiTrackingManager 
                  orderId={orderId!} 
                  orderCarrier={order.trackingCarrier}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            {order.status !== 'cancelled' && (
              <Button
                variant="destructive"
                onClick={() => setCancelOrderDialog(true)}
              >
                Cancel Entire Order
              </Button>
            )}
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Item Dialog */}
      <Dialog open={cancelItemDialog.open} onOpenChange={(open) => setCancelItemDialog({ open, itemId: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Cancel Order Item
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will cancel the selected item and process a partial refund to the customer's payment method.
            </p>
            <div>
              <Label htmlFor="cancel-reason">Cancellation Reason *</Label>
              <Textarea
                id="cancel-reason"
                placeholder="Enter reason for cancellation (e.g., Out of stock, Customer request, etc.)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelItemDialog({ open: false, itemId: null })}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelItem}
              disabled={!cancelReason.trim()}
            >
              Cancel Item & Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelOrderDialog} onOpenChange={setCancelOrderDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Cancel Entire Order
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will cancel all items in this order and process a full refund to the customer's payment method.
            </p>
            <div>
              <Label htmlFor="cancel-order-reason">Cancellation Reason *</Label>
              <Textarea
                id="cancel-order-reason"
                placeholder="Enter reason for cancellation (e.g., Unable to fulfill, Customer request, etc.)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOrderDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelOrder}
              disabled={cancelOrderMutation.isPending || !cancelReason.trim()}
            >
              {cancelOrderMutation.isPending ? "Processing..." : "Cancel Order & Refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Item Shipped Dialog */}
      <Dialog open={shipItemDialog.open} onOpenChange={(open) => setShipItemDialog({ open, itemId: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Mark Item as Shipped
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Mark this item as shipped. You can optionally add a tracking number.
            </p>
            <div>
              <Label htmlFor="tracking-number">Tracking Number (Optional)</Label>
              <Input
                id="tracking-number"
                placeholder="Enter tracking number"
                value={shipmentTracking}
                onChange={(e) => setShipmentTracking(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShipItemDialog({ open: false, itemId: null })}>
              Cancel
            </Button>
            <Button
              onClick={handleMarkItemShipped}
              disabled={markItemShippedMutation.isPending}
            >
              {markItemShippedMutation.isPending ? "Processing..." : "Mark as Shipped"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
