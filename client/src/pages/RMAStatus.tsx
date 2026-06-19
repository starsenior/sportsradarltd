import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Package, Clock, CheckCircle, Truck, AlertCircle, CreditCard, Send } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  submitted: { label: "Submitted", color: "bg-blue-100 text-blue-800", icon: <Clock className="w-4 h-4" /> },
  received: { label: "Received", color: "bg-purple-100 text-purple-800", icon: <Package className="w-4 h-4" /> },
  evaluating: { label: "Under Evaluation", color: "bg-yellow-100 text-yellow-800", icon: <Search className="w-4 h-4" /> },
  pending_payment: { label: "Pending Payment", color: "bg-orange-100 text-orange-800", icon: <CreditCard className="w-4 h-4" /> },
  paid: { label: "Payment Received", color: "bg-green-100 text-green-800", icon: <CheckCircle className="w-4 h-4" /> },
  repairing: { label: "In Repair", color: "bg-indigo-100 text-indigo-800", icon: <Package className="w-4 h-4" /> },
  completed: { label: "Repair Complete", color: "bg-teal-100 text-teal-800", icon: <CheckCircle className="w-4 h-4" /> },
  shipping: { label: "Shipped", color: "bg-cyan-100 text-cyan-800", icon: <Truck className="w-4 h-4" /> },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800", icon: <CheckCircle className="w-4 h-4" /> },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800", icon: <AlertCircle className="w-4 h-4" /> },
};

export default function RMAStatus() {
  const [rmaNumber, setRmaNumber] = useState("");
  const [email, setEmail] = useState("");
  const [searched, setSearched] = useState(false);
  
  const [trackingInput, setTrackingInput] = useState("");
  const [carrierInput, setCarrierInput] = useState("");
  
  const { data: rmaStatus, isLoading, error, refetch } = trpc.rma.getStatus.useQuery(
    { rmaNumber, email },
    { enabled: false }
  );
  
  const updateTrackingMutation = trpc.rma.updateCustomerTracking.useMutation({
    onSuccess: () => {
      toast.success("Tracking number updated successfully!");
      refetch();
      setTrackingInput("");
      setCarrierInput("");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update tracking number");
    },
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmaNumber || !email) {
      toast.error("Please enter both RMA number and email");
      return;
    }
    setSearched(true);
    refetch();
  };

  const getStatusInfo = (status: string) => {
    return statusConfig[status] || { label: status, color: "bg-gray-100 text-gray-800", icon: <Clock className="w-4 h-4" /> };
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 container py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Check RMA Status</h1>
            <p className="text-gray-600 mt-2">
              Enter your RMA number and email to track your return
            </p>
          </div>
          
          <Card className="mb-8">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rmaNumber">RMA Number</Label>
                    <Input
                      id="rmaNumber"
                      value={rmaNumber}
                      onChange={(e) => setRmaNumber(e.target.value)}
                      placeholder="e.g., RMA-2025-00001"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  <Search className="w-4 h-4 mr-2" />
                  {isLoading ? "Searching..." : "Check Status"}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          {searched && error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 text-red-700">
                  <AlertCircle className="w-5 h-5" />
                  <p>RMA not found. Please check your RMA number and email address.</p>
                </div>
              </CardContent>
            </Card>
          )}
          
          {rmaStatus && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>RMA #{rmaStatus.rmaNumber}</CardTitle>
                    <CardDescription>
                      Submitted on {new Date(rmaStatus.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusInfo(rmaStatus.status).color}>
                    <span className="flex items-center gap-1">
                      {getStatusInfo(rmaStatus.status).icon}
                      {getStatusInfo(rmaStatus.status).label}
                    </span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Warranty Status */}
                {rmaStatus.isWarrantyCovered !== null && (
                  <div className={`p-4 rounded-lg ${rmaStatus.isWarrantyCovered ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
                    <p className={rmaStatus.isWarrantyCovered ? 'text-green-800' : 'text-amber-800'}>
                      <strong>Warranty Status:</strong> {rmaStatus.isWarrantyCovered ? 'Covered under warranty' : 'Not covered under warranty'}
                    </p>
                    {!rmaStatus.isWarrantyCovered && rmaStatus.totalCharges && parseFloat(rmaStatus.totalCharges) > 0 && (
                      <p className="text-amber-800 mt-1">
                        <strong>Estimated Charges:</strong> ${parseFloat(rmaStatus.totalCharges).toFixed(2)}
                      </p>
                    )}
                  </div>
                )}
                
                {/* Payment Status */}
                {rmaStatus.paymentStatus && rmaStatus.paymentStatus !== 'not_required' && (
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <p className="text-blue-800">
                      <strong>Payment Status:</strong> {
                        rmaStatus.paymentStatus === 'pending' ? 'Payment Required' :
                        rmaStatus.paymentStatus === 'paid' ? 'Paid' :
                        rmaStatus.paymentStatus === 'refunded' ? 'Refunded' :
                        rmaStatus.paymentStatus
                      }
                    </p>
                    {rmaStatus.paymentStatus === 'pending' && (
                      <Button className="mt-2" size="sm">
                        <CreditCard className="w-4 h-4 mr-2" />
                        Pay Now
                      </Button>
                    )}
                  </div>
                )}
                
                {/* Customer Return Tracking */}
                {rmaStatus.status === 'submitted' && (
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <h4 className="font-semibold text-blue-900 mb-3">Add Your Return Tracking</h4>
                    <p className="text-sm text-blue-700 mb-3">
                      Please enter the tracking number for your return shipment so we can track when your item arrives.
                    </p>
                    {rmaStatus.customerReturnTrackingNumber ? (
                      <div className="bg-white p-3 rounded border">
                        <p className="text-blue-800">
                          <strong>Your Tracking:</strong> {rmaStatus.customerReturnTrackingNumber}
                          {rmaStatus.customerReturnCarrier && ` (${rmaStatus.customerReturnCarrier})`}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <Select value={carrierInput} onValueChange={setCarrierInput}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select carrier" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UPS">UPS</SelectItem>
                              <SelectItem value="FedEx">FedEx</SelectItem>
                              <SelectItem value="USPS">USPS</SelectItem>
                              <SelectItem value="DHL">DHL</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            value={trackingInput}
                            onChange={(e) => setTrackingInput(e.target.value)}
                            placeholder="Enter tracking number"
                            className="md:col-span-2"
                          />
                        </div>
                        <Button
                          onClick={() => {
                            if (!trackingInput || !carrierInput) {
                              toast.error("Please enter both carrier and tracking number");
                              return;
                            }
                            updateTrackingMutation.mutate({
                              rmaNumber,
                              email,
                              trackingNumber: trackingInput,
                              carrier: carrierInput,
                            });
                          }}
                          disabled={updateTrackingMutation.isPending || !trackingInput || !carrierInput}
                          size="sm"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          {updateTrackingMutation.isPending ? "Saving..." : "Submit Tracking"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Return Tracking Info (show after submitted) */}
                {rmaStatus.customerReturnTrackingNumber && rmaStatus.status !== 'submitted' && (
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <p className="text-blue-800">
                      <strong>Your Return Tracking:</strong> {rmaStatus.customerReturnTrackingNumber}
                      {rmaStatus.customerReturnCarrier && ` (${rmaStatus.customerReturnCarrier})`}
                    </p>
                  </div>
                )}
                
                {/* Outbound Tracking Info (repair shipped back) */}
                {rmaStatus.trackingNumber && (
                  <div className="p-4 rounded-lg bg-cyan-50 border border-cyan-200">
                    <p className="text-cyan-800">
                      <strong>Return Shipment Tracking:</strong> {rmaStatus.trackingNumber}
                      {rmaStatus.trackingCarrier && ` (${rmaStatus.trackingCarrier})`}
                    </p>
                  </div>
                )}
                
                {/* Items */}
                <div>
                  <h3 className="font-semibold mb-3">Items</h3>
                  <div className="space-y-2">
                    {rmaStatus.items.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{item.modelNumber}</p>
                          <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                        </div>
                        <Badge variant="outline">{item.itemStatus}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Status History */}
                <div>
                  <h3 className="font-semibold mb-3">Status History</h3>
                  <div className="space-y-3">
                    {rmaStatus.statusHistory.map((history, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-2 h-2 mt-2 rounded-full bg-primary" />
                        <div>
                          <p className="font-medium">{getStatusInfo(history.status).label}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(history.date).toLocaleString()}
                          </p>
                          {history.notes && (
                            <p className="text-sm text-gray-600 mt-1">{history.notes}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
