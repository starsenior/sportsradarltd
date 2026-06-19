import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Package, Plus, ExternalLink, Ban, RefreshCw, Truck } from "lucide-react";

interface TrackingPackage {
  id: number;
  packageNumber: number;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  trackingUrl: string | null;
  status: string;
  shippedAt: Date | null;
  isVoided?: boolean;
  voidedAt?: Date | null;
  voidReason?: string | null;
  refundStatus?: string | null;
  replacedByPackageId?: number | null;
}

interface MultiTrackingManagerProps {
  orderId: number;
  orderCarrier?: string | null; // Default carrier from order
}

const CARRIERS = [
  { value: 'UPS', label: 'UPS' },
  { value: 'USPS', label: 'USPS' },
  { value: 'FEDEX', label: 'FedEx' },
  { value: 'DHL', label: 'DHL' },
];

export default function MultiTrackingManager({ orderId, orderCarrier }: MultiTrackingManagerProps) {
  const [addTrackingDialog, setAddTrackingDialog] = useState(false);
  const [voidReplaceDialog, setVoidReplaceDialog] = useState<{ open: boolean; packageId: number | null; oldTracking: string | null }>({ 
    open: false, 
    packageId: null,
    oldTracking: null 
  });
  const [voidOnlyDialog, setVoidOnlyDialog] = useState<{ open: boolean; packageId: number | null }>({ 
    open: false, 
    packageId: null 
  });
  
  // Form states
  const [newTracking, setNewTracking] = useState("");
  const [newCarrier, setNewCarrier] = useState<string>(orderCarrier || "UPS");
  const [voidReason, setVoidReason] = useState("");
  const [replacementTracking, setReplacementTracking] = useState("");
  const [replacementCarrier, setReplacementCarrier] = useState<string>("UPS");

  const { data: trackingPackages, refetch } = trpc.orders.getTrackingPackages.useQuery(
    { orderId },
    { enabled: !!orderId }
  );

  const addTrackingMutation = trpc.orders.addTrackingPackage.useMutation({
    onSuccess: () => {
      toast.success("Tracking number added successfully");
      refetch();
      setAddTrackingDialog(false);
      setNewTracking("");
    },
    onError: (error: any) => {
      toast.error(`Error adding tracking: ${error.message}`);
    },
  });

  const voidTrackingMutation = trpc.orders.voidTrackingPackage.useMutation({
    onSuccess: () => {
      toast.success("Label voided and refund requested");
      refetch();
      setVoidOnlyDialog({ open: false, packageId: null });
      setVoidReason("");
    },
    onError: (error: any) => {
      toast.error(`Error voiding label: ${error.message}`);
    },
  });

  const voidAndReplaceMutation = trpc.orders.voidAndReplaceTrackingPackage.useMutation({
    onSuccess: () => {
      toast.success("Label voided and replacement tracking added. Customer has been notified.");
      refetch();
      setVoidReplaceDialog({ open: false, packageId: null, oldTracking: null });
      setVoidReason("");
      setReplacementTracking("");
    },
    onError: (error: any) => {
      toast.error(`Error replacing label: ${error.message}`);
    },
  });

  const handleAddTracking = () => {
    if (!newTracking.trim()) {
      toast.error("Please enter a tracking number");
      return;
    }
    addTrackingMutation.mutate({
      orderId,
      trackingNumber: newTracking.trim(),
      trackingCarrier: newCarrier,
    });
  };

  const handleVoidOnly = () => {
    if (!voidOnlyDialog.packageId) return;
    voidTrackingMutation.mutate({
      id: voidOnlyDialog.packageId,
      reason: voidReason || undefined,
    });
  };

  const handleVoidAndReplace = () => {
    if (!voidReplaceDialog.packageId || !replacementTracking.trim()) {
      toast.error("Please enter a replacement tracking number");
      return;
    }
    voidAndReplaceMutation.mutate({
      id: voidReplaceDialog.packageId,
      voidReason: voidReason || undefined,
      newTrackingNumber: replacementTracking.trim(),
      newTrackingCarrier: replacementCarrier as 'UPS' | 'USPS' | 'FEDEX' | 'DHL',
    });
  };

  // Get active (non-voided) packages
  const activePackages = trackingPackages?.filter(p => !p.isVoided) || [];
  const voidedPackages = trackingPackages?.filter(p => p.isVoided) || [];

  // Determine default carrier for new tracking (use first active package's carrier if exists)
  const defaultCarrier = activePackages[0]?.trackingCarrier || orderCarrier || "UPS";

  const getRefundStatusBadge = (status: string | null | undefined) => {
    if (!status) return null;
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      approved: "bg-blue-100 text-blue-800",
      completed: "bg-green-100 text-green-800",
      denied: "bg-red-100 text-red-800",
    };
    return (
      <Badge className={colors[status] || "bg-gray-100 text-gray-800"} variant="outline">
        Refund: {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Tracking Numbers
        </h3>
        <Button 
          size="sm" 
          onClick={() => {
            setNewCarrier(defaultCarrier);
            setAddTrackingDialog(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Tracking
        </Button>
      </div>

      {/* Active Tracking Numbers */}
      {activePackages.length > 0 ? (
        <div className="space-y-2">
          {activePackages.map((pkg, index) => (
            <div 
              key={pkg.id} 
              className="flex items-center justify-between p-3 bg-muted rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                  {index + 1}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium">{pkg.trackingNumber}</span>
                    <Badge variant="outline">{pkg.trackingCarrier}</Badge>
                  </div>
                  {pkg.shippedAt && (
                    <p className="text-xs text-muted-foreground">
                      Shipped: {new Date(pkg.shippedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {pkg.trackingUrl && (
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={() => window.open(pkg.trackingUrl!, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => {
                    setReplacementCarrier(pkg.trackingCarrier || "UPS");
                    setVoidReplaceDialog({ 
                      open: true, 
                      packageId: pkg.id,
                      oldTracking: pkg.trackingNumber 
                    });
                  }}
                >
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Replace
                </Button>
                <Button 
                  size="sm" 
                  variant="destructive"
                  onClick={() => setVoidOnlyDialog({ open: true, packageId: pkg.id })}
                >
                  <Ban className="h-4 w-4 mr-1" />
                  Void
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 text-muted-foreground bg-muted/50 rounded-lg">
          <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No tracking numbers added yet</p>
          <p className="text-sm">Click "Add Tracking" to add the first tracking number</p>
        </div>
      )}

      {/* Voided Tracking Numbers (collapsed by default) */}
      {voidedPackages.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
            {voidedPackages.length} voided label{voidedPackages.length > 1 ? 's' : ''} (click to expand)
          </summary>
          <div className="mt-2 space-y-2">
            {voidedPackages.map((pkg) => (
              <div 
                key={pkg.id} 
                className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg opacity-75"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono line-through text-muted-foreground">{pkg.trackingNumber}</span>
                    <Badge variant="destructive">Voided</Badge>
                    {getRefundStatusBadge(pkg.refundStatus)}
                  </div>
                  {pkg.voidReason && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Reason: {pkg.voidReason}
                    </p>
                  )}
                  {pkg.voidedAt && (
                    <p className="text-xs text-muted-foreground">
                      Voided: {new Date(pkg.voidedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Add Tracking Dialog */}
      <Dialog open={addTrackingDialog} onOpenChange={setAddTrackingDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add Tracking Number
            </DialogTitle>
            <DialogDescription>
              Add a new tracking number for this order. 
              {activePackages.length > 0 && " This will be package #" + (activePackages.length + 1) + "."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="carrier">Carrier</Label>
              <Select value={newCarrier} onValueChange={setNewCarrier}>
                <SelectTrigger>
                  <SelectValue placeholder="Select carrier" />
                </SelectTrigger>
                <SelectContent>
                  {CARRIERS.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="tracking">Tracking Number</Label>
              <Input
                id="tracking"
                placeholder="Enter tracking number"
                value={newTracking}
                onChange={(e) => setNewTracking(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTrackingDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddTracking}
              disabled={addTrackingMutation.isPending || !newTracking.trim()}
            >
              {addTrackingMutation.isPending ? "Adding..." : "Add Tracking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Void Only Dialog */}
      <Dialog open={voidOnlyDialog.open} onOpenChange={(open) => setVoidOnlyDialog({ open, packageId: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="h-5 w-5" />
              Void Shipping Label
            </DialogTitle>
            <DialogDescription>
              This will void the shipping label and submit a refund request. The customer will NOT be notified.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="void-reason">Reason for Voiding (Optional)</Label>
              <Textarea
                id="void-reason"
                placeholder="e.g., Wrong address, damaged label, etc."
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidOnlyDialog({ open: false, packageId: null })}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleVoidOnly}
              disabled={voidTrackingMutation.isPending}
            >
              {voidTrackingMutation.isPending ? "Voiding..." : "Void Label & Request Refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Void and Replace Dialog */}
      <Dialog open={voidReplaceDialog.open} onOpenChange={(open) => setVoidReplaceDialog({ open, packageId: null, oldTracking: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Replace Shipping Label
            </DialogTitle>
            <DialogDescription>
              This will void the current label, submit a refund request, and add a new tracking number.
              The customer will receive an email with the updated tracking information.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {voidReplaceDialog.oldTracking && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm font-medium text-red-800">Label Being Voided:</p>
                <p className="font-mono text-red-600">{voidReplaceDialog.oldTracking}</p>
              </div>
            )}
            <div>
              <Label htmlFor="void-replace-reason">Reason for Replacement (Optional)</Label>
              <Textarea
                id="void-replace-reason"
                placeholder="e.g., Label damaged, wrong weight, etc."
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="replacement-carrier">New Carrier</Label>
              <Select value={replacementCarrier} onValueChange={setReplacementCarrier}>
                <SelectTrigger>
                  <SelectValue placeholder="Select carrier" />
                </SelectTrigger>
                <SelectContent>
                  {CARRIERS.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="replacement-tracking">New Tracking Number</Label>
              <Input
                id="replacement-tracking"
                placeholder="Enter new tracking number"
                value={replacementTracking}
                onChange={(e) => setReplacementTracking(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVoidReplaceDialog({ open: false, packageId: null, oldTracking: null })}>
              Cancel
            </Button>
            <Button 
              onClick={handleVoidAndReplace}
              disabled={voidAndReplaceMutation.isPending || !replacementTracking.trim()}
            >
              {voidAndReplaceMutation.isPending ? "Processing..." : "Void & Add Replacement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
