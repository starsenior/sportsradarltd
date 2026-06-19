import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Mail, Clock, ShoppingCart, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function AdminAbandonedCarts() {

  const { data: carts, isLoading, refetch } = trpc.abandonedCarts.getAll.useQuery();
  const sendEmailMutation = trpc.abandonedCarts.sendFollowUpEmail.useMutation();

  const handleSendEmail = async (cartId: number, emailType: "second" | "third") => {
    try {
      await sendEmailMutation.mutateAsync({ cartId, emailType });
      toast.success("Follow-up email sent successfully");
      refetch();
    } catch (error) {
      toast.error("Failed to send email");
    }
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "Not sent";
    return new Date(date).toLocaleString();
  };

  const getTimeSinceAbandonment = (abandonedAt: Date | string) => {
    const now = new Date();
    const abandoned = new Date(abandonedAt);
    const hours = Math.floor((now.getTime() - abandoned.getTime()) / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  };

  const canSendSecondEmail = (cart: any) => {
    if (!cart.firstEmailSentAt || cart.secondEmailSentAt) return false;
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return new Date(cart.abandonedAt) < oneDayAgo;
  };

  const canSendThirdEmail = (cart: any) => {
    if (!cart.secondEmailSentAt || cart.thirdEmailSentAt) return false;
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return new Date(cart.abandonedAt) < oneWeekAgo;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading abandoned carts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {/* Back to Admin Button */}
      <div className="mb-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Dashboard
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <ShoppingCart className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Abandoned Carts</h1>
          <p className="text-muted-foreground">
            Track and recover abandoned shopping carts
          </p>
        </div>
      </div>

      {!carts || carts.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No abandoned carts found</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Abandoned</TableHead>
                <TableHead>Email Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {carts.map((cart) => (
                <TableRow key={cart.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{cart.customerName || "Unknown"}</div>
                      <div className="text-sm text-muted-foreground">{cart.email || "No email"}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {cart.cartItems.length} item{cart.cartItems.length > 1 ? 's' : ''}
                      <div className="text-xs text-muted-foreground mt-1">
                        {cart.cartItems.slice(0, 2).map((item: any, i: number) => (
                          <div key={i}>{item.productName} x{item.quantity}</div>
                        ))}
                        {cart.cartItems.length > 2 && (
                          <div>+{cart.cartItems.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    ${parseFloat(cart.subtotal).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{getTimeSinceAbandonment(cart.abandonedAt)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {cart.firstEmailSentAt ? (
                          <Badge variant="secondary" className="text-xs">
                            1st: {formatDate(cart.firstEmailSentAt)}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            1st: Pending
                          </Badge>
                        )}
                      </div>
                      {cart.secondEmailSentAt && (
                        <Badge variant="secondary" className="text-xs">
                          2nd: {formatDate(cart.secondEmailSentAt)}
                        </Badge>
                      )}
                      {cart.thirdEmailSentAt && (
                        <Badge variant="secondary" className="text-xs">
                          3rd: {formatDate(cart.thirdEmailSentAt)}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-2">
                      {canSendSecondEmail(cart) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSendEmail(cart.id, "second")}
                          disabled={sendEmailMutation.isPending}
                        >
                          <Mail className="h-4 w-4 mr-2" />
                          Send 1-Day Email
                        </Button>
                      )}
                      {canSendThirdEmail(cart) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSendEmail(cart.id, "third")}
                          disabled={sendEmailMutation.isPending}
                        >
                          <Mail className="h-4 w-4 mr-2" />
                          Send 1-Week Email
                        </Button>
                      )}
                      {!canSendSecondEmail(cart) && !canSendThirdEmail(cart) && (
                        <span className="text-xs text-muted-foreground">
                          {cart.thirdEmailSentAt ? "All emails sent" : "Waiting..."}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Card className="mt-6 p-6">
        <h2 className="text-lg font-semibold mb-4">Email Schedule</h2>
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">1st Email</Badge>
            <span>Sent automatically 1 hour after cart abandonment</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">2nd Email</Badge>
            <span>Manual send available 1 day after abandonment</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">3rd Email</Badge>
            <span>Manual send available 1 week after abandonment</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
