import { useState, useEffect, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Package, Link2, Settings, Calculator, Info } from 'lucide-react';

interface RentalBundlesManagerProps {
  /** Whether to show the header with title and description */
  showHeader?: boolean;
  /** Whether to show the pricing settings button */
  showPricingSettings?: boolean;
  /** Custom class name for the container */
  className?: string;
}

export default function RentalBundlesManager({ 
  showHeader = true, 
  showPricingSettings = true,
  className = ''
}: RentalBundlesManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    mainProductId: '',
    accessoryProductId: '',
    accessoryDailyRate: '',
    accessoryWeeklyRate: '',
    displayOrder: '0',
    isActive: true
  });
  
  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    dailyRateMultiplier: '0.05',
    weeklyRateMultiplier: '0.25'
  });

  const { data: bundles, isLoading, refetch } = trpc.rental.adminGetBundles.useQuery();
  const { data: rentalProducts } = trpc.rental.adminGetProducts.useQuery();
  const { data: allProducts } = trpc.products.getAll.useQuery();
  const { data: pricingMultipliers, refetch: refetchMultipliers } = trpc.rental.adminGetPricingMultipliers.useQuery();

  // Update settings form when multipliers load
  useEffect(() => {
    if (pricingMultipliers) {
      setSettingsForm({
        dailyRateMultiplier: pricingMultipliers.dailyRateMultiplier.toString(),
        weeklyRateMultiplier: pricingMultipliers.weeklyRateMultiplier.toString()
      });
    }
  }, [pricingMultipliers]);

  const updateMultipliers = trpc.rental.adminUpdatePricingMultipliers.useMutation({
    onSuccess: () => {
      toast.success('Pricing multipliers updated');
      setIsSettingsOpen(false);
      refetchMultipliers();
      refetch(); // Refetch bundles to show updated rates
    },
    onError: (error) => toast.error(error.message)
  });

  const addBundle = trpc.rental.adminAddBundle.useMutation({
    onSuccess: () => {
      toast.success('Bundle added successfully');
      setIsDialogOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => toast.error(error.message)
  });

  const updateBundle = trpc.rental.adminUpdateBundle.useMutation({
    onSuccess: () => {
      toast.success('Bundle updated successfully');
      setIsDialogOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => toast.error(error.message)
  });

  const deleteBundle = trpc.rental.adminDeleteBundle.useMutation({
    onSuccess: () => {
      toast.success('Bundle deleted');
      refetch();
    },
    onError: (error) => toast.error(error.message)
  });

  const resetForm = () => {
    setFormData({
      mainProductId: '',
      accessoryProductId: '',
      accessoryDailyRate: '',
      accessoryWeeklyRate: '',
      displayOrder: '0',
      isActive: true
    });
    setEditingBundle(null);
  };

  const handleEdit = (bundle: any) => {
    setEditingBundle(bundle.id);
    setFormData({
      mainProductId: bundle.mainProductId.toString(),
      accessoryProductId: bundle.accessoryProductId.toString(),
      accessoryDailyRate: bundle.accessoryDailyRate.toString(),
      accessoryWeeklyRate: bundle.accessoryWeeklyRate.toString(),
      displayOrder: bundle.displayOrder.toString(),
      isActive: bundle.isActive
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.mainProductId || !formData.accessoryProductId) {
      toast.error('Please select both main product and accessory');
      return;
    }
    if (!formData.accessoryDailyRate || !formData.accessoryWeeklyRate) {
      toast.error('Please enter rental rates');
      return;
    }

    if (editingBundle) {
      updateBundle.mutate({
        id: editingBundle,
        accessoryDailyRate: parseFloat(formData.accessoryDailyRate),
        accessoryWeeklyRate: parseFloat(formData.accessoryWeeklyRate),
        displayOrder: parseInt(formData.displayOrder),
        isActive: formData.isActive
      });
    } else {
      addBundle.mutate({
        mainProductId: parseInt(formData.mainProductId),
        accessoryProductId: parseInt(formData.accessoryProductId),
        accessoryDailyRate: parseFloat(formData.accessoryDailyRate),
        accessoryWeeklyRate: parseFloat(formData.accessoryWeeklyRate),
        displayOrder: parseInt(formData.displayOrder),
        isActive: formData.isActive
      });
    }
  };

  const handleSaveSettings = () => {
    const daily = parseFloat(settingsForm.dailyRateMultiplier);
    const weekly = parseFloat(settingsForm.weeklyRateMultiplier);
    
    if (isNaN(daily) || daily <= 0 || daily > 1) {
      toast.error('Daily rate multiplier must be between 0 and 1');
      return;
    }
    if (isNaN(weekly) || weekly <= 0 || weekly > 1) {
      toast.error('Weekly rate multiplier must be between 0 and 1');
      return;
    }
    
    updateMultipliers.mutate({
      dailyRateMultiplier: daily,
      weeklyRateMultiplier: weekly
    });
  };

  // Get all products that could be accessories (all products are available as accessories)
  const accessoryProducts = allProducts || [];
  
  // Create a map for quick product lookup
  const productMap = useMemo(() => {
    const map = new Map<number, { name: string; price: string | number }>();
    allProducts?.forEach(p => map.set(p.id, { name: p.name, price: p.price }));
    return map;
  }, [allProducts]);

  // Auto-calculate prices when accessory is selected
  const handleAccessoryChange = (accessoryId: string) => {
    setFormData(prev => ({ ...prev, accessoryProductId: accessoryId }));
    
    // Only auto-populate if not editing and we have multipliers
    if (!editingBundle && accessoryId && pricingMultipliers) {
      const product = productMap.get(parseInt(accessoryId));
      if (product) {
        const msrp = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
        const dailyRate = Math.round(msrp * pricingMultipliers.dailyRateMultiplier * 100) / 100;
        const weeklyRate = Math.round(msrp * pricingMultipliers.weeklyRateMultiplier * 100) / 100;
        
        setFormData(prev => ({
          ...prev,
          accessoryProductId: accessoryId,
          accessoryDailyRate: dailyRate.toFixed(2),
          accessoryWeeklyRate: weeklyRate.toFixed(2)
        }));
      }
    }
  };

  // Calculate what percentage the current rates represent
  const calculatePercentage = (rate: string, msrp: number) => {
    const rateNum = parseFloat(rate);
    if (isNaN(rateNum) || msrp === 0) return null;
    return ((rateNum / msrp) * 100).toFixed(1);
  };

  // Get selected accessory's MSRP for percentage display
  const selectedAccessoryMsrp = useMemo(() => {
    if (!formData.accessoryProductId) return null;
    const product = productMap.get(parseInt(formData.accessoryProductId));
    if (!product) return null;
    return typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  }, [formData.accessoryProductId, productMap]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with buttons */}
      <div className="flex justify-between items-center">
        {showHeader && (
          <div>
            <p className="text-sm text-muted-foreground">
              Link accessories to main rental products. Customers can add these when renting. Maximum 4 accessories per product.
            </p>
          </div>
        )}
        <div className="flex gap-2">
          {/* Pricing Settings Dialog */}
          {showPricingSettings && (
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Settings className="h-4 w-4 mr-2" />
                  Pricing Settings
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Rental Pricing Multipliers</DialogTitle>
                  <DialogDescription>
                    Set the percentage of MSRP used to calculate rental rates for accessories
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Calculator className="h-4 w-4" />
                      How pricing works
                    </div>
                    <p className="text-sm text-muted-foreground">
                      When you select an accessory, the rental rates are automatically calculated as:
                    </p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside">
                      <li>Daily Rate = MSRP × Daily Multiplier</li>
                      <li>Weekly Rate = MSRP × Weekly Multiplier</li>
                    </ul>
                  </div>
                  
                  <div>
                    <Label htmlFor="dailyMultiplier">Daily Rate Multiplier</Label>
                    <div className="flex items-center gap-2 mt-2">
                      <Input
                        id="dailyMultiplier"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="1"
                        value={settingsForm.dailyRateMultiplier}
                        onChange={(e) => setSettingsForm(prev => ({ ...prev, dailyRateMultiplier: e.target.value }))}
                      />
                      <span className="text-muted-foreground whitespace-nowrap">
                        = {(parseFloat(settingsForm.dailyRateMultiplier || '0') * 100).toFixed(0)}% of MSRP
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Example: $100 MSRP × {settingsForm.dailyRateMultiplier} = ${(100 * parseFloat(settingsForm.dailyRateMultiplier || '0')).toFixed(2)}/day
                    </p>
                  </div>
                  
                  <div>
                    <Label htmlFor="weeklyMultiplier">Weekly Rate Multiplier</Label>
                    <div className="flex items-center gap-2 mt-2">
                      <Input
                        id="weeklyMultiplier"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="1"
                        value={settingsForm.weeklyRateMultiplier}
                        onChange={(e) => setSettingsForm(prev => ({ ...prev, weeklyRateMultiplier: e.target.value }))}
                      />
                      <span className="text-muted-foreground whitespace-nowrap">
                        = {(parseFloat(settingsForm.weeklyRateMultiplier || '0') * 100).toFixed(0)}% of MSRP
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Example: $100 MSRP × {settingsForm.weeklyRateMultiplier} = ${(100 * parseFloat(settingsForm.weeklyRateMultiplier || '0')).toFixed(2)}/week
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveSettings} disabled={updateMultipliers.isPending}>
                    Save Settings
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
          
          {/* Add Bundle Dialog */}
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Bundle
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingBundle ? 'Edit Bundle' : 'Add New Bundle'}</DialogTitle>
                <DialogDescription>
                  Link an accessory to a main rental product
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label>Main Rental Product *</Label>
                  <Select
                    value={formData.mainProductId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, mainProductId: value }))}
                    disabled={!!editingBundle}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Select main product" />
                    </SelectTrigger>
                    <SelectContent>
                      {rentalProducts?.map(rp => (
                        <SelectItem key={rp.id} value={rp.id.toString()}>
                          {rp.product?.name || `Product #${rp.productId}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Accessory Product *</Label>
                  <Select
                    value={formData.accessoryProductId}
                    onValueChange={handleAccessoryChange}
                    disabled={!!editingBundle}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Select accessory" />
                    </SelectTrigger>
                    <SelectContent>
                      {accessoryProducts.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          {p.name} (${Number(p.price).toFixed(2)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!editingBundle && formData.accessoryProductId && pricingMultipliers && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Info className="h-3 w-3" />
                      Prices auto-calculated using {(pricingMultipliers.dailyRateMultiplier * 100).toFixed(0)}% daily / {(pricingMultipliers.weeklyRateMultiplier * 100).toFixed(0)}% weekly multipliers
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dailyRate">Daily Rate ($) *</Label>
                    <Input
                      id="dailyRate"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.accessoryDailyRate}
                      onChange={(e) => setFormData(prev => ({ ...prev, accessoryDailyRate: e.target.value }))}
                      className="mt-2"
                    />
                    {selectedAccessoryMsrp && formData.accessoryDailyRate && (
                      <p className="text-xs text-muted-foreground mt-1">
                        = {calculatePercentage(formData.accessoryDailyRate, selectedAccessoryMsrp)}% of ${selectedAccessoryMsrp.toFixed(2)} MSRP
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="weeklyRate">Weekly Rate ($) *</Label>
                    <Input
                      id="weeklyRate"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.accessoryWeeklyRate}
                      onChange={(e) => setFormData(prev => ({ ...prev, accessoryWeeklyRate: e.target.value }))}
                      className="mt-2"
                    />
                    {selectedAccessoryMsrp && formData.accessoryWeeklyRate && (
                      <p className="text-xs text-muted-foreground mt-1">
                        = {calculatePercentage(formData.accessoryWeeklyRate, selectedAccessoryMsrp)}% of ${selectedAccessoryMsrp.toFixed(2)} MSRP
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="displayOrder">Display Order</Label>
                  <Input
                    id="displayOrder"
                    type="number"
                    min="0"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData(prev => ({ ...prev, displayOrder: e.target.value }))}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Lower numbers appear first</p>
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="isActive">Active</Label>
                  <Switch
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={addBundle.isPending || updateBundle.isPending}>
                  {editingBundle ? 'Update' : 'Add'} Bundle
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Current Pricing Info Card */}
      {pricingMultipliers && (
        <Card className="bg-muted/30">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Calculator className="h-5 w-5 text-muted-foreground" />
                <div className="text-sm">
                  <span className="text-muted-foreground">Current pricing multipliers: </span>
                  <span className="font-medium">Daily = {(pricingMultipliers.dailyRateMultiplier * 100).toFixed(0)}% of MSRP</span>
                  <span className="text-muted-foreground"> | </span>
                  <span className="font-medium">Weekly = {(pricingMultipliers.weeklyRateMultiplier * 100).toFixed(0)}% of MSRP</span>
                </div>
              </div>
              {showPricingSettings && (
                <Button variant="ghost" size="sm" onClick={() => setIsSettingsOpen(true)}>
                  <Settings className="h-4 w-4 mr-1" />
                  Change
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bundles Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Configured Bundles
          </CardTitle>
          <CardDescription>
            Accessories linked to main rental products will appear in "Frequently Rented Together" sections
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : bundles && bundles.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Main Product</TableHead>
                  <TableHead>Accessory</TableHead>
                  <TableHead>Daily Rate</TableHead>
                  <TableHead>Weekly Rate</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bundles.map(bundle => {
                  // Calculate percentage for display
                  const accessoryMsrp = bundle.accessory?.price ? 
                    (typeof bundle.accessory.price === 'string' ? parseFloat(bundle.accessory.price) : bundle.accessory.price) : null;
                  const dailyPct = accessoryMsrp ? ((Number(bundle.accessoryDailyRate) / accessoryMsrp) * 100).toFixed(0) : null;
                  const weeklyPct = accessoryMsrp ? ((Number(bundle.accessoryWeeklyRate) / accessoryMsrp) * 100).toFixed(0) : null;
                  
                  return (
                    <TableRow key={bundle.id}>
                      <TableCell className="font-medium">
                        {bundle.mainProduct?.product?.name || `Product #${bundle.mainProductId}`}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div>{bundle.accessory?.name || `Product #${bundle.accessoryProductId}`}</div>
                            {accessoryMsrp && (
                              <div className="text-xs text-muted-foreground">MSRP: ${accessoryMsrp.toFixed(2)}</div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          ${Number(bundle.accessoryDailyRate).toFixed(2)}/day
                          {dailyPct && <span className="text-xs text-muted-foreground ml-1">({dailyPct}%)</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          ${Number(bundle.accessoryWeeklyRate).toFixed(2)}/week
                          {weeklyPct && <span className="text-xs text-muted-foreground ml-1">({weeklyPct}%)</span>}
                        </div>
                      </TableCell>
                      <TableCell>{bundle.displayOrder}</TableCell>
                      <TableCell>
                        <Badge variant={bundle.isActive ? 'default' : 'secondary'}>
                          {bundle.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(bundle)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              if (confirm('Delete this bundle?')) {
                                deleteBundle.mutate({ id: bundle.id });
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No bundles configured yet</p>
              <p className="text-sm">Add bundles to show "Frequently Rented Together" accessories</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
