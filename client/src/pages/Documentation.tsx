import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, ClipboardCheck, FileCode } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import HiddenKeywords from "@/components/HiddenKeywords";

export default function Documentation() {
  const { data: allDocs, isLoading: docsLoading } = trpc.documents.getAll.useQuery();
  
  // Group documents by category
  const docsByCategory = allDocs?.reduce((acc: Record<string, any[]>, doc: any) => {
    const category = doc.category || 'Uncategorized';
    if (!acc[category]) acc[category] = [];
    acc[category].push(doc);
    return acc;
  }, {}) || {};

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <HiddenKeywords page="documentation" />
      <SEO 
        title="Documentation & Resources - Sports Radar Ltd"
        description="Access product manuals, application notes, and register your Sports Radar Ltd products for warranty coverage. Download instruction manuals and technical guides."
        keywords="product manual, instruction manual, application notes, product registration, warranty registration, technical documentation, radar gun manual, LED display manual, sports radar documentation, user guide, setup instructions, technical support, product support"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-2 md:py-3">
          <div className="container">
            <h1 className="text-xl md:text-2xl font-bold mb-1">Documentation & Resources</h1>
            <p className="text-xs md:text-sm text-blue-100 max-w-2xl">
              Access product manuals, application notes, and technical guides.
            </p>
          </div>
        </section>

        <div className="container mx-auto py-12">
          <div className="max-w-5xl mx-auto space-y-12">
            {/* Documents grouped by category */}
            {docsLoading ? (
              <p className="text-muted-foreground text-center">Loading documentation...</p>
            ) : Object.keys(docsByCategory).length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No documentation available at this time.</p>
                  <p className="text-sm mt-2">Check back soon or contact support for assistance.</p>
                </CardContent>
              </Card>
            ) : (
              Object.entries(docsByCategory).map(([category, docs]: [string, any[]]) => (
                <div key={category} className="space-y-4">
                  {/* Blue Banner Header */}
                  <div className="bg-blue-600 text-white px-6 py-3 rounded">
                    <h2 className="text-xl font-bold uppercase">{category}</h2>
                  </div>
                  
                  {/* Document Links */}
                  <div className="pl-6 space-y-2">
                    {docs.map((doc: any) => (
                      <div key={doc.id}>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:text-green-700 hover:underline font-medium"
                        >
                          {doc.title}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}

            {/* Contact Support */}
            <Card className="bg-muted/50">
              <CardContent className="py-6 text-center">
                <p className="text-muted-foreground mb-3">
                  Can't find what you're looking for?
                </p>
                <Link href="/contact">
                  <Button variant="outline">Contact Support</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
