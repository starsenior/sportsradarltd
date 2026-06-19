import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, AlertTriangle, CreditCard, DollarSign, Package, Calendar, Phone, Mail, User } from 'lucide-react';
import { toast } from 'sonner';

interface EndContractDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: number;
  onSuccess?: () => void;
}

export default function EndContractDialog({ open, onOpenChange, orderId, onSuccess }: EndContractDialogProps) {
  const [reason, setReason] = useState<string>('returned_good');
  const [notes, setNotes] = useState('');
  const [isBuyOut, setIsBuyOut] = useState(false);
  const [buyOutAmount, setBuyOutAmount] = useState<number>(0);
  const [depositAction, setDepositAction] = useState<'refund_full' | 'refund_partial' | 'keep_all'>('refund_full');
  const [partialRefundAmount, setPartialRefundAmount] = useState<number>(0);
  const [damageDescription, setDamageDescription] = useState('');

  // Query contract summary
  const { data: summary, isLoading: summaryLoading } = trpc.rental.adminGetContractSummary.useQuery(
    { orderId },
    { enabled: open && orderId > 0 }
  );

  // End contract mutation
  const endContractMutation = trpc.rental.adminEndContract.useMutation();

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setReason('returned_good');
      setNotes('');
      setIsBuyOut(false);
      setBuyOutAmount(summary?.suggestedBuyOutPrice || 0);
      setDepositAction('refund_full');
      setPartialRefundAmount(0);
      setDamageDescription('');
    }
  }, [open, summary?.suggestedBuyOutPrice]);

  // Update buy-out amount when summary loads
  useEffect(() => {
    if (summary?.suggestedBuyOutPrice) {
      setBuyOutAmount(summary.suggestedBuyOutPrice);
    }
  }, [summary?.suggestedBuyOutPrice]);

  const handleSubmit = async () => {
    try {
      await endContractMutation.mutateAsync({
        orderId,
        reason: isBuyOut ? 'buy_out' : (reason as any),
        notes,
        isBuyOut,
        buyOutAmount: isBuyOut ? buyOutAmount : undefined,
        depositAction: isBuyOut ? 'keep_all' : depositAction,
        depositRefundAmount: depositAction === 'refund_partial' ? partialRefundAmount : undefined,
        damageDescription: reason === 'returned_damaged' ? damageDescription : undefined,
      });

      toast.success(isBuyOut 
        ? `Buy-out processed! Card charged $${buyOutAmount.toFixed(2)}` 
        : 'Contract ended successfully'
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to end contract');
    }
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  };

  const formatChargeType = (type: string) => {
    const labels: Record<string, string> = {
      'initial_rental': 'Initial Rental',
      'overdue': 'Overdue Fee',
      'damage': 'Damage Charge',
      'buy_outright': 'Buy-Out',
    };
    return labels[type] || type;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            End Contract
          </DialogTitle>
          <DialogDescription>
            Manually close this rental contract. Use this when a customer calls in to end their rental.
          </DialogDescription>
        </DialogHeader>

        {summaryLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : summary ? (
          <div className="space-y-6">
            {/* Customer & Order Info */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Contract Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{summary.customerName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{summary.customerEmail}</span>
                  </div>
                  {summary.customerPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{summary.customerPhone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Order: {summary.orderNumber}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Product: </span>
                    <span className="font-medium">{summary.productName}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Start: </span>
                    <span>{formatDate(summary.startDate)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">End: </span>
                    <span>{formatDate(summary.endDate)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Info */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Payment Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {summary.hasPaymentMethod ? (
                    <div className="flex items-center gap-2 text-sm">
                      <Badge variant="outline">{summary.cardBrand || 'Card'}</Badge>
                      <span>•••• {summary.cardLast4}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-amber-600">
                      <AlertTriangle className="h-4 w-4" />
                      <span>No payment method on file</span>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-muted-foreground">Deposit Held:</span>
                    <span className="font-medium">${summary.depositAmount.toFixed(2)}</span>
                    
                    <span className="text-muted-foreground">Rental Charges:</span>
                    <span>${summary.totalRentalCharges.toFixed(2)}</span>
                    
                    {summary.totalOverdueCharges > 0 && (
                      <>
                        <span className="text-muted-foreground">Overdue Charges:</span>
                        <span className="text-red-600">${summary.totalOverdueCharges.toFixed(2)}</span>
                      </>
                    )}
                    
                    {summary.totalDamageCharges > 0 && (
                      <>
                        <span className="text-muted-foreground">Damage Charges:</span>
                        <span className="text-red-600">${summary.totalDamageCharges.toFixed(2)}</span>
                      </>
                    )}
                    
                    <span className="text-muted-foreground font-medium">Total Charged:</span>
                    <span className="font-bold">${summary.totalCharges.toFixed(2)}</span>
                  </div>

                  {/* Charge History */}
                  {summary.charges && summary.charges.length > 0 && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <span className="text-sm font-medium">Charge History</span>
                        <div className="max-h-32 overflow-y-auto space-y-1">
                          {summary.charges.map((charge: any) => (
                            <div key={charge.id} className="flex justify-between text-xs bg-muted/50 px-2 py-1 rounded">
                              <span>{formatChargeType(charge.type)}</span>
                              <span className={charge.status === 'succeeded' ? 'text-green-600' : 'text-red-600'}>
                                ${charge.amount.toFixed(2)} - {charge.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Buy-Out Option */}
            <Card className={isBuyOut ? 'border-primary' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="buyOut"
                    checked={isBuyOut}
                    onCheckedChange={(checked) => setIsBuyOut(checked === true)}
                  />
                  <Label htmlFor="buyOut" className="text-base font-medium cursor-pointer">
                    Customer wants to BUY the equipment
                  </Label>
                </div>
              </CardHeader>
              {isBuyOut && (
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-amber-800">Buy-Out Terms:</p>
                          <ul className="text-amber-700 mt-1 space-y-1">
                            <li>• Card will be charged the amount below</li>
                            <li>• Deposit will NOT be refunded</li>
                            <li>• No return required</li>
                            <li>• Contract will be marked as closed</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="buyOutAmount">Buy-Out Amount *</Label>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <Input
                          id="buyOutAmount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={buyOutAmount}
                          onChange={(e) => setBuyOutAmount(parseFloat(e.target.value) || 0)}
                          className="max-w-[200px]"
                        />
                      </div>
                      {summary.suggestedBuyOutPrice > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Suggested price: ${summary.suggestedBuyOutPrice.toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Standard End Contract Options (hidden if buy-out) */}
            {!isBuyOut && (
              <>
                {/* Reason Selection */}
                <div className="space-y-2">
                  <Label htmlFor="reason">Reason for Ending Contract *</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="returned_good">Product returned in good condition</SelectItem>
                      <SelectItem value="returned_damaged">Product returned with damage</SelectItem>
                      <SelectItem value="early_termination">Early termination (customer request)</SelectItem>
                      <SelectItem value="max_threshold">Maximum charge threshold reached</SelectItem>
                      <SelectItem value="other">Other reason</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Damage Description (if damaged) */}
                {reason === 'returned_damaged' && (
                  <div className="space-y-2">
                    <Label htmlFor="damageDescription">Damage Description</Label>
                    <Textarea
                      id="damageDescription"
                      value={damageDescription}
                      onChange={(e) => setDamageDescription(e.target.value)}
                      placeholder="Describe the damage found..."
                      rows={3}
                    />
                  </div>
                )}

                {/* Deposit Action */}
                <div className="space-y-2">
                  <Label htmlFor="depositAction">Deposit Action *</Label>
                  <Select value={depositAction} onValueChange={(v: any) => setDepositAction(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select deposit action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="refund_full">Refund full deposit (${summary.depositAmount.toFixed(2)})</SelectItem>
                      <SelectItem value="refund_partial">Partial refund</SelectItem>
                      <SelectItem value="keep_all">Keep entire deposit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Partial Refund Amount */}
                {depositAction === 'refund_partial' && (
                  <div className="space-y-2">
                    <Label htmlFor="partialRefund">Refund Amount</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="partialRefund"
                        type="number"
                        step="0.01"
                        min="0"
                        max={summary.depositAmount}
                        value={partialRefundAmount}
                        onChange={(e) => setPartialRefundAmount(parseFloat(e.target.value) || 0)}
                        className="max-w-[200px]"
                      />
                      <span className="text-sm text-muted-foreground">
                        of ${summary.depositAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this contract closure..."
                rows={2}
              />
            </div>

            {/* Summary of Actions */}
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <h4 className="font-medium mb-2">Actions to be taken:</h4>
                <ul className="text-sm space-y-1">
                  {isBuyOut ? (
                    <>
                      <li>✓ Charge card ${buyOutAmount.toFixed(2)} for buy-out</li>
                      <li>✓ Keep deposit (${summary.depositAmount.toFixed(2)})</li>
                      <li>✓ Mark as no return needed</li>
                      <li>✓ Close contract</li>
                      <li>✓ Send confirmation email</li>
                    </>
                  ) : (
                    <>
                      {depositAction === 'refund_full' && (
                        <li>✓ Refund full deposit (${summary.depositAmount.toFixed(2)})</li>
                      )}
                      {depositAction === 'refund_partial' && (
                        <>
                          <li>✓ Refund ${partialRefundAmount.toFixed(2)}</li>
                          <li>✓ Keep ${(summary.depositAmount - partialRefundAmount).toFixed(2)}</li>
                        </>
                      )}
                      {depositAction === 'keep_all' && (
                        <li>✓ Keep entire deposit (${summary.depositAmount.toFixed(2)})</li>
                      )}
                      <li>✓ Close contract</li>
                      <li>✓ Send confirmation email</li>
                      {depositAction !== 'keep_all' && (
                        <li>✓ Send deposit refund email</li>
                      )}
                    </>
                  )}
                </ul>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={endContractMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={endContractMutation.isPending || (isBuyOut && (!summary.hasPaymentMethod || buyOutAmount <= 0))}
                className={isBuyOut ? 'bg-green-600 hover:bg-green-700' : ''}
              >
                {endContractMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isBuyOut ? `Charge $${buyOutAmount.toFixed(2)} & Close` : 'End Contract'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Failed to load contract details
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
