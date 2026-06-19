import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, RefreshCw, Package, Truck, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function AdminVeeqoSync() {
  const [syncing, setSyncing] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingTracking, setSyncingTracking] = useState(false);

  const { data: products, isLoading, refetch } = trpc.veeqo.getSyncStatus.useQuery();
  const { data: schedulerStatus } = trpc.veeqo.getSchedulerStatus.useQuery();
  const syncProduct = trpc.veeqo.syncProduct.useMutation();
  const syncAllProducts = trpc.veeqo.syncAllProducts.useMutation();
  const syncTracking = trpc.veeqo.syncTracking.useMutation();

  const handleSyncProduct = async (productId: number, productName: string) => {
    setSyncing(true);
    try {
      await syncProduct.mutateAsync({ productId });
      toast.success(`Successfully synced ${productName} to Veeqo`);
      refetch();
    } catch (error) {
      toast.error(`Failed to sync ${productName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const result = await syncAllProducts.mutateAsync();
      toast.success(`Synced ${result.successful} of ${result.total} products to Veeqo`);
      if (result.failed > 0) {
        toast.error(`${result.failed} products failed to sync`);
      }
      refetch();
    } catch (error) {
      toast.error(`Failed to sync products: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSyncingAll(false);
    }
  };

  const handleSyncTracking = async () => {
    setSyncingTracking(true);
    try {
      const result = await syncTracking.mutateAsync();
      toast.success(result.message);
    } catch (error) {
      toast.error(`Failed to sync tracking: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSyncingTracking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const syncedCount = products?.filter(p => p.synced).length || 0;
  const unsyncedCount = products?.filter(p => !p.synced).length || 0;

  return (
    <div className="container mx-auto py-8">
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
        <h1 className="text-3xl font-bold mb-2">Veeqo Product Sync</h1>
        <p className="text-muted-foreground">
          Sync products from your database to Veeqo for order fulfillment
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{products?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Synced to Veeqo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{syncedCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Not Synced</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{unsyncedCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Tracking Sync */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Order Tracking Sync</CardTitle>
          <CardDescription>
            Sync tracking numbers from Veeqo shipped orders back to the website. 
            Automatic sync runs every 15 minutes, Monday-Friday, 7:00 AM - 8:00 PM EST.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Scheduler Status:</span>
                {schedulerStatus?.running ? (
                  <Badge variant="default" className="bg-green-600">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Running
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <XCircle className="mr-1 h-3 w-3" />
                    Stopped
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {schedulerStatus?.businessHours ? (
                  <span className="text-green-600">Currently in business hours</span>
                ) : (
                  <span>Outside business hours (M-F 7am-8pm EST)</span>
                )}
              </div>
            </div>
            <Button
              onClick={handleSyncTracking}
              disabled={syncingTracking}
              size="lg"
            >
              {syncingTracking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Syncing Tracking...
                </>
              ) : (
                <>
                  <Truck className="mr-2 h-4 w-4" />
                  Update Tracking Now
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Bulk Actions</CardTitle>
          <CardDescription>
            Sync all products to Veeqo at once. Existing products will be skipped.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleSyncAll}
            disabled={syncingAll || syncing}
            size="lg"
          >
            {syncingAll ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Syncing All Products...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Sync All Products to Veeqo
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Products List */}
      <Card>
        <CardHeader>
          <CardTitle>Products</CardTitle>
          <CardDescription>
            Individual product sync status and actions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {products?.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-4 flex-1">
                  <Package className="h-8 w-8 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="font-medium">{product.name}</div>
                    <div className="text-sm text-muted-foreground">
                      SKU: {product.sku} • ${product.price} • {product.weight || 'N/A'} lbs
                    </div>
                    {product.veeqoSellableId && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Veeqo ID: {product.veeqoSellableId}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {product.synced ? (
                    <Badge variant="default" className="bg-green-600">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Synced
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <XCircle className="mr-1 h-3 w-3" />
                      Not Synced
                    </Badge>
                  )}

                  <Button
                    onClick={() => handleSyncProduct(product.id, product.name)}
                    disabled={syncing || syncingAll}
                    size="sm"
                    variant={product.synced ? "outline" : "default"}
                  >
                    {syncing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        {product.synced ? "Re-sync" : "Sync Now"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}

            {products?.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                No products found in database
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
