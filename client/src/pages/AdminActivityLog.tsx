import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, FileText, Package, Image, FileCode, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminActivityLog() {
  const [, setLocation] = useLocation();
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);
  
  // Check if user is logged in and is admin
  const { data: currentUser, isLoading: authLoading } = trpc.auth.me.useQuery();
  
  // Fetch activity logs
  const { data: logs, isLoading: logsLoading } = trpc.activityLog.getAll.useQuery(
    { entityType: entityTypeFilter === "all" ? undefined : entityTypeFilter },
    { enabled: currentUser?.role === 'admin' }
  );

  // Get action badge variant
  const getActionBadge = (action: string) => {
    if (action.includes('create') || action.includes('add')) {
      return <Badge variant="default" className="bg-green-600">{action}</Badge>;
    }
    if (action.includes('update') || action.includes('edit') || action.includes('modify')) {
      return <Badge variant="default" className="bg-blue-600">{action}</Badge>;
    }
    if (action.includes('delete') || action.includes('remove')) {
      return <Badge variant="destructive">{action}</Badge>;
    }
    return <Badge variant="secondary">{action}</Badge>;
  };

  // Get entity icon
  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case 'product':
        return <Package className="h-4 w-4" />;
      case 'document':
        return <FileText className="h-4 w-4" />;
      case 'image':
      case 'media':
        return <Image className="h-4 w-4" />;
      case 'page':
      case 'seo':
        return <FileCode className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  // Redirect if not logged in
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>Please sign in to access activity logs</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setLocation("/login")} className="w-full">
                Sign In
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  if (currentUser.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>This page is only accessible to administrators</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button onClick={() => setLocation("/account")} className="w-full">
                Go to Account
              </Button>
              <Button onClick={() => setLocation("/")} variant="outline" className="w-full">
                Go to Homepage
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 container py-8">
        {/* Back to Admin Button */}
        <Button
          variant="ghost"
          onClick={() => setLocation("/admin")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Dashboard
        </Button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Admin Activity Log</h1>
            <p className="text-muted-foreground">
              Track all administrative changes to products, documents, images, and web pages
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Activity History</CardTitle>
                <CardDescription>
                  {logs?.length || 0} total activities
                </CardDescription>
              </div>
              <div className="w-64">
                <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="product">Products</SelectItem>
                    <SelectItem value="document">Documents</SelectItem>
                    <SelectItem value="image">Images</SelectItem>
                    <SelectItem value="media">Media</SelectItem>
                    <SelectItem value="page">Web Pages</SelectItem>
                    <SelectItem value="seo">SEO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !logs || logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No activity logs found
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{log.adminName || "—"}</div>
                            <div className="text-sm text-muted-foreground">{log.adminEmail}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getActionBadge(log.action)}
                        </TableCell>
                        <TableCell>
                          {log.entityType ? (
                            <div className="flex items-center gap-2">
                              {getEntityIcon(log.entityType)}
                              <span className="capitalize">{log.entityType}</span>
                            </div>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>
                          {log.entityName || `ID: ${log.entityId}` || "—"}
                        </TableCell>
                        <TableCell className="max-w-md">
                          <div className="flex items-center gap-2">
                            {log.details ? (
                              <div className="text-sm text-muted-foreground truncate flex-1">
                                {typeof log.details === 'object' 
                                  ? Object.entries(log.details).map(([key, value]) => 
                                      `${key}: ${value}`
                                    ).join(', ')
                                  : log.details
                                }
                              </div>
                            ) : (
                              <span className="flex-1">—</span>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedLog(log)}
                              className="shrink-0"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />

      {/* Details Modal */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Activity Log Details</DialogTitle>
            <DialogDescription>
              Complete information about this administrative action
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Date & Time</div>
                  <div className="text-sm">{new Date(selectedLog.createdAt).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Admin</div>
                  <div className="text-sm">
                    <div className="font-medium">{selectedLog.adminName || "—"}</div>
                    <div className="text-muted-foreground">{selectedLog.adminEmail}</div>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Action</div>
                  <div>{getActionBadge(selectedLog.action)}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Entity Type</div>
                  <div className="flex items-center gap-2">
                    {getEntityIcon(selectedLog.entityType)}
                    <span className="capitalize text-sm">{selectedLog.entityType || "—"}</span>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Entity Name</div>
                  <div className="text-sm">{selectedLog.entityName || "—"}</div>
                </div>
                {selectedLog.entityId && (
                  <div>
                    <div className="text-sm font-medium text-muted-foreground mb-1">Entity ID</div>
                    <div className="text-sm">{selectedLog.entityId}</div>
                  </div>
                )}
              </div>
              
              {selectedLog.details && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-2">Details</div>
                  <div className="bg-muted p-4 rounded-lg">
                    {typeof selectedLog.details === 'object' ? (
                      <pre className="text-sm whitespace-pre-wrap font-mono">
                        {JSON.stringify(selectedLog.details, null, 2)}
                      </pre>
                    ) : (
                      <div className="text-sm">{selectedLog.details}</div>
                    )}
                  </div>
                </div>
              )}

              {selectedLog.ipAddress && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">IP Address</div>
                  <div className="text-sm font-mono">{selectedLog.ipAddress}</div>
                </div>
              )}

              {selectedLog.userAgent && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">User Agent</div>
                  <div className="text-sm font-mono text-muted-foreground break-all">
                    {selectedLog.userAgent}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
