import { useState } from 'react';
import { useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  MessageSquare, 
  Mail, 
  Phone, 
  Building, 
  Calendar, 
  DollarSign,
  Clock,
  User,
  FileText,
  Send,
  RefreshCw
} from 'lucide-react';

type InquiryStatus = 'pending' | 'contacted' | 'quoted' | 'confirmed' | 'closed';

const STATUS_COLORS: Record<InquiryStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  contacted: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  quoted: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  confirmed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  closed: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export default function AdminRentalInquiries() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<any>(null);
  const [showResponseDialog, setShowResponseDialog] = useState(false);
  const [responseMessage, setResponseMessage] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const { data: inquiries, isLoading, refetch } = trpc.rental.getRequests.useQuery({
    status: statusFilter === 'all' ? undefined : statusFilter,
  });

  const updateStatus = trpc.rental.updateRequestStatus.useMutation({
    onSuccess: () => {
      toast.success('Status updated successfully');
      refetch();
      setSelectedInquiry(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update status');
    },
  });

  const respondToInquiry = trpc.rental.respondToRequest.useMutation({
    onSuccess: () => {
      toast.success('Response sent successfully');
      refetch();
      setShowResponseDialog(false);
      setResponseMessage('');
      setSelectedInquiry(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to send response');
    },
  });

  const handleStatusChange = (inquiryId: number, newStatus: InquiryStatus) => {
    updateStatus.mutate({ requestId: inquiryId, status: newStatus, adminNotes });
  };

  const handleSendResponse = () => {
    if (!selectedInquiry || !responseMessage.trim()) {
      toast.error('Please enter a response message');
      return;
    }
    respondToInquiry.mutate({
      requestId: selectedInquiry.id,
      message: responseMessage,
      adminNotes,
    });
  };

  const filteredInquiries = inquiries || [];

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <Button variant="ghost" className="mb-4" onClick={() => setLocation('/admin')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Admin
        </Button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Rental Inquiries</h1>
            <p className="text-muted-foreground">Manage and respond to rental requests</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-48">
                <Label>Filter by Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Inquiries</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="quoted">Quoted</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  Showing {filteredInquiries.length} inquir{filteredInquiries.length === 1 ? 'y' : 'ies'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : filteredInquiries.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Inquiries Found</h3>
                <p className="text-muted-foreground">
                  {statusFilter === 'all' 
                    ? 'No rental inquiries have been submitted yet.'
                    : `No inquiries with status "${statusFilter}" found.`}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredInquiries.map((inquiry: any) => (
              <Card key={inquiry.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{inquiry.productName || 'Product Inquiry'}</h3>
                        <Badge className={STATUS_COLORS[inquiry.status as InquiryStatus]}>
                          {inquiry.status}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{inquiry.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <a href={`mailto:${inquiry.email}`} className="text-primary hover:underline">
                            {inquiry.email}
                          </a>
                        </div>
                        {inquiry.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <a href={`tel:${inquiry.phone}`} className="text-primary hover:underline">
                              {inquiry.phone}
                            </a>
                          </div>
                        )}
                        {inquiry.company && (
                          <div className="flex items-center gap-2">
                            <Building className="h-4 w-4 text-muted-foreground" />
                            <span>{inquiry.company}</span>
                          </div>
                        )}
                      </div>

                      {(inquiry.startDate || inquiry.rentalDays || inquiry.estimatedTotal) && (
                        <div className="mt-3 p-3 bg-muted rounded-lg">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            {inquiry.startDate && (
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>Start: {new Date(inquiry.startDate).toLocaleDateString()}</span>
                              </div>
                            )}
                            {inquiry.rentalDays && (
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span>{inquiry.rentalDays} days ({inquiry.rentalType || 'daily'})</span>
                              </div>
                            )}
                            {inquiry.estimatedTotal && (
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                                <span>Est. Total: ${Number(inquiry.estimatedTotal).toFixed(2)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {inquiry.message && (
                        <div className="mt-3">
                          <p className="text-sm text-muted-foreground">
                            <FileText className="h-4 w-4 inline mr-1" />
                            {inquiry.message}
                          </p>
                        </div>
                      )}

                      {inquiry.adminNotes && (
                        <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200">
                          <p className="text-sm text-blue-800 dark:text-blue-200">
                            <strong>Admin Notes:</strong> {inquiry.adminNotes}
                          </p>
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground mt-3">
                        Submitted: {new Date(inquiry.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 ml-4">
                      <Button 
                        size="sm" 
                        onClick={() => {
                          setSelectedInquiry(inquiry);
                          setShowResponseDialog(true);
                          setAdminNotes(inquiry.adminNotes || '');
                        }}
                      >
                        <Send className="mr-2 h-4 w-4" />
                        Respond
                      </Button>
                      <Select 
                        value={inquiry.status} 
                        onValueChange={(value) => handleStatusChange(inquiry.id, value as InquiryStatus)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="quoted">Quoted</SelectItem>
                          <SelectItem value="confirmed">Confirmed</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showResponseDialog} onOpenChange={setShowResponseDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Respond to Inquiry</DialogTitle>
              <DialogDescription>
                Send a response to {selectedInquiry?.name} ({selectedInquiry?.email})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg text-sm">
                <p><strong>Product:</strong> {selectedInquiry?.productName || 'General Inquiry'}</p>
                {selectedInquiry?.rentalDays && (
                  <p><strong>Duration:</strong> {selectedInquiry.rentalDays} days</p>
                )}
                {selectedInquiry?.estimatedTotal && (
                  <p><strong>Est. Total:</strong> ${Number(selectedInquiry.estimatedTotal).toFixed(2)}</p>
                )}
              </div>

              <div>
                <Label htmlFor="responseMessage">Response Message *</Label>
                <Textarea
                  id="responseMessage"
                  value={responseMessage}
                  onChange={(e) => setResponseMessage(e.target.value)}
                  placeholder="Type your response to the customer..."
                  rows={5}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="adminNotes">Admin Notes (internal)</Label>
                <Textarea
                  id="adminNotes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add internal notes about this inquiry..."
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowResponseDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSendResponse} disabled={respondToInquiry.isPending}>
                {respondToInquiry.isPending ? 'Sending...' : 'Send Response'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
