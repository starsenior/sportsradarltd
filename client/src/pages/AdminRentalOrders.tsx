import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Loader2, Eye, Package, Calendar, DollarSign, AlertTriangle, CheckCircle, Clock, XCircle, Search, FileX, Truck } from 'lucide-react';
import { toast } from 'sonner';
import EndContractDialog from '@/components/EndContractDialog';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  active: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  overdue: 'bg-red-500/10 text-red-500 border-red-500/20',
  returned: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  completed: 'bg-green-500/10 text-green-500 border-green-500/20',
  cancelled: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
};

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  active: 'Active',
  overdue: 'Overdue',
  returned: 'Returned',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export default function AdminRentalOrders() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [endContractDialogOpen, setEndContractDialogOpen] = useState(false);
  const [orderToEnd, setOrderToEnd] = useState<number | null>(null);

  // Queries
  const { data: stats, isLoading: statsLoading } = trpc.rental.adminGetDashboardStats.useQuery();
  const { data: orders = [], isLoading: ordersLoading, refetch } = trpc.rental.adminGetOrders.useQuery({
    status: statusFilter === 'all' ? undefined : statusFilter,
    limit: 100,
    offset: 0,
  });

  const { data: selectedOrder, isLoading: orderLoading } = trpc.rental.adminGetOrder.useQuery(
    { id: selectedOrderId! },
    { enabled: !!selectedOrderId && viewDialogOpen }
  );

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate ship-by urgency level and color
  const getShipByUrgency = (shipByDate: any, status: string) => {
    if (!shipByDate || status !== 'pending') return null;
    
    const now = new Date();
    const shipBy = new Date(shipByDate);
    const daysUntil = Math.ceil((shipBy.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntil < 0) {
      return { level: 'overdue', color: 'bg-red-100 text-red-800 border-red-300', icon: 'red', days: daysUntil };
    } else if (daysUntil === 0) {
      return { level: 'today', color: 'bg-red-100 text-red-800 border-red-300', icon: 'red', days: 0 };
    } else if (daysUntil === 1) {
      return { level: 'tomorrow', color: 'bg-orange-100 text-orange-800 border-orange-300', icon: 'orange', days: 1 };
    } else if (daysUntil <= 2) {
      return { level: 'soon', color: 'bg-yellow-100 text-yellow-800 border-yellow-300', icon: 'yellow', days: daysUntil };
    } else {
      return { level: 'ok', color: 'bg-green-100 text-green-800 border-green-300', icon: 'green', days: daysUntil };
    }
  };

  const formatCurrency = (amount: any) => {
    const num = parseFloat(amount) || 0;
    return `$${num.toFixed(2)}`;
  };

  const handleViewOrder = (orderId: number) => {
    setSelectedOrderId(orderId);
    setViewDialogOpen(true);
  };

  const handleEndContract = (orderId: number) => {
    setOrderToEnd(orderId);
    setEndContractDialogOpen(true);
  };

  const filteredOrders = orders.filter((order: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      order.orderNumber?.toLowerCase().includes(query) ||
      order.customerName?.toLowerCase().includes(query) ||
      order.customerEmail?.toLowerCase().includes(query) ||
      order.productName?.toLowerCase().includes(query)
    );
  });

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
        <h1 className="text-3xl font-bold">Rental Orders</h1>
        <p className="text-muted-foreground">Manage active and completed rental contracts</p>
      </div>

      {/* Stats Cards */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('pending')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" />
                <span className="text-sm text-muted-foreground">Pending</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.pending}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('active')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-muted-foreground">Active</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.active}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('overdue')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <span className="text-sm text-muted-foreground">Overdue</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.overdue}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('returned')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-purple-500" />
                <span className="text-sm text-muted-foreground">Returned</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.returned}</p>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setStatusFilter('completed')}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm text-muted-foreground">Completed</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.completed}</p>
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
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order #, customer, or product..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="returned">Returned</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Rental Orders</CardTitle>
          <CardDescription>
            {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ordersLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredOrders.length > 0 ? (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Ship By</TableHead>
                    <TableHead>Deposit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order: any) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.orderNumber}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{order.customerName}</span>
                          <span className="text-xs text-muted-foreground">{order.customerEmail}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">{order.productName}</TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          <span>{formatDate(order.startDate)}</span>
                          <span className="text-muted-foreground">to {formatDate(order.endDate)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {order.shipByDate && order.status === 'pending' ? (
                          (() => {
                            const urgency = getShipByUrgency(order.shipByDate, order.status);
                            if (!urgency) return <span className="text-muted-foreground">-</span>;
                            return (
                              <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${urgency.color}`}>
                                <Truck className="h-3 w-3" />
                                <span>
                                  {urgency.level === 'overdue' && `${Math.abs(urgency.days)}d late!`}
                                  {urgency.level === 'today' && 'Ship TODAY!'}
                                  {urgency.level === 'tomorrow' && 'Ship Tomorrow'}
                                  {urgency.level === 'soon' && `${urgency.days}d left`}
                                  {urgency.level === 'ok' && `${urgency.days}d left`}
                                </span>
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            {order.shipByDate ? formatDate(order.shipByDate) : '-'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{formatCurrency(order.depositAmount || order.deposit)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[order.status] || ''}>
                          {statusLabels[order.status] || order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewOrder(order.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {['active', 'overdue', 'returned'].includes(order.status) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEndContract(order.id)}
                              className="text-orange-600 border-orange-200 hover:bg-orange-50"
                            >
                              <FileX className="h-4 w-4 mr-1" />
                              End Contract
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No rental orders found
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Order Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
          </DialogHeader>
          {orderLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : selectedOrder ? (
            <div className="space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">Order Number</span>
                  <p className="font-medium">{selectedOrder.orderNumber}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Status</span>
                  <div className="mt-1">
                    <Badge variant="outline" className={statusColors[selectedOrder.status] || ''}>
                      {statusLabels[selectedOrder.status] || selectedOrder.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Customer</span>
                  <p className="font-medium">{selectedOrder.customerName}</p>
                  <p className="text-sm text-muted-foreground">{selectedOrder.customerEmail}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Product</span>
                  <p className="font-medium">{selectedOrder.productName}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Rental Period</span>
                  <p>{formatDate(selectedOrder.startDate)} - {formatDate(selectedOrder.endDate)}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Deposit</span>
                  <p className="font-medium">{formatCurrency(selectedOrder.depositAmount || selectedOrder.deposit)}</p>
                </div>
              </div>

              {/* Charges History */}
              {selectedOrder.charges && selectedOrder.charges.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Charge History</h4>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedOrder.charges.map((charge: any) => (
                          <TableRow key={charge.id}>
                            <TableCell className="capitalize">{charge.chargeType?.replace(/_/g, ' ')}</TableCell>
                            <TableCell>{formatCurrency(charge.amount)}</TableCell>
                            <TableCell>
                              <Badge variant={charge.status === 'succeeded' ? 'default' : 'destructive'}>
                                {charge.status}
                              </Badge>
                            </TableCell>
                            <TableCell>{formatDate(charge.chargedAt)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Email History */}
              {selectedOrder.emails && selectedOrder.emails.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Email History</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedOrder.emails.map((email: any) => (
                      <div key={email.id} className="flex justify-between items-center text-sm bg-muted/50 px-3 py-2 rounded">
                        <span className="capitalize">{email.emailType?.replace(/_/g, ' ')}</span>
                        <span className="text-muted-foreground">{formatDate(email.sentAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              {['active', 'overdue', 'returned'].includes(selectedOrder.status) && (
                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={() => {
                      setViewDialogOpen(false);
                      handleEndContract(selectedOrder.id);
                    }}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    <FileX className="h-4 w-4 mr-2" />
                    End Contract
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Order not found
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* End Contract Dialog */}
      {orderToEnd && (
        <EndContractDialog
          open={endContractDialogOpen}
          onOpenChange={setEndContractDialogOpen}
          orderId={orderToEnd}
          onSuccess={() => {
            refetch();
            setOrderToEnd(null);
          }}
        />
      )}
    </div>
  );
}
