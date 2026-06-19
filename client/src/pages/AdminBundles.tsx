import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Package, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

export default function AdminBundles() {
  const [, navigate] = useLocation();
  const { data: bundles, isLoading, refetch } = trpc.bundles.getAll.useQuery();
  const updateBundleMutation = trpc.bundles.updateDiscount.useMutation();
  const deleteBundleMutation = trpc.bundles.delete.useMutation();
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingDiscount, setEditingDiscount] = useState<number>(0);

  const handleEditDiscount = (bundleId: number, currentDiscount: number) => {
    setEditingId(bundleId);
    setEditingDiscount(currentDiscount);
  };

  const handleSaveDiscount = async (bundleId: number) => {
    if (editingDiscount < 0 || editingDiscount > 100) {
      toast.error("Discount must be between 0 and 100");
      return;
    }

    try {
      await updateBundleMutation.mutateAsync({
        bundleId,
        discountPercent: editingDiscount,
      });
      toast.success("Bundle discount updated!");
      setEditingId(null);
      refetch();
    } catch (error) {
      toast.error("Failed to update discount");
    }
  };

  const handleDeleteBundle = async (bundleId: number) => {
    if (!confirm("Are you sure you want to delete this bundle?")) return;

    try {
      await deleteBundleMutation.mutateAsync({ id: bundleId });
      toast.success("Bundle deleted!");
      refetch();
    } catch (error) {
      toast.error("Failed to delete bundle");
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading bundles...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => navigate('/admin')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Product Bundles</h1>
              <p className="text-muted-foreground mt-1">
                Manage bundle discounts for "Frequently Bought Together"
              </p>
            </div>
          </div>
        </div>

        {!bundles || bundles.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No bundles found</h3>
              <p className="text-muted-foreground">
                Create product bundles in the database to manage them here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {bundles.map((bundle: any) => (
              <Card key={bundle.id}>
                <CardContent className="py-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-2">
                        <div className="flex items-center gap-2">
                          {bundle.mainProduct?.images?.[0] && (
                            <img
                              src={
                                typeof bundle.mainProduct.images === 'string'
                                  ? JSON.parse(bundle.mainProduct.images)[0]
                                  : bundle.mainProduct.images[0]
                              }
                              alt={bundle.mainProduct?.name}
                              className="w-16 h-16 object-contain rounded border"
                            />
                          )}
                          <div>
                            <div className="font-semibold">
                              {bundle.mainProduct?.name || `Product #${bundle.mainProductId}`}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              ${bundle.mainProduct?.price}
                            </div>
                          </div>
                        </div>

                        <Plus className="text-muted-foreground" size={20} />

                        <div className="flex items-center gap-2">
                          {bundle.bundleProduct?.images?.[0] && (
                            <img
                              src={
                                typeof bundle.bundleProduct.images === 'string'
                                  ? JSON.parse(bundle.bundleProduct.images)[0]
                                  : bundle.bundleProduct.images[0]
                              }
                              alt={bundle.bundleProduct?.name}
                              className="w-16 h-16 object-contain rounded border"
                            />
                          )}
                          <div>
                            <div className="font-semibold">
                              {bundle.bundleProduct?.name || `Product #${bundle.bundleProductId}`}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              ${bundle.bundleProduct?.price}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {editingId === bundle.id ? (
                        <div className="flex items-center gap-2">
                          <div className="w-32">
                            <Label htmlFor={`discount-${bundle.id}`} className="text-xs">
                              Discount %
                            </Label>
                            <Input
                              id={`discount-${bundle.id}`}
                              type="number"
                              min="0"
                              max="100"
                              value={editingDiscount}
                              onChange={(e) => setEditingDiscount(parseInt(e.target.value) || 0)}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex gap-2 mt-6">
                            <Button
                              size="sm"
                              onClick={() => handleSaveDiscount(bundle.id)}
                              disabled={updateBundleMutation.isPending}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-center min-w-[80px]">
                            <div className="text-sm text-muted-foreground">Discount</div>
                            <div className="text-lg font-bold text-primary">
                              {bundle.discountPercent}%
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditDiscount(bundle.id, bundle.discountPercent || 0)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteBundle(bundle.id)}
                              disabled={deleteBundleMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
