import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, TrendingUp, DollarSign, Users, ShoppingCart, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { getSourceDisplayName } from "@/lib/tracking";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function AdminAnalytics() {
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    end: new Date().toISOString().split('T')[0], // Today
  });
  const [groupBy, setGroupBy] = useState<"day" | "week" | "month">("day");

  // Fetch analytics data
  const { data: stats, isLoading: statsLoading } = trpc.analytics.getOverallStats.useQuery({
    startDate: dateRange.start,
    endDate: dateRange.end,
  });

  const { data: customerTrends, isLoading: trendsLoading } = trpc.analytics.getCustomerTrends.useQuery({
    startDate: dateRange.start,
    endDate: dateRange.end,
    groupBy,
  });

  const { data: topProducts, isLoading: productsLoading } = trpc.analytics.getTopProducts.useQuery({
    startDate: dateRange.start,
    endDate: dateRange.end,
    limit: 10,
  });

  const { data: salesBySource, isLoading: sourcesLoading } = trpc.analytics.getSalesBySource.useQuery({
    startDate: dateRange.start,
    endDate: dateRange.end,
  });

  const isLoading = statsLoading || trendsLoading || productsLoading || sourcesLoading;

  // Prepare chart data
  const customerTrendsData = {
    labels: customerTrends?.map(d => d.date) || [],
    datasets: [
      {
        label: 'New Customers',
        data: customerTrends?.map(d => d.count) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.3,
      },
    ],
  };

  const topProductsData = {
    labels: topProducts?.map(p => p.productName.substring(0, 30)) || [],
    datasets: [
      {
        label: 'Revenue ($)',
        data: topProducts?.map(p => Number(p.totalRevenue)) || [],
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
      },
    ],
  };

  const salesBySourceData = {
    labels: salesBySource?.map(s => getSourceDisplayName(s.source)) || [],
    datasets: [
      {
        data: salesBySource?.map(s => Number(s.totalRevenue)) || [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(251, 146, 60, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(14, 165, 233, 0.8)',
          'rgba(234, 179, 8, 0.8)',
          'rgba(239, 68, 68, 0.8)',
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        {/* Back to Admin Button */}
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Admin Dashboard
            </Link>
          </Button>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Track customer trends, sales performance, and marketing attribution
          </p>
        </div>

        {/* Date Range Filter */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Date Range</CardTitle>
            <CardDescription>Filter analytics by date range</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="groupBy">Group By</Label>
                <Select value={groupBy} onValueChange={(v: any) => setGroupBy(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day">Day</SelectItem>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${stats?.totalRevenue.toFixed(2) || '0.00'}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalOrders || 0}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Order Value</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${stats?.averageOrderValue.toFixed(2) || '0.00'}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalCustomers || 0}</div>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Customer Trends */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer Registration Trends</CardTitle>
                  <CardDescription>New customer signups over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <Line
                    data={customerTrendsData}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: {
                          display: false,
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: {
                            precision: 0,
                          },
                        },
                      },
                    }}
                  />
                </CardContent>
              </Card>

              {/* Sales by Source */}
              <Card>
                <CardHeader>
                  <CardTitle>Sales by Source</CardTitle>
                  <CardDescription>Revenue breakdown by traffic source</CardDescription>
                </CardHeader>
                <CardContent>
                  <Doughnut
                    data={salesBySourceData}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: {
                          position: 'bottom',
                        },
                      },
                    }}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Top Products */}
            <Card>
              <CardHeader>
                <CardTitle>Top Selling Products</CardTitle>
                <CardDescription>Products ranked by revenue</CardDescription>
              </CardHeader>
              <CardContent>
                <Bar
                  data={topProductsData}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        display: false,
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                      },
                    },
                  }}
                />
              </CardContent>
            </Card>

            {/* Sales Source Table */}
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>Sales by Source (Detailed)</CardTitle>
                <CardDescription>Complete breakdown of sales by traffic source</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-4">Source</th>
                        <th className="text-right py-2 px-4">Orders</th>
                        <th className="text-right py-2 px-4">Revenue</th>
                        <th className="text-right py-2 px-4">Avg Order Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesBySource?.map((source, index) => (
                        <tr key={index} className="border-b">
                          <td className="py-2 px-4">{getSourceDisplayName(source.source)}</td>
                          <td className="text-right py-2 px-4">{source.orderCount}</td>
                          <td className="text-right py-2 px-4">
                            ${Number(source.totalRevenue).toFixed(2)}
                          </td>
                          <td className="text-right py-2 px-4">
                            ${(Number(source.totalRevenue) / source.orderCount).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
