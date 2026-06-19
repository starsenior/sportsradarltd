import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

export default function Applications() {
  const { data: notes, isLoading } = trpc.applicationNotes.getPublished.useQuery();

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Applications | Sports Radar Ltd - Speed Measurement Solutions"
        description="Explore real-world applications of Sports Radar Ltd professional radar systems. From sports training to traffic enforcement, industrial safety to wildlife research."
        keywords="radar applications, speed measurement uses, sports radar, traffic radar, industrial safety, speed enforcement"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-3 md:py-5">
          <div className="container">
            <h1 className="text-xl md:text-2xl font-bold mb-2">Applications</h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              Discover how our radar systems are used across different industries - from sports training to traffic enforcement
            </p>
          </div>
        </section>

        {/* Application Notes Grid */}
        <section className="py-16">
          <div className="container">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : !notes || notes.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-semibold mb-4">No Applications Yet</h2>
                <p className="text-muted-foreground">
                  Check back soon for insights on how our radar systems are being used
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {notes.map((note: any) => (
                  <Link key={note.id} href={`/applications/${note.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer overflow-hidden group">
                      {note.heroImage && (
                        <div className="aspect-video overflow-hidden">
                          <img
                            src={note.heroImage}
                            alt={note.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <CardContent className="p-6">
                        <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600 transition-colors">
                          {note.title}
                        </h3>
                        {note.excerpt && (
                          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                            {note.excerpt}
                          </p>
                        )}
                        <Button variant="link" className="p-0 h-auto text-sm font-semibold">
                          Read More →
                        </Button>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
