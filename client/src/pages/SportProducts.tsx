import { trpc } from "@/lib/trpc";
import { ProductCard } from "@/components/ProductCard";
import { Loader2 } from "lucide-react";
import { useParams } from "wouter";
import SEO from "@/components/SEO";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ALL_SPORTS } from "../../../shared/sports";

export default function SportProducts() {
  const params = useParams();
  const sportName = decodeURIComponent(params.sport || '');
  
  // Validate sport name
  const isValidSport = ALL_SPORTS.includes(sportName as any);
  
  const { data: products, isLoading } = trpc.products.getBySport.useQuery(
    { sport: sportName },
    { enabled: isValidSport }
  );
  
  const { data: sportDescription } = trpc.sportDescriptions.get.useQuery(
    { sportName },
    { enabled: isValidSport }
  );
  
  // Fetch SEO sections for the sport
  const { data: seoSections } = trpc.sportDescriptions.getSections.useQuery(
    { sportDescriptionId: sportDescription?.id! },
    { enabled: !!sportDescription?.id }
  );
  
  // SEO content
  const pageTitle = `${sportName} Radar Systems | Sports Radar Ltd`;
  const pageDescription = sportDescription?.description || `Professional radar guns and speed displays for ${sportName.toLowerCase()}. Accurate, rugged, USA-based radar systems since 1991.`;
  const canonicalUrl = `https://sportsradarltd.com/sport/${encodeURIComponent(sportName)}`;

  if (!isValidSport) {
    return (
      <div className="min-h-screen flex flex-col">
        <Helmet>
          <title>Invalid Sport/Application | Sports Radar Ltd</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <Header />
        <main className="flex-1">
          <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 md:py-7">
            <div className="container">
              <h1 className="text-xl md:text-2xl font-bold mb-2">Invalid Sport/Application</h1>
              <p className="text-sm md:text-base text-blue-100 max-w-2xl">
                The sport or application you're looking for doesn't exist.
              </p>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title={sportDescription?.seoMetaTitle || sportDescription?.seoTitle || pageTitle}
        description={sportDescription?.seoMetaDescription || sportDescription?.seoDescription || pageDescription}
        keywords={sportDescription?.seoKeywords || `${sportName}, radar gun, speed measurement, ${sportName.toLowerCase()} radar`}
      />
      
      <Header />
      
      <main className="flex-1">
        {/* Hero Section - Same style as Applications page */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 md:py-7">
          <div className="container">
            <h1 className="text-xl md:text-2xl font-bold mb-2">{sportName}</h1>
            <p className="text-sm md:text-base text-blue-100 max-w-2xl">
              Professional radar systems and speed displays for {sportName.toLowerCase()}
            </p>
          </div>
        </section>
        
        {/* Optional Description Section */}
        {sportDescription?.description && (
          <section className="py-6 bg-muted/30">
            <div className="container">
              <p className="text-sm md:text-base text-muted-foreground max-w-4xl">
                {sportDescription.description}
              </p>
            </div>
          </section>
        )}

        {/* Products Grid - Same layout as Applications page */}
        <section className="py-16">
          <div className="container">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : !products || products.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-semibold mb-4">No Products Available</h2>
                <p className="text-muted-foreground">
                  We don't currently have products listed for {sportName}. Check back soon or contact us for recommendations.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
                {products.map((product: any) => (
                  <ProductCard 
                    key={product.id} 
                    product={product}
                    size="small"
                    showAddToCart={true}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
        
        {/* H2 Content Sections for SEO */}
        {seoSections && seoSections.length > 0 && (
          <section className="py-12 bg-muted/30">
            <div className="container max-w-4xl">
              {seoSections.map((section: any) => (
                <div key={section.id} className="mb-8 last:mb-0">
                  <h2 className="text-2xl font-bold mb-4">{section.heading}</h2>
                  <div className="prose prose-sm max-w-none text-muted-foreground">
                    {section.content.split('\n').map((paragraph: string, idx: number) => (
                      paragraph.trim() && <p key={idx} className="mb-3">{paragraph}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
