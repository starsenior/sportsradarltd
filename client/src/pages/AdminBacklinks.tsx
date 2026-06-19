import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, Plus, Trash2, Edit, Link2, CheckCircle, ExternalLink, ArrowUp, ArrowDown } from "lucide-react";
import { Link } from "wouter";

const BACKLINK_CATEGORIES = [
  { id: "partner", name: "Partner" },
  { id: "supplier", name: "Supplier" },
  { id: "industry", name: "Industry Association" },
  { id: "directory", name: "Directory" },
  { id: "sponsor", name: "Sponsor" },
  { id: "other", name: "Other" },
];

export default function AdminBacklinks() {
  const { user, isLoading: authLoading } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBacklink, setEditingBacklink] = useState<any>(null);
  const [url, setUrl] = useState("");
  const [anchorText, setAnchorText] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState(true);

  const { data: backlinks, isLoading, refetch } = trpc.seoBacklinks.getAll.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const createMutation = trpc.seoBacklinks.create.useMutation({
    onSuccess: () => {
      toast.success("Backlink added successfully");
      refetch();
      resetForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const updateMutation = trpc.seoBacklinks.update.useMutation({
    onSuccess: () => {
      toast.success("Backlink updated successfully");
      refetch();
      resetForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const deleteMutation = trpc.seoBacklinks.delete.useMutation({
    onSuccess: () => {
      toast.success("Backlink deleted");
      refetch();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const resetForm = () => {
    setEditingBacklink(null);
    setUrl("");
    setAnchorText("");
    setDescription("");
    setCategory("");
    setIsActive(true);
  };

  const handleEdit = (backlink: any) => {
    setEditingBacklink(backlink);
    setUrl(backlink.url);
    setAnchorText(backlink.anchorText);
    setDescription(backlink.description || "");
    setCategory(backlink.category || "");
    setIsActive(backlink.isActive);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!url || !anchorText) {
      toast.error("URL and Anchor Text are required");
      return;
    }

    try {
      new URL(url);
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }

    if (editingBacklink) {
      updateMutation.mutate({
        id: editingBacklink.id,
        url,
        anchorText,
        description: description || undefined,
        category: category || undefined,
        isActive,
      });
    } else {
      createMutation.mutate({
        url,
        anchorText,
        description: description || undefined,
        category: category || undefined,
        isActive,
        displayOrder: backlinks?.length || 0,
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this backlink?")) {
      deleteMutation.mutate({ id });
    }
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0 || !backlinks) return;
    const current = backlinks[index];
    const previous = backlinks[index - 1];
    
    await updateMutation.mutateAsync({ id: current.id, displayOrder: index - 1 });
    await updateMutation.mutateAsync({ id: previous.id, displayOrder: index });
    refetch();
  };

  const handleMoveDown = async (index: number) => {
    if (!backlinks || index === backlinks.length - 1) return;
    const current = backlinks[index];
    const next = backlinks[index + 1];
    
    await updateMutation.mutateAsync({ id: current.id, displayOrder: index + 1 });
    await updateMutation.mutateAsync({ id: next.id, displayOrder: index });
    refetch();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Access denied. Admin privileges required.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 container py-8">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="mb-4">
            <Link href="/admin">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Admin
            </Link>
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">SEO Backlinks</h1>
              <p className="text-muted-foreground mt-1">
                Manage hidden backlinks for SEO purposes (visible to search engines, hidden from customers)
              </p>
            </div>
            <Button onClick={() => { resetForm(); setDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Backlink
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5" />
              Managed Backlinks
            </CardTitle>
            <CardDescription>
              These links are hidden from regular visitors but visible to search engine crawlers for SEO benefits
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : backlinks && backlinks.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">Order</TableHead>
                    <TableHead>Anchor Text</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {backlinks.map((backlink: any, index: number) => (
                    <TableRow key={backlink.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleMoveUp(index)}
                            disabled={index === 0}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleMoveDown(index)}
                            disabled={index === backlinks.length - 1}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{backlink.anchorText}</TableCell>
                      <TableCell className="max-w-[250px]">
                        <a
                          href={backlink.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1 truncate"
                        >
                          {backlink.url}
                          <ExternalLink className="h-3 w-3 flex-shrink-0" />
                        </a>
                      </TableCell>
                      <TableCell className="capitalize">{backlink.category || "-"}</TableCell>
                      <TableCell>
                        {backlink.isActive ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            Active
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Inactive</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(backlink)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(backlink.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Link2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No backlinks added yet</p>
                <p className="text-sm mt-1">Click "Add Backlink" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>About SEO Backlinks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Backlinks are links from your website to other websites. They can help with SEO when used properly.
              These backlinks are placed in a hidden section of your website that is:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              <li><strong>Visible to search engines</strong> - Crawlers can follow these links</li>
              <li><strong>Hidden from customers</strong> - Regular visitors won't see these links</li>
              <li><strong>SEO-friendly</strong> - Uses proper HTML structure with rel attributes</li>
            </ul>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
              <p className="text-sm text-amber-800">
                <strong>Best Practices:</strong> Only add backlinks to relevant, high-quality websites.
                Avoid excessive backlinks as this can be seen as spam by search engines.
                Focus on partnerships, industry associations, and legitimate business relationships.
              </p>
            </div>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingBacklink ? "Edit Backlink" : "Add Backlink"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>URL *</Label>
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>

              <div className="space-y-2">
                <Label>Anchor Text *</Label>
                <Input
                  value={anchorText}
                  onChange={(e) => setAnchorText(e.target.value)}
                  placeholder="e.g., Partner Company Name"
                />
                <p className="text-xs text-muted-foreground">
                  The visible text of the link (for SEO purposes)
                </p>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {BACKLINK_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Description (Internal Note)</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes about this backlink relationship..."
                  rows={2}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) 
                  ? "Saving..." 
                  : editingBacklink ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
}
