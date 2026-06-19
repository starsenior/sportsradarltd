import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, Plus, Trash2, Edit, Search, Globe, CheckCircle } from "lucide-react";
import { Link } from "wouter";

// Common search engines with their meta tag names
const SEARCH_ENGINES = [
  { id: "google", name: "Google", metaTagName: "google-site-verification" },
  { id: "bing", name: "Bing / Yahoo", metaTagName: "msvalidate.01" },
  { id: "yandex", name: "Yandex", metaTagName: "yandex-verification" },
  { id: "pinterest", name: "Pinterest", metaTagName: "p:domain_verify" },
  { id: "baidu", name: "Baidu", metaTagName: "baidu-site-verification" },
  { id: "norton", name: "Norton Safe Web", metaTagName: "norton-safeweb-site-verification" },
  { id: "custom", name: "Custom", metaTagName: "" },
];

export default function AdminSeoVerification() {
  const { user, isLoading: authLoading } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<any>(null);
  const [selectedEngine, setSelectedEngine] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [metaTagName, setMetaTagName] = useState("");
  const [isActive, setIsActive] = useState(true);

  const { data: verificationCodes, isLoading, refetch } = trpc.seoVerification.getAll.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const upsertMutation = trpc.seoVerification.upsert.useMutation({
    onSuccess: () => {
      toast.success(editingCode ? "Verification code updated" : "Verification code added");
      refetch();
      resetForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const deleteMutation = trpc.seoVerification.delete.useMutation({
    onSuccess: () => {
      toast.success("Verification code deleted");
      refetch();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const resetForm = () => {
    setEditingCode(null);
    setSelectedEngine("");
    setVerificationCode("");
    setMetaTagName("");
    setIsActive(true);
  };

  const handleEngineChange = (engineId: string) => {
    setSelectedEngine(engineId);
    const engine = SEARCH_ENGINES.find((e) => e.id === engineId);
    if (engine && engine.id !== "custom") {
      setMetaTagName(engine.metaTagName);
    }
  };

  const handleEdit = (code: any) => {
    setEditingCode(code);
    setSelectedEngine(code.searchEngine);
    setVerificationCode(code.verificationCode);
    setMetaTagName(code.metaTagName);
    setIsActive(code.isActive);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!selectedEngine || !verificationCode || !metaTagName) {
      toast.error("Please fill in all required fields");
      return;
    }

    upsertMutation.mutate({
      searchEngine: selectedEngine,
      verificationCode,
      metaTagName,
      isActive,
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this verification code?")) {
      deleteMutation.mutate({ id });
    }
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
              <h1 className="text-3xl font-bold">SEO Verification Codes</h1>
              <p className="text-muted-foreground mt-1">
                Manage search engine verification codes for Bing, Yahoo, DuckDuckGo, and other search engines
              </p>
            </div>
            <Button onClick={() => { resetForm(); setDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Verification Code
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Active Verification Codes
            </CardTitle>
            <CardDescription>
              These meta tags will be automatically injected into the website's HTML head section
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : verificationCodes && verificationCodes.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Search Engine</TableHead>
                    <TableHead>Meta Tag Name</TableHead>
                    <TableHead>Verification Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {verificationCodes.map((code: any) => (
                    <TableRow key={code.id}>
                      <TableCell className="font-medium capitalize">{code.searchEngine}</TableCell>
                      <TableCell className="font-mono text-sm">{code.metaTagName}</TableCell>
                      <TableCell className="font-mono text-sm max-w-[200px] truncate">
                        {code.verificationCode}
                      </TableCell>
                      <TableCell>
                        {code.isActive ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            Active
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Inactive</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(code)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(code.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No verification codes added yet</p>
                <p className="text-sm mt-1">Click "Add Verification Code" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Instructions Card */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>How to Get Verification Codes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Bing / Yahoo / DuckDuckGo</h3>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                  <li>Go to <a href="https://www.bing.com/webmasters" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Bing Webmaster Tools</a></li>
                  <li>Add your site and select "HTML Meta Tag" verification</li>
                  <li>Copy the content value from the meta tag</li>
                  <li>Paste it here and click Submit</li>
                </ol>
                <p className="text-xs mt-2 text-muted-foreground">Note: Bing powers Yahoo and DuckDuckGo search results</p>
              </div>
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Google Search Console</h3>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                  <li>Go to <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Search Console</a></li>
                  <li>Add property and select "HTML tag" verification</li>
                  <li>Copy the content value from the meta tag</li>
                  <li>Paste it here and click Submit</li>
                </ol>
              </div>
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Yandex Webmaster</h3>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                  <li>Go to <a href="https://webmaster.yandex.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Yandex Webmaster</a></li>
                  <li>Add site and select "Meta tag" verification</li>
                  <li>Copy the content value from the meta tag</li>
                  <li>Paste it here and click Submit</li>
                </ol>
              </div>
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Pinterest</h3>
                <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                  <li>Go to Pinterest Business settings</li>
                  <li>Click "Claim" and select your website</li>
                  <li>Choose "Add HTML tag" option</li>
                  <li>Copy the content value and paste here</li>
                </ol>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCode ? "Edit Verification Code" : "Add Verification Code"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Search Engine</Label>
                <Select value={selectedEngine} onValueChange={handleEngineChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select search engine" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEARCH_ENGINES.map((engine) => (
                      <SelectItem key={engine.id} value={engine.id}>
                        {engine.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Meta Tag Name</Label>
                <Input
                  value={metaTagName}
                  onChange={(e) => setMetaTagName(e.target.value)}
                  placeholder="e.g., msvalidate.01"
                  disabled={selectedEngine !== "custom"}
                />
                <p className="text-xs text-muted-foreground">
                  The name attribute of the meta tag (auto-filled for known search engines)
                </p>
              </div>

              <div className="space-y-2">
                <Label>Verification Code</Label>
                <Input
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Paste your verification code here"
                />
                <p className="text-xs text-muted-foreground">
                  The content value from the meta tag provided by the search engine
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>Active</Label>
              </div>

              {selectedEngine && metaTagName && verificationCode && (
                <div className="bg-muted p-3 rounded-lg">
                  <Label className="text-xs text-muted-foreground">Preview:</Label>
                  <code className="block text-xs mt-1 break-all">
                    {`<meta name="${metaTagName}" content="${verificationCode}" />`}
                  </code>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={upsertMutation.isPending}>
                {upsertMutation.isPending ? "Saving..." : editingCode ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
}
