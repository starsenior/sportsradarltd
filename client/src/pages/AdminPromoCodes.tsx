import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Trash2, Edit, Check, X, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function AdminPromoCodes() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: "",
    minOrderAmount: "",
    maxDiscount: "",
    usageLimit: "",
    validUntil: "",
  });

  const { data: promoCodes, refetch } = trpc.promoCodes.getAll.useQuery();
  const createMutation = trpc.promoCodes.create.useMutation({
    onSuccess: () => {
      toast.success("Promo code created successfully");
      refetch();
      resetForm();
    },
    onError: (error) => {
      toast.error(`Failed to create promo code: ${error.message}`);
    },
  });

  const deleteMutation = trpc.promoCodes.delete.useMutation({
    onSuccess: () => {
      toast.success("Promo code deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to delete promo code: ${error.message}`);
    },
  });

  const updateMutation = trpc.promoCodes.update.useMutation({
    onSuccess: () => {
      toast.success("Promo code updated successfully");
      refetch();
      setEditingId(null);
    },
    onError: (error) => {
      toast.error(`Failed to update promo code: ${error.message}`);
    },
  });

  const resetForm = () => {
    setFormData({
      code: "",
      description: "",
      discountType: "percentage",
      discountValue: "",
      minOrderAmount: "",
      maxDiscount: "",
      usageLimit: "",
      validUntil: "",
    });
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.code || !formData.discountValue) {
      toast.error("Code and discount value are required");
      return;
    }

    const data: any = {
      code: formData.code,
      description: formData.description || undefined,
      discountType: formData.discountType,
      discountValue: parseFloat(formData.discountValue),
      minOrderAmount: formData.minOrderAmount ? parseFloat(formData.minOrderAmount) : undefined,
      maxDiscount: formData.maxDiscount ? parseFloat(formData.maxDiscount) : undefined,
      usageLimit: formData.usageLimit ? parseInt(formData.usageLimit) : undefined,
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (promoCode: any) => {
    setEditingId(promoCode.id);
    setFormData({
      code: promoCode.code,
      description: promoCode.description || "",
      discountType: promoCode.discountType,
      discountValue: promoCode.discountValue.toString(),
      minOrderAmount: promoCode.minOrderAmount?.toString() || "",
      maxDiscount: promoCode.maxDiscount?.toString() || "",
      usageLimit: promoCode.usageLimit?.toString() || "",
      validUntil: promoCode.validUntil ? new Date(promoCode.validUntil).toISOString().split('T')[0] : "",
    });
    setShowForm(true);
  };

  const handleToggleActive = (id: number, currentActive: boolean) => {
    updateMutation.mutate({ id, active: !currentActive });
  };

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

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Promo Codes</h1>
          <p className="text-muted-foreground">Create and manage discount codes for your store</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
          {showForm ? "Cancel" : "New Promo Code"}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editingId ? "Edit Promo Code" : "Create New Promo Code"}</CardTitle>
            <CardDescription>
              {editingId ? "Update the promo code details below" : "Fill in the details to create a new promo code"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Promo Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="SAVE20"
                    required
                  />
                  <p className="text-xs text-muted-foreground">The code customers will enter at checkout</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="20% off all products"
                  />
                  <p className="text-xs text-muted-foreground">Internal description (not shown to customers)</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountType">Discount Type *</Label>
                  <Select
                    value={formData.discountType}
                    onValueChange={(value: "percentage" | "fixed") => setFormData({ ...formData, discountType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountValue">
                    {formData.discountType === "percentage" ? "Percentage" : "Dollar Amount"} *
                  </Label>
                  <Input
                    id="discountValue"
                    type="number"
                    step="0.01"
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                    placeholder={formData.discountType === "percentage" ? "20" : "50.00"}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    {formData.discountType === "percentage" ? "Enter 20 for 20% off" : "Enter dollar amount (e.g., 50 for $50 off)"}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minOrderAmount">Minimum Order Amount</Label>
                  <Input
                    id="minOrderAmount"
                    type="number"
                    step="0.01"
                    value={formData.minOrderAmount}
                    onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                    placeholder="100.00"
                  />
                  <p className="text-xs text-muted-foreground">Minimum order total to use this code (optional)</p>
                </div>

                {formData.discountType === "percentage" && (
                  <div className="space-y-2">
                    <Label htmlFor="maxDiscount">Maximum Discount</Label>
                    <Input
                      id="maxDiscount"
                      type="number"
                      step="0.01"
                      value={formData.maxDiscount}
                      onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                      placeholder="100.00"
                    />
                    <p className="text-xs text-muted-foreground">Cap the discount amount (optional)</p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="usageLimit">Usage Limit</Label>
                  <Input
                    id="usageLimit"
                    type="number"
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                    placeholder="100"
                  />
                  <p className="text-xs text-muted-foreground">Total number of times code can be used (optional)</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="validUntil">Expiration Date</Label>
                  <Input
                    id="validUntil"
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">Code expires at end of this date (optional)</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? "Update" : "Create"} Promo Code
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {promoCodes && promoCodes.length > 0 ? (
          promoCodes.map((code) => (
            <Card key={code.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold font-mono">{code.code}</h3>
                      <span className={`px-2 py-1 text-xs rounded ${code.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {code.active ? 'Active' : 'Inactive'}
                      </span>
                      {code.validUntil && new Date(code.validUntil) < new Date() && (
                        <span className="px-2 py-1 text-xs rounded bg-red-100 text-red-800">Expired</span>
                      )}
                    </div>
                    {code.description && <p className="text-sm text-muted-foreground">{code.description}</p>}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="font-medium">Discount</p>
                        <p className="text-muted-foreground">
                          {code.discountType === "percentage"
                            ? `${code.discountValue}%`
                            : `$${parseFloat(code.discountValue.toString()).toFixed(2)}`}
                        </p>
                      </div>
                      {code.minOrderAmount && (
                        <div>
                          <p className="font-medium">Min. Order</p>
                          <p className="text-muted-foreground">${parseFloat(code.minOrderAmount.toString()).toFixed(2)}</p>
                        </div>
                      )}
                      <div>
                        <p className="font-medium">Usage</p>
                        <p className="text-muted-foreground">
                          {code.usageCount || 0}
                          {code.usageLimit ? ` / ${code.usageLimit}` : ' / Unlimited'}
                        </p>
                      </div>
                      {code.validUntil && (
                        <div>
                          <p className="font-medium">Expires</p>
                          <p className="text-muted-foreground">{new Date(code.validUntil).toLocaleDateString()}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleActive(code.id, code.active)}
                    >
                      {code.active ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleEdit(code)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        if (confirm(`Delete promo code ${code.code}?`)) {
                          deleteMutation.mutate({ id: code.id });
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No promo codes yet. Create one to get started!</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
