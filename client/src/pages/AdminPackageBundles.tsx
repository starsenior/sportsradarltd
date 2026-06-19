import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Package, X, Search, FileText, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Checkbox } from "@/components/ui/checkbox";

interface SelectedProduct {
  productId: number;
  quantity: number;
  displayOrder: number;
}

export default function AdminPackageBundles() {
  const { data: bundles, isLoading, refetch } = trpc.packageBundles.getAll.useQuery();
  const { data: products } = trpc.products.getAll.useQuery();
  const { data: applications } = trpc.applicationNotes.getAll.useQuery();
  const createBundleMutation = trpc.packageBundles.create.useMutation();
  const updateBundleMutation = trpc.packageBundles.update.useMutation();
  const deleteBundleMutation = trpc.packageBundles.delete.useMutation();
  const addItemMutation = trpc.packageBundles.addItem.useMutation();
  const removeItemMutation = trpc.packageBundles.removeItem.useMutation();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<any>(null);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [selectedBundleId, setSelectedBundleId] = useState<number | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [selectedApplicationIds, setSelectedApplicationIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [form, setForm] = useState({
    bundleId: "",
    name: "",
    description: "",
    shortDescription: "",
    category: "complete-kits",
    featured: false,
    active: true,
    pricingType: "percentage" as "fixed" | "percentage",
    bundlePrice: "",
    discountPercent: "10",
    displayOrder: "1",
  });

  const handleCreateBundle = () => {
    setEditingBundle(null);
    setForm({
      bundleId: "",
      name: "",
      description: "",
      shortDescription: "",
      category: "complete-kits",
      featured: false,
      active: true,
      pricingType: "percentage",
      bundlePrice: "",
      discountPercent: "10",
      displayOrder: "1",
    });
    setSelectedProducts([]);
    setSelectedApplicationIds([]);
    setSearchTerm("");
    setDialogOpen(true);
  };

  const handleEditBundle = (bundle: any) => {
    setEditingBundle(bundle);
    setForm({
      bundleId: bundle.bundleId,
      name: bundle.name,
      description: bundle.description || "",
      shortDescription: bundle.shortDescription || "",
      category: bundle.category,
      featured: bundle.featured,
      active: bundle.active,
      pricingType: bundle.pricingType,
      bundlePrice: bundle.bundlePrice?.toString() || "",
      discountPercent: bundle.discountPercent?.toString() || "10",
      displayOrder: bundle.displayOrder?.toString() || "1",
    });
    // Parse applicationIds from JSON string
    let appIds: number[] = [];
    if (bundle.applicationIds) {
      try {
        appIds = JSON.parse(bundle.applicationIds);
      } catch {
        appIds = [];
      }
    }
    setSelectedApplicationIds(appIds);
    setDialogOpen(true);
  };

  const handleSaveBundle = async () => {
    if (!form.name || !form.bundleId || !form.description) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      if (editingBundle) {
        await updateBundleMutation.mutateAsync({
          id: editingBundle.id,
          bundleId: form.bundleId,
          name: form.name,
          description: form.description,
          shortDescription: form.shortDescription || undefined,
          category: form.category,
          featured: form.featured,
          active: form.active,
          pricingType: form.pricingType,
          bundlePrice: form.bundlePrice ? parseFloat(form.bundlePrice) : undefined,
          discountPercent: form.discountPercent ? parseInt(form.discountPercent) : undefined,
          displayOrder: parseInt(form.displayOrder),
          applicationIds: selectedApplicationIds,
        });
        toast.success("Bundle updated successfully!");
      } else {
        // Create the bundle first
        const result = await createBundleMutation.mutateAsync({
          bundleId: form.bundleId,
          name: form.name,
          description: form.description,
          shortDescription: form.shortDescription || undefined,
          category: form.category,
          featured: form.featured,
          active: form.active,
          pricingType: form.pricingType,
          bundlePrice: form.bundlePrice ? parseFloat(form.bundlePrice) : undefined,
          discountPercent: form.discountPercent ? parseInt(form.discountPercent) : undefined,
          displayOrder: parseInt(form.displayOrder),
          applicationIds: selectedApplicationIds,
        });
        
        // If products were selected, add them to the bundle
        if (selectedProducts.length > 0 && result?.id) {
          for (const product of selectedProducts) {
            await addItemMutation.mutateAsync({
              bundleId: result.id,
              productId: product.productId,
              quantity: product.quantity,
              displayOrder: product.displayOrder,
            });
          }
          toast.success(`Bundle created with ${selectedProducts.length} product(s)!`);
        } else {
          toast.success("Bundle created successfully!");
        }
      }
      setDialogOpen(false);
      setSelectedProducts([]);
      setSelectedApplicationIds([]);
      setSearchTerm("");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to save bundle");
    }
  };

  const handleDeleteBundle = async (id: number) => {
    if (!confirm("Are you sure you want to delete this bundle? This will also remove all products from the bundle.")) return;

    try {
      await deleteBundleMutation.mutateAsync({ id });
      toast.success("Bundle deleted successfully!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete bundle");
    }
  };

  const handleAddProducts = (bundleId: number) => {
    setSelectedBundleId(bundleId);
    setSelectedProducts([]);
    setSearchTerm("");
    setProductDialogOpen(true);
  };

  const toggleProductSelection = (productId: number) => {
    setSelectedProducts(prev => {
      const exists = prev.find(p => p.productId === productId);
      if (exists) {
        return prev.filter(p => p.productId !== productId);
      } else {
        return [...prev, {
          productId,
          quantity: 1,
          displayOrder: prev.length + 1,
        }];
      }
    });
  };

  const toggleApplicationSelection = (applicationId: number) => {
    setSelectedApplicationIds(prev => {
      if (prev.includes(applicationId)) {
        return prev.filter(id => id !== applicationId);
      } else {
        return [...prev, applicationId];
      }
    });
  };

  const updateProductQuantity = (productId: number, quantity: number) => {
    setSelectedProducts(prev =>
      prev.map(p => p.productId === productId ? { ...p, quantity } : p)
    );
  };

  const handleSaveProducts = async () => {
    if (!selectedBundleId || selectedProducts.length === 0) {
      toast.error("Please select at least one product");
      return;
    }

    try {
      for (const product of selectedProducts) {
        await addItemMutation.mutateAsync({
          bundleId: selectedBundleId,
          productId: product.productId,
          quantity: product.quantity,
          displayOrder: product.displayOrder,
        });
      }
      toast.success(`${selectedProducts.length} product(s) added to bundle!`);
      setProductDialogOpen(false);
      setSelectedProducts([]);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to add products");
    }
  };

  const handleRemoveProduct = async (itemId: number) => {
    if (!confirm("Remove this product from the bundle?")) return;

    try {
      await removeItemMutation.mutateAsync({ id: itemId });
      toast.success("Product removed from bundle!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to remove product");
    }
  };

  // Filter products based on search
  const filteredProducts = products?.filter((product: any) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.productId.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Get application names for display
  const getApplicationNames = (appIds: string | null) => {
    if (!appIds || !applications) return [];
    try {
      const ids = JSON.parse(appIds);
      return applications
        .filter((app: any) => ids.includes(app.id))
        .map((app: any) => app.title);
    } catch {
      return [];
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
        {/* Back to Admin Button */}
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Admin Dashboard
            </Link>
          </Button>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Package Bundles</h1>
            <p className="text-muted-foreground mt-1">
              Create product bundles and assign them to Application pages as recommendations
            </p>
          </div>
          <Button onClick={handleCreateBundle}>
            <Plus className="mr-2 h-4 w-4" />
            Create Bundle
          </Button>
        </div>

        {!bundles || bundles.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No bundles found</h3>
              <p className="text-muted-foreground mb-4">
                Create your first bundle with multiple products.
              </p>
              <Button onClick={handleCreateBundle}>
                <Plus className="mr-2 h-4 w-4" />
                Create Bundle
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {bundles.map((bundle: any) => {
              const appNames = getApplicationNames(bundle.applicationIds);
              return (
                <Card key={bundle.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>{bundle.name}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          ID: {bundle.bundleId} • {bundle.category}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditBundle(bundle)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteBundle(bundle.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium mb-1">Description:</p>
                        <p className="text-sm text-muted-foreground">{bundle.description}</p>
                      </div>
                      
                      <div className="flex gap-4 text-sm flex-wrap">
                        <div>
                          <span className="font-medium">Pricing:</span>{" "}
                          {bundle.pricingType === "fixed" 
                            ? `$${bundle.bundlePrice} (fixed)`
                            : `${bundle.discountPercent}% off (percentage)`
                          }
                        </div>
                        <div>
                          <span className="font-medium">Status:</span>{" "}
                          <span className={bundle.active ? "text-green-600" : "text-red-600"}>
                            {bundle.active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium">Featured:</span>{" "}
                          {bundle.featured ? "Yes" : "No"}
                        </div>
                      </div>

                      {/* Applications Display */}
                      {appNames.length > 0 && (
                        <div className="flex items-start gap-2">
                          <FileText className="h-4 w-4 text-blue-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium">Recommended on Applications:</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {appNames.map((name: string, idx: number) => (
                                <span key={idx} className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                                  {name}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-medium">Products in Bundle ({bundle.items?.length || 0}):</p>
                          <Button size="sm" variant="outline" onClick={() => handleAddProducts(bundle.id)}>
                            <Plus className="mr-2 h-3 w-3" />
                            Add Products
                          </Button>
                        </div>
                        
                        {!bundle.items || bundle.items.length === 0 ? (
                          <div className="text-center py-6 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground">No products added yet</p>
                          </div>
                        ) : (
                          <div className="grid gap-2">
                            {bundle.items.map((item: any) => (
                              <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                                <div className="flex items-center gap-3">
                                  {item.product?.images?.[0] && (
                                    <img
                                      src={typeof item.product.images === 'string' 
                                        ? JSON.parse(item.product.images)[0]
                                        : item.product.images[0]
                                      }
                                      alt={item.product.name}
                                      className="w-12 h-12 object-contain"
                                    />
                                  )}
                                  <div>
                                    <p className="font-medium text-sm">{item.product?.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      Quantity: {item.quantity} • ${item.product?.price} each
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveProduct(item.id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Bundle Create/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingBundle ? "Edit Bundle" : "Create Bundle"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="bundle-id">Bundle ID *</Label>
                <Input
                  id="bundle-id"
                  value={form.bundleId}
                  onChange={(e) => setForm({ ...form, bundleId: e.target.value })}
                  placeholder="complete-coaching-kit"
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="name">Bundle Name *</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Complete Coaching Kit"
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="short-description">Short Description</Label>
                <Input
                  id="short-description"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  placeholder="Brief summary for cards"
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="description">Full Description *</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detailed marketing description"
                  rows={4}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                    <SelectTrigger id="category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="complete-kits">Complete Kits</SelectItem>
                      <SelectItem value="radar-guns">Radar Guns</SelectItem>
                      <SelectItem value="displays">Displays</SelectItem>
                      <SelectItem value="accessories">Accessories</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="pricing-type">Pricing Type</Label>
                  <Select value={form.pricingType} onValueChange={(value: any) => setForm({ ...form, pricingType: value })}>
                    <SelectTrigger id="pricing-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage Discount</SelectItem>
                      <SelectItem value="fixed">Fixed Bundle Price</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {form.pricingType === "fixed" ? (
                  <div className="grid gap-2">
                    <Label htmlFor="bundle-price">Bundle Price ($)</Label>
                    <Input
                      id="bundle-price"
                      type="number"
                      step="0.01"
                      value={form.bundlePrice}
                      onChange={(e) => setForm({ ...form, bundlePrice: e.target.value })}
                      placeholder="499.99"
                    />
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <Label htmlFor="discount-percent">Discount Percentage (%)</Label>
                    <Input
                      id="discount-percent"
                      type="number"
                      min="0"
                      max="100"
                      value={form.discountPercent}
                      onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                      placeholder="10"
                    />
                  </div>
                )}
                
                <div className="grid gap-2">
                  <Label htmlFor="display-order">Display Order</Label>
                  <Input
                    id="display-order"
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                    placeholder="1"
                  />
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="active"
                    checked={form.active}
                    onCheckedChange={(checked) => setForm({ ...form, active: checked as boolean })}
                  />
                  <Label htmlFor="active" className="cursor-pointer">Active</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="featured"
                    checked={form.featured}
                    onCheckedChange={(checked) => setForm({ ...form, featured: checked as boolean })}
                  />
                  <Label htmlFor="featured" className="cursor-pointer">Featured</Label>
                </div>
              </div>

              {/* Application Selection Section */}
              <div className="border-t pt-4 mt-2">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Recommend on Applications</Label>
                  <span className="text-sm text-muted-foreground">{selectedApplicationIds.length} selected</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Select which Application pages should display this bundle as a recommendation
                </p>
                
                <div className="max-h-[150px] overflow-y-auto border rounded-lg">
                  {applications && applications.length > 0 ? (
                    applications.map((app: any) => {
                      const isSelected = selectedApplicationIds.includes(app.id);
                      return (
                        <div 
                          key={app.id} 
                          className="flex items-center gap-3 p-2 border-b last:border-b-0 hover:bg-muted/50 cursor-pointer"
                          onClick={() => toggleApplicationSelection(app.id)}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleApplicationSelection(app.id)}
                          />
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{app.title}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-4 text-muted-foreground text-sm">
                      No applications found. Create applications first.
                    </div>
                  )}
                </div>
              </div>
              
              {/* Product Selection Section */}
              <div className="border-t pt-4 mt-2">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Bundle Products</Label>
                  <span className="text-sm text-muted-foreground">{selectedProducts.length} selected</span>
                </div>
                
                {/* Search */}
                <div className="mb-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search products to add..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                {/* Product List */}
                <div className="max-h-[200px] overflow-y-auto border rounded-lg">
                  {(products || []).filter((product: any) =>
                    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    product.productId.toLowerCase().includes(searchTerm.toLowerCase())
                  ).map((product: any) => {
                    const isSelected = selectedProducts.some(p => p.productId === product.id);
                    const selectedProduct = selectedProducts.find(p => p.productId === product.id);
                    
                    return (
                      <div key={product.id} className="flex items-center gap-3 p-2 border-b last:border-b-0 hover:bg-muted/50">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleProductSelection(product.id)}
                        />
                        
                        {product.images?.[0] && (
                          <img
                            src={typeof product.images === 'string' 
                              ? JSON.parse(product.images)[0]
                              : product.images[0]
                            }
                            alt={product.name}
                            className="w-10 h-10 object-contain"
                          />
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.productId} • ${product.price}
                          </p>
                        </div>
                        
                        {isSelected && (
                          <div className="flex items-center gap-1">
                            <Label className="text-xs">Qty:</Label>
                            <Input
                              type="number"
                              min="1"
                              value={selectedProduct?.quantity || 1}
                              onChange={(e) => updateProductQuantity(product.id, parseInt(e.target.value) || 1)}
                              className="w-14 h-7 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  
                  {(products || []).filter((product: any) =>
                    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    product.productId.toLowerCase().includes(searchTerm.toLowerCase())
                  ).length === 0 && (
                    <div className="text-center py-4 text-muted-foreground text-sm">
                      No products found
                    </div>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveBundle}>
                {editingBundle ? "Update Bundle" : "Create Bundle"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Products Dialog with Checkboxes */}
        <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Add Products to Bundle</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Select products from your catalog ({selectedProducts.length} selected)
              </p>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto py-4">
              {/* Search */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Product List with Checkboxes */}
              <div className="space-y-2">
                {filteredProducts.map((product: any) => {
                  const isSelected = selectedProducts.some(p => p.productId === product.id);
                  const selectedProduct = selectedProducts.find(p => p.productId === product.id);
                  
                  return (
                    <div key={product.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleProductSelection(product.id)}
                      />
                      
                      {product.images?.[0] && (
                        <img
                          src={typeof product.images === 'string' 
                            ? JSON.parse(product.images)[0]
                            : product.images[0]
                          }
                          alt={product.name}
                          className="w-12 h-12 object-contain"
                        />
                      )}
                      
                      <div className="flex-1">
                        <p className="font-medium text-sm">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.productId} • ${product.price}
                        </p>
                      </div>
                      
                      {isSelected && (
                        <div className="flex items-center gap-2">
                          <Label className="text-xs">Qty:</Label>
                          <Input
                            type="number"
                            min="1"
                            value={selectedProduct?.quantity || 1}
                            onChange={(e) => updateProductQuantity(product.id, parseInt(e.target.value) || 1)}
                            className="w-16 h-8 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {filteredProducts.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No products found
                  </div>
                )}
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setProductDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveProducts} disabled={selectedProducts.length === 0}>
                Add {selectedProducts.length} Product{selectedProducts.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
