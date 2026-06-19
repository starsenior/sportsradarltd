import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, Eye, AlertTriangle, CheckCircle, Clock, XCircle, Search, Shield, ShieldAlert, ShieldCheck, DollarSign, RefreshCw, Ban, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const reviewStatusColors: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  approved: 'bg-green-500/10 text-green-500 border-green-500/20',
  voided: 'bg-red-500/10 text-red-500 border-red-500/20',
  refunded: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  monitoring: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
};

const riskLevelColors: Record<string, string> = {
  PENDING: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
  NORMAL: 'bg-green-500/10 text-green-500 border-green-500/20',
  MODERATE: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  HIGH: 'bg-red-500/10 text-red-500 border-red-500/20',
};

const riskLevelIcons: Record<string, React.ReactNode> = {
  PENDING: <Clock className="h-4 w-4" />,
  NORMAL: <ShieldCheck className="h-4 w-4" />,
  MODERATE: <Shield className="h-4 w-4" />,
  HIGH: <ShieldAlert className="h-4 w-4" />,
};

export default function AdminFlaggedPayments() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'monitor' | 'void' | 'refund' | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [refundAmount, setRefundAmount] = useState('');

  const utils = trpc.useUtils();

  // Queries
  const { data: stats, isLoading: statsLoading } = trpc.flaggedPayments.getStats.useQuery();
  const { data: payments = [], isLoading: paymentsLoading, refetch } = trpc.flaggedPayments.getAll.useQuery({
    reviewStatus: statusFilter === 'all' ? undefined : statusFilter as any,
    riskLevel: riskFilter === 'all' ? undefined : riskFilter as any,
  });

  // Mutations
  const approveMutation = trpc.flaggedPayments.approve.useMutation({
    onSuccess: () => {
      toast.success('Payment approved successfully');
      utils.flaggedPayments.getAll.invalidate();
      utils.flaggedPayments.getStats.invalidate();
      setActionDialogOpen(false);
      setSelectedPayment(null);
    },
    onError: (error) => toast.error(error.message),
  });

  const monitorMutation = trpc.flaggedPayments.monitor.useMutation({
    onSuccess: () => {
      toast.success('Payment marked for monitoring');
      utils.flaggedPayments.getAll.invalidate();
      utils.flaggedPayments.getStats.invalidate();
      setActionDialogOpen(false);
      setSelectedPayment(null);
    },
    onError: (error) => toast.error(error.message),
  });

  const voidMutation = trpc.flaggedPayments.void.useMutation({
    onSuccess: () => {
      toast.success('Payment voided successfully');
      utils.flaggedPayments.getAll.invalidate();
      utils.flaggedPayments.getStats.invalidate();
      setActionDialogOpen(false);
      setSelectedPayment(null);
    },
    onError: (error) => toast.error(error.message),
  });

  const refundMutation = trpc.flaggedPayments.refund.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      utils.flaggedPayments.getAll.invalidate();
      utils.flaggedPayments.getStats.invalidate();
      setActionDialogOpen(false);
      setSelectedPayment(null);
    },
    onError: (error) => toast.error(error.message),
  });

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: any) => {
    const num = parseFloat(amount) || 0;
    return `$${num.toFixed(2)}`;
  };

  const handleViewPayment = (payment: any) => {
    setSelectedPayment(payment);
    setViewDialogOpen(true);
  };

  const handleAction = (payment: any, action: 'approve' | 'monitor' | 'void' | 'refund') => {
    setSelectedPayment(payment);
    setActionType(action);
    setActionNotes('');
    setRefundAmount(payment.amount);
    setActionDialogOpen(true);
  };

  const executeAction = () => {
    if (!selectedPayment || !actionType) return;

    switch (actionType) {
      case 'approve':
        approveMutation.mutate({ id: selectedPayment.id, notes: actionNotes });
        break;
      case 'monitor':
        monitorMutation.mutate({ id: selectedPayment.id, notes: actionNotes });
        break;
      case 'void':
        voidMutation.mutate({ id: selectedPayment.id, notes: actionNotes });
        break;
      case 'refund':
        refundMutation.mutate({ 
          id: selectedPayment.id, 
          amount: parseFloat(refundAmount) || undefined,
          notes: actionNotes 
        });
        break;
    }
  };

  const filteredPayments = payments.filter((payment: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      payment.orderNumber?.toLowerCase().includes(query) ||
      payment.customerEmail?.toLowerCase().includes(query) ||
      payment.customerName?.toLowerCase().includes(query) ||
      payment.squarePaymentId?.toLowerCase().includes(query)
    );
  });

  const isActionLoading = approveMutation.isPending || monitorMutation.isPending || voidMutation.isPending || refundMutation.isPending;

  return (
    <div className="container mx-auto py-8">
      <Button
        variant="ghost"
        onClick={() => window.history.back()}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Admin
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ShieldAlert className="h-8 w-8 text-orange-500" />
          Flagged Payments
        </h1>
        <p className="text-muted-foreground">Review and take action on payments flagged for fraud risk or holds</p>
      </div>

      {/* Stats Cards */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('pending')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" />
                <span className="text-sm text-muted-foreground">Pending</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.pending}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('approved')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm text-muted-foreground">Approved</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.approved}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('monitoring')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-muted-foreground">Monitoring</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.monitoring}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('voided')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Ban className="h-4 w-4 text-red-500" />
                <span className="text-sm text-muted-foreground">Voided</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.voided}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('refunded')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-purple-500" />
                <span className="text-sm text-muted-foreground">Refunded</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.refunded}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors border-orange-500/50" onClick={() => setRiskFilter('MODERATE')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-orange-500" />
                <span className="text-sm text-muted-foreground">Moderate Risk</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.moderateRisk}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors border-red-500/50" onClick={() => setRiskFilter('HIGH')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-500" />
                <span className="text-sm text-muted-foreground">High Risk</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.highRisk}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order number, email, name, or payment ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Review Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="monitoring">Monitoring</SelectItem>
                <SelectItem value="voided">Voided</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Risk Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risk Levels</SelectItem>
                <SelectItem value="HIGH">High Risk</SelectItem>
                <SelectItem value="MODERATE">Moderate Risk</SelectItem>
                <SelectItem value="NORMAL">Normal</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Flagged Payments</CardTitle>
          <CardDescription>
            {filteredPayments.length} payment(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {paymentsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShieldCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No flagged payments found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Risk Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Review Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((payment: any) => (
                  <TableRow key={payment.id} className={payment.reviewStatus === 'pending' ? 'bg-yellow-500/5' : ''}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(payment.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{payment.orderNumber || 'N/A'}</span>
                        <span className="text-xs text-muted-foreground capitalize">{payment.orderType}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{payment.customerName || 'Unknown'}</span>
                        <span className="text-xs text-muted-foreground">{payment.customerEmail || 'No email'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(payment.amount)}
                    </TableCell>
                    <TableCell>
                      {payment.riskLevel && (
                        <Badge variant="outline" className={riskLevelColors[payment.riskLevel]}>
                          {riskLevelIcons[payment.riskLevel]}
                          <span className="ml-1">{payment.riskLevel}</span>
                        </Badge>
                      )}
                      {payment.isHeld && (
                        <Badge variant="outline" className="ml-1 bg-orange-500/10 text-orange-500 border-orange-500/20">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          HELD
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {payment.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={reviewStatusColors[payment.reviewStatus]}>
                        {payment.reviewStatus.charAt(0).toUpperCase() + payment.reviewStatus.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewPayment(payment)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {payment.reviewStatus === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-green-500 hover:text-green-600"
                              onClick={() => handleAction(payment, 'approve')}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-500 hover:text-blue-600"
                              onClick={() => handleAction(payment, 'monitor')}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {payment.paymentStatus !== 'COMPLETED' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-500 hover:text-red-600"
                                onClick={() => handleAction(payment, 'void')}
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-purple-500 hover:text-purple-600"
                              onClick={() => handleAction(payment, 'refund')}
                            >
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Payment Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-orange-500" />
              Payment Details
            </DialogTitle>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Order Number</Label>
                  <p className="font-medium">{selectedPayment.orderNumber || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Order Type</Label>
                  <p className="font-medium capitalize">{selectedPayment.orderType}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Customer</Label>
                  <p className="font-medium">{selectedPayment.customerName || 'Unknown'}</p>
                  <p className="text-sm text-muted-foreground">{selectedPayment.customerEmail || 'No email'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Amount</Label>
                  <p className="font-medium text-lg">{formatCurrency(selectedPayment.amount)} {selectedPayment.currency}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Risk Assessment</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Risk Level</Label>
                    <div className="mt-1">
                      {selectedPayment.riskLevel ? (
                        <Badge variant="outline" className={riskLevelColors[selectedPayment.riskLevel]}>
                          {riskLevelIcons[selectedPayment.riskLevel]}
                          <span className="ml-1">{selectedPayment.riskLevel}</span>
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">Not evaluated</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Payment Status</Label>
                    <p className="font-medium">{selectedPayment.paymentStatus}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Funds Held</Label>
                    <p className="font-medium">{selectedPayment.isHeld ? 'Yes' : 'No'}</p>
                    {selectedPayment.delayedUntil && (
                      <p className="text-sm text-muted-foreground">Until: {formatDate(selectedPayment.delayedUntil)}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Risk Evaluated At</Label>
                    <p className="font-medium">{formatDate(selectedPayment.riskEvaluatedAt)}</p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Review Status</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <div className="mt-1">
                      <Badge variant="outline" className={reviewStatusColors[selectedPayment.reviewStatus]}>
                        {selectedPayment.reviewStatus.charAt(0).toUpperCase() + selectedPayment.reviewStatus.slice(1)}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Reviewed At</Label>
                    <p className="font-medium">{formatDate(selectedPayment.reviewedAt)}</p>
                  </div>
                  {selectedPayment.actionTaken && (
                    <div>
                      <Label className="text-muted-foreground">Action Taken</Label>
                      <p className="font-medium capitalize">{selectedPayment.actionTaken.replace('_', ' ')}</p>
                    </div>
                  )}
                  {selectedPayment.refundAmount && (
                    <div>
                      <Label className="text-muted-foreground">Refund Amount</Label>
                      <p className="font-medium">{formatCurrency(selectedPayment.refundAmount)}</p>
                    </div>
                  )}
                </div>
                {selectedPayment.reviewNotes && (
                  <div className="mt-4">
                    <Label className="text-muted-foreground">Review Notes</Label>
                    <p className="mt-1 p-3 bg-muted rounded-md">{selectedPayment.reviewNotes}</p>
                  </div>
                )}
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Square Payment ID</h4>
                <div className="flex items-center gap-2">
                  <code className="text-sm bg-muted px-2 py-1 rounded">{selectedPayment.squarePaymentId}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`https://squareup.com/dashboard/sales/transactions/${selectedPayment.squarePaymentId}`, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {actionType === 'approve' && <CheckCircle className="h-5 w-5 text-green-500" />}
              {actionType === 'monitor' && <Eye className="h-5 w-5 text-blue-500" />}
              {actionType === 'void' && <Ban className="h-5 w-5 text-red-500" />}
              {actionType === 'refund' && <RefreshCw className="h-5 w-5 text-purple-500" />}
              {actionType === 'approve' && 'Approve Payment'}
              {actionType === 'monitor' && 'Mark for Monitoring'}
              {actionType === 'void' && 'Void Payment'}
              {actionType === 'refund' && 'Refund Payment'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' && 'Mark this payment as reviewed and safe to process.'}
              {actionType === 'monitor' && 'Keep this payment under observation for further review.'}
              {actionType === 'void' && 'Cancel this payment before it completes. This action cannot be undone.'}
              {actionType === 'refund' && 'Process a full or partial refund for this payment.'}
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Order</span>
                  <span className="font-medium">{selectedPayment.orderNumber || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-medium">{formatCurrency(selectedPayment.amount)}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-muted-foreground">Customer</span>
                  <span className="font-medium">{selectedPayment.customerEmail || 'Unknown'}</span>
                </div>
              </div>

              {actionType === 'refund' && (
                <div>
                  <Label htmlFor="refundAmount">Refund Amount</Label>
                  <div className="relative mt-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="refundAmount"
                      type="number"
                      step="0.01"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      className="pl-10"
                      placeholder={selectedPayment.amount}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Leave empty for full refund ({formatCurrency(selectedPayment.amount)})
                  </p>
                </div>
              )}

              <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="Add any notes about this action..."
                  className="mt-1"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={executeAction}
              disabled={isActionLoading}
              variant={actionType === 'void' || actionType === 'refund' ? 'destructive' : 'default'}
            >
              {isActionLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {actionType === 'approve' && 'Approve'}
              {actionType === 'monitor' && 'Mark for Monitoring'}
              {actionType === 'void' && 'Void Payment'}
              {actionType === 'refund' && 'Process Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
