import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Loader2, 
  ArrowLeft, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Activity,
  Clock,
  TrendingUp,
  Bell,
  Server,
  Zap,
  Check,
  X
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

// Simple line chart component using SVG
function SimpleLineChart({ 
  data, 
  height = 200, 
  color = "#3b82f6" 
}: { 
  data: { label: string; value: number | null }[]; 
  height?: number; 
  color?: string;
}) {
  const validData = data.filter(d => d.value !== null) as { label: string; value: number }[];
  if (validData.length < 2) {
    return (
      <div className="flex items-center justify-center h-[200px] text-muted-foreground">
        Not enough data to display chart
      </div>
    );
  }

  const maxValue = Math.max(...validData.map(d => d.value));
  const minValue = Math.min(...validData.map(d => d.value));
  const range = maxValue - minValue || 1;
  
  const width = 100;
  const padding = 10;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  
  const points = validData.map((d, i) => {
    const x = padding + (i / (validData.length - 1)) * chartWidth;
    const y = padding + chartHeight - ((d.value - minValue) / range) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
        <line
          key={i}
          x1={padding}
          y1={padding + chartHeight * ratio}
          x2={width - padding}
          y2={padding + chartHeight * ratio}
          stroke="currentColor"
          strokeOpacity={0.1}
          strokeWidth={0.5}
        />
      ))}
      
      {/* Line */}
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      {/* Data points */}
      {validData.map((d, i) => {
        const x = padding + (i / (validData.length - 1)) * chartWidth;
        const y = padding + chartHeight - ((d.value - minValue) / range) * chartHeight;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={3}
            fill={color}
          />
        );
      })}
    </svg>
  );
}

// Uptime bar component
function UptimeBar({ percentage }: { percentage: number }) {
  const getColor = (pct: number) => {
    if (pct >= 99.9) return 'bg-green-500';
    if (pct >= 99) return 'bg-green-400';
    if (pct >= 95) return 'bg-yellow-500';
    if (pct >= 90) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className={`h-full ${getColor(percentage)} transition-all`}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
      </div>
      <span className="text-sm font-medium w-16 text-right">{percentage.toFixed(2)}%</span>
    </div>
  );
}

export default function AdminHealthDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [alertFilter, setAlertFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  const utils = trpc.useUtils();

  // Fetch dashboard summary
  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = 
    trpc.healthDashboard.getDashboardSummary.useQuery();

  // Fetch uptime stats
  const { data: uptimeStats, isLoading: uptimeLoading } = 
    trpc.healthDashboard.getUptimeStats.useQuery({ timeRange });

  // Fetch response time trends
  const { data: trends, isLoading: trendsLoading } = 
    trpc.healthDashboard.getResponseTimeTrends.useQuery({ 
      timeRange, 
      groupBy: timeRange === '24h' ? 'hour' : 'day' 
    });

  // Fetch alerts
  const { data: alertsData, isLoading: alertsLoading } = 
    trpc.healthDashboard.getAlerts.useQuery({ 
      timeRange, 
      severity: alertFilter,
      limit: 50 
    });

  // Fetch health check history
  const { data: historyData, isLoading: historyLoading } = 
    trpc.healthDashboard.getHistory.useQuery({ timeRange, limit: 100 });

  // Fetch service list
  const { data: services, isLoading: servicesLoading } = 
    trpc.healthDashboard.getServiceList.useQuery();

  // Run health check mutation
  const runHealthCheckMutation = trpc.healthCheck.runNow.useMutation({
    onSuccess: () => {
      toast.success('Health check completed');
      refetchSummary();
      utils.healthDashboard.invalidate();
    },
    onError: (error) => {
      toast.error(`Health check failed: ${error.message}`);
    },
  });

  // Acknowledge alert mutation
  const acknowledgeAlertMutation = trpc.healthDashboard.acknowledgeAlert.useMutation({
    onSuccess: () => {
      toast.success('Alert acknowledged');
      utils.healthDashboard.getAlerts.invalidate();
      utils.healthDashboard.getDashboardSummary.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to acknowledge: ${error.message}`);
    },
  });

  // Resolve alert mutation
  const resolveAlertMutation = trpc.healthDashboard.resolveAlert.useMutation({
    onSuccess: () => {
      toast.success('Alert resolved');
      utils.healthDashboard.getAlerts.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to resolve: ${error.message}`);
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'unhealthy':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      default:
        return <Activity className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-green-100 text-green-800 border-green-300">Healthy</Badge>;
      case 'unhealthy':
        return <Badge className="bg-red-100 text-red-800 border-red-300">Unhealthy</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Warning</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge className="bg-red-100 text-red-800 border-red-300">Critical</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Warning</Badge>;
      case 'info':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">Info</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  // Prepare chart data from trends
  const chartData = trends?.flatMap(t => 
    t.services.map(s => ({
      label: t.period,
      value: s.avgResponseTime,
      service: s.name,
    }))
  ) || [];

  // Group chart data by service for display
  const serviceChartData: Record<string, { label: string; value: number | null }[]> = {};
  for (const point of chartData) {
    if (!serviceChartData[point.service]) {
      serviceChartData[point.service] = [];
    }
    serviceChartData[point.service].push({ label: point.label, value: point.value });
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>Admin access required</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href="/login">Sign In</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        <div className="mb-6">
          <Button variant="ghost" asChild className="mb-4">
            <Link href="/admin">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Admin
            </Link>
          </Button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <Activity className="h-8 w-8 text-primary" />
                Health Status Dashboard
              </h1>
              <p className="text-muted-foreground mt-1">
                Monitor system uptime, response times, and alerts
              </p>
            </div>
            <div className="flex gap-2">
              <Select value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">Last 24h</SelectItem>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                onClick={() => runHealthCheckMutation.mutate({ sendEmail: false })} 
                disabled={runHealthCheckMutation.isPending}
                className="gap-2"
              >
                {runHealthCheckMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Run Check
              </Button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Current Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    {summaryLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        {getStatusIcon(summary?.currentStatus || 'unknown')}
                        <span className="text-2xl font-bold capitalize">
                          {summary?.currentStatus || 'Unknown'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <Server className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">24h Uptime</p>
                  <p className="text-2xl font-bold mt-1">
                    {summaryLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : `${summary?.uptime24h || '0.00'}%`}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Response Time</p>
                  <p className="text-2xl font-bold mt-1">
                    {summaryLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : `${summary?.avgResponseTime || 0}ms`}
                  </p>
                </div>
                <Zap className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Alerts</p>
                  <p className="text-2xl font-bold mt-1">
                    {summaryLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <span className={summary?.unacknowledgedAlerts ? 'text-red-500' : ''}>
                        {summary?.unacknowledgedAlerts || 0}
                      </span>
                    )}
                  </p>
                </div>
                <Bell className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Service Status Grid */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              Service Status
            </CardTitle>
            <CardDescription>Current status of all monitored services</CardDescription>
          </CardHeader>
          <CardContent>
            {servicesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : services && services.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {services.map((service) => (
                  <div 
                    key={service.name}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-3">
                      {getStatusIcon(service.status)}
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {service.responseTime ? `${service.responseTime}ms` : 'N/A'}
                        </p>
                      </div>
                    </div>
                    {getStatusBadge(service.status)}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No service data available. Run a health check to populate data.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs for different views */}
        <Tabs defaultValue="uptime" className="space-y-4">
          <TabsList>
            <TabsTrigger value="uptime">Uptime History</TabsTrigger>
            <TabsTrigger value="response">Response Times</TabsTrigger>
            <TabsTrigger value="alerts">Alert History</TabsTrigger>
            <TabsTrigger value="checks">Check History</TabsTrigger>
          </TabsList>

          {/* Uptime Tab */}
          <TabsContent value="uptime">
            <Card>
              <CardHeader>
                <CardTitle>Uptime by Service</CardTitle>
                <CardDescription>
                  Service availability over the selected time period
                </CardDescription>
              </CardHeader>
              <CardContent>
                {uptimeLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : uptimeStats?.services && uptimeStats.services.length > 0 ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted/50 mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Overall System Uptime</span>
                        <span className="text-2xl font-bold">{uptimeStats.overallUptime}%</span>
                      </div>
                      <UptimeBar percentage={parseFloat(uptimeStats.overallUptime)} />
                      <p className="text-sm text-muted-foreground mt-2">
                        {uptimeStats.totalSuccessful} successful / {uptimeStats.totalChecks} total checks
                      </p>
                    </div>

                    {uptimeStats.services.map((service) => (
                      <div key={service.name} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{service.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {service.avgResponseTime ? `Avg: ${service.avgResponseTime}ms` : ''}
                          </span>
                        </div>
                        <UptimeBar percentage={parseFloat(service.uptimePercentage)} />
                        <p className="text-xs text-muted-foreground">
                          {service.successfulChecks} successful / {service.totalChecks} checks
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No uptime data available for the selected period.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Response Times Tab */}
          <TabsContent value="response">
            <Card>
              <CardHeader>
                <CardTitle>Response Time Trends</CardTitle>
                <CardDescription>
                  Average response times over the selected time period
                </CardDescription>
              </CardHeader>
              <CardContent>
                {trendsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : Object.keys(serviceChartData).length > 0 ? (
                  <div className="space-y-8">
                    {Object.entries(serviceChartData).slice(0, 6).map(([serviceName, data]) => (
                      <div key={serviceName}>
                        <h4 className="font-medium mb-2">{serviceName}</h4>
                        <SimpleLineChart data={data} height={150} />
                        <div className="flex justify-between text-xs text-muted-foreground mt-2">
                          <span>{data[0]?.label}</span>
                          <span>{data[data.length - 1]?.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No response time data available for the selected period.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Alert History</CardTitle>
                    <CardDescription>
                      System alerts and notifications
                    </CardDescription>
                  </div>
                  <Select value={alertFilter} onValueChange={(v) => setAlertFilter(v as any)}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {alertsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : alertsData?.alerts && alertsData.alerts.length > 0 ? (
                  <div className="space-y-3">
                    {alertsData.alerts.map((alert) => (
                      <div 
                        key={alert.id}
                        className={`p-4 rounded-lg border ${
                          alert.severity === 'critical' ? 'border-red-200 bg-red-50 dark:bg-red-950/20' :
                          alert.severity === 'warning' ? 'border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20' :
                          'border-blue-200 bg-blue-50 dark:bg-blue-950/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              {getSeverityBadge(alert.severity)}
                              {alert.serviceName && (
                                <Badge variant="outline">{alert.serviceName}</Badge>
                              )}
                              {alert.acknowledged && (
                                <Badge className="bg-green-100 text-green-800 border-green-300">
                                  Acknowledged
                                </Badge>
                              )}
                              {alert.resolvedAt && (
                                <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                                  Resolved
                                </Badge>
                              )}
                            </div>
                            <h4 className="font-medium">{alert.title}</h4>
                            <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                              <Clock className="inline h-3 w-3 mr-1" />
                              {new Date(alert.timestamp).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {!alert.acknowledged && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => acknowledgeAlertMutation.mutate({ alertId: alert.id })}
                                disabled={acknowledgeAlertMutation.isPending}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            )}
                            {!alert.resolvedAt && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => resolveAlertMutation.mutate({ alertId: alert.id })}
                                disabled={resolveAlertMutation.isPending}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No alerts for the selected period.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Check History Tab */}
          <TabsContent value="checks">
            <Card>
              <CardHeader>
                <CardTitle>Health Check History</CardTitle>
                <CardDescription>
                  Historical health check results
                </CardDescription>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : historyData?.history && historyData.history.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-medium">Time</th>
                          <th className="text-left py-3 px-4 font-medium">Status</th>
                          <th className="text-left py-3 px-4 font-medium">Services</th>
                          <th className="text-left py-3 px-4 font-medium">Avg Response</th>
                          <th className="text-left py-3 px-4 font-medium">Slowest</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyData.history.map((check) => (
                          <tr key={check.id} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4 text-sm">
                              {new Date(check.timestamp).toLocaleString()}
                            </td>
                            <td className="py-3 px-4">
                              {getStatusBadge(check.overallStatus)}
                            </td>
                            <td className="py-3 px-4 text-sm">
                              <span className="text-green-600">{check.healthyCount} ✓</span>
                              {check.warningCount > 0 && (
                                <span className="text-yellow-600 ml-2">{check.warningCount} ⚠</span>
                              )}
                              {check.unhealthyCount > 0 && (
                                <span className="text-red-600 ml-2">{check.unhealthyCount} ✗</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {check.averageResponseTime ? `${check.averageResponseTime}ms` : '-'}
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {check.slowestService ? (
                                <span>
                                  {check.slowestService} ({check.slowestResponseTime}ms)
                                </span>
                              ) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No health check history available.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
}
