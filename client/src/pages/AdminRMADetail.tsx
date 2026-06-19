import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import DashboardLayout from "@/components/DashboardLayout";
import { useRoute, Link } from "wouter";
import { toast } from "sonner";
import { 
  ArrowLeft, Package, Clock, CheckCircle, Truck, AlertCircle, CreditCard, 
  Plus, Trash2, Edit, Save, Image, Mail, Wrench, Box, DollarSign, FileText
} from "lucide-react";

const statusConfig: Record<string, { label: string; color: string }> = {
  submitted: { label: "Submitted", color: "bg-blue-100 text-blue-800" },
  received: { label: "Received", color: "bg-purple-100 text-purple-800" },
  evaluating: { label: "Evaluating", color: "bg-yellow-100 text-yellow-800" },
  pending_payment: { label: "Pending Payment", color: "bg-orange-100 text-orange-800" },
  paid: { label: "Paid", color: "bg-green-100 text-green-800" },
  repairing: { label: "Repairing", color: "bg-indigo-100 text-indigo-800" },
  completed: { label: "Completed", color: "bg-teal-100 text-teal-800" },
  shipping: { label: "Shipping", color: "bg-cyan-100 text-cyan-800" },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800" },
};

export default function AdminRMADetail() {
  const [, params] = useRoute("/admin/rma/:id");
  const rmaId = parseInt(params?.id || "0");
  
  const [showAddChargeDialog, setShowAddChargeDialog] = useState(false);
  const [showAddPackageDialog, setShowAddPackageDialog] = useState(false);
  const [showMarkReceivedDialog, setShowMarkReceivedDialog] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [itemToMarkReceived, setItemToMarkReceived] = useState<any>(null);
  const [receivedCondition, setReceivedCondition] = useState<string>('as_described');
  const [receivedNotes, setReceivedNotes] = useState('');
  const [sendReceivedEmail, setSendReceivedEmail] = useState(true);
  
  const utils = trpc.useUtils();
  
  const { data: rma, isLoading } = trpc.rma.adminGetById.useQuery({ id: rmaId }, { enabled: rmaId > 0 });
  const { data: masterRepairItems } = trpc.rma.getActiveMasterRepairItems.useQuery();
  const { data: products } = trpc.products.getAll.useQuery();
  
  // Notes state
  const [notes, setNotes] = useState({
    adminNotes: "",
    evaluationNotes: "",
    repairNotes: "",
  });
  
  // Charge item state
  const [newCharge, setNewCharge] = useState({
    masterRepairItemId: 0,
    itemNumber: "",
    chargeType: "labor" as "labor" | "parts" | "shipping" | "other",
    description: "",
    quantity: 1,
    unitPrice: "",
  });
  
  // Package state
  const [newPackage, setNewPackage] = useState({
    description: "",
    length: 12,
    width: 10,
    height: 6,
    weight: 5,
    dimensionSource: "manual" as "manual" | "product",
    sourceProductId: 0,
  });

  // Mutations
  const updateStatusMutation = trpc.rma.adminUpdateStatus.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Status updated");
    },
  });

  const updateWarrantyMutation = trpc.rma.adminUpdateWarranty.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Warranty status updated");
    },
  });

  const updateNotesMutation = trpc.rma.adminUpdateNotes.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      setEditingNotes(false);
      toast.success("Notes saved");
    },
  });

  const addChargeMutation = trpc.rma.adminAddChargeItem.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      setShowAddChargeDialog(false);
      setNewCharge({
        masterRepairItemId: 0,
        itemNumber: "",
        chargeType: "labor",
        description: "",
        quantity: 1,
        unitPrice: "",
      });
      toast.success("Charge added");
    },
  });

  const deleteChargeMutation = trpc.rma.adminDeleteChargeItem.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Charge removed");
    },
  });

  const addPackageMutation = trpc.rma.adminAddShippingPackage.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      setShowAddPackageDialog(false);
      toast.success("Package added");
    },
  });

  const deletePackageMutation = trpc.rma.adminDeleteShippingPackage.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Package removed");
    },
  });

  const createPaymentLinkMutation = trpc.rma.adminCreatePaymentLink.useMutation({
    onSuccess: (data) => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      if (data.invoiceUrl) {
        toast.success("Payment invoice created and sent to customer");
      } else {
        toast.success("Payment invoice created");
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create payment link");
    },
  });

  const checkPaymentStatusMutation = trpc.rma.adminCheckPaymentStatus.useMutation({
    onSuccess: (data) => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      if (data.status === 'paid') {
        toast.success("Payment received!");
      } else if (data.status === 'no_invoice') {
        toast.info("No invoice has been created yet");
      } else {
        toast.info(`Payment status: ${data.status}`);
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to check payment status");
    },
  });

  const markAsPaidMutation = trpc.rma.adminMarkAsPaid.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Marked as paid");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to mark as paid");
    },
  });

  const markItemReceivedMutation = trpc.rma.adminMarkItemReceived.useMutation({
    onSuccess: (data) => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      setShowMarkReceivedDialog(false);
      setItemToMarkReceived(null);
      setReceivedCondition('as_described');
      setReceivedNotes('');
      setSendReceivedEmail(true);
      if (data.emailSent) {
        toast.success("Item marked as received and customer notified");
      } else {
        toast.success("Item marked as received");
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to mark item as received");
    },
  });

  const deleteImageMutation = trpc.rma.adminDeleteImage.useMutation({
    onSuccess: () => {
      utils.rma.adminGetById.invalidate({ id: rmaId });
      toast.success("Image deleted");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete image");
    },
  });

  const handleMasterItemSelect = (itemId: string) => {
    const item = masterRepairItems?.find(i => i.id === parseInt(itemId));
    if (item) {
      setNewCharge({
        ...newCharge,
        masterRepairItemId: item.id,
        itemNumber: item.itemNumber,
        chargeType: item.category as any,
        description: item.description,
        unitPrice: item.defaultPrice?.toString() || "0",
      });
    }
  };

  const handleProductSelect = (productId: string) => {
    const product = products?.find(p => p.id === parseInt(productId));
    if (product) {
      setNewPackage({
        ...newPackage,
        description: product.name,
        length: product.packageLength || 12,
        width: product.packageWidth || 10,
        height: product.packageHeight || 6,
        weight: product.shippingWeight || 5,
        dimensionSource: "product",
        sourceProductId: product.id,
      });
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Loading..." description="">
        <div className="flex items-center justify-center h-64">Loading...</div>
      </DashboardLayout>
    );
  }

  if (!rma) {
    return (
      <DashboardLayout title="RMA Not Found" description="">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">RMA not found</p>
          <Button asChild>
            <Link href="/admin/rma">Back to RMA List</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const totalCharges = parseFloat(rma.totalCharges || "0");
  const hasCharges = totalCharges > 0;
  const isWarrantyDetermined = rma.isWarrantyCovered !== null;

  return (
    <DashboardLayout 
      title={`RMA ${rma.rmaNumber}`}
      description={`${rma.billingName} - ${rma.email}`}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" asChild>
            <Link href="/admin/rma">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to RMA List
            </Link>
          </Button>
          <Badge className={statusConfig[rma.status]?.color || "bg-gray-100"}>
            {statusConfig[rma.status]?.label || rma.status}
          </Badge>
        </div>

        <Tabs defaultValue="details" className="space-y-6">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items">Items ({rma.items?.length || 0})</TabsTrigger>
            <TabsTrigger value="charges">Charges ({rma.chargeItems?.length || 0})</TabsTrigger>
            <TabsTrigger value="shipping">Shipping ({rma.shippingPackages?.length || 0})</TabsTrigger>
            <TabsTrigger value="images">Images ({rma.images?.length || 0})</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Status & Warranty */}
              <Card>
                <CardHeader>
                  <CardTitle>Status & Warranty</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select 
                      value={rma.status} 
                      onValueChange={(value) => updateStatusMutation.mutate({ id: rmaId, status: value as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(statusConfig).map(([key, { label }]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Warranty Coverage</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={rma.isWarrantyCovered === true ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateWarrantyMutation.mutate({ id: rmaId, isWarrantyCovered: true })}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Covered
                      </Button>
                      <Button
                        variant={rma.isWarrantyCovered === false ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateWarrantyMutation.mutate({ id: rmaId, isWarrantyCovered: false })}
                      >
                        <AlertCircle className="w-4 h-4 mr-1" />
                        Not Covered
                      </Button>
                    </div>
                    {rma.warrantyNotes && (
                      <p className="text-sm text-muted-foreground">{rma.warrantyNotes}</p>
                    )}
                  </div>

                  {/* Charges Summary */}
                  <div className="pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Total Charges:</span>
                      <span className="text-xl font-bold">
                        {hasCharges ? `$${totalCharges.toFixed(2)}` : 'No charges'}
                      </span>
                    </div>
                    {rma.paymentStatus && (
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-sm text-muted-foreground">Payment Status:</span>
                        <Badge variant="outline">{rma.paymentStatus}</Badge>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Customer Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Email</Label>
                      <p>{rma.email}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Phone</Label>
                      <p>{rma.phone}</p>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-muted-foreground">Billing Address</Label>
                    <p>{rma.billingName}</p>
                    <p>{rma.billingAddress1}</p>
                    {rma.billingAddress2 && <p>{rma.billingAddress2}</p>}
                    <p>{rma.billingCity}, {rma.billingState} {rma.billingZip}</p>
                    <p>{rma.billingCountry}</p>
                  </div>
                  
                  <div>
                    <Label className="text-muted-foreground">Shipping Address</Label>
                    <p>{rma.shippingName}</p>
                    <p>{rma.shippingAddress1}</p>
                    {rma.shippingAddress2 && <p>{rma.shippingAddress2}</p>}
                    <p>{rma.shippingCity}, {rma.shippingState} {rma.shippingZip}</p>
                    <p>{rma.shippingCountry}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Notes Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Notes & Diagnosis</CardTitle>
                {!editingNotes ? (
                  <Button variant="outline" size="sm" onClick={() => {
                    setNotes({
                      adminNotes: rma.adminNotes || "",
                      evaluationNotes: rma.evaluationNotes || "",
                      repairNotes: rma.repairNotes || "",
                    });
                    setEditingNotes(true);
                  }}>
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditingNotes(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={() => updateNotesMutation.mutate({ id: rmaId, ...notes })}>
                      <Save className="w-4 h-4 mr-1" />
                      Save
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Evaluation Notes (Problem Found)</Label>
                  {editingNotes ? (
                    <Textarea
                      value={notes.evaluationNotes}
                      onChange={(e) => setNotes({ ...notes, evaluationNotes: e.target.value })}
                      placeholder="Document what problem was found during evaluation..."
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm bg-muted p-3 rounded-md min-h-[60px]">
                      {rma.evaluationNotes || "No evaluation notes yet"}
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label>Repair Notes</Label>
                  {editingNotes ? (
                    <Textarea
                      value={notes.repairNotes}
                      onChange={(e) => setNotes({ ...notes, repairNotes: e.target.value })}
                      placeholder="Document repairs performed..."
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm bg-muted p-3 rounded-md min-h-[60px]">
                      {rma.repairNotes || "No repair notes yet"}
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label>Admin Notes (Internal)</Label>
                  {editingNotes ? (
                    <Textarea
                      value={notes.adminNotes}
                      onChange={(e) => setNotes({ ...notes, adminNotes: e.target.value })}
                      placeholder="Internal notes..."
                      rows={2}
                    />
                  ) : (
                    <p className="text-sm bg-muted p-3 rounded-md min-h-[40px]">
                      {rma.adminNotes || "No admin notes"}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Items Tab */}
          <TabsContent value="items">
            <Card>
              <CardHeader>
                <CardTitle>RMA Items</CardTitle>
                <CardDescription>Products included in this RMA request - Mark items as received when they arrive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Customer Return Tracking Info */}
                {rma.customerReturnTrackingNumber && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Customer Return Tracking:</strong> {rma.customerReturnTrackingNumber}
                      {rma.customerReturnCarrier && ` (${rma.customerReturnCarrier})`}
                    </p>
                  </div>
                )}
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Received</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Serial #</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Problem Description</TableHead>
                      <TableHead>Condition</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rma.items?.map((item) => (
                      <TableRow key={item.id} className={item.itemReceived ? "bg-green-50" : ""}>
                        <TableCell>
                          <Checkbox
                            checked={item.itemReceived || false}
                            onCheckedChange={(checked) => {
                              if (checked && !item.itemReceived) {
                                // Show dialog to mark as received
                                setItemToMarkReceived(item);
                                setShowMarkReceivedDialog(true);
                              }
                            }}
                            disabled={item.itemReceived}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{item.modelNumber}</TableCell>
                        <TableCell>{item.serialNumber || "-"}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell className="max-w-xs truncate">{item.problemDescription}</TableCell>
                        <TableCell>
                          {item.itemReceivedCondition ? (
                            <Badge variant={item.itemReceivedCondition === 'as_described' ? 'default' : 'destructive'}>
                              {item.itemReceivedCondition === 'as_described' ? 'As Described' :
                               item.itemReceivedCondition === 'different_than_described' ? 'Different' :
                               'Damaged in Shipping'}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.itemStatus}</Badge>
                        </TableCell>
                        <TableCell>
                          {item.itemReceived && (
                            <span className="text-xs text-green-600">
                              ✓ {item.itemReceivedAt ? new Date(item.itemReceivedAt).toLocaleDateString() : 'Received'}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Charges Tab */}
          <TabsContent value="charges">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Repair Charges</CardTitle>
                  <CardDescription>Itemized charges for this RMA</CardDescription>
                </div>
                <Dialog open={showAddChargeDialog} onOpenChange={setShowAddChargeDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Charge
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Charge Item</DialogTitle>
                      <DialogDescription>Select from master repair items or enter custom</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Select from Master List</Label>
                        <Select onValueChange={handleMasterItemSelect}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select an item..." />
                          </SelectTrigger>
                          <SelectContent>
                            {masterRepairItems?.map((item) => (
                              <SelectItem key={item.id} value={item.id.toString()}>
                                {item.itemNumber} - {item.description} (${item.defaultPrice})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Item Number</Label>
                          <Input
                            value={newCharge.itemNumber}
                            onChange={(e) => setNewCharge({ ...newCharge, itemNumber: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Type</Label>
                          <Select 
                            value={newCharge.chargeType} 
                            onValueChange={(v) => setNewCharge({ ...newCharge, chargeType: v as any })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="labor">Labor</SelectItem>
                              <SelectItem value="parts">Parts</SelectItem>
                              <SelectItem value="shipping">Shipping</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Input
                          value={newCharge.description}
                          onChange={(e) => setNewCharge({ ...newCharge, description: e.target.value })}
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newCharge.quantity}
                            onChange={(e) => setNewCharge({ ...newCharge, quantity: parseInt(e.target.value) || 1 })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Unit Price ($)</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={newCharge.unitPrice}
                            onChange={(e) => setNewCharge({ ...newCharge, unitPrice: e.target.value })}
                          />
                        </div>
                      </div>
                      
                      <div className="text-right text-lg font-bold">
                        Total: ${((newCharge.quantity || 0) * parseFloat(newCharge.unitPrice || "0")).toFixed(2)}
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowAddChargeDialog(false)}>Cancel</Button>
                      <Button onClick={() => addChargeMutation.mutate({
                        rmaId,
                        ...newCharge,
                      })}>Add Charge</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item #</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rma.chargeItems?.map((charge) => (
                      <TableRow key={charge.id}>
                        <TableCell className="font-medium">{charge.itemNumber}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{charge.chargeType}</Badge>
                        </TableCell>
                        <TableCell>{charge.description}</TableCell>
                        <TableCell className="text-right">{charge.quantity}</TableCell>
                        <TableCell className="text-right">${parseFloat(charge.unitPrice || "0").toFixed(2)}</TableCell>
                        <TableCell className="text-right font-medium">${parseFloat(charge.totalPrice || "0").toFixed(2)}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => deleteChargeMutation.mutate({ id: charge.id, rmaId })}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!rma.chargeItems || rma.chargeItems.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No charges added yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                
                {rma.chargeItems && rma.chargeItems.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex justify-end gap-8">
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Repair Charges</p>
                        <p className="font-medium">${parseFloat(rma.repairCharges || "0").toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Parts</p>
                        <p className="font-medium">${parseFloat(rma.partsCharges || "0").toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Return Shipping</p>
                        <p className="font-medium">${parseFloat(rma.returnShippingCharges || "0").toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="text-xl font-bold">${totalCharges.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shipping Tab */}
          <TabsContent value="shipping">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Shipping Packages</CardTitle>
                  <CardDescription>Configure return shipping packages (each package creates a separate Veeqo order)</CardDescription>
                </div>
                <Dialog open={showAddPackageDialog} onOpenChange={setShowAddPackageDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Package
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Shipping Package</DialogTitle>
                      <DialogDescription>Enter package dimensions or select from product</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Use Product Dimensions</Label>
                        <Select onValueChange={handleProductSelect}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a product..." />
                          </SelectTrigger>
                          <SelectContent>
                            {products?.map((product) => (
                              <SelectItem key={product.id} value={product.id.toString()}>
                                {product.name} ({product.shippingWeight || 0} lbs)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Input
                          value={newPackage.description}
                          onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                          placeholder="e.g., SR3600 + Tripod"
                        />
                      </div>
                      
                      <div className="grid grid-cols-4 gap-4">
                        <div className="space-y-2">
                          <Label>Length (in)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newPackage.length}
                            onChange={(e) => setNewPackage({ ...newPackage, length: parseInt(e.target.value) || 1, dimensionSource: "manual" })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Width (in)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newPackage.width}
                            onChange={(e) => setNewPackage({ ...newPackage, width: parseInt(e.target.value) || 1, dimensionSource: "manual" })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Height (in)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newPackage.height}
                            onChange={(e) => setNewPackage({ ...newPackage, height: parseInt(e.target.value) || 1, dimensionSource: "manual" })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Weight (lbs)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={newPackage.weight}
                            onChange={(e) => setNewPackage({ ...newPackage, weight: parseInt(e.target.value) || 1, dimensionSource: "manual" })}
                          />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowAddPackageDialog(false)}>Cancel</Button>
                      <Button onClick={() => addPackageMutation.mutate({
                        rmaId,
                        ...newPackage,
                      })}>Add Package</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Dimensions (L×W×H)</TableHead>
                      <TableHead>Weight</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Tracking</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rma.shippingPackages?.map((pkg) => (
                      <TableRow key={pkg.id}>
                        <TableCell className="font-medium">{pkg.packageNumber}</TableCell>
                        <TableCell>{pkg.description || "-"}</TableCell>
                        <TableCell>{pkg.length}×{pkg.width}×{pkg.height} in</TableCell>
                        <TableCell>{pkg.weight} lbs</TableCell>
                        <TableCell>
                          <Badge variant="outline">{pkg.dimensionSource}</Badge>
                        </TableCell>
                        <TableCell>
                          {pkg.trackingNumber ? (
                            <span className="text-sm">{pkg.trackingNumber}</span>
                          ) : (
                            <span className="text-muted-foreground">Not shipped</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => deletePackageMutation.mutate({ id: pkg.id })}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!rma.shippingPackages || rma.shippingPackages.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No packages configured yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Images Tab */}
          <TabsContent value="images">
            <Card>
              <CardHeader>
                <CardTitle>Images</CardTitle>
                <CardDescription>Photos uploaded for this RMA - Click image to view full size, or use link to copy URL</CardDescription>
              </CardHeader>
              <CardContent>
                {rma.images && rma.images.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {rma.images.map((image) => (
                        <div key={image.id} className="relative group">
                          <a href={image.imageUrl} target="_blank" rel="noopener noreferrer">
                            <img
                              src={image.imageUrl}
                              alt={image.fileName || 'RMA Image'}
                              className="w-full h-40 object-contain rounded-lg border bg-gray-50 cursor-pointer hover:opacity-90"
                            />
                          </a>
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 rounded-b-lg">
                            <p className="truncate">{image.fileName || 'Image'}</p>
                            <p className="text-gray-300">{image.uploadedBy}</p>
                            {image.fileSize && (
                              <p className="text-gray-400">{Math.round(image.fileSize / 1024)} KB</p>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              if (confirm('Delete this image?')) {
                                deleteImageMutation.mutate({ imageId: image.id });
                              }
                            }}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                    {/* Image Links Table */}
                    <div className="mt-6">
                      <h4 className="text-sm font-medium mb-2">Image Links (for emails)</h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>File Name</TableHead>
                            <TableHead>Size</TableHead>
                            <TableHead>Uploaded By</TableHead>
                            <TableHead>Link</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rma.images.map((image) => (
                            <TableRow key={image.id}>
                              <TableCell className="font-medium">{image.fileName || 'Image'}</TableCell>
                              <TableCell>{image.fileSize ? `${Math.round(image.fileSize / 1024)} KB` : '-'}</TableCell>
                              <TableCell>{image.uploadedBy}</TableCell>
                              <TableCell>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    navigator.clipboard.writeText(image.imageUrl);
                                    toast.success('Link copied to clipboard');
                                  }}
                                >
                                  Copy Link
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No images uploaded</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Status History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {rma.statusHistory?.map((history, index) => (
                    <div key={index} className="flex items-start gap-4 pb-4 border-b last:border-0">
                      <div className="w-2 h-2 mt-2 rounded-full bg-primary" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <Badge className={statusConfig[history.newStatus]?.color || "bg-gray-100"}>
                            {statusConfig[history.newStatus]?.label || history.newStatus}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(history.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {history.previousStatus && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Changed from: {statusConfig[history.previousStatus]?.label || history.previousStatus}
                          </p>
                        )}
                        {history.notes && (
                          <p className="text-sm mt-1">{history.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Action Buttons */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4">
              {rma.status === 'completed' && !hasCharges && (
                <Button onClick={() => toast.info("Send to Veeqo for shipping - Feature coming soon")}>
                  <Truck className="w-4 h-4 mr-2" />
                  Send to Veeqo (No Charges)
                </Button>
              )}
              {rma.status === 'completed' && hasCharges && rma.paymentStatus !== 'paid' && !rma.squareInvoiceId && (
                <Button 
                  onClick={() => createPaymentLinkMutation.mutate({ rmaId })}
                  disabled={createPaymentLinkMutation.isPending}
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  {createPaymentLinkMutation.isPending ? "Creating Invoice..." : "Create & Send Invoice"}
                </Button>
              )}
              {rma.squareInvoiceId && rma.paymentStatus === 'pending' && (
                <>
                  <Button 
                    variant="outline"
                    onClick={() => checkPaymentStatusMutation.mutate({ rmaId })}
                    disabled={checkPaymentStatusMutation.isPending}
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    {checkPaymentStatusMutation.isPending ? "Checking..." : "Check Payment Status"}
                  </Button>
                  <Button 
                    variant="secondary"
                    onClick={() => markAsPaidMutation.mutate({ rmaId, paymentMethod: "manual" })}
                    disabled={markAsPaidMutation.isPending}
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    {markAsPaidMutation.isPending ? "Processing..." : "Mark as Paid (Manual)"}
                  </Button>
                  {rma.paymentUrl && (
                    <Button variant="outline" asChild>
                      <a href={rma.paymentUrl} target="_blank" rel="noopener noreferrer">
                        <FileText className="w-4 h-4 mr-2" />
                        View Invoice
                      </a>
                    </Button>
                  )}
                </>
              )}
              {rma.status === 'paid' && (
                <Button onClick={() => toast.info("Send to Veeqo for shipping - Feature coming soon")}>
                  <Truck className="w-4 h-4 mr-2" />
                  Send to Veeqo
                </Button>
              )}
              <Button variant="outline" onClick={() => toast.info("Email customer - Feature coming soon")}>
                <Mail className="w-4 h-4 mr-2" />
                Email Customer
              </Button>
              <Button variant="outline" onClick={() => toast.info("Generate PDF - Feature coming soon")}>
                <FileText className="w-4 h-4 mr-2" />
                Generate Invoice PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Mark Item Received Dialog */}
        <Dialog open={showMarkReceivedDialog} onOpenChange={setShowMarkReceivedDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mark Item as Received</DialogTitle>
              <DialogDescription>
                Confirm receipt of: {itemToMarkReceived?.modelNumber}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Condition on Receipt</Label>
                <Select value={receivedCondition} onValueChange={setReceivedCondition}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="as_described">As Described by Customer</SelectItem>
                    <SelectItem value="different_than_described">Different Than Described</SelectItem>
                    <SelectItem value="damaged_in_shipping">Damaged in Shipping</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  value={receivedNotes}
                  onChange={(e) => setReceivedNotes(e.target.value)}
                  placeholder="Any notes about the item's condition..."
                  rows={3}
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sendEmail"
                  checked={sendReceivedEmail}
                  onCheckedChange={(checked) => setSendReceivedEmail(checked as boolean)}
                />
                <Label htmlFor="sendEmail" className="text-sm">
                  Send email notification to customer
                </Label>
              </div>
              
              {receivedCondition !== 'as_described' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-800">
                    <strong>Note:</strong> The customer will be notified that the item condition differs from their description.
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowMarkReceivedDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (itemToMarkReceived) {
                    markItemReceivedMutation.mutate({
                      itemId: itemToMarkReceived.id,
                      condition: receivedCondition as any,
                      notes: receivedNotes || undefined,
                      sendEmail: sendReceivedEmail,
                    });
                  }
                }}
                disabled={markItemReceivedMutation.isPending}
              >
                {markItemReceivedMutation.isPending ? "Saving..." : "Mark as Received"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
