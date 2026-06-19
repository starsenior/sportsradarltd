import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  Loader2, 
  ArrowLeft, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Truck,
  CreditCard,
  Mail,
  Database,
  Youtube,
  Package,
  Activity,
  Settings,
  Clock,
  Zap
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

interface APITestResult {
  name: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  responseTime?: number;
  details?: Record<string, any>;
}

const API_ICONS: Record<string, any> = {
  'UPS': Truck,
  'USPS': Truck,
  'FedEx': Truck,
  'DHL': Truck,
  'Square': CreditCard,
  'Stripe': CreditCard,
  'SMTP (Email)': Mail,
  'Veeqo': Package,
  'YouTube': Youtube,
  'Database': Database,
};

const API_CATEGORIES = {
  'Shipping': ['UPS', 'USPS', 'FedEx', 'DHL'],
  'Payment': ['Square', 'Stripe'],
  'Communication': ['SMTP (Email)'],
  'Integrations': ['Veeqo', 'YouTube'],
  'Infrastructure': ['Database'],
};

export default function AdminApiStatus() {
  const { user, isLoading: authLoading } = useAuth();
  const [results, setResults] = useState<APITestResult[]>([]);
  const [testingApi, setTestingApi] = useState<string | null>(null);
  const [thresholdInput, setThresholdInput] = useState<string>('');
  const [isEditingThreshold, setIsEditingThreshold] = useState(false);

  const utils = trpc.useUtils();

  // Get current threshold setting
  const { data: thresholdData, isLoading: thresholdLoading } = trpc.healthCheck.getThreshold.useQuery();

  // Health check mutation
  const runHealthCheckMutation = trpc.healthCheck.runNow.useMutation({
    onSuccess: (data) => {
      if (data.overallStatus === 'healthy' && !data.hasSlowResponses) {
        toast.success('All systems healthy!');
      } else if (data.overallStatus === 'warning' || data.hasSlowResponses) {
        toast.warning(`Health check completed with ${data.summary.warning} warning(s)${data.hasSlowResponses ? ' and slow responses detected' : ''}`);
      } else {
        toast.error(`Health check found ${data.summary.unhealthy} unhealthy service(s)`);
      }
    },
    onError: (error) => {
      toast.error(`Health check failed: ${error.message}`);
    },
  });

  // Update threshold mutation
  const updateThresholdMutation = trpc.healthCheck.setThreshold.useMutation({
    onSuccess: () => {
      toast.success('Threshold updated successfully');
      setIsEditingThreshold(false);
      utils.healthCheck.getThreshold.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to update threshold: ${error.message}`);
    },
  });

  // Test all APIs
  const { refetch: testAllApis, isLoading: testingAll } = trpc.apiStatus.testAll.useQuery(undefined, {
    enabled: false,
    onSuccess: (data) => {
      setResults(data);
      const successCount = data.filter(r => r.status === 'success').length;
      const errorCount = data.filter(r => r.status === 'error').length;
      const warningCount = data.filter(r => r.status === 'warning').length;
      
      if (errorCount > 0) {
        toast.error(`${errorCount} API(s) failed, ${warningCount} warning(s), ${successCount} successful`);
      } else if (warningCount > 0) {
        toast.warning(`${warningCount} warning(s), ${successCount} successful`);
      } else {
        toast.success(`All ${successCount} APIs connected successfully!`);
      }
    },
    onError: (error) => {
      toast.error(`Failed to test APIs: ${error.message}`);
    },
  });

  // Test single API
  const testSingleMutation = trpc.apiStatus.testSingle.useMutation({
    onSuccess: (data) => {
      // Update or add result
      setResults(prev => {
        const existing = prev.findIndex(r => r.name === data.name);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = data;
          return updated;
        }
        return [...prev, data];
      });
      
      if (data.status === 'success') {
        toast.success(`${data.name}: Connected successfully`);
      } else if (data.status === 'warning') {
        toast.warning(`${data.name}: ${data.message}`);
      } else {
        toast.error(`${data.name}: ${data.message}`);
      }
      setTestingApi(null);
    },
    onError: (error) => {
      toast.error(`Test failed: ${error.message}`);
      setTestingApi(null);
    },
  });

  const handleTestSingle = (apiName: string) => {
    const apiKey = apiName.toLowerCase().replace(/[^a-z]/g, '') as any;
    // Map display names to API keys
    const apiMap: Record<string, string> = {
      'ups': 'ups',
      'usps': 'usps',
      'fedex': 'fedex',
      'dhl': 'dhl',
      'square': 'square',
      'stripe': 'stripe',
      'smtpemail': 'smtp',
      'veeqo': 'veeqo',
      'youtube': 'youtube',
      'database': 'database',
    };
    
    const key = apiMap[apiKey];
    if (key) {
      setTestingApi(apiName);
      testSingleMutation.mutate({ api: key as any });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800 border-green-300">Connected</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800 border-red-300">Error</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Warning</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getResultForApi = (apiName: string): APITestResult | undefined => {
    return results.find(r => r.name === apiName);
  };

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
              <h1 className="text-3xl font-bold">API Status</h1>
              <p className="text-muted-foreground mt-1">
                Test connectivity to all external APIs and services
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => runHealthCheckMutation.mutate({ sendEmail: false })} 
                disabled={runHealthCheckMutation.isPending}
                variant="outline"
                size="lg"
                className="gap-2"
              >
                {runHealthCheckMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Activity className="h-4 w-4" />
                )}
                Run Health Check
              </Button>
              <Button 
                onClick={() => testAllApis()} 
                disabled={testingAll}
                size="lg"
                className="gap-2"
              >
                {testingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Test All APIs
              </Button>
            </div>
          </div>
        </div>

        {/* Health Check Configuration */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Health Check Settings
                </CardTitle>
                <CardDescription>
                  Configure alert thresholds for health monitoring
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <Label className="font-medium">Slow Response Threshold</Label>
                  <p className="text-sm text-muted-foreground">
                    Services responding slower than this will be flagged as warnings
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isEditingThreshold ? (
                  <>
                    <Input
                      type="number"
                      value={thresholdInput}
                      onChange={(e) => setThresholdInput(e.target.value)}
                      className="w-24"
                      min={100}
                      max={60000}
                      placeholder="ms"
                    />
                    <span className="text-sm text-muted-foreground">ms</span>
                    <Button
                      size="sm"
                      onClick={() => {
                        const value = parseInt(thresholdInput, 10);
                        if (!isNaN(value) && value >= 100 && value <= 60000) {
                          updateThresholdMutation.mutate({ threshold: value });
                        } else {
                          toast.error('Threshold must be between 100ms and 60000ms');
                        }
                      }}
                      disabled={updateThresholdMutation.isPending}
                    >
                      {updateThresholdMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Save'
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsEditingThreshold(false)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Badge variant="outline" className="text-base px-3 py-1">
                      {thresholdLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        `${thresholdData?.threshold || 5000}ms`
                      )}
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setThresholdInput(String(thresholdData?.threshold || 5000));
                        setIsEditingThreshold(true);
                      }}
                    >
                      Edit
                    </Button>
                  </>
                )}
              </div>
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                  <Zap className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <Label className="font-medium">Quick Health Check</Label>
                  <p className="text-sm text-muted-foreground">
                    Run a comprehensive health check on all services
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => runHealthCheckMutation.mutate({ sendEmail: false })}
                  disabled={runHealthCheckMutation.isPending}
                >
                  {runHealthCheckMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Activity className="h-4 w-4 mr-2" />
                  )}
                  Check Now
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => runHealthCheckMutation.mutate({ sendEmail: true })}
                  disabled={runHealthCheckMutation.isPending}
                >
                  {runHealthCheckMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Mail className="h-4 w-4 mr-2" />
                  )}
                  Check & Email Report
                </Button>
              </div>
            </div>
            
            {/* Health Check Results */}
            {runHealthCheckMutation.data && (
              <div className="mt-4 p-4 rounded-lg border bg-muted/30">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium flex items-center gap-2">
                    {runHealthCheckMutation.data.overallStatus === 'healthy' && !runHealthCheckMutation.data.hasSlowResponses ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : runHealthCheckMutation.data.overallStatus === 'unhealthy' ? (
                      <XCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-yellow-500" />
                    )}
                    Last Health Check Result
                  </h4>
                  <span className="text-sm text-muted-foreground">
                    {new Date(runHealthCheckMutation.data.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-green-600">{runHealthCheckMutation.data.summary.healthy}</p>
                    <p className="text-xs text-muted-foreground">Healthy</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-yellow-600">{runHealthCheckMutation.data.summary.warning}</p>
                    <p className="text-xs text-muted-foreground">Warnings</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-600">{runHealthCheckMutation.data.summary.unhealthy}</p>
                    <p className="text-xs text-muted-foreground">Unhealthy</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-orange-600">
                      {runHealthCheckMutation.data.results.filter(r => r.responseTime && r.responseTime > (runHealthCheckMutation.data?.slowResponseThreshold || 5000)).length}
                    </p>
                    <p className="text-xs text-muted-foreground">Slow</p>
                  </div>
                </div>
                
                {/* Show detailed results for unhealthy/warning services */}
                {(runHealthCheckMutation.data.summary.unhealthy > 0 || runHealthCheckMutation.data.summary.warning > 0) && (
                  <div className="mt-4 border-t pt-4">
                    <h5 className="font-medium text-sm mb-3 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      Issues Detected
                    </h5>
                    <div className="space-y-2">
                      {runHealthCheckMutation.data.results
                        .filter(r => r.status === 'unhealthy' || r.status === 'warning')
                        .map((result, idx) => (
                          <div 
                            key={idx} 
                            className={`p-3 rounded-lg border ${
                              result.status === 'unhealthy' 
                                ? 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800' 
                                : 'bg-yellow-50 border-yellow-200 dark:bg-yellow-950/20 dark:border-yellow-800'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {result.status === 'unhealthy' ? (
                                <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold">{result.name}</span>
                                  <Badge className={result.status === 'unhealthy' 
                                    ? 'bg-red-100 text-red-800 border-red-300' 
                                    : 'bg-yellow-100 text-yellow-800 border-yellow-300'
                                  }>
                                    {result.status === 'unhealthy' ? 'FAILED' : 'WARNING'}
                                  </Badge>
                                  {result.responseTime && (
                                    <span className="text-xs text-muted-foreground">
                                      {result.responseTime}ms
                                    </span>
                                  )}
                                </div>
                                <p className={`text-sm mt-1 ${
                                  result.status === 'unhealthy' ? 'text-red-700 dark:text-red-300' : 'text-yellow-700 dark:text-yellow-300'
                                }`}>
                                  {result.message}
                                </p>
                                {result.details && Object.keys(result.details).length > 0 && (
                                  <div className="mt-2 p-2 bg-white/50 dark:bg-black/20 rounded text-xs font-mono overflow-x-auto">
                                    <pre className="whitespace-pre-wrap break-all">
                                      {JSON.stringify(result.details, null, 2)}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}
                
                {/* Show slow services */}
                {runHealthCheckMutation.data.results.filter(r => r.responseTime && r.responseTime > (runHealthCheckMutation.data?.slowResponseThreshold || 5000)).length > 0 && (
                  <div className="mt-4 border-t pt-4">
                    <h5 className="font-medium text-sm mb-3 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-orange-500" />
                      Slow Responses (&gt;{runHealthCheckMutation.data.slowResponseThreshold || 5000}ms)
                    </h5>
                    <div className="space-y-2">
                      {runHealthCheckMutation.data.results
                        .filter(r => r.responseTime && r.responseTime > (runHealthCheckMutation.data?.slowResponseThreshold || 5000))
                        .map((result, idx) => (
                          <div 
                            key={idx} 
                            className="p-3 rounded-lg border bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800"
                          >
                            <div className="flex items-center gap-2">
                              <Clock className="h-5 w-5 text-orange-500" />
                              <span className="font-semibold">{result.name}</span>
                              <Badge className="bg-orange-100 text-orange-800 border-orange-300">
                                {result.responseTime}ms
                              </Badge>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}
                
                {runHealthCheckMutation.data.emailSent && (
                  <p className="text-sm text-green-600 mt-3 flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    Email report sent to admin
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Cards */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                      {results.filter(r => r.status === 'success').length}
                    </p>
                    <p className="text-sm text-green-600 dark:text-green-500">Connected</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-8 w-8 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                      {results.filter(r => r.status === 'warning').length}
                    </p>
                    <p className="text-sm text-yellow-600 dark:text-yellow-500">Warnings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-red-200 bg-red-50 dark:bg-red-950/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <XCircle className="h-8 w-8 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold text-red-700 dark:text-red-400">
                      {results.filter(r => r.status === 'error').length}
                    </p>
                    <p className="text-sm text-red-600 dark:text-red-500">Errors</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* API Categories */}
        <div className="space-y-6">
          {Object.entries(API_CATEGORIES).map(([category, apis]) => (
            <Card key={category}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{category}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {apis.map(apiName => {
                    const result = getResultForApi(apiName);
                    const Icon = API_ICONS[apiName] || Package;
                    const isTestingThis = testingApi === apiName;
                    
                    return (
                      <div 
                        key={apiName}
                        className={`p-4 rounded-lg border ${
                          result?.status === 'success' ? 'border-green-200 bg-green-50/50 dark:bg-green-950/10' :
                          result?.status === 'error' ? 'border-red-200 bg-red-50/50 dark:bg-red-950/10' :
                          result?.status === 'warning' ? 'border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/10' :
                          'border-border bg-muted/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1">
                            <div className={`p-2 rounded-lg ${
                              result?.status === 'success' ? 'bg-green-100 dark:bg-green-900/30' :
                              result?.status === 'error' ? 'bg-red-100 dark:bg-red-900/30' :
                              result?.status === 'warning' ? 'bg-yellow-100 dark:bg-yellow-900/30' :
                              'bg-muted'
                            }`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold">{apiName}</h3>
                                {result && getStatusBadge(result.status)}
                              </div>
                              {result && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {result.message}
                                </p>
                              )}
                              {result?.responseTime && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Response time: {result.responseTime}ms
                                </p>
                              )}
                              {result?.details && Object.keys(result.details).length > 0 && (
                                <div className="mt-2 text-xs space-y-0.5">
                                  {Object.entries(result.details).map(([key, value]) => (
                                    <div key={key} className="text-muted-foreground">
                                      <span className="font-medium">{key}:</span>{' '}
                                      <span className="font-mono">
                                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTestSingle(apiName)}
                            disabled={isTestingThis || testingAll}
                            className="shrink-0"
                          >
                            {isTestingThis ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Instructions */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Troubleshooting Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-1">🔴 Error Status</h4>
              <p className="text-sm text-muted-foreground">
                The API is not responding or credentials are invalid. Check the error details and verify credentials in the API Settings tab.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-1">🟡 Warning Status</h4>
              <p className="text-sm text-muted-foreground">
                API credentials are not configured or incomplete. Add the required credentials in environment variables or settings.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-1">🟢 Success Status</h4>
              <p className="text-sm text-muted-foreground">
                The API is connected and responding normally. Response time is shown for performance monitoring.
              </p>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                <strong>Note:</strong> Some APIs (like DHL) may show success even with a 404 response, as this indicates authentication succeeded but the test tracking number wasn't found (expected behavior).
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
