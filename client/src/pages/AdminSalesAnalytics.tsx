import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, TrendingUp, DollarSign, Package, Percent, Calendar, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function AdminSalesAnalytics() {
  // Default to last 30 days
  const defaultEndDate = new Date();
  const defaultStartDate = new Date();
  defaultStartDate.setDate(defaultStartDate.getDate() - 30);

  const [startDate, setStartDate] = useState(defaultStartDate.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(defaultEndDate.toISOString().split('T')[0]);

  // Fetch analytics data
  const { data: analytics, isLoading, refetch } = trpc.salesAnalytics.getAnalytics.useQuery({
    startDate,
    endDate,
  });

  const handleRefresh = () => {
    refetch();
    toast.success("Analytics refreshed");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const overview = analytics?.overview;
  const sales = analytics?.sales || [];

  return (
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

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Sales Performance Analytics</h2>
          <p className="text-muted-foreground">
            Track revenue impact, conversion rates, and promotional effectiveness
          </p>
        </div>
        <Button onClick={handleRefresh} variant="outline">
          <TrendingUp className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Date Range
          </CardTitle>
          <CardDescription>Select the time period for analytics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleRefresh} className="w-full">
                Apply Filter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${overview?.totalRevenue?.toFixed(2) || "0.00"}
            </div>
            <p className="text-xs text-muted-foreground">
              From {overview?.totalSalesCount || 0} sales
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sales</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview?.activeSalesCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              Currently running promotions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Units Sold</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview?.totalUnitsSold || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total products sold on sale
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Discount</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overview?.avgDiscountPercent?.toFixed(1) || "0.0"}%
            </div>
            <p className="text-xs text-muted-foreground">
              Average discount across all sales
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Individual Sale Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Individual Sale Performance</CardTitle>
          <CardDescription>
            Detailed metrics for each promotional campaign
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sales data found for the selected date range
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Original Price</TableHead>
                    <TableHead className="text-right">Sale Price</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Units Sold</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Savings</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale: any) => {
                    const discountPercent = sale.discountPercent || 
                      ((sale.originalPrice - sale.salePrice) / sale.originalPrice * 100);
                    
                    return (
                      <TableRow key={sale.saleId}>
                        <TableCell className="font-medium">{sale.productName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(sale.startDate).toLocaleDateString()} - {new Date(sale.endDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          ${sale.originalPrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          ${sale.salePrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          {discountPercent.toFixed(1)}%
                        </TableCell>
                        <TableCell className="text-right">
                          {sale.unitsSold}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ${sale.revenue.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-orange-600">
                          ${sale.discountAmount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {sale.active ? (
                            <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">
                              Ended
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revenue Impact Summary */}
      {sales.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Revenue Impact Analysis</CardTitle>
            <CardDescription>
              Comparison of actual revenue vs. potential revenue without sales
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-green-900">Actual Revenue (With Sales)</p>
                  <p className="text-2xl font-bold text-green-700">
                    ${overview?.totalRevenue?.toFixed(2) || "0.00"}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>

              <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-orange-900">Total Discounts Given</p>
                  <p className="text-2xl font-bold text-orange-700">
                    ${overview?.totalDiscountAmount?.toFixed(2) || "0.00"}
                  </p>
                </div>
                <Percent className="h-8 w-8 text-orange-600" />
              </div>

              <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-blue-900">Potential Revenue (Without Sales)</p>
                  <p className="text-2xl font-bold text-blue-700">
                    ${((overview?.totalRevenue || 0) + (overview?.totalDiscountAmount || 0)).toFixed(2)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
