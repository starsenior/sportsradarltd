import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Edit, Trash2, ArrowLeft, Loader2, Settings, Calculator, DollarSign, Link2, Package, FileEdit } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import RentalBundlesManager from '@/components/RentalBundlesManager';

export default function AdminRentalProducts() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('products');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);

  // Queries
  const { data: rentalProducts = [], isLoading, refetch } = trpc.rental.adminGetProducts.useQuery();
  const { data: availableProducts = [] } = trpc.rental.adminGetAvailableProducts.useQuery();
  const { data: multipliers, refetch: refetchMultipliers } = trpc.rental.adminGetPricingMultipliers.useQuery();
  
  // Mutations
  const addProductMutation = trpc.rental.adminAddProduct.useMutation();
  const updatePricingMutation = trpc.rental.adminUpdatePricing.useMutation();
  const deleteProductMutation = trpc.rental.adminDeleteProduct.useMutation();
  const updateMultipliersMutation = trpc.rental.adminUpdatePricingMultipliers.useMutation();

  // Form state
  const [formData, setFormData] = useState({
    productId: 0,
    dailyRate: 0,
    weeklyRate: 0,
    contractPrice: 0,
    buyPrice: 0,
    purchasePrice: 0,
    minimumDeposit: 0,
    isActive: true,
    showOnProductPage: false,
    availableStandalone: true, // Show on public Rentals page
  });

  // Multiplier settings form
  const [multiplierForm, setMultiplierForm] = useState({
    dailyRateMultiplier: 0.05,
    weeklyRateMultiplier: 0.25,
    contractPriceMultiplier: 0.8,
    buyPriceMultiplier: 1.0,
    depositMultiplier: 0.25,
  });

  useEffect(() => {
    if (multipliers) {
      setMultiplierForm(multipliers);
    }
  }, [multipliers]);

  // Auto-calculate prices when product is selected
  const { data: calculatedPrices } = trpc.rental.adminCalculatePrices.useQuery(
    { msrp: formData.purchasePrice },
    { enabled: formData.purchasePrice > 0 }
  );

  // Update form when calculated prices change
  useEffect(() => {
    if (calculatedPrices && !editingId) {
      setFormData(prev => ({
        ...prev,
        dailyRate: calculatedPrices.dailyRate,
        weeklyRate: calculatedPrices.weeklyRate,
        contractPrice: calculatedPrices.contractPrice,
        buyPrice: calculatedPrices.buyPrice,
        minimumDeposit: calculatedPrices.minimumDeposit,
      }));
    }
  }, [calculatedPrices, editingId]);

  // Handle product selection
  const handleProductSelect = (productIdStr: string) => {
    const productId = parseInt(productIdStr);
    const product = availableProducts.find(p => p.id === productId);
    if (product) {
      setSelectedProductId(productId);
      setFormData(prev => ({
        ...prev,
        productId: productId,
        purchasePrice: parseFloat(product.price),
      }));
    }
  };

  const resetForm = () => {
    setFormData({
      productId: 0,
      dailyRate: 0,
      weeklyRate: 0,
      contractPrice: 0,
      buyPrice: 0,
      purchasePrice: 0,
      minimumDeposit: 0,
      isActive: true,
      showOnProductPage: false,
      availableStandalone: true,
    });
    setSelectedProductId(null);
    setEditingId(null);
  };

  const handleEdit = (product: any) => {
    setFormData({
      productId: product.productId,
      dailyRate: parseFloat(product.dailyRate) || 0,
      weeklyRate: parseFloat(product.weeklyRate) || 0,
      contractPrice: parseFloat(product.contractPrice) || 0,
      buyPrice: parseFloat(product.buyPrice) || 0,
      purchasePrice: parseFloat(product.purchasePrice) || 0,
      minimumDeposit: parseFloat(product.minimumDeposit) || 0,
      isActive: product.isActive,
      showOnProductPage: product.showOnProductPage ?? false,
      availableStandalone: product.availableStandalone ?? true,
    });
    setEditingId(product.id);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingId) {
        await updatePricingMutation.mutateAsync({
          id: editingId,
          dailyRate: formData.dailyRate,
          weeklyRate: formData.weeklyRate,
          contractPrice: formData.contractPrice,
          buyPrice: formData.buyPrice,
          purchasePrice: formData.purchasePrice,
          minimumDeposit: formData.minimumDeposit,
          isActive: formData.isActive,
          showOnProductPage: formData.showOnProductPage,
          availableStandalone: formData.availableStandalone,
        });
        toast.success('Rental product updated successfully');
      } else {
        await addProductMutation.mutateAsync({
          productId: formData.productId,
          dailyRate: formData.dailyRate,
          weeklyRate: formData.weeklyRate,
          contractPrice: formData.contractPrice,
          buyPrice: formData.buyPrice,
          purchasePrice: formData.purchasePrice,
          minimumDeposit: formData.minimumDeposit,
          showOnProductPage: formData.showOnProductPage,
          availableStandalone: formData.availableStandalone,
        });
        toast.success('Rental product added successfully');
      }
      
      refetch();
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save rental product');
    }
  };

  const handleDeleteClick = (id: number) => {
    setProductToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    
    try {
      await deleteProductMutation.mutateAsync({ id: productToDelete });
      toast.success('Rental product deleted successfully');
      refetch();
      setDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete rental product');
    }
  };

  const handleSaveMultipliers = async () => {
    try {
      await updateMultipliersMutation.mutateAsync(multiplierForm);
      toast.success('Pricing multipliers updated successfully');
      refetchMultipliers();
      setSettingsDialogOpen(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update multipliers');
    }
  };

  return (
    <div className="container mx-auto py-8">
      <Button
        variant="ghost"
        onClick={() => window.history.back()}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Admin
      </Button>
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Rental Management</h1>
          <p className="text-muted-foreground">Manage rental products and frequently rented together bundles</p>
        </div>
        <div className="flex gap-2">
          {/* Pricing Settings Button */}
          <Dialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                Pricing Multipliers
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Pricing Multipliers</DialogTitle>
                <DialogDescription>
                  Set the percentage multipliers for automatic price calculation based on MSRP.
                  For example, 0.05 = 5% of MSRP.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dailyMultiplier">Daily Rate Multiplier</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="dailyMultiplier"
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        value={multiplierForm.dailyRateMultiplier}
                        onChange={(e) => setMultiplierForm(prev => ({ ...prev, dailyRateMultiplier: parseFloat(e.target.value) || 0 }))}
                      />
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        ({(multiplierForm.dailyRateMultiplier * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weeklyMultiplier">Weekly Rate Multiplier</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="weeklyMultiplier"
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        value={multiplierForm.weeklyRateMultiplier}
                        onChange={(e) => setMultiplierForm(prev => ({ ...prev, weeklyRateMultiplier: parseFloat(e.target.value) || 0 }))}
                      />
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        ({(multiplierForm.weeklyRateMultiplier * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contractMultiplier">Contract Price Multiplier</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="contractMultiplier"
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        value={multiplierForm.contractPriceMultiplier}
                        onChange={(e) => setMultiplierForm(prev => ({ ...prev, contractPriceMultiplier: parseFloat(e.target.value) || 0 }))}
                      />
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        ({(multiplierForm.contractPriceMultiplier * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="buyMultiplier">Buy Price Multiplier</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="buyMultiplier"
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        value={multiplierForm.buyPriceMultiplier}
                        onChange={(e) => setMultiplierForm(prev => ({ ...prev, buyPriceMultiplier: parseFloat(e.target.value) || 0 }))}
                      />
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        ({(multiplierForm.buyPriceMultiplier * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="depositMultiplier">Deposit Multiplier</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="depositMultiplier"
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={multiplierForm.depositMultiplier}
                      onChange={(e) => setMultiplierForm(prev => ({ ...prev, depositMultiplier: parseFloat(e.target.value) || 0 }))}
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">
                      ({(multiplierForm.depositMultiplier * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>
                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <Calculator className="h-4 w-4" />
                    Example Calculation (MSRP: $1,000)
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Daily Rate: <span className="font-medium">${(1000 * multiplierForm.dailyRateMultiplier).toFixed(2)}</span></div>
                    <div>Weekly Rate: <span className="font-medium">${(1000 * multiplierForm.weeklyRateMultiplier).toFixed(2)}</span></div>
                    <div>Contract Price: <span className="font-medium">${(1000 * multiplierForm.contractPriceMultiplier).toFixed(2)}</span></div>
                    <div>Buy Price: <span className="font-medium">${(1000 * multiplierForm.buyPriceMultiplier).toFixed(2)}</span></div>
                    <div>Deposit: <span className="font-medium">${(1000 * multiplierForm.depositMultiplier).toFixed(2)}</span></div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSettingsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveMultipliers} disabled={updateMultipliersMutation.isPending}>
                  {updateMultipliersMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Multipliers
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Add Product Button */}
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Rental Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Edit' : 'Add'} Rental Product</DialogTitle>
                <DialogDescription>
                  {editingId 
                    ? 'Update the pricing for this rental product' 
                    : 'Select a product and prices will be auto-calculated based on your multipliers'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Product Selection */}
                {!editingId && (
                  <div className="space-y-2">
                    <Label htmlFor="product">Select Product *</Label>
                    <Select onValueChange={handleProductSelect}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a product to add for rental" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableProducts.map((product) => (
                          <SelectItem key={product.id} value={product.id.toString()}>
                            {product.name} - ${parseFloat(product.price).toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* MSRP Display */}
                <div className="space-y-2">
                  <Label htmlFor="purchasePrice">MSRP (Purchase Price) *</Label>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <Input
                      id="purchasePrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.purchasePrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))}
                      className="max-w-[200px]"
                    />
                  </div>
                </div>

                {/* Auto-calculated Prices */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dailyRate">Daily Rate *</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="dailyRate"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.dailyRate}
                        onChange={(e) => setFormData(prev => ({ ...prev, dailyRate: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    {formData.purchasePrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {((formData.dailyRate / formData.purchasePrice) * 100).toFixed(1)}% of MSRP
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weeklyRate">Weekly Rate *</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="weeklyRate"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.weeklyRate}
                        onChange={(e) => setFormData(prev => ({ ...prev, weeklyRate: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    {formData.purchasePrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {((formData.weeklyRate / formData.purchasePrice) * 100).toFixed(1)}% of MSRP
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contractPrice">Contract Price *</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="contractPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.contractPrice}
                        onChange={(e) => setFormData(prev => ({ ...prev, contractPrice: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    {formData.purchasePrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {((formData.contractPrice / formData.purchasePrice) * 100).toFixed(1)}% of MSRP
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="buyPrice">Buy Price *</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="buyPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.buyPrice}
                        onChange={(e) => setFormData(prev => ({ ...prev, buyPrice: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    {formData.purchasePrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {((formData.buyPrice / formData.purchasePrice) * 100).toFixed(1)}% of MSRP
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="minimumDeposit">Minimum Deposit *</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="minimumDeposit"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.minimumDeposit}
                        onChange={(e) => setFormData(prev => ({ ...prev, minimumDeposit: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    {formData.purchasePrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {((formData.minimumDeposit / formData.purchasePrice) * 100).toFixed(1)}% of MSRP
                      </p>
                    )}
                  </div>
                </div>

                {/* Status Toggles */}
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="isActive">Active</Label>
                      <p className="text-sm text-muted-foreground">Enable this product for rental</p>
                    </div>
                    <Switch
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="showOnProductPage">Show on Product Page</Label>
                      <p className="text-sm text-muted-foreground">Display rental option on the product detail page</p>
                    </div>
                    <Switch
                      id="showOnProductPage"
                      checked={formData.showOnProductPage}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, showOnProductPage: checked }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="availableStandalone">Available Standalone</Label>
                      <p className="text-sm text-muted-foreground">Show on the public Rentals page (uncheck for bundle-only items)</p>
                    </div>
                    <Switch
                      id="availableStandalone"
                      checked={formData.availableStandalone}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, availableStandalone: checked }))}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={addProductMutation.isPending || updatePricingMutation.isPending}>
                    {(addProductMutation.isPending || updatePricingMutation.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {editingId ? 'Update' : 'Add'} Product
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Current Pricing Multipliers Card */}
      {multipliers && (
        <Card className="mb-6 bg-muted/30">
          <CardHeader className="py-3">
            <CardTitle className="text-sm font-medium">Current Pricing Multipliers</CardTitle>
          </CardHeader>
          <CardContent className="py-0 pb-3">
            <div className="flex flex-wrap gap-4 text-sm">
              <div>Daily: <span className="font-medium">{(multipliers.dailyRateMultiplier * 100).toFixed(0)}%</span></div>
              <div>Weekly: <span className="font-medium">{(multipliers.weeklyRateMultiplier * 100).toFixed(0)}%</span></div>
              <div>Contract: <span className="font-medium">{(multipliers.contractPriceMultiplier * 100).toFixed(0)}%</span></div>
              <div>Buy: <span className="font-medium">{(multipliers.buyPriceMultiplier * 100).toFixed(0)}%</span></div>
              <div>Deposit: <span className="font-medium">{(multipliers.depositMultiplier * 100).toFixed(0)}%</span></div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs for Products and Bundles */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
        <TabsList>
          <TabsTrigger value="products" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Rental Products
          </TabsTrigger>
          <TabsTrigger value="bundles" className="flex items-center gap-2">
            <Link2 className="h-4 w-4" />
            Frequently Rented Together
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-4">
          {/* Products List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="grid gap-4">
              {rentalProducts.map((rp: any) => (
            <Card key={rp.id} className={!rp.isActive ? 'opacity-60' : ''}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2 flex-wrap">
                      {rp.product?.name || `Product #${rp.productId}`}
                      {rp.isActive ? (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">Inactive</span>
                      )}
                      {rp.showOnProductPage && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">On Product Page</span>
                      )}
                      {rp.availableStandalone ? (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Standalone</span>
                      ) : (
                        <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Bundle Only</span>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      MSRP: ${parseFloat(rp.purchasePrice || 0).toFixed(2)}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setLocation(`/admin/rental-page-editor/${rp.id}`)}
                      title="Edit Rental Page"
                    >
                      <FileEdit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleEdit(rp)} title="Edit Pricing">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(rp.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Daily Rate</span>
                    <p className="font-medium">${parseFloat(rp.dailyRate || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Weekly Rate</span>
                    <p className="font-medium">${parseFloat(rp.weeklyRate || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Contract Price</span>
                    <p className="font-medium">${parseFloat(rp.contractPrice || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Buy Price</span>
                    <p className="font-medium">${parseFloat(rp.buyPrice || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Deposit</span>
                    <p className="font-medium">${parseFloat(rp.minimumDeposit || 0).toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {rentalProducts.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No rental products yet. Add your first one!</p>
              </CardContent>
            </Card>
          )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="bundles" className="mt-4">
          {/* Use the shared RentalBundlesManager component */}
          <RentalBundlesManager showHeader={true} showPricingSettings={false} />
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Rental Product</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to remove this product from rentals? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setProductToDelete(null);
              }}
              disabled={deleteProductMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteProductMutation.isPending}
            >
              {deleteProductMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
