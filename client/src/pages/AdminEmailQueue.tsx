import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Mail, Send, Eye, ArrowLeft, RefreshCw, Ban, CheckCircle2, XCircle, Clock, AlertTriangle, Edit, MailCheck, Link2Off, Settings } from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface QueuedEmail {
  id: number;
  customerId: number | null;
  customerEmail: string;
  customerName: string | null;
  emailType: string;
  subject: string;
  htmlContent: string;
  includeUnsubscribe: boolean;
  status: 'pending' | 'sent' | 'failed' | 'cancelled';
  scheduledFor: Date | null;
  sentAt: Date | null;
  failedAt: Date | null;
  failureReason: string | null;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export default function AdminEmailQueue() {
  const [activeTab, setActiveTab] = useState<'pending' | 'sent' | 'failed' | 'cancelled'>('pending');
  const [selectedEmail, setSelectedEmail] = useState<QueuedEmail | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  
  // Edit form state
  const [editSubject, setEditSubject] = useState("");
  const [editHtmlContent, setEditHtmlContent] = useState("");
  const [editIncludeUnsubscribe, setEditIncludeUnsubscribe] = useState(true);
  
  // Daily limit settings
  const [showDailyLimitDialog, setShowDailyLimitDialog] = useState(false);
  const [newDailyLimit, setNewDailyLimit] = useState("");

  const utils = trpc.useUtils();

  // Fetch queue status
  const { data: queueStatus, isLoading: statusLoading } = trpc.marketingEmail.getQueueStatus.useQuery();

  // Fetch queue items based on active tab
  const { data: queueItems, isLoading: itemsLoading, refetch } = trpc.marketingEmail.getQueueItems.useQuery({
    status: activeTab,
    limit: 100,
  });

  // Fetch affected customers for rebranding
  const { data: affectedCustomers } = trpc.marketingEmail.getAffectedProductCustomers.useQuery();

  // Queue rebranding emails mutation
  const queueRebrandingMutation = trpc.marketingEmail.queueRebrandingEmails.useMutation({
    onSuccess: (data) => {
      toast.success(`Queued ${data.queued} rebranding emails`);
      refetch();
      utils.marketingEmail.getQueueStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Send single email mutation
  const sendSingleEmailMutation = trpc.marketingEmail.sendSingleEmail.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setShowPreview(false);
      setSelectedEmail(null);
      refetch();
      utils.marketingEmail.getQueueStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
    onSettled: () => {
      setSendingId(null);
    },
  });

  // Send selected emails mutation
  const sendSelectedEmailsMutation = trpc.marketingEmail.sendSelectedEmails.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setSelectedIds(new Set());
      refetch();
      utils.marketingEmail.getQueueStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Update email content mutation
  const updateEmailContentMutation = trpc.marketingEmail.updateEmailContent.useMutation({
    onSuccess: () => {
      toast.success("Email updated successfully");
      setShowEditDialog(false);
      setSelectedEmail(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Cancel pending emails mutation
  const cancelEmailsMutation = trpc.marketingEmail.cancelPendingEmails.useMutation({
    onSuccess: () => {
      toast.success("Pending emails cancelled");
      refetch();
      utils.marketingEmail.getQueueStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Update daily limit mutation
  const updateDailyLimitMutation = trpc.marketingEmail.updateSetting.useMutation({
    onSuccess: () => {
      toast.success("Daily email limit updated");
      setShowDailyLimitDialog(false);
      setNewDailyLimit("");
      utils.marketingEmail.getQueueStatus.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Preview rebranding email
  const { data: rebrandingPreview } = trpc.marketingEmail.previewRebrandingEmail.useQuery({
    customerName: 'Sample Customer',
  });

  const handlePreviewEmail = (email: QueuedEmail) => {
    setSelectedEmail(email);
    setShowPreview(true);
  };

  const handleEditEmail = (email: QueuedEmail) => {
    setSelectedEmail(email);
    setEditSubject(email.subject);
    setEditHtmlContent(email.htmlContent);
    setEditIncludeUnsubscribe(email.includeUnsubscribe);
    setShowEditDialog(true);
  };

  const handleSaveEdit = () => {
    if (!selectedEmail) return;
    
    updateEmailContentMutation.mutate({
      emailId: selectedEmail.id,
      subject: editSubject,
      htmlContent: editHtmlContent,
      includeUnsubscribe: editIncludeUnsubscribe,
    });
  };

  const handleSendEmail = (emailId: number) => {
    setSendingId(emailId);
    sendSingleEmailMutation.mutate({ emailId });
  };

  const handleSendSelected = () => {
    if (selectedIds.size === 0) {
      toast.error("No emails selected");
      return;
    }
    
    const remaining = queueStatus?.todayRemaining || 0;
    if (selectedIds.size > remaining) {
      const confirmed = window.confirm(
        `You selected ${selectedIds.size} emails but only ${remaining} can be sent today (daily limit: ${queueStatus?.todayLimit || 100}).\n\nDo you want to send the first ${remaining} emails?`
      );
      if (!confirmed) return;
    }
    
    sendSelectedEmailsMutation.mutate({ emailIds: Array.from(selectedIds) });
  };

  const handleQueueRebrandingEmails = () => {
    if (!affectedCustomers || affectedCustomers.length === 0) {
      toast.error("No affected customers found");
      return;
    }
    
    const confirmed = window.confirm(
      `Queue rebranding emails for ${affectedCustomers.length} customers who purchased affected products?\n\nEmails will be queued for manual review before sending.`
    );
    
    if (confirmed) {
      queueRebrandingMutation.mutate();
    }
  };

  const handleCancelAllPending = () => {
    const confirmed = window.confirm(
      "Cancel all pending emails? This action cannot be undone."
    );
    
    if (confirmed) {
      cancelEmailsMutation.mutate({});
    }
  };

  const handleSelectAll = () => {
    if (!queueItems) return;
    const pendingItems = queueItems.filter(e => e.status === 'pending');
    if (selectedIds.size === pendingItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pendingItems.map(e => e.id)));
    }
  };

  const handleToggleSelect = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'sent':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300"><CheckCircle2 className="w-3 h-3 mr-1" />Sent</Badge>;
      case 'failed':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      case 'cancelled':
        return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-300"><Ban className="w-3 h-3 mr-1" />Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const pendingItems = useMemo(() => {
    return queueItems?.filter(e => e.status === 'pending') || [];
  }, [queueItems]);

  const isLoading = statusLoading || itemsLoading;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Email Queue</h1>
              <p className="text-muted-foreground">
                Review, edit, and send queued marketing emails manually
              </p>
            </div>
          </div>
          <Button onClick={() => refetch()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Queue Status Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="cursor-pointer hover:border-yellow-400 transition-colors" onClick={() => setActiveTab('pending')}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Pending</p>
                      <p className="text-3xl font-bold text-yellow-600">{queueStatus?.pending || 0}</p>
                    </div>
                    <Clock className="h-8 w-8 text-yellow-500 opacity-50" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="cursor-pointer hover:border-green-400 transition-colors" onClick={() => setActiveTab('sent')}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Sent</p>
                      <p className="text-3xl font-bold text-green-600">{queueStatus?.sent || 0}</p>
                    </div>
                    <CheckCircle2 className="h-8 w-8 text-green-500 opacity-50" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="cursor-pointer hover:border-red-400 transition-colors" onClick={() => setActiveTab('failed')}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Failed</p>
                      <p className="text-3xl font-bold text-red-600">{queueStatus?.failed || 0}</p>
                    </div>
                    <XCircle className="h-8 w-8 text-red-500 opacity-50" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Today's Limit</p>
                      <p className="text-3xl font-bold">{queueStatus?.todaySent || 0}/{queueStatus?.todayLimit || 100}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {queueStatus?.todayRemaining || 0} remaining
                      </p>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <Mail className="h-8 w-8 text-blue-500 opacity-50" />
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 px-2 text-xs"
                        onClick={() => {
                          setNewDailyLimit(String(queueStatus?.todayLimit || 100));
                          setShowDailyLimitDialog(true);
                        }}
                      >
                        <Settings className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Daily Limit Warning */}
            {(queueStatus?.todayRemaining || 0) < 10 && (queueStatus?.todayRemaining || 0) > 0 && (
              <Card className="border-orange-300 bg-orange-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    <p className="text-orange-700">
                      <strong>Low daily limit:</strong> Only {queueStatus?.todayRemaining} emails can be sent today.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {(queueStatus?.todayRemaining || 0) === 0 && (
              <Card className="border-red-300 bg-red-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Ban className="h-5 w-5 text-red-600" />
                    <p className="text-red-700">
                      <strong>Daily limit reached:</strong> No more emails can be sent today. Limit resets at midnight.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Rebranding Email Section */}
            <Card>
              <CardHeader>
                <CardTitle>Rebranding Notification Emails</CardTitle>
                <CardDescription>
                  Send product rebranding notifications to customers who purchased SR3600, SR3800, SRDL-36-KIT, or SRDL-38-KIT
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm">
                      <strong>{affectedCustomers?.length || 0}</strong> customers purchased affected products
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Emails will be queued for manual review before sending
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {rebrandingPreview && (
                      <Dialog>
                        <Button variant="outline" onClick={() => {
                          setSelectedEmail({
                            id: 0,
                            customerId: null,
                            customerEmail: 'preview@example.com',
                            customerName: 'Sample Customer',
                            emailType: 'rebranding',
                            subject: rebrandingPreview.subject,
                            htmlContent: rebrandingPreview.html,
                            includeUnsubscribe: true,
                            status: 'pending',
                            scheduledFor: null,
                            sentAt: null,
                            failedAt: null,
                            failureReason: null,
                            retryCount: 0,
                            createdAt: new Date(),
                            updatedAt: new Date(),
                          });
                          setShowPreview(true);
                        }}>
                          <Eye className="h-4 w-4 mr-2" />
                          Preview Template
                        </Button>
                      </Dialog>
                    )}
                    <Button 
                      onClick={handleQueueRebrandingEmails}
                      disabled={queueRebrandingMutation.isPending || !affectedCustomers?.length}
                    >
                      {queueRebrandingMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Queueing...
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4 mr-2" />
                          Queue Emails
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Email Queue Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Email Queue</CardTitle>
                  <div className="flex gap-2">
                    {activeTab === 'pending' && selectedIds.size > 0 && (
                      <Button 
                        onClick={handleSendSelected}
                        disabled={sendSelectedEmailsMutation.isPending || (queueStatus?.todayRemaining || 0) === 0}
                      >
                        {sendSelectedEmailsMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <MailCheck className="h-4 w-4 mr-2" />
                            Send Selected ({selectedIds.size})
                          </>
                        )}
                      </Button>
                    )}
                    {activeTab === 'pending' && (queueStatus?.pending || 0) > 0 && (
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={handleCancelAllPending}
                        disabled={cancelEmailsMutation.isPending}
                      >
                        <Ban className="h-4 w-4 mr-2" />
                        Cancel All Pending
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={(v) => {
                  setActiveTab(v as any);
                  setSelectedIds(new Set());
                }}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="pending">
                      Pending ({queueStatus?.pending || 0})
                    </TabsTrigger>
                    <TabsTrigger value="sent">
                      Sent ({queueStatus?.sent || 0})
                    </TabsTrigger>
                    <TabsTrigger value="failed">
                      Failed ({queueStatus?.failed || 0})
                    </TabsTrigger>
                    <TabsTrigger value="cancelled">
                      Cancelled
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value={activeTab}>
                    {!queueItems || queueItems.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No {activeTab} emails in queue</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              {activeTab === 'pending' && (
                                <TableHead className="w-12">
                                  <Checkbox 
                                    checked={pendingItems.length > 0 && selectedIds.size === pendingItems.length}
                                    onCheckedChange={handleSelectAll}
                                  />
                                </TableHead>
                              )}
                              <TableHead>Recipient</TableHead>
                              <TableHead>Subject</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Unsubscribe</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Created</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {queueItems.map((email) => (
                              <TableRow key={email.id} className={selectedIds.has(email.id) ? "bg-muted/50" : ""}>
                                {activeTab === 'pending' && (
                                  <TableCell>
                                    <Checkbox 
                                      checked={selectedIds.has(email.id)}
                                      onCheckedChange={() => handleToggleSelect(email.id)}
                                    />
                                  </TableCell>
                                )}
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{email.customerName || 'Unknown'}</p>
                                    <p className="text-xs text-muted-foreground">{email.customerEmail}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate">
                                  {email.subject}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary">{email.emailType}</Badge>
                                </TableCell>
                                <TableCell>
                                  {email.includeUnsubscribe ? (
                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                                      <CheckCircle2 className="w-3 h-3 mr-1" />Yes
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-300">
                                      <Link2Off className="w-3 h-3 mr-1" />No
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {getStatusBadge(email.status)}
                                  {email.failureReason && (
                                    <p className="text-xs text-red-500 mt-1 max-w-[150px] truncate" title={email.failureReason}>
                                      {email.failureReason}
                                    </p>
                                  )}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {new Date(email.createdAt).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handlePreviewEmail(email as QueuedEmail)}
                                      title="Preview"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    {email.status === 'pending' && (
                                      <>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleEditEmail(email as QueuedEmail)}
                                          title="Edit"
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          size="sm"
                                          onClick={() => handleSendEmail(email.id)}
                                          disabled={sendingId === email.id || (queueStatus?.todayRemaining || 0) === 0}
                                          title="Send"
                                        >
                                          {sendingId === email.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                          ) : (
                                            <Send className="h-4 w-4" />
                                          )}
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Email Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Email Preview</DialogTitle>
            <DialogDescription>
              {selectedEmail && (
                <div className="space-y-1 text-left">
                  <p><strong>To:</strong> {selectedEmail.customerName} &lt;{selectedEmail.customerEmail}&gt;</p>
                  <p><strong>Subject:</strong> {selectedEmail.subject}</p>
                  <p><strong>Type:</strong> {selectedEmail.emailType}</p>
                  <p><strong>Unsubscribe Link:</strong> {selectedEmail.includeUnsubscribe ? 'Yes' : 'No'}</p>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto border rounded-lg bg-white">
            {selectedEmail && (
              <div
                className="p-4"
                dangerouslySetInnerHTML={{ __html: selectedEmail.htmlContent }}
              />
            )}
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowPreview(false)}>
              Close
            </Button>
            {selectedEmail && selectedEmail.status === 'pending' && selectedEmail.id !== 0 && (
              <>
                <Button 
                  variant="outline"
                  onClick={() => {
                    setShowPreview(false);
                    handleEditEmail(selectedEmail);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button 
                  onClick={() => handleSendEmail(selectedEmail.id)}
                  disabled={sendSingleEmailMutation.isPending || (queueStatus?.todayRemaining || 0) === 0}
                >
                  {sendSingleEmailMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Email
                    </>
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Email Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit Email</DialogTitle>
            <DialogDescription>
              {selectedEmail && (
                <span>Editing email for {selectedEmail.customerName || selectedEmail.customerEmail}</span>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                placeholder="Email subject"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="includeUnsubscribe"
                checked={editIncludeUnsubscribe}
                onCheckedChange={setEditIncludeUnsubscribe}
              />
              <Label htmlFor="includeUnsubscribe">Include unsubscribe link</Label>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="htmlContent">HTML Content</Label>
              <Textarea
                id="htmlContent"
                value={editHtmlContent}
                onChange={(e) => setEditHtmlContent(e.target.value)}
                placeholder="Email HTML content"
                className="min-h-[300px] font-mono text-sm"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={updateEmailContentMutation.isPending}
            >
              {updateEmailContentMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Daily Limit Settings Dialog */}
      <Dialog open={showDailyLimitDialog} onOpenChange={setShowDailyLimitDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Daily Email Limit</DialogTitle>
            <DialogDescription>
              Set the maximum number of emails that can be sent per day. This helps prevent your domain from being blacklisted.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="dailyLimit">Maximum emails per day</Label>
              <Input
                id="dailyLimit"
                type="number"
                min="1"
                max="1000"
                value={newDailyLimit}
                onChange={(e) => setNewDailyLimit(e.target.value)}
                placeholder="100"
              />
              <p className="text-xs text-muted-foreground">
                Recommended: 50-100 for new domains, up to 500 for established domains
              </p>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg text-sm">
              <p className="font-medium mb-1">Current Status</p>
              <p className="text-muted-foreground">
                Sent today: {queueStatus?.todaySent || 0}<br />
                Current limit: {queueStatus?.todayLimit || 100}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDailyLimitDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => {
                const limit = parseInt(newDailyLimit);
                if (isNaN(limit) || limit < 1) {
                  toast.error("Please enter a valid number greater than 0");
                  return;
                }
                if (limit > 1000) {
                  toast.error("Maximum limit is 1000 emails per day");
                  return;
                }
                updateDailyLimitMutation.mutate({ key: 'daily_send_limit', value: String(limit) });
              }}
              disabled={updateDailyLimitMutation.isPending}
            >
              {updateDailyLimitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
