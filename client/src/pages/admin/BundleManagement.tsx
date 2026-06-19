import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Package, Plus, Pencil, Trash2, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function BundleManagement() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedBundle, setSelectedBundle] = useState<any>(null);
  
  const utils = trpc.useUtils();
  const { data: bundles, isLoading } = trpc.packageBundles.getAll.useQuery();
  const { data: products } = trpc.products.getAll.useQuery();
  
  const createMutation = trpc.packageBundles.create.useMutation({
    onSuccess: () => {
      toast.success("Bundle created successfully");
      setCreateDialogOpen(false);
      utils.packageBundles.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to create bundle: ${error.message}`);
    },
  });
  
  const updateMutation = trpc.packageBundles.update.useMutation({
    onSuccess: () => {
      toast.success("Bundle updated successfully");
      setEditDialogOpen(false);
      utils.packageBundles.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to update bundle: ${error.message}`);
    },
  });
  
  const deleteMutation = trpc.packageBundles.delete.useMutation({
    onSuccess: () => {
      toast.success("Bundle deleted successfully");
      utils.packageBundles.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to delete bundle: ${error.message}`);
    },
  });

  const handleCreateBundle = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    createMutation.mutate({
      bundleId: formData.get("bundleId") as string,
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      shortDescription: formData.get("shortDescription") as string || undefined,
      category: formData.get("category") as string,
      pricingType: formData.get("pricingType") as "fixed" | "percentage",
      bundlePrice: formData.get("bundlePrice") ? parseFloat(formData.get("bundlePrice") as string) : undefined,
      discountPercent: formData.get("discountPercent") ? parseInt(formData.get("discountPercent") as string) : undefined,
      featured: formData.get("featured") === "on",
      active: formData.get("active") === "on",
    });
  };

  const handleUpdateBundle = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    updateMutation.mutate({
      id: selectedBundle.id,
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      shortDescription: formData.get("shortDescription") as string || undefined,
      category: formData.get("category") as string,
      pricingType: formData.get("pricingType") as "fixed" | "percentage",
      bundlePrice: formData.get("bundlePrice") ? parseFloat(formData.get("bundlePrice") as string) : undefined,
      discountPercent: formData.get("discountPercent") ? parseInt(formData.get("discountPercent") as string) : undefined,
      featured: formData.get("featured") === "on",
      active: formData.get("active") === "on",
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this bundle?")) {
      deleteMutation.mutate({ id });
    }
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading bundles...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Package Bundle Management</h1>
            <p className="text-muted-foreground mt-2">
              Create and manage complete product packages with custom pricing
            </p>
          </div>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Bundle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Bundle</DialogTitle>
              <DialogDescription>
                Create a complete product package with custom name, description, and pricing
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateBundle}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="bundleId">Bundle ID (URL-friendly)</Label>
                  <Input
                    id="bundleId"
                    name="bundleId"
                    placeholder="complete-coaching-kit"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="name">Bundle Name</Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="Complete Coaching Kit"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="shortDescription">Short Description</Label>
                  <Input
                    id="shortDescription"
                    name="shortDescription"
                    placeholder="Everything you need to get started"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Full Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    placeholder="Detailed description of the bundle..."
                    rows={4}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    name="category"
                    placeholder="complete-kits"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="pricingType">Pricing Type</Label>
                  <Select name="pricingType" defaultValue="fixed" required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed Price</SelectItem>
                      <SelectItem value="percentage">Percentage Discount</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bundlePrice">Bundle Price ($)</Label>
                    <Input
                      id="bundlePrice"
                      name="bundlePrice"
                      type="number"
                      step="0.01"
                      placeholder="999.99"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="discountPercent">Discount (%)</Label>
                    <Input
                      id="discountPercent"
                      name="discountPercent"
                      type="number"
                      placeholder="15"
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch id="featured" name="featured" />
                    <Label htmlFor="featured">Featured</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch id="active" name="active" defaultChecked />
                    <Label htmlFor="active">Active</Label>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Bundle"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {bundles && bundles.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                No bundles created yet. Click "Create Bundle" to get started.
              </p>
            </CardContent>
          </Card>
        )}

        {bundles?.map((bundle) => (
          <Card key={bundle.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle>{bundle.name}</CardTitle>
                    {bundle.featured && (
                      <Badge variant="secondary">Featured</Badge>
                    )}
                    {bundle.active ? (
                      <Badge variant="default" className="gap-1">
                        <Eye className="w-3 h-3" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <EyeOff className="w-3 h-3" />
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    ID: {bundle.bundleId} • Category: {bundle.category}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setSelectedBundle(bundle);
                      setEditDialogOpen(true);
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(bundle.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Description:</p>
                  <p className="text-sm">{bundle.description}</p>
                </div>
                
                <div className="flex gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Pricing Type:</p>
                    <p className="font-medium capitalize">{bundle.pricingType}</p>
                  </div>
                  
                  {bundle.bundlePrice && (
                    <div>
                      <p className="text-sm text-muted-foreground">Bundle Price:</p>
                      <p className="font-medium">${bundle.bundlePrice}</p>
                    </div>
                  )}
                  
                  {bundle.discountPercent && (
                    <div>
                      <p className="text-sm text-muted-foreground">Discount:</p>
                      <p className="font-medium">{bundle.discountPercent}%</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Bundle</DialogTitle>
            <DialogDescription>
              Update bundle information and pricing
            </DialogDescription>
          </DialogHeader>
          {selectedBundle && (
            <form onSubmit={handleUpdateBundle}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Bundle Name</Label>
                  <Input
                    id="edit-name"
                    name="name"
                    defaultValue={selectedBundle.name}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-shortDescription">Short Description</Label>
                  <Input
                    id="edit-shortDescription"
                    name="shortDescription"
                    defaultValue={selectedBundle.shortDescription || ""}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-description">Full Description</Label>
                  <Textarea
                    id="edit-description"
                    name="description"
                    defaultValue={selectedBundle.description}
                    rows={4}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category</Label>
                  <Input
                    id="edit-category"
                    name="category"
                    defaultValue={selectedBundle.category}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-pricingType">Pricing Type</Label>
                  <Select name="pricingType" defaultValue={selectedBundle.pricingType} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed Price</SelectItem>
                      <SelectItem value="percentage">Percentage Discount</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-bundlePrice">Bundle Price ($)</Label>
                    <Input
                      id="edit-bundlePrice"
                      name="bundlePrice"
                      type="number"
                      step="0.01"
                      defaultValue={selectedBundle.bundlePrice || ""}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-discountPercent">Discount (%)</Label>
                    <Input
                      id="edit-discountPercent"
                      name="discountPercent"
                      type="number"
                      defaultValue={selectedBundle.discountPercent || ""}
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-featured"
                      name="featured"
                      defaultChecked={selectedBundle.featured}
                    />
                    <Label htmlFor="edit-featured">Featured</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-active"
                      name="active"
                      defaultChecked={selectedBundle.active}
                    />
                    <Label htmlFor="edit-active">Active</Label>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Updating..." : "Update Bundle"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
