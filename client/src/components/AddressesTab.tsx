import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, MapPin, Pencil, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

export default function AddressesTab() {
  const [showAddressDialog, setShowAddressDialog] = useState(false);
  const [editingAddress, setEditingAddress] = useState<any>(null);
  
  // Form state
  const [type, setType] = useState<"billing" | "shipping" | "both">("both");
  const [isDefaultBilling, setIsDefaultBilling] = useState(false);
  const [isDefaultShipping, setIsDefaultShipping] = useState(false);
  const [label, setLabel] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [company, setCompany] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");

  // Fetch addresses
  const { data: addresses, isLoading, refetch } = trpc.addresses.list.useQuery();

  // Create address mutation
  const createAddressMutation = trpc.addresses.create.useMutation({
    onSuccess: () => {
      toast.success("Address added successfully");
      setShowAddressDialog(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add address");
    },
  });

  // Update address mutation
  const updateAddressMutation = trpc.addresses.update.useMutation({
    onSuccess: () => {
      toast.success("Address updated successfully");
      setShowAddressDialog(false);
      setEditingAddress(null);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update address");
    },
  });

  // Delete address mutation
  const deleteAddressMutation = trpc.addresses.delete.useMutation({
    onSuccess: () => {
      toast.success("Address deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete address");
    },
  });

  const resetForm = () => {
    setType("both");
    setIsDefaultBilling(false);
    setIsDefaultShipping(false);
    setLabel("");
    setFirstName("");
    setLastName("");
    setCompany("");
    setAddressLine1("");
    setAddressLine2("");
    setCity("");
    setState("");
    setZipCode("");
    setCountry("US");
    setPhone("");
  };

  const handleAddNew = () => {
    resetForm();
    setEditingAddress(null);
    setShowAddressDialog(true);
  };

  const handleEdit = (address: any) => {
    setEditingAddress(address);
    setType(address.type);
    setIsDefaultBilling(address.isDefaultBilling);
    setIsDefaultShipping(address.isDefaultShipping);
    setLabel(address.label || "");
    setFirstName(address.firstName);
    setLastName(address.lastName);
    setCompany(address.company || "");
    setAddressLine1(address.addressLine1);
    setAddressLine2(address.addressLine2 || "");
    setCity(address.city);
    setState(address.state);
    setZipCode(address.zipCode);
    setCountry(address.country);
    setPhone(address.phone || "");
    setShowAddressDialog(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this address?")) {
      deleteAddressMutation.mutate({ id });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      type,
      isDefaultBilling,
      isDefaultShipping,
      label: label || undefined,
      firstName,
      lastName,
      company: company || undefined,
      addressLine1,
      addressLine2: addressLine2 || undefined,
      city,
      state,
      zipCode,
      country,
      phone: phone || undefined,
    };

    if (editingAddress) {
      updateAddressMutation.mutate({ id: editingAddress.id, ...data });
    } else {
      createAddressMutation.mutate(data);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Saved Addresses</CardTitle>
              <CardDescription>
                Manage your billing and shipping addresses
              </CardDescription>
            </div>
            <Button onClick={handleAddNew}>
              <Plus className="h-4 w-4 mr-2" />
              Add Address
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : !addresses || addresses.length === 0 ? (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No saved addresses yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Add an address to speed up checkout
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {addresses.map((address: any) => (
                <Card key={address.id} className="relative">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          {address.label && (
                            <p className="font-semibold text-sm">{address.label}</p>
                          )}
                          <p className="text-sm">
                            {address.firstName} {address.lastName}
                          </p>
                          {address.company && (
                            <p className="text-sm text-muted-foreground">{address.company}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(address)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(address.id)}
                            disabled={deleteAddressMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p>{address.addressLine1}</p>
                        {address.addressLine2 && <p>{address.addressLine2}</p>}
                        <p>
                          {address.city}, {address.state} {address.zipCode}
                        </p>
                        {address.phone && <p>{address.phone}</p>}
                      </div>
                      <div className="flex gap-2 mt-3 flex-wrap">
                        {(address.type === "billing" || address.type === "both") && (
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {address.isDefaultBilling ? "Default Billing" : "Billing"}
                          </span>
                        )}
                        {(address.type === "shipping" || address.type === "both") && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            {address.isDefaultShipping ? "Default Shipping" : "Shipping"}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Address Dialog */}
      <Dialog open={showAddressDialog} onOpenChange={setShowAddressDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? "Edit Address" : "Add New Address"}
            </DialogTitle>
            <DialogDescription>
              {editingAddress
                ? "Update your address information"
                : "Add a new billing or shipping address"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="label">Label (optional)</Label>
              <Input
                id="label"
                autoComplete="off"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Home, Office, Warehouse"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">Company (optional)</Label>
              <Input
                id="company"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="addressLine1">Address Line 1 *</Label>
              <Input
                id="addressLine1"
                autoComplete="address-line1"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="addressLine2">Address Line 2 (optional)</Label>
              <Input
                id="addressLine2"
                autoComplete="address-line2"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  autoComplete="address-level1"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="zipCode">ZIP Code *</Label>
                <Input
                  id="zipCode"
                  autoComplete="postal-code"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Address Type</Label>
              <Select value={type} onValueChange={(value: any) => setType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="billing">Billing Only</SelectItem>
                  <SelectItem value="shipping">Shipping Only</SelectItem>
                  <SelectItem value="both">Both Billing & Shipping</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <label className="text-sm font-medium">Set as Default Billing</label>
                  <p className="text-sm text-muted-foreground">
                    Use this address for billing by default
                  </p>
                </div>
                <Switch
                  checked={isDefaultBilling}
                  onCheckedChange={setIsDefaultBilling}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <label className="text-sm font-medium">Set as Default Shipping</label>
                  <p className="text-sm text-muted-foreground">
                    Use this address for shipping by default
                  </p>
                </div>
                <Switch
                  checked={isDefaultShipping}
                  onCheckedChange={setIsDefaultShipping}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAddressDialog(false);
                  setEditingAddress(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createAddressMutation.isPending || updateAddressMutation.isPending
                }
              >
                {createAddressMutation.isPending || updateAddressMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingAddress ? (
                  "Update Address"
                ) : (
                  "Add Address"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
