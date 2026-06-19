import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle, XCircle, ExternalLink, Download, Copy } from "lucide-react";

export default function YouTubeAPISettings() {
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");

  // Get current credentials status
  const { data: status, isLoading, refetch } = trpc.youtube.getCredentialsStatus.useQuery();

  // Get auth URL
  const { data: authUrlData } = trpc.youtube.getAuthUrl.useQuery(undefined, {
    enabled: status?.configured === true,
  });

  // Export credentials
  const { data: exportData, refetch: refetchExport } = trpc.youtube.exportCredentials.useQuery(undefined, {
    enabled: false, // Only fetch when user clicks export
  });

  const [showExport, setShowExport] = useState(false);

  // Save credentials mutation
  const saveCredentialsMutation = trpc.youtube.saveCredentials.useMutation({
    onSuccess: () => {
      toast.success("YouTube API credentials saved successfully!");
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to save credentials");
    },
  });

  // Initialize form with existing credentials
  useEffect(() => {
    if (status?.clientId) {
      setClientId(status.clientId);
    }
  }, [status]);

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();

    if (!clientId || !clientSecret) {
      toast.error("Please enter both Client ID and Client Secret");
      return;
    }

    saveCredentialsMutation.mutate({
      clientId,
      clientSecret,
    });
  };

  const handleAuthorize = () => {
    if (!authUrlData?.authUrl) {
      toast.error("Authorization URL not available");
      return;
    }

    // Open authorization URL in popup window
    const width = 600;
    const height = 700;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    const popup = window.open(
      authUrlData.authUrl,
      "YouTube Authorization",
      `width=${width},height=${height},left=${left},top=${top}`
    );

    // Listen for authorization success message
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "youtube_auth_success") {
        toast.success("YouTube authorization successful!");
        refetch();
        window.removeEventListener("message", handleMessage);
      }
    };

    window.addEventListener("message", handleMessage);

    // Check if popup was closed without completing authorization
    const checkClosed = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkClosed);
        window.removeEventListener("message", handleMessage);
      }
    }, 1000);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <CardTitle>YouTube API Status</CardTitle>
          <CardDescription>
            Connect your YouTube account to automatically upload customer review videos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            {status?.configured ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            <div>
              <p className="font-medium">
                {status?.configured ? "Credentials Configured" : "Credentials Not Configured"}
              </p>
              <p className="text-sm text-muted-foreground">
                {status?.configured
                  ? "YouTube API credentials are saved"
                  : "Enter your YouTube API credentials below"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {status?.authorized ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            <div>
              <p className="font-medium">
                {status?.authorized ? "Account Authorized" : "Account Not Authorized"}
              </p>
              <p className="text-sm text-muted-foreground">
                {status?.authorized
                  ? "YouTube account is connected and ready"
                  : "Authorize access to your YouTube channel"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Credentials Form */}
      <Card>
        <CardHeader>
          <CardTitle>API Credentials</CardTitle>
          <CardDescription>
            Enter your YouTube Data API v3 credentials from Google Cloud Console
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveCredentials} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client-id">Client ID</Label>
              <Input
                id="client-id"
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="Your Google Cloud OAuth 2.0 Client ID"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="client-secret">Client Secret</Label>
              <Input
                id="client-secret"
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder="Your Google Cloud OAuth 2.0 Client Secret"
                required
              />
            </div>

            <div className="bg-muted p-4 rounded-lg text-sm space-y-2">
              <p className="font-medium">How to get credentials:</p>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>Go to Google Cloud Console</li>
                <li>Create or select a project</li>
                <li>Enable YouTube Data API v3</li>
                <li>Create OAuth 2.0 credentials</li>
                <li>Add authorized redirect URI: <code className="bg-background px-1 rounded">https://www.sportsradarltd.com/api/youtube/callback</code></li>
                <li>Copy Client ID and Client Secret here</li>
              </ol>
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                Open Google Cloud Console
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <Button
              type="submit"
              disabled={saveCredentialsMutation.isPending}
              className="w-full"
            >
              {saveCredentialsMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Credentials
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Authorization Card */}
      {status?.configured && !status?.authorized && (
        <Card>
          <CardHeader>
            <CardTitle>Authorize YouTube Access</CardTitle>
            <CardDescription>
              Grant permission to upload videos to your YouTube channel
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleAuthorize} className="w-full">
              Authorize with YouTube
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Success Card */}
      {status?.configured && status?.authorized && (
        <Card className="border-green-500">
          <CardHeader>
            <CardTitle className="text-green-500">✓ YouTube Integration Active</CardTitle>
            <CardDescription>
              Your YouTube account is connected. Customer review videos will be automatically uploaded to YouTube.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Export Credentials Card */}
      {status?.configured && (
        <Card>
          <CardHeader>
            <CardTitle>Export API Credentials</CardTitle>
            <CardDescription>
              View and export all YouTube API credentials in plain text
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => {
                refetchExport();
                setShowExport(true);
              }}
              variant="outline"
              className="w-full"
            >
              <Download className="mr-2 h-4 w-4" />
              Show Credentials
            </Button>

            {showExport && exportData && (
              <div className="space-y-3 p-4 bg-muted rounded-lg">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Client ID</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-background rounded text-sm break-all">
                      {exportData.clientId}
                    </code>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(exportData.clientId);
                        toast.success("Client ID copied!");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Client Secret</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-background rounded text-sm break-all">
                      {exportData.clientSecret}
                    </code>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(exportData.clientSecret);
                        toast.success("Client Secret copied!");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {exportData.accessToken && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Access Token</Label>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 p-2 bg-background rounded text-sm break-all">
                        {exportData.accessToken}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard.writeText(exportData.accessToken);
                          toast.success("Access Token copied!");
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {exportData.refreshToken && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Refresh Token</Label>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 p-2 bg-background rounded text-sm break-all">
                        {exportData.refreshToken}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard.writeText(exportData.refreshToken);
                          toast.success("Refresh Token copied!");
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Redirect URI</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-background rounded text-sm break-all">
                      {exportData.redirectUri}
                    </code>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(exportData.redirectUri);
                        toast.success("Redirect URI copied!");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <Button
                  onClick={() => setShowExport(false)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  Hide Credentials
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
