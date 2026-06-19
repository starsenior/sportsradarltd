import { useState, useEffect } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function AdminKeywords() {
  const [selectedPage, setSelectedPage] = useState("homepage");
  
  const { data: keywordsData, isLoading, refetch } = trpc.keywords.get.useQuery({ page: selectedPage });
  const upsertMutation = trpc.keywords.upsert.useMutation({
    onSuccess: () => {
      toast.success("Keywords updated successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update keywords: ${error.message}`);
    },
  });

  const [keywords, setKeywords] = useState("");

  // Update keywords when data loads
  useEffect(() => {
    if (keywordsData) {
      setKeywords(keywordsData.keywords || "");
    }
  }, [keywordsData]);

  const handleSave = () => {
    // Count keywords
    const keywordCount = keywords.split(',').filter(k => k.trim()).length;
    
    // Show warning if outside optimal range
    if (keywordCount > 15) {
      const message = `You have ${keywordCount} hidden keywords (recommended: 10-15 maximum).\n\nToo many keywords may negatively impact SEO rankings.\n\nDo you want to continue?`;
      if (!window.confirm(message)) {
        return;
      }
    } else if (keywordCount < 10 && keywordCount > 0) {
      const message = `You have ${keywordCount} hidden keywords (recommended: 10-15 for optimal SEO).\n\nYou may want to add more relevant keywords.\n\nDo you want to continue?`;
      if (!window.confirm(message)) {
        return;
      }
    }
    
    upsertMutation.mutate({
      page: selectedPage,
      keywords: keywords.trim(),
    });
  };

  // Fetch all products for individual product pages
  const { data: productsData } = trpc.products.getAll.useQuery();

  const pages = [
    { value: "homepage", label: "Home Page" },
    { value: "products", label: "Products Page" },
    ...(productsData || []).map(product => ({
      value: `product-${product.id}`,
      label: product.name,
    })),
    { value: "radar-guns", label: "Radar Guns Category" },
    { value: "displays", label: "Displays Category" },
    { value: "software", label: "Software Category" },
    { value: "accessories", label: "Accessories Category" },
    { value: "contact", label: "Contact Page" },
  ];

  return (
    <>
      <Header />
      <div className="container py-8">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button asChild variant="outline" size="icon">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <h1 className="text-3xl font-bold">SEO Keywords Management</h1>
          </div>
          <p className="text-muted-foreground">
            Add hidden SEO keywords to improve search engine visibility. These keywords are invisible to visitors but help search engines understand your content.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          {/* Page Selector */}
          <Card>
            <CardHeader>
              <CardTitle>Select Page</CardTitle>
              <CardDescription>Choose a page to manage its keywords</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {pages.map((page) => (
                  <Button
                    key={page.value}
                    variant={selectedPage === page.value ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setSelectedPage(page.value)}
                  >
                    {page.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Keywords Editor */}
          <Card>
            <CardHeader>
              <CardTitle>
                Keywords for {pages.find(p => p.value === selectedPage)?.label}
              </CardTitle>
              <CardDescription>
                Enter keywords separated by commas. These will be added to the page for SEO purposes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                    <h4 className="font-semibold text-sm mb-2">Hidden Keywords Guidelines:</h4>
                    <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                      <li><strong>Recommended:</strong> 10-15 keywords for optimal SEO</li>
                      <li><strong>Purpose:</strong> Help search engines understand page context</li>
                      <li>Include synonyms, common misspellings, and related terms</li>
                      <li><strong>Warning:</strong> Too many keywords can hurt rankings</li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="keywords">SEO Keywords</Label>
                    <Textarea
                      id="keywords"
                      placeholder="radar gun, speed measurement, sports radar, baseball radar gun, police radar, traffic enforcement, speed detector, velocity measurement, professional radar guns..."
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      rows={12}
                      className="font-mono text-sm"
                    />
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Tip: Include product names, features, use cases, and related terms that customers might search for.
                      </span>
                      <span className={`font-medium ${
                        keywords.split(',').filter(k => k.trim()).length < 10 || keywords.split(',').filter(k => k.trim()).length > 15
                          ? 'text-red-600' 
                          : 'text-green-600'
                      }`}>
                        {keywords.split(',').filter(k => k.trim()).length} keywords (10-15 recommended)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <Button
                      onClick={handleSave}
                      disabled={upsertMutation.isPending}
                      size="lg"
                    >
                      {upsertMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Keywords
                        </>
                      )}
                    </Button>
                    
                    {keywordsData && (
                      <p className="text-sm text-muted-foreground">
                        Last updated: {new Date(keywordsData.updatedAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {/* Example Keywords */}
                  <div className="mt-6 p-4 bg-muted rounded-lg">
                    <h3 className="font-semibold mb-2 text-sm">Example Keywords:</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      radar gun, speed radar, sports radar, speed measurement, LED display, traffic radar, 
                      baseball radar gun, police radar, speed detector, professional radar guns, sports timing, 
                      speed gun, velocity measurement, sports equipment, law enforcement radar, traffic enforcement, 
                      speed monitoring, accurate speed measurement, portable radar gun, handheld radar, 
                      wireless radar, digital speed display, radar technology, speed tracking, mph measurement
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </>
  );
}
