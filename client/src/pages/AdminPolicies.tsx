import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, Save, FileText, Eye, Edit } from "lucide-react";
import { Link } from "wouter";

const POLICY_TYPES = [
  { id: "returns", name: "Returns Policy", defaultTitle: "Returns & Refunds Policy" },
  { id: "warranty", name: "Warranty Policy", defaultTitle: "Warranty Policy" },
  { id: "shipping", name: "Shipping Policy", defaultTitle: "Shipping Policy" },
  { id: "privacy", name: "Privacy Policy", defaultTitle: "Privacy Policy" },
];

const DEFAULT_RETURNS_POLICY = `## Returns & Refunds Policy

### 30-Day Return Policy
We offer a 30-day return policy on most items. To be eligible for a return, your item must be:
- In the same condition that you received it
- Unworn or unused, with tags
- In its original packaging

### How to Initiate a Return
1. Contact our customer service team
2. Receive your Return Merchandise Authorization (RMA) number
3. Ship the item back to us with the RMA number clearly marked

### Refunds
Once we receive your item, we will inspect it and notify you of the status of your refund. If approved, your refund will be processed within 5-7 business days.`;

const DEFAULT_WARRANTY_POLICY = `## Warranty Policy

### Limited Warranty Coverage
All Sports Radar products come with a limited warranty against defects in materials and workmanship.

### Warranty Period
- Radar Guns: 1 year from date of purchase
- Accessories: 90 days from date of purchase
- Display Units: 1 year from date of purchase

### What's Covered
- Manufacturing defects
- Component failures under normal use
- Electronic malfunctions not caused by misuse

### What's Not Covered
- Damage from accidents, misuse, or neglect
- Unauthorized modifications or repairs
- Normal wear and tear`;

export default function AdminPolicies() {
  const { user, isLoading: authLoading } = useAuth();
  const [activePolicy, setActivePolicy] = useState("returns");
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const { data: policies, isLoading, refetch } = trpc.policies.getAll.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const upsertMutation = trpc.policies.upsert.useMutation({
    onSuccess: () => {
      toast.success("Policy saved successfully");
      refetch();
      setIsEditing(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  useEffect(() => {
    if (policies) {
      const policy = policies.find((p: any) => p.policyType === activePolicy);
      if (policy) {
        setTitle(policy.title);
        setContent(policy.content);
        setIsPublished(policy.isPublished);
      } else {
        const policyType = POLICY_TYPES.find((p) => p.id === activePolicy);
        setTitle(policyType?.defaultTitle || "");
        setContent(activePolicy === "returns" ? DEFAULT_RETURNS_POLICY : 
                   activePolicy === "warranty" ? DEFAULT_WARRANTY_POLICY : "");
        setIsPublished(true);
      }
    }
  }, [activePolicy, policies]);

  const handleSave = () => {
    if (!title || !content) {
      toast.error("Title and content are required");
      return;
    }
    upsertMutation.mutate({ policyType: activePolicy, title, content, isPublished });
  };

  const getCurrentPolicy = () => policies?.find((p: any) => p.policyType === activePolicy);

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!user || user.role !== "admin") {
    return <div className="min-h-screen flex items-center justify-center"><p>Access denied. Admin privileges required.</p></div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 container py-8">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="mb-4">
            <Link href="/admin"><ArrowLeft className="mr-2 h-4 w-4" />Back to Admin</Link>
          </Button>
          <h1 className="text-3xl font-bold">Policy Management</h1>
          <p className="text-muted-foreground mt-1">Manage your Returns, Warranty, and other company policies</p>
        </div>

        <Tabs value={activePolicy} onValueChange={(v) => { setActivePolicy(v); setIsEditing(false); }}>
          <TabsList className="mb-4">
            {POLICY_TYPES.map((policy) => (
              <TabsTrigger key={policy.id} value={policy.id}>{policy.name}</TabsTrigger>
            ))}
          </TabsList>

          {POLICY_TYPES.map((policyType) => (
            <TabsContent key={policyType.id} value={policyType.id}>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Edit className="h-5 w-5" />{isEditing ? "Edit Policy" : "Policy Details"}
                      </CardTitle>
                      {!isEditing && (
                        <Button onClick={() => setIsEditing(true)} variant="outline" size="sm">
                          <Edit className="mr-2 h-4 w-4" />Edit
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isLoading ? (
                      <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                    ) : isEditing ? (
                      <>
                        <div className="space-y-2">
                          <Label>Policy Title</Label>
                          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter policy title" />
                        </div>
                        <div className="space-y-2">
                          <Label>Policy Content (Markdown)</Label>
                          <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Enter policy content..." rows={15} className="font-mono text-sm" />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                          <Label>Published</Label>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleSave} disabled={upsertMutation.isPending}>
                            <Save className="mr-2 h-4 w-4" />{upsertMutation.isPending ? "Saving..." : "Save Policy"}
                          </Button>
                          <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        {getCurrentPolicy() ? (
                          <>
                            <div><Label className="text-muted-foreground">Title</Label><p className="font-medium">{getCurrentPolicy()?.title}</p></div>
                            <div><Label className="text-muted-foreground">Status</Label><p className={getCurrentPolicy()?.isPublished ? "text-green-600" : "text-muted-foreground"}>{getCurrentPolicy()?.isPublished ? "Published" : "Draft"}</p></div>
                            <div><Label className="text-muted-foreground">Last Updated</Label><p>{new Date(getCurrentPolicy()?.updatedAt).toLocaleDateString()}</p></div>
                          </>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No {policyType.name} created yet</p>
                            <p className="text-sm mt-1">Click "Edit" to create one</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Eye className="h-5 w-5" />Live Preview</CardTitle>
                    <CardDescription>How the policy will appear on your website</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      {content ? (
                        <div dangerouslySetInnerHTML={{ __html: content.replace(/^### (.*$)/gim, '<h3>$1</h3>').replace(/^## (.*$)/gim, '<h2>$1</h2>').replace(/^# (.*$)/gim, '<h1>$1</h1>').replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>').replace(/\*(.*)\*/gim, '<em>$1</em>').replace(/^- (.*$)/gim, '<li>$1</li>').replace(/\n/g, '<br />') }} />
                      ) : (
                        <p className="text-muted-foreground text-center py-8">Enter content to see preview</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </main>
      <Footer />
    </div>
  );
}
