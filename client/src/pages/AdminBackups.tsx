import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, RefreshCw, Database, CheckCircle, XCircle, Clock, AlertCircle, ArrowLeft, FileJson, FileCode } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { COMPANY_INFO } from '../../../shared/constants';

export default function AdminBackups() {
  const [, setLocation] = useLocation();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isDownloading, setIsDownloading] = useState<string | null>(null);
  const { data: backups, isLoading, refetch } = trpc.backups.getAll.useQuery();
  const triggerBackup = trpc.backups.triggerBackup.useMutation();
  const downloadDatabaseSQL = trpc.backups.downloadDatabaseSQL.useMutation();
  const downloadDataJSON = trpc.backups.downloadDataJSON.useMutation();
  const downloadSiteCode = trpc.backups.downloadSiteCode.useMutation();

  const handleTriggerBackup = async () => {
    setIsBackingUp(true);
    try {
      const result = await triggerBackup.mutateAsync();
      if (result.success) {
        toast.success('Backup completed successfully!');
        refetch();
      } else {
        toast.error(`Backup failed: ${result.error}`);
      }
    } catch (error: any) {
      toast.error(`Backup failed: ${error.message}`);
    } finally {
      setIsBackingUp(false);
    }
  };

  const downloadBackup = trpc.backups.downloadBackup.useQuery(
    { filename: '' },
    { enabled: false }
  );

  const handleDownload = async (backup: any) => {
    try {
      toast.info('Downloading backup... This may take a moment.');
      
      // Fetch the backup file from server
      const result = await downloadBackup.refetch({ 
        queryKey: ['backups.downloadBackup', { filename: backup.filename }] 
      } as any);
      
      if (!result.data) {
        toast.error('Failed to download backup');
        return;
      }
      
      // Convert base64 to blob
      const binaryString = atob(result.data.data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/sql' });
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = backup.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Backup downloaded successfully!');
    } catch (error: any) {
      toast.error(`Download failed: ${error.message}`);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'uploading':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      completed: 'default',
      failed: 'destructive',
      uploading: 'secondary',
      pending: 'outline',
    };
    return (
      <Badge variant={variants[status] || 'outline'} className="gap-1">
        {getStatusIcon(status)}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / 1024 / 1024;
    return `${mb.toFixed(2)} MB`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' EST';
  };

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container max-w-6xl">
          {/* Back to Admin Button */}
          <Button
            variant="ghost"
            onClick={() => setLocation('/admin')}
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Dashboard
          </Button>

          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Database Backups</h1>
            <p className="text-gray-600">
              Automated daily backups at 9:00 PM EST. Backups are stored on HostGator and retained for 7 days.
            </p>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Backup Management
              </CardTitle>
              <CardDescription>
                Trigger manual backups or view backup history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleTriggerBackup}
                disabled={isBackingUp}
                className="gap-2"
              >
                {isBackingUp ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Creating Backup...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4" />
                    Trigger Manual Backup
                  </>
                )}
              </Button>
              <p className="text-sm text-gray-500 mt-2">
                Manual backups follow the same process as automated backups: database export, FTP upload, and email notification.
              </p>
            </CardContent>
          </Card>

          {/* Download Options */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Download Backups
              </CardTitle>
              <CardDescription>
                Download database backups, complete data exports, or site code
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Database SQL Download */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-5 w-5 text-blue-600" />
                    <h3 className="font-semibold">Database SQL</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Complete MySQL database dump in SQL format. Can be imported into any MySQL/MariaDB database.
                  </p>
                  <Button
                    onClick={async () => {
                      setIsDownloading('sql');
                      try {
                        toast.info('Generating database backup...');
                        const result = await downloadDatabaseSQL.mutateAsync();
                        
                        const binaryString = atob(result.data);
                        const bytes = new Uint8Array(binaryString.length);
                        for (let i = 0; i < binaryString.length; i++) {
                          bytes[i] = binaryString.charCodeAt(i);
                        }
                        const blob = new Blob([bytes], { type: 'application/sql' });
                        
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = result.filename;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        window.URL.revokeObjectURL(url);
                        
                        toast.success('Database backup downloaded!');
                      } catch (error: any) {
                        toast.error(`Download failed: ${error.message}`);
                      } finally {
                        setIsDownloading(null);
                      }
                    }}
                    disabled={isDownloading === 'sql'}
                    className="w-full gap-2"
                  >
                    {isDownloading === 'sql' ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download SQL
                      </>
                    )}
                  </Button>
                </div>

                {/* JSON Data Export Download */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileJson className="h-5 w-5 text-green-600" />
                    <h3 className="font-semibold">Data Export (JSON)</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Complete data export in JSON format. Includes all tables with metadata for easy migration.
                  </p>
                  <Button
                    onClick={async () => {
                      setIsDownloading('json');
                      try {
                        toast.info('Generating data export...');
                        const result = await downloadDataJSON.mutateAsync();
                        
                        const binaryString = atob(result.data);
                        const bytes = new Uint8Array(binaryString.length);
                        for (let i = 0; i < binaryString.length; i++) {
                          bytes[i] = binaryString.charCodeAt(i);
                        }
                        const blob = new Blob([bytes], { type: 'application/json' });
                        
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = result.filename;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        window.URL.revokeObjectURL(url);
                        
                        toast.success('Data export downloaded!');
                      } catch (error: any) {
                        toast.error(`Download failed: ${error.message}`);
                      } finally {
                        setIsDownloading(null);
                      }
                    }}
                    disabled={isDownloading === 'json'}
                    className="w-full gap-2"
                    variant="outline"
                  >
                    {isDownloading === 'json' ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download JSON
                      </>
                    )}
                  </Button>
                </div>

                {/* Site Code ZIP Download */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileCode className="h-5 w-5 text-purple-600" />
                    <h3 className="font-semibold">Site Code (ZIP)</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Complete website source code archive. Excludes node_modules and build artifacts.
                  </p>
                  <Button
                    onClick={async () => {
                      setIsDownloading('zip');
                      try {
                        toast.info('Creating site code archive...');
                        const result = await downloadSiteCode.mutateAsync();
                        
                        const binaryString = atob(result.data);
                        const bytes = new Uint8Array(binaryString.length);
                        for (let i = 0; i < binaryString.length; i++) {
                          bytes[i] = binaryString.charCodeAt(i);
                        }
                        const blob = new Blob([bytes], { type: 'application/zip' });
                        
                        const url = window.URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = result.filename;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        window.URL.revokeObjectURL(url);
                        
                        toast.success('Site code downloaded!');
                      } catch (error: any) {
                        toast.error(`Download failed: ${error.message}`);
                      } finally {
                        setIsDownloading(null);
                      }
                    }}
                    disabled={isDownloading === 'zip'}
                    className="w-full gap-2"
                    variant="outline"
                  >
                    {isDownloading === 'zip' ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Download ZIP
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Backup History</CardTitle>
              <CardDescription>
                Recent database backups (last 30 days)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-gray-500">
                  <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
                  Loading backups...
                </div>
              ) : !backups || backups.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Database className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No backups found</p>
                  <p className="text-sm">Trigger a manual backup to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {backups.map((backup: any) => (
                    <div
                      key={backup.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-medium">{backup.filename}</h3>
                          {getStatusBadge(backup.status)}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{formatDate(backup.createdAt)}</span>
                          {backup.filesize > 0 && (
                            <span className="flex items-center gap-1">
                              <Database className="h-3 w-3" />
                              {formatFileSize(backup.filesize)}
                            </span>
                          )}
                        </div>
                        {backup.errorMessage && (
                          <p className="text-sm text-red-600 mt-1">
                            Error: {backup.errorMessage}
                          </p>
                        )}
                      </div>
                      {backup.status === 'completed' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(backup)}
                          className="gap-2"
                        >
                          <Download className="h-4 w-4" />
                          Download
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-medium text-blue-900 mb-2">FTP Access Information</h3>
            <div className="text-sm text-blue-800 space-y-1">
              <p><strong>Host:</strong> sportsradarltd.com</p>
              <p><strong>Directory:</strong> public_html/Backups</p>
              <p><strong>Retention:</strong> 7 days (automatic cleanup)</p>
              <p><strong>Schedule:</strong> Daily at 9:00 PM EST</p>
              <p><strong>Notifications:</strong> {COMPANY_INFO.emails.admin}</p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
