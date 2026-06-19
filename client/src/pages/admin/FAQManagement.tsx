import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { HelpCircle, Plus, Pencil, Trash2, Eye, EyeOff, GripVertical, ArrowLeft, ArrowUp, ArrowDown, Settings2 } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function FAQManagement() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [categoryOrderDialogOpen, setCategoryOrderDialogOpen] = useState(false);
  const [selectedFAQ, setSelectedFAQ] = useState<any>(null);
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
  
  const utils = trpc.useUtils();
  const { data: faqs, isLoading } = trpc.faqs.getAll.useQuery();
  const { data: categoryOrders } = trpc.faqCategoryOrders.getAll.useQuery();
  
  const updateCategoryOrderMutation = trpc.faqCategoryOrders.update.useMutation({
    onSuccess: () => {
      toast.success("Category order saved");
      setCategoryOrderDialogOpen(false);
      utils.faqCategoryOrders.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to save order: ${error.message}`);
    },
  });
  
  const createMutation = trpc.faqs.create.useMutation({
    onSuccess: () => {
      toast.success("FAQ created successfully");
      setCreateDialogOpen(false);
      utils.faqs.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to create FAQ: ${error.message}`);
    },
  });
  
  const updateMutation = trpc.faqs.update.useMutation({
    onSuccess: () => {
      toast.success("FAQ updated successfully");
      setEditDialogOpen(false);
      utils.faqs.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to update FAQ: ${error.message}`);
    },
  });
  
  const deleteMutation = trpc.faqs.delete.useMutation({
    onSuccess: () => {
      toast.success("FAQ deleted successfully");
      utils.faqs.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to delete FAQ: ${error.message}`);
    },
  });

  const handleCreateFAQ = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    createMutation.mutate({
      category: formData.get("category") as string,
      question: formData.get("question") as string,
      answer: formData.get("answer") as string,
      displayOrder: parseInt(formData.get("displayOrder") as string) || 0,
      isPublished: formData.get("isPublished") === "on",
    });
  };

  const handleUpdateFAQ = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    updateMutation.mutate({
      id: selectedFAQ.id,
      category: formData.get("category") as string,
      question: formData.get("question") as string,
      answer: formData.get("answer") as string,
      displayOrder: parseInt(formData.get("displayOrder") as string),
      isPublished: formData.get("isPublished") === "on",
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this FAQ?")) {
      deleteMutation.mutate({ id });
    }
  };

  const togglePublished = (faq: any) => {
    updateMutation.mutate({
      id: faq.id,
      isPublished: !faq.isPublished,
    });
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center gap-2 mb-6">
          <HelpCircle className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">FAQ Management</h1>
        </div>
        <p>Loading FAQs...</p>
      </div>
    );
  }

  // Group FAQs by category
  const faqsByCategory = faqs?.reduce((acc: any, faq: any) => {
    if (!acc[faq.category]) {
      acc[faq.category] = [];
    }
    acc[faq.category].push(faq);
    return acc;
  }, {}) || {};

  // Sort categories by their order
  const sortedCategories = Object.keys(faqsByCategory).sort((a, b) => {
    const orderA = categoryOrders?.find((o: any) => o.category === a)?.displayOrder ?? 999;
    const orderB = categoryOrders?.find((o: any) => o.category === b)?.displayOrder ?? 999;
    return orderA - orderB;
  });

  const openCategoryOrderDialog = () => {
    setCategoryOrder(sortedCategories);
    setCategoryOrderDialogOpen(true);
  };

  const moveCategoryUp = (index: number) => {
    if (index === 0) return;
    const newOrder = [...categoryOrder];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setCategoryOrder(newOrder);
  };

  const moveCategoryDown = (index: number) => {
    if (index === categoryOrder.length - 1) return;
    const newOrder = [...categoryOrder];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setCategoryOrder(newOrder);
  };

  const saveCategoryOrder = () => {
    const orders = categoryOrder.map((cat, idx) => ({ category: cat, displayOrder: idx }));
    updateCategoryOrderMutation.mutate({ orders });
  };

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">FAQ Management</h1>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={openCategoryOrderDialog}>
            <Settings2 className="h-4 w-4 mr-2" />
            Category Order
          </Button>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add FAQ
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <form onSubmit={handleCreateFAQ}>
              <DialogHeader>
                <DialogTitle>Create New FAQ</DialogTitle>
                <DialogDescription>
                  Add a new frequently asked question to your website.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    name="category"
                    placeholder="e.g., General, Products, Shipping"
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="question">Question</Label>
                  <Textarea
                    id="question"
                    name="question"
                    placeholder="Enter the question..."
                    rows={2}
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="answer">Answer</Label>
                  <Textarea
                    id="answer"
                    name="answer"
                    placeholder="Enter the answer..."
                    rows={5}
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="displayOrder">Display Order</Label>
                  <Input
                    id="displayOrder"
                    name="displayOrder"
                    type="number"
                    defaultValue="0"
                    placeholder="0"
                  />
                  <p className="text-sm text-muted-foreground">
                    Lower numbers appear first
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch id="isPublished" name="isPublished" defaultChecked />
                  <Label htmlFor="isPublished">Published</Label>
                </div>
              </div>
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create FAQ"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-6">
        {Object.keys(faqsByCategory).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <HelpCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No FAQs yet. Create your first one!</p>
            </CardContent>
          </Card>
        ) : (
          sortedCategories.map((category) => (
            <Card key={category}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{category}</CardTitle>
                    <CardDescription>
                      {faqsByCategory[category].length} question{faqsByCategory[category].length !== 1 ? 's' : ''}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    Order: {categoryOrders?.find((o: any) => o.category === category)?.displayOrder ?? 'Not set'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {faqsByCategory[category].map((faq: any) => (

                    <div key={faq.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <GripVertical className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              Order: {faq.displayOrder}
                            </span>
                            <Badge variant={faq.isPublished ? "default" : "secondary"}>
                              {faq.isPublished ? "Published" : "Draft"}
                            </Badge>
                          </div>
                          <h4 className="font-semibold mb-2">{faq.question}</h4>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {faq.answer}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => togglePublished(faq)}
                            title={faq.isPublished ? "Unpublish" : "Publish"}
                          >
                            {faq.isPublished ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedFAQ(faq);
                              setEditDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(faq.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Category Order Dialog */}
      <Dialog open={categoryOrderDialogOpen} onOpenChange={setCategoryOrderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Arrange Category Order</DialogTitle>
            <DialogDescription>
              Drag categories to change their display order on the FAQ page.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            {categoryOrder.map((category, index) => (
              <div key={category} className="flex items-center gap-2 p-3 border rounded-lg">
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => moveCategoryUp(index)}
                    disabled={index === 0}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => moveCategoryDown(index)}
                    disabled={index === categoryOrder.length - 1}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>
                <span className="flex-1 font-medium">{category}</span>
                <Badge variant="secondary">{index + 1}</Badge>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryOrderDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveCategoryOrder} disabled={updateCategoryOrderMutation.isPending}>
              {updateCategoryOrderMutation.isPending ? "Saving..." : "Save Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <form onSubmit={handleUpdateFAQ}>
            <DialogHeader>
              <DialogTitle>Edit FAQ</DialogTitle>
              <DialogDescription>
                Update the FAQ details.
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Input
                  id="edit-category"
                  name="category"
                  defaultValue={selectedFAQ?.category}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="edit-question">Question</Label>
                <Textarea
                  id="edit-question"
                  name="question"
                  defaultValue={selectedFAQ?.question}
                  rows={2}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="edit-answer">Answer</Label>
                <Textarea
                  id="edit-answer"
                  name="answer"
                  defaultValue={selectedFAQ?.answer}
                  rows={5}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="edit-displayOrder">Display Order</Label>
                <Input
                  id="edit-displayOrder"
                  name="displayOrder"
                  type="number"
                  defaultValue={selectedFAQ?.displayOrder}
                />
              </div>
              
              <div className="flex items-center gap-2">
                <Switch
                  id="edit-isPublished"
                  name="isPublished"
                  defaultChecked={selectedFAQ?.isPublished}
                />
                <Label htmlFor="edit-isPublished">Published</Label>
              </div>
            </div>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
