import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Phone, Loader2, CheckCircle, Send } from "lucide-react";
import { COMPANY_INFO } from "@shared/constants";
import { generateId } from "@/lib/utils";

interface RentalItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  durationType: "days" | "weeks";
  durationAmount: number;
}

interface RentalInquiryFormProps {
  preselectedProductId?: string;
  preselectedProductName?: string;
  triggerClassName?: string;
  triggerText?: string;
}

export default function RentalInquiryForm({
  preselectedProductId,
  preselectedProductName,
  triggerClassName,
  triggerText = "Contact Our Team",
}: RentalInquiryFormProps) {
  const [open, setOpen] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  
  // Form state
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [neededByDate, setNeededByDate] = useState("");
  const [rentalItems, setRentalItems] = useState<RentalItem[]>(() => {
    if (preselectedProductId && preselectedProductName) {
      return [{
        id: generateId(),
        productId: preselectedProductId,
        productName: preselectedProductName,
        quantity: 1,
        durationType: "days",
        durationAmount: 1,
      }];
    }
    return [{
      id: generateId(),
      productId: "",
      productName: "",
      quantity: 1,
      durationType: "days",
      durationAmount: 1,
    }];
  });

  // Fetch rental products for dropdown
  const { data: rentalProducts } = trpc.rental.getProducts.useQuery();
  const activeProducts = (rentalProducts || []).filter((rp: any) => rp.isActive && rp.product);

  // Submit mutation
  const submitMutation = trpc.rentalRequests.create.useMutation({
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  const addRentalItem = () => {
    setRentalItems([
      ...rentalItems,
      {
        id: generateId(),
        productId: "",
        productName: "",
        quantity: 1,
        durationType: "days",
        durationAmount: 1,
      },
    ]);
  };

  const removeRentalItem = (id: string) => {
    if (rentalItems.length > 1) {
      setRentalItems(rentalItems.filter((item) => item.id !== id));
    }
  };

  const updateRentalItem = (id: string, updates: Partial<RentalItem>) => {
    setRentalItems(
      rentalItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  };

  const handleProductSelect = (itemId: string, productId: string) => {
    const product = activeProducts.find((p: any) => p.product?.productId === productId);
    updateRentalItem(itemId, {
      productId,
      productName: product?.product?.name || "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Build product details JSON
    const productDetails = rentalItems
      .filter((item) => item.productId)
      .map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        duration: `${item.durationAmount} ${item.durationType}`,
      }));

    // Build duration string for the form
    const durationSummary = rentalItems
      .filter((item) => item.productId)
      .map((item) => `${item.productName}: ${item.quantity}x for ${item.durationAmount} ${item.durationType}`)
      .join("; ");

    await submitMutation.mutateAsync({
      customerName: name,
      customerEmail: email,
      customerPhone: phone || undefined,
      companyName: companyName || undefined,
      productIds: JSON.stringify(productDetails),
      duration: durationSummary,
      startDate: neededByDate || undefined,
      message: message || undefined,
    });
  };

  const resetForm = () => {
    setName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setMessage("");
    setNeededByDate("");
    setRentalItems([{
      id: generateId(),
      productId: preselectedProductId || "",
      productName: preselectedProductName || "",
      quantity: 1,
      durationType: "days",
      durationAmount: 1,
    }]);
    setSubmitted(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset form when closing
      setTimeout(resetForm, 300);
    }
  };

  // Generate quantity options (1-10)
  const quantityOptions = Array.from({ length: 10 }, (_, i) => i + 1);
  
  // Generate duration options
  const dayOptions = Array.from({ length: 14 }, (_, i) => i + 1);
  const weekOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="flex flex-wrap gap-3 items-center justify-center">
      {/* Phone Number Reveal Button */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => setShowPhone(!showPhone)}
        className="bg-white/10 border-white/30 hover:bg-white/20 text-white"
      >
        <Phone className="mr-2 h-4 w-4" />
        {showPhone ? COMPANY_INFO.phone : "Click to Show Phone"}
      </Button>

      {/* Rental Inquiry Dialog */}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button size="lg" variant="secondary" className={triggerClassName}>
            <Send className="mr-2 h-4 w-4" />
            {triggerText}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Rental Inquiry</DialogTitle>
            <DialogDescription>
              Fill out this form to inquire about renting our equipment. We'll get back to you within 1 business day.
            </DialogDescription>
          </DialogHeader>

          {submitted ? (
            <div className="py-8 text-center">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Thank You!</h3>
              <p className="text-muted-foreground mb-4">
                Your rental inquiry has been submitted. Our team will contact you within 1 business day.
              </p>
              <Button onClick={() => handleOpenChange(false)}>Close</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-2">Contact Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Your company (optional)"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 123-4567"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Rental Items */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="font-semibold text-lg">Equipment Needed</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRentalItem}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Product
                  </Button>
                </div>

                {rentalItems.map((item, index) => (
                  <Card key={item.id} className="relative">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium">
                          Product {index + 1}
                        </CardTitle>
                        {rentalItems.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRentalItem(item.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Product Selection */}
                      <div className="space-y-2">
                        <Label>Select Product *</Label>
                        <Select
                          value={item.productId}
                          onValueChange={(value) => handleProductSelect(item.id, value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a product..." />
                          </SelectTrigger>
                          <SelectContent>
                            {activeProducts.map((rp: any) => (
                              <SelectItem
                                key={rp.product?.productId}
                                value={rp.product?.productId || ""}
                              >
                                {rp.product?.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {/* Quantity */}
                        <div className="space-y-2">
                          <Label>Quantity</Label>
                          <Select
                            value={item.quantity.toString()}
                            onValueChange={(value) =>
                              updateRentalItem(item.id, { quantity: parseInt(value) })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {quantityOptions.map((qty) => (
                                <SelectItem key={qty} value={qty.toString()}>
                                  {qty}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Duration Type */}
                        <div className="space-y-2">
                          <Label>Duration Type</Label>
                          <Select
                            value={item.durationType}
                            onValueChange={(value: "days" | "weeks") =>
                              updateRentalItem(item.id, { 
                                durationType: value,
                                durationAmount: 1 // Reset amount when type changes
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="days">Days</SelectItem>
                              <SelectItem value="weeks">Weeks</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Duration Amount */}
                        <div className="space-y-2">
                          <Label>How Many</Label>
                          <Select
                            value={item.durationAmount.toString()}
                            onValueChange={(value) =>
                              updateRentalItem(item.id, { durationAmount: parseInt(value) })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(item.durationType === "days" ? dayOptions : weekOptions).map((num) => (
                                <SelectItem key={num} value={num.toString()}>
                                  {num} {item.durationType === "days" ? (num === 1 ? "day" : "days") : (num === 1 ? "week" : "weeks")}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Date Needed */}
              <div className="space-y-2">
                <Label htmlFor="neededByDate">When do you need the equipment? *</Label>
                <Input
                  id="neededByDate"
                  type="date"
                  value={neededByDate}
                  onChange={(e) => setNeededByDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label htmlFor="message">Additional Information</Label>
                <Textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your event, project, or any special requirements..."
                  rows={4}
                />
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full"
                disabled={submitMutation.isPending || !rentalItems.some((item) => item.productId)}
              >
                {submitMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Rental Inquiry
                  </>
                )}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
