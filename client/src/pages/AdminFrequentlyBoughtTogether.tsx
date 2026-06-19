import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Package, ArrowLeft, Plus, Trash2, Search, Link2, Percent } from "lucide-react";

export default function AdminFrequentlyBoughtTogether() {
  const { data: bundles, isLoading, refetch } = trpc.bundles.getAll.useQuery();
  const { data: products } = trpc.products.getAll.useQuery();
  const createBundleMutation = trpc.bundles.create.useMutation();
  const updateDiscountMutation = trpc.bundles.updateDiscount.useMutation();
  const deleteBundleMutation = trpc.bundles.delete.useMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [selectedBundle, setSelectedBundle] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [form, setForm] = useState({
    mainProductId: "",
    bundleProductId: "",
    displayOrder: "1",
  });
  
  const [discountPercent, setDiscountPercent] = useState("0");

  const handleCreateBundle = () => {
    setForm({
      mainProductId: "",
      bundleProductId: "",
      displayOrder: "1",
    });
    setDialogOpen(true);
  };

  const handleSaveBundle = async () => {
    if (!form.mainProductId || !form.bundleProductId) {
      toast.error("Please select both products");
      return;
    }

    if (form.mainProductId === form.bundleProductId) {
      toast.error("Main product and bundle product must be different");
      return;
    }

    try {
      await createBundleMutation.mutateAsync({
        mainProductId: parseInt(form.mainProductId),
        bundleProductId: parseInt(form.bundleProductId),
        displayOrder: parseInt(form.displayOrder),
      });
      toast.success("Bundle created successfully!");
      setDialogOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to create bundle");
    }
  };

  const handleOpenDiscountDialog = (bundle: any) => {
    setSelectedBundle(bundle);
    setDiscountPercent(bundle.discountPercent?.toString() || "0");
    setDiscountDialogOpen(true);
  };

  const handleSaveDiscount = async () => {
    if (!selectedBundle) return;

    try {
      await updateDiscountMutation.mutateAsync({
        bundleId: selectedBundle.id,
        discountPercent: parseInt(discountPercent),
      });
      toast.success("Discount updated successfully!");
      setDiscountDialogOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to update discount");
    }
  };

  const handleDeleteBundle = async (id: number) => {
    if (!confirm("Are you sure you want to delete this bundle?")) return;

    try {
      await deleteBundleMutation.mutateAsync({ id });
      toast.success("Bundle deleted successfully!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete bundle");
    }
  };

  // Filter bundles by search term
  const filteredBundles = bundles?.filter((bundle: any) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      bundle.mainProduct?.name?.toLowerCase().includes(searchLower) ||
      bundle.bundleProduct?.name?.toLowerCase().includes(searchLower)
    );
  });

  // Group bundles by main product for better organization
  const groupedBundles = filteredBundles?.reduce((acc: any, bundle: any) => {
    const mainProductId = bundle.mainProductId;
    if (!acc[mainProductId]) {
      acc[mainProductId] = {
        mainProduct: bundle.mainProduct,
        bundles: [],
      };
    }
    acc[mainProductId].bundles.push(bundle);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      {/* Narrow Hero Header */}
      <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-3">
        <div className="container">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="border-white text-white hover:bg-blue-800" onClick={() => window.history.back()}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Frequently Bought Together</h1>
              <p className="text-sm text-blue-100">Manage product bundles for cross-selling</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container py-8">
          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by product name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={handleCreateBundle}>
              <Plus className="h-4 w-4 mr-2" />
              Add Bundle
            </Button>
          </div>

          {/* Bundles List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Product Bundles ({bundles?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {groupedBundles && Object.keys(groupedBundles).length > 0 ? (
                <div className="space-y-6">
                  {Object.values(groupedBundles).map((group: any) => (
                    <div key={group.mainProduct?.id} className="border rounded-lg p-4">
                      {/* Main Product Header */}
                      <div className="flex items-center gap-4 mb-4 pb-4 border-b">
                        {group.mainProduct?.images && (
                          <img
                            src={typeof group.mainProduct.images === 'string' 
                              ? JSON.parse(group.mainProduct.images)[0] 
                              : group.mainProduct.images[0]}
                            alt={group.mainProduct.name}
                            className="w-16 h-16 object-contain rounded border"
                          />
                        )}
                        <div>
                          <div className="font-semibold">{group.mainProduct?.name}</div>
                          <div className="text-sm text-muted-foreground">
                            Main Product • ${Number(group.mainProduct?.price || 0).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Bundle Products */}
                      <div className="space-y-3">
                        <div className="text-sm font-medium text-muted-foreground">
                          Frequently Bought With:
                        </div>
                        {group.bundles.map((bundle: any) => (
                          <div key={bundle.id} className="flex items-center justify-between gap-4 p-3 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              {bundle.bundleProduct?.images && (
                                <img
                                  src={typeof bundle.bundleProduct.images === 'string' 
                                    ? JSON.parse(bundle.bundleProduct.images)[0] 
                                    : bundle.bundleProduct.images[0]}
                                  alt={bundle.bundleProduct.name}
                                  className="w-12 h-12 object-contain rounded border"
                                />
                              )}
                              <div>
                                <div className="font-medium text-sm">{bundle.bundleProduct?.name}</div>
                                <div className="text-xs text-muted-foreground">
                                  ${Number(bundle.bundleProduct?.price || 0).toFixed(2)}
                                  {bundle.discountPercent > 0 && (
                                    <span className="ml-2 text-green-600">
                                      • {bundle.discountPercent}% off when bundled
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenDiscountDialog(bundle)}
                              >
                                <Percent className="h-4 w-4 mr-1" />
                                Discount
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteBundle(bundle.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No bundles created yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create product bundles to show "Frequently Bought Together" suggestions on product pages.
                  </p>
                  <Button onClick={handleCreateBundle}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Bundle
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />

      {/* Create Bundle Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Product Bundle</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Main Product</Label>
              <p className="text-xs text-muted-foreground mb-1">
                The product page where this bundle will appear
              </p>
              <Select value={form.mainProductId} onValueChange={(value) => setForm({ ...form, mainProductId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select main product" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((product: any) => (
                    <SelectItem key={product.id} value={product.id.toString()}>
                      {product.name} (${Number(product.price).toFixed(2)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Bundle Product</Label>
              <p className="text-xs text-muted-foreground mb-1">
                The product to suggest as "Frequently Bought Together"
              </p>
              <Select value={form.bundleProductId} onValueChange={(value) => setForm({ ...form, bundleProductId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select bundle product" />
                </SelectTrigger>
                <SelectContent>
                  {products?.filter((p: any) => p.id.toString() !== form.mainProductId).map((product: any) => (
                    <SelectItem key={product.id} value={product.id.toString()}>
                      {product.name} (${Number(product.price).toFixed(2)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Display Order</Label>
              <Input
                type="number"
                min="1"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                placeholder="1"
              />
              <p className="text-xs text-muted-foreground">
                Lower numbers appear first
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveBundle} disabled={createBundleMutation.isPending}>
              {createBundleMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Bundle"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={discountDialogOpen} onOpenChange={setDiscountDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Set Bundle Discount</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Discount Percentage</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="0"
                />
                <span className="text-muted-foreground">%</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Applied when customer buys both products together
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveDiscount} disabled={updateDiscountMutation.isPending}>
              {updateDiscountMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Discount"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
