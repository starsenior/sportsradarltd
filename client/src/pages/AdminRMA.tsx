import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DashboardLayout from "@/components/DashboardLayout";
import { Link } from "wouter";
import { Search, Eye, Package, Clock, CheckCircle, Truck, AlertCircle, CreditCard, Settings, Wrench, ArrowLeft } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  submitted: { label: "Submitted", color: "bg-blue-100 text-blue-800", icon: <Clock className="w-4 h-4" /> },
  received: { label: "Received", color: "bg-purple-100 text-purple-800", icon: <Package className="w-4 h-4" /> },
  evaluating: { label: "Evaluating", color: "bg-yellow-100 text-yellow-800", icon: <Search className="w-4 h-4" /> },
  pending_payment: { label: "Pending Payment", color: "bg-orange-100 text-orange-800", icon: <CreditCard className="w-4 h-4" /> },
  paid: { label: "Paid", color: "bg-green-100 text-green-800", icon: <CheckCircle className="w-4 h-4" /> },
  repairing: { label: "Repairing", color: "bg-indigo-100 text-indigo-800", icon: <Wrench className="w-4 h-4" /> },
  completed: { label: "Completed", color: "bg-teal-100 text-teal-800", icon: <CheckCircle className="w-4 h-4" /> },
  shipping: { label: "Shipping", color: "bg-cyan-100 text-cyan-800", icon: <Truck className="w-4 h-4" /> },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800", icon: <CheckCircle className="w-4 h-4" /> },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800", icon: <AlertCircle className="w-4 h-4" /> },
};

export default function AdminRMA() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  
  const { data: rmaRequests, isLoading } = trpc.rma.adminGetAll.useQuery(
    statusFilter === "all" ? undefined : { status: statusFilter }
  );

  const filteredRequests = rmaRequests?.filter(rma => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      rma.rmaNumber.toLowerCase().includes(search) ||
      rma.email.toLowerCase().includes(search) ||
      rma.billingName?.toLowerCase().includes(search)
    );
  });

  const getStatusInfo = (status: string) => {
    return statusConfig[status] || { label: status, color: "bg-gray-100 text-gray-800", icon: <Clock className="w-4 h-4" /> };
  };

  // Count by status
  const statusCounts = rmaRequests?.reduce((acc, rma) => {
    acc[rma.status] = (acc[rma.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  return (
    <DashboardLayout 
      title="RMA Management" 
      description="Manage return merchandise authorizations"
    >
      <div className="space-y-6">
        {/* Back to Admin Button */}
        <div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Admin Dashboard
            </Link>
          </Button>
        </div>
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("all")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{rmaRequests?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Total RMAs</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("submitted")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{statusCounts.submitted || 0}</div>
              <div className="text-sm text-muted-foreground">Submitted</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("received")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-600">{statusCounts.received || 0}</div>
              <div className="text-sm text-muted-foreground">Received</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("evaluating")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-600">{statusCounts.evaluating || 0}</div>
              <div className="text-sm text-muted-foreground">Evaluating</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("pending_payment")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-orange-600">{statusCounts.pending_payment || 0}</div>
              <div className="text-sm text-muted-foreground">Pending Payment</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:bg-accent/50" onClick={() => setStatusFilter("repairing")}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-indigo-600">{statusCounts.repairing || 0}</div>
              <div className="text-sm text-muted-foreground">Repairing</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by RMA #, email, or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(statusConfig).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button asChild>
            <Link href="/admin/rma/repair-items">
              <Settings className="w-4 h-4 mr-2" />
              Manage Repair Items
            </Link>
          </Button>
        </div>

        {/* RMA Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>RMA #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Warranty</TableHead>
                  <TableHead>Charges</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : filteredRequests?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No RMA requests found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests?.map((rma) => (
                    <TableRow key={rma.id}>
                      <TableCell className="font-medium">{rma.rmaNumber}</TableCell>
                      <TableCell>
                        <div>{rma.billingName}</div>
                        <div className="text-sm text-muted-foreground">{rma.email}</div>
                      </TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>
                        <Badge className={getStatusInfo(rma.status).color}>
                          <span className="flex items-center gap-1">
                            {getStatusInfo(rma.status).icon}
                            {getStatusInfo(rma.status).label}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {rma.isWarrantyCovered === null ? (
                          <Badge variant="outline">Pending</Badge>
                        ) : rma.isWarrantyCovered ? (
                          <Badge className="bg-green-100 text-green-800">Covered</Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-800">Not Covered</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {rma.totalCharges && parseFloat(rma.totalCharges) > 0 
                          ? `$${parseFloat(rma.totalCharges).toFixed(2)}`
                          : '-'
                        }
                      </TableCell>
                      <TableCell>
                        {new Date(rma.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/admin/rma/${rma.id}`}>
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
