import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  HardDrive, 
  Database, 
  Image, 
  FileText, 
  Trash2, 
  RefreshCw,
  Settings,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Save,
  ArrowLeft
} from "lucide-react";
import { Link } from "wouter";

interface StorageBreakdown {
  uploads: number;
  database: number;
  backups: number;
  total: number;
}

export default function AdminStorageSettings() {
  const [allocatedSpace, setAllocatedSpace] = useState<string>("");
  const [retentionDays, setRetentionDays] = useState<string>("365");
  const [isEditing, setIsEditing] = useState(false);

  const utils = trpc.useUtils();

  // Fetch storage stats
  const { data: storageStats, isLoading: statsLoading, refetch: refetchStats } = 
    trpc.system.getStorageStats.useQuery();

  // Fetch settings
  const { data: settings, isLoading: settingsLoading } = 
    trpc.system.getStorageSettings.useQuery();

  // Update settings mutation
  const updateSettingsMutation = trpc.system.updateStorageSettings.useMutation({
    onSuccess: () => {
      toast.success("Settings saved successfully");
      setIsEditing(false);
      utils.system.getStorageSettings.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to save settings");
    },
  });

  // Run cleanup mutation
  const runCleanupMutation = trpc.system.runImageCleanup.useMutation({
    onSuccess: (data) => {
      toast.success(`Cleanup complete: ${data.deleted} images deleted`);
      refetchStats();
    },
    onError: (error) => {
      toast.error(error.message || "Cleanup failed");
    },
  });

  // Initialize form values from settings
  useEffect(() => {
    if (settings) {
      setAllocatedSpace(settings.allocatedSpaceGB?.toString() || "10");
      setRetentionDays(settings.imageRetentionDays?.toString() || "365");
    }
  }, [settings]);

  const handleSaveSettings = () => {
    const allocatedGB = parseFloat(allocatedSpace);
    const retention = parseInt(retentionDays, 10);

    if (isNaN(allocatedGB) || allocatedGB <= 0) {
      toast.error("Please enter a valid storage allocation");
      return;
    }

    if (isNaN(retention) || retention < 30) {
      toast.error("Retention period must be at least 30 days");
      return;
    }

    updateSettingsMutation.mutate({
      allocatedSpaceGB: allocatedGB,
      imageRetentionDays: retention,
    });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 KB";
    const k = 1024;
    const sizes = ["KB", "MB", "GB", "TB", "PB"];
    // Convert bytes to KB first, then determine appropriate unit
    const kb = bytes / k;
    if (kb < 1) return "< 1 KB";
    const i = Math.floor(Math.log(kb) / Math.log(k));
    const adjustedI = Math.min(i, sizes.length - 1);
    return parseFloat((kb / Math.pow(k, adjustedI)).toFixed(2)) + " " + sizes[adjustedI];
  };

  const formatGB = (bytes: number): string => {
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  };

  // Calculate usage percentage
  const usagePercentage = storageStats && settings?.allocatedSpaceGB
    ? Math.min(100, (storageStats.totalUsed / (settings.allocatedSpaceGB * 1024 * 1024 * 1024)) * 100)
    : 0;

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return "text-red-500";
    if (percentage >= 75) return "text-yellow-500";
    return "text-green-500";
  };

  const getUsageStatus = (percentage: number) => {
    if (percentage >= 90) return { label: "Critical", color: "bg-red-100 text-red-800" };
    if (percentage >= 75) return { label: "Warning", color: "bg-yellow-100 text-yellow-800" };
    return { label: "Healthy", color: "bg-green-100 text-green-800" };
  };

  const isLoading = statsLoading || settingsLoading;

  return (
    <DashboardLayout 
      title="Storage Settings" 
      description="Monitor storage usage and configure retention policies"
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
        {/* Storage Overview Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5" />
                  Storage Overview
                </CardTitle>
                <CardDescription>
                  Current storage usage and allocation
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetchStats()}
                disabled={statsLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${statsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Main Usage Display */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-3xl font-bold">
                      {storageStats ? formatGB(storageStats.totalUsed) : "0 GB"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      of {settings?.allocatedSpaceGB || 10} GB allocated
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge className={getUsageStatus(usagePercentage).color}>
                      {getUsageStatus(usagePercentage).label}
                    </Badge>
                    <p className={`text-2xl font-bold mt-1 ${getUsageColor(usagePercentage)}`}>
                      {usagePercentage.toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                  <Progress value={usagePercentage} className="h-3" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>0 GB</span>
                    <span>{settings?.allocatedSpaceGB || 10} GB</span>
                  </div>
                </div>

                {/* Remaining Space */}
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {usagePercentage >= 90 ? (
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                    ) : (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                    <span className="font-medium">Remaining Space</span>
                  </div>
                  <p className="text-2xl font-bold">
                    {storageStats && settings?.allocatedSpaceGB
                      ? formatGB((settings.allocatedSpaceGB * 1024 * 1024 * 1024) - storageStats.totalUsed)
                      : "N/A"}
                  </p>
                  {usagePercentage >= 90 && (
                    <p className="text-sm text-red-600 mt-2">
                      Warning: Storage is almost full. Consider increasing allocation or running cleanup.
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Storage Breakdown Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Storage Breakdown
            </CardTitle>
            <CardDescription>
              Usage by category
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Uploads */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Image className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">Uploaded Files</p>
                      <p className="text-sm text-muted-foreground">Images, documents, media</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{storageStats ? formatBytes(storageStats.uploads) : "0 B"}</p>
                    <p className="text-xs text-muted-foreground">
                      {storageStats?.uploadCount || 0} files
                    </p>
                  </div>
                </div>

                {/* RMA Images */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <FileText className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium">RMA Images</p>
                      <p className="text-sm text-muted-foreground">Customer repair photos</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{storageStats ? formatBytes(storageStats.rmaImages) : "0 B"}</p>
                    <p className="text-xs text-muted-foreground">
                      {storageStats?.rmaImageCount || 0} images
                    </p>
                  </div>
                </div>

                {/* Backups */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Database className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">Database Backups</p>
                      <p className="text-sm text-muted-foreground">Scheduled backup files</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{storageStats ? formatBytes(storageStats.backups) : "0 B"}</p>
                    <p className="text-xs text-muted-foreground">
                      {storageStats?.backupCount || 0} backups
                    </p>
                  </div>
                </div>

                {/* Other */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 rounded-lg">
                      <HardDrive className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium">Other Files</p>
                      <p className="text-sm text-muted-foreground">Invoices, PDFs, misc</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{storageStats ? formatBytes(storageStats.other) : "0 B"}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Settings Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Storage Configuration
                </CardTitle>
                <CardDescription>
                  Configure storage allocation and retention policies
                </CardDescription>
              </div>
              {!isEditing && (
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  Edit Settings
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Allocated Space */}
              <div className="space-y-2">
                <Label htmlFor="allocatedSpace">Allocated Storage Space (GB)</Label>
                <p className="text-sm text-muted-foreground">
                  Set the total storage space allocated for your hosting plan. Contact your hosting provider to find out your allocation.
                </p>
                <Input
                  id="allocatedSpace"
                  type="number"
                  step="0.1"
                  min="1"
                  value={allocatedSpace}
                  onChange={(e) => setAllocatedSpace(e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g., 10"
                />
              </div>

              {/* Image Retention */}
              <div className="space-y-2">
                <Label htmlFor="retentionDays">Image Retention Period (Days)</Label>
                <p className="text-sm text-muted-foreground">
                  RMA images older than this will be automatically deleted. Minimum 30 days.
                </p>
                <Input
                  id="retentionDays"
                  type="number"
                  min="30"
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(e.target.value)}
                  disabled={!isEditing}
                  placeholder="365"
                />
              </div>

              {isEditing && (
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSaveSettings}
                    disabled={updateSettingsMutation.isPending}
                  >
                    {updateSettingsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Settings
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsEditing(false);
                      if (settings) {
                        setAllocatedSpace(settings.allocatedSpaceGB?.toString() || "10");
                        setRetentionDays(settings.imageRetentionDays?.toString() || "365");
                      }
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Manual Cleanup Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Manual Cleanup
            </CardTitle>
            <CardDescription>
              Manually run image cleanup to free up space
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This will delete all RMA images older than the configured retention period ({retentionDays} days).
                Images are automatically cleaned up daily at 3:00 AM EST, but you can run it manually here.
              </p>
              <Button 
                variant="destructive"
                onClick={() => {
                  if (confirm("Are you sure you want to run the image cleanup? This will permanently delete old images.")) {
                    runCleanupMutation.mutate();
                  }
                }}
                disabled={runCleanupMutation.isPending}
              >
                {runCleanupMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Run Cleanup Now
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
