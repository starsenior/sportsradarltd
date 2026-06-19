import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import DashboardLayout from "@/components/DashboardLayout";
import { Link } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, Plus, Edit, Trash2, Wrench, Package, Truck, HelpCircle } from "lucide-react";

const categoryConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  labor: { label: "Labor", icon: <Wrench className="w-4 h-4" />, color: "bg-blue-100 text-blue-800" },
  parts: { label: "Parts", icon: <Package className="w-4 h-4" />, color: "bg-green-100 text-green-800" },
  shipping: { label: "Shipping", icon: <Truck className="w-4 h-4" />, color: "bg-purple-100 text-purple-800" },
  other: { label: "Other", icon: <HelpCircle className="w-4 h-4" />, color: "bg-gray-100 text-gray-800" },
};

export default function AdminRepairItems() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    itemNumber: "",
    description: "",
    category: "labor" as "labor" | "parts" | "shipping" | "other",
    defaultPrice: "",
    isActive: true,
  });
  
  const utils = trpc.useUtils();
  
  const { data: repairItems, isLoading } = trpc.rma.getAllMasterRepairItems.useQuery();
  
  const createMutation = trpc.rma.createMasterRepairItem.useMutation({
    onSuccess: () => {
      utils.rma.getAllMasterRepairItems.invalidate();
      setShowAddDialog(false);
      resetForm();
      toast.success("Repair item created");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateMutation = trpc.rma.updateMasterRepairItem.useMutation({
    onSuccess: () => {
      utils.rma.getAllMasterRepairItems.invalidate();
      setEditingItem(null);
      resetForm();
      toast.success("Repair item updated");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = trpc.rma.deleteMasterRepairItem.useMutation({
    onSuccess: () => {
      utils.rma.getAllMasterRepairItems.invalidate();
      toast.success("Repair item deleted");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      itemNumber: "",
      description: "",
      category: "labor",
      defaultPrice: "",
      isActive: true,
    });
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({
      itemNumber: item.itemNumber,
      description: item.description,
      category: item.category,
      defaultPrice: item.defaultPrice?.toString() || "",
      isActive: item.isActive,
    });
  };

  const handleSubmit = () => {
    if (editingItem) {
      updateMutation.mutate({
        id: editingItem.id,
        ...formData,
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this repair item?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <DashboardLayout 
      title="Master Repair Items" 
      description="Manage standard repair charges and parts"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" asChild>
            <Link href="/admin/rma">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to RMA List
            </Link>
          </Button>
          <Dialog open={showAddDialog || !!editingItem} onOpenChange={(open) => {
            if (!open) {
              setShowAddDialog(false);
              setEditingItem(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Repair Item
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingItem ? "Edit Repair Item" : "Add Repair Item"}</DialogTitle>
                <DialogDescription>
                  {editingItem ? "Update the repair item details" : "Create a new standard repair item"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Item Number *</Label>
                    <Input
                      value={formData.itemNumber}
                      onChange={(e) => setFormData({ ...formData, itemNumber: e.target.value })}
                      placeholder="e.g., LABOR-001"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select 
                      value={formData.category} 
                      onValueChange={(v) => setFormData({ ...formData, category: v as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="labor">Labor</SelectItem>
                        <SelectItem value="parts">Parts</SelectItem>
                        <SelectItem value="shipping">Shipping</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="e.g., Standard repair labor (1 hour)"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Default Price ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.defaultPrice}
                    onChange={(e) => setFormData({ ...formData, defaultPrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Active</Label>
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setShowAddDialog(false);
                  setEditingItem(null);
                  resetForm();
                }}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSubmit}
                  disabled={!formData.itemNumber || !formData.description || !formData.defaultPrice}
                >
                  {editingItem ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{repairItems?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Total Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">
                {repairItems?.filter(i => i.category === 'labor').length || 0}
              </div>
              <div className="text-sm text-muted-foreground">Labor Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">
                {repairItems?.filter(i => i.category === 'parts').length || 0}
              </div>
              <div className="text-sm text-muted-foreground">Parts</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-600">
                {repairItems?.filter(i => i.category === 'shipping').length || 0}
              </div>
              <div className="text-sm text-muted-foreground">Shipping</div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Number</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Default Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : repairItems?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No repair items yet. Click "Add Repair Item" to create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  repairItems?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.itemNumber}</TableCell>
                      <TableCell>
                        <Badge className={categoryConfig[item.category]?.color || "bg-gray-100"}>
                          <span className="flex items-center gap-1">
                            {categoryConfig[item.category]?.icon}
                            {categoryConfig[item.category]?.label || item.category}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell className="text-right font-medium">
                        ${parseFloat(item.defaultPrice || "0").toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={item.isActive ? "default" : "secondary"}>
                          {item.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleEdit(item)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
