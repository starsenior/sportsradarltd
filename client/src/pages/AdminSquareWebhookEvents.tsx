import { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Loader2, Eye, Search, RefreshCw, Trash2, Activity, CreditCard, AlertTriangle, Terminal, Repeat, Banknote, RotateCcw, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';

// Category configuration with colors and icons
const categoryConfig: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  dispute: { 
    color: 'bg-red-500/10 text-red-500 border-red-500/20', 
    icon: <AlertTriangle className="h-4 w-4" />,
    label: 'Disputes'
  },
  payment: { 
    color: 'bg-green-500/10 text-green-500 border-green-500/20', 
    icon: <CreditCard className="h-4 w-4" />,
    label: 'Payments'
  },
  terminal: { 
    color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', 
    icon: <Terminal className="h-4 w-4" />,
    label: 'Terminal'
  },
  subscription: { 
    color: 'bg-purple-500/10 text-purple-500 border-purple-500/20', 
    icon: <Repeat className="h-4 w-4" />,
    label: 'Subscriptions'
  },
  payout: { 
    color: 'bg-orange-500/10 text-orange-500 border-orange-500/20', 
    icon: <Banknote className="h-4 w-4" />,
    label: 'Payouts'
  },
  refund: { 
    color: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20', 
    icon: <RotateCcw className="h-4 w-4" />,
    label: 'Refunds'
  },
  other: { 
    color: 'bg-gray-500/10 text-gray-500 border-gray-500/20', 
    icon: <Activity className="h-4 w-4" />,
    label: 'Other'
  },
};

// Event types organized by category
const eventTypesByCategory: Record<string, string[]> = {
  dispute: [
    'dispute.created',
    'dispute.evidence.added',
    'dispute.evidence.created',
    'dispute.evidence.deleted',
    'dispute.evidence.removed',
    'dispute.state.changed',
    'dispute.state.updated',
  ],
  payment: [
    'payment.created',
    'payment.updated',
  ],
  terminal: [
    'terminal.action.created',
    'terminal.action.updated',
    'terminal.checkout.created',
    'terminal.checkout.updated',
    'terminal.refund.created',
    'terminal.refund.updated',
  ],
  subscription: [
    'subscription.created',
    'subscription.updated',
  ],
  payout: [
    'payout.failed',
    'payout.paid',
    'payout.sent',
  ],
  refund: [
    'refund.created',
    'refund.updated',
  ],
};

// Category order for display
const categoryOrder = ['dispute', 'payment', 'terminal', 'subscription', 'payout', 'refund'];

export default function AdminSquareWebhookEvents() {
  const [, navigate] = useLocation();
  const [selectedEventTypes, setSelectedEventTypes] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(categoryOrder));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cleanupDialogOpen, setCleanupDialogOpen] = useState(false);
  const [cleanupDays, setCleanupDays] = useState('30');
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const utils = trpc.useUtils();

  // Memoize the event types array to prevent infinite re-renders
  const eventTypesArray = useMemo(() => 
    selectedEventTypes.size > 0 ? Array.from(selectedEventTypes) : undefined,
    [selectedEventTypes]
  );

  // Queries
  const { data: stats, isLoading: statsLoading } = trpc.squareWebhookEvents.stats.useQuery();
  const { data: filterOptions } = trpc.squareWebhookEvents.getFilterOptions.useQuery();
  const { data: events = [], isLoading: eventsLoading, refetch } = trpc.squareWebhookEvents.list.useQuery({
    limit: pageSize,
    offset: page * pageSize,
    eventTypes: eventTypesArray,
  });

  // Mutations
  const deleteMutation = trpc.squareWebhookEvents.delete.useMutation({
    onSuccess: () => {
      toast.success('Event deleted successfully');
      utils.squareWebhookEvents.list.invalidate();
      utils.squareWebhookEvents.stats.invalidate();
      setDeleteDialogOpen(false);
      setSelectedEvent(null);
    },
    onError: (error) => toast.error(error.message),
  });

  const cleanupMutation = trpc.squareWebhookEvents.deleteOld.useMutation({
    onSuccess: (data) => {
      toast.success(`Deleted ${data.deletedCount} old events`);
      utils.squareWebhookEvents.list.invalidate();
      utils.squareWebhookEvents.stats.invalidate();
      setCleanupDialogOpen(false);
    },
    onError: (error) => toast.error(error.message),
  });

  // Filter events by search query
  const filteredEvents = events.filter((event: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      event.eventId?.toLowerCase().includes(query) ||
      event.eventType?.toLowerCase().includes(query) ||
      event.objectId?.toLowerCase().includes(query) ||
      event.status?.toLowerCase().includes(query)
    );
  });

  const formatDate = (date: string | Date | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatAmount = (amount: string | null, currency: string | null) => {
    if (!amount) return '-';
    return `$${parseFloat(amount).toFixed(2)} ${currency || 'USD'}`;
  };

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  // Toggle single event type selection
  const toggleEventType = (eventType: string) => {
    setSelectedEventTypes(prev => {
      const next = new Set(prev);
      if (next.has(eventType)) {
        next.delete(eventType);
      } else {
        next.add(eventType);
      }
      return next;
    });
    setPage(0);
  };

  // Toggle all event types in a category
  const toggleCategorySelection = (category: string) => {
    const categoryTypes = eventTypesByCategory[category] || [];
    const allSelected = categoryTypes.every(type => selectedEventTypes.has(type));
    
    setSelectedEventTypes(prev => {
      const next = new Set(prev);
      if (allSelected) {
        // Deselect all in category
        categoryTypes.forEach(type => next.delete(type));
      } else {
        // Select all in category
        categoryTypes.forEach(type => next.add(type));
      }
      return next;
    });
    setPage(0);
  };

  // Check if all types in a category are selected
  const isCategoryFullySelected = (category: string) => {
    const categoryTypes = eventTypesByCategory[category] || [];
    return categoryTypes.length > 0 && categoryTypes.every(type => selectedEventTypes.has(type));
  };

  // Check if some (but not all) types in a category are selected
  const isCategoryPartiallySelected = (category: string) => {
    const categoryTypes = eventTypesByCategory[category] || [];
    const selectedCount = categoryTypes.filter(type => selectedEventTypes.has(type)).length;
    return selectedCount > 0 && selectedCount < categoryTypes.length;
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSelectedEventTypes(new Set());
    setPage(0);
  };

  // Get selected count for a category
  const getSelectedCountForCategory = (category: string) => {
    const categoryTypes = eventTypesByCategory[category] || [];
    return categoryTypes.filter(type => selectedEventTypes.has(type)).length;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Square Webhook Events</h1>
            <p className="text-muted-foreground">Monitor all incoming Square webhook events</p>
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => setCleanupDialogOpen(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Cleanup Old Events
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats?.total || 0}</div>
              <p className="text-xs text-muted-foreground">Total Events</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats?.last24Hours || 0}</div>
              <p className="text-xs text-muted-foreground">Last 24 Hours</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats?.last7Days || 0}</div>
              <p className="text-xs text-muted-foreground">Last 7 Days</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-500">{stats?.byCategory?.payment || 0}</div>
              <p className="text-xs text-muted-foreground">Payments</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-500">{stats?.byCategory?.dispute || 0}</div>
              <p className="text-xs text-muted-foreground">Disputes</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-500">{stats?.byCategory?.refund || 0}</div>
              <p className="text-xs text-muted-foreground">Refunds</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* Search Bar */}
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by event ID, type, or object ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                {selectedEventTypes.size > 0 && (
                  <Button variant="outline" size="sm" onClick={clearAllFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters ({selectedEventTypes.size})
                  </Button>
                )}
              </div>
              
              {/* Category Sections with Multi-Select */}
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-3">Filter by Event Type (Multi-Select)</p>
                <div className="space-y-2">
                  {categoryOrder.map((category) => {
                    const config = categoryConfig[category];
                    const eventTypes = eventTypesByCategory[category] || [];
                    const isExpanded = expandedCategories.has(category);
                    const selectedCount = getSelectedCountForCategory(category);
                    const isFullySelected = isCategoryFullySelected(category);
                    const isPartiallySelected = isCategoryPartiallySelected(category);
                    
                    return (
                      <Collapsible 
                        key={category} 
                        open={isExpanded} 
                        onOpenChange={() => toggleCategory(category)}
                      >
                        <div className={`border rounded-lg ${config.color.replace('text-', 'border-').split(' ')[2]}`}>
                          {/* Category Header */}
                          <div className="flex items-center gap-3 p-3">
                            <Checkbox
                              checked={isFullySelected}
                              ref={(el) => {
                                if (el) {
                                  (el as any).indeterminate = isPartiallySelected;
                                }
                              }}
                              onCheckedChange={() => toggleCategorySelection(category)}
                              className="data-[state=checked]:bg-current"
                            />
                            <CollapsibleTrigger asChild>
                              <button className="flex items-center gap-2 flex-1 text-left hover:opacity-80 transition-opacity">
                                <span className={config.color.split(' ')[1]}>{config.icon}</span>
                                <span className="font-medium">{config.label}</span>
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  {selectedCount > 0 ? `${selectedCount}/${eventTypes.length}` : eventTypes.length}
                                </Badge>
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 ml-auto text-muted-foreground" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 ml-auto text-muted-foreground" />
                                )}
                              </button>
                            </CollapsibleTrigger>
                          </div>
                          
                          {/* Event Types List */}
                          <CollapsibleContent>
                            <div className="px-3 pb-3 pt-1 border-t border-border/50">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                                {eventTypes.map((eventType) => {
                                  const isSelected = selectedEventTypes.has(eventType);
                                  return (
                                    <label
                                      key={eventType}
                                      className={`flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors ${
                                        isSelected 
                                          ? config.color 
                                          : 'hover:bg-muted/50'
                                      }`}
                                    >
                                      <Checkbox
                                        checked={isSelected}
                                        onCheckedChange={() => toggleEventType(eventType)}
                                      />
                                      <code className="text-xs">{eventType}</code>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </div>
                      </Collapsible>
                    );
                  })}
                </div>
              </div>
              
              {/* Active Filters Display */}
              {selectedEventTypes.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
                  <span className="text-sm text-muted-foreground">Active filters:</span>
                  {Array.from(selectedEventTypes).map((type) => (
                    <Badge 
                      key={type} 
                      variant="secondary" 
                      className="font-mono text-xs cursor-pointer hover:bg-destructive/20"
                      onClick={() => toggleEventType(type)}
                    >
                      {type}
                      <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Events Table */}
        <Card>
          <CardHeader>
            <CardTitle>Webhook Events</CardTitle>
            <CardDescription>
              All Square webhook events received by your application
            </CardDescription>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No webhook events found</p>
                <p className="text-sm">Events will appear here when Square sends webhooks</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event Type</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Object ID</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Received</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEvents.map((event: any) => {
                      const config = categoryConfig[event.eventCategory] || categoryConfig.other;
                      return (
                        <TableRow key={event.id}>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded">{event.eventType}</code>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={config.color}>
                              <span className="mr-1">{config.icon}</span>
                              {event.eventCategory}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="font-mono text-xs">{event.objectId ? event.objectId.slice(0, 16) + '...' : '-'}</span>
                          </TableCell>
                          <TableCell>{formatAmount(event.amount, event.currency)}</TableCell>
                          <TableCell>
                            {event.status ? (
                              <Badge variant="secondary">{event.status}</Badge>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(event.receivedAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedEvent(event);
                                  setViewDialogOpen(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedEvent(event);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * pageSize + 1} - {Math.min((page + 1) * pageSize, (stats?.total || 0))} of {stats?.total || 0} events
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => p + 1)}
                      disabled={events.length < pageSize}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* View Event Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Webhook Event Details</DialogTitle>
              <DialogDescription>
                Event ID: {selectedEvent?.eventId}
              </DialogDescription>
            </DialogHeader>
            {selectedEvent && (
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-4">
                  {/* Event Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Event Type</label>
                      <p className="font-mono">{selectedEvent.eventType}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Category</label>
                      <p>
                        <Badge variant="outline" className={categoryConfig[selectedEvent.eventCategory]?.color || categoryConfig.other.color}>
                          {selectedEvent.eventCategory}
                        </Badge>
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Object ID</label>
                      <p className="font-mono text-sm break-all">{selectedEvent.objectId || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Status</label>
                      <p>{selectedEvent.status || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Amount</label>
                      <p>{formatAmount(selectedEvent.amount, selectedEvent.currency)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Merchant ID</label>
                      <p className="font-mono text-sm">{selectedEvent.merchantId || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Location ID</label>
                      <p className="font-mono text-sm">{selectedEvent.locationId || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Received At</label>
                      <p>{formatDate(selectedEvent.receivedAt)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Event Created At</label>
                      <p>{formatDate(selectedEvent.eventCreatedAt)}</p>
                    </div>
                  </div>

                  {/* Raw Payload */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Raw Payload</label>
                    <pre className="mt-2 p-4 bg-muted rounded-lg overflow-auto text-xs">
                      {selectedEvent.payload ? JSON.stringify(JSON.parse(selectedEvent.payload), null, 2) : 'No payload'}
                    </pre>
                  </div>
                </div>
              </ScrollArea>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Event</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this webhook event? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => selectedEvent && deleteMutation.mutate({ id: selectedEvent.id })}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Cleanup Dialog */}
        <Dialog open={cleanupDialogOpen} onOpenChange={setCleanupDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cleanup Old Events</DialogTitle>
              <DialogDescription>
                Delete webhook events older than a specified number of days. This helps keep your database clean.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="text-sm font-medium">Delete events older than (days)</label>
              <Input
                type="number"
                value={cleanupDays}
                onChange={(e) => setCleanupDays(e.target.value)}
                min="1"
                max="365"
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCleanupDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => cleanupMutation.mutate({ olderThanDays: parseInt(cleanupDays) })}
                disabled={cleanupMutation.isPending || !cleanupDays || parseInt(cleanupDays) < 1}
              >
                {cleanupMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Delete Old Events
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
