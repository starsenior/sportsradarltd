import { Link } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart, Zap, Shield, TrendingUp, Quote, BadgeCheck, Eye } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import HiddenKeywords from "@/components/HiddenKeywords";
import StarRating from "@/components/StarRating";
import ProductQuickView from "@/components/ProductQuickView";
import { COMPANY_INFO } from "../../../shared/constants";
import { generateOrganizationSchema, injectSchema } from "@/lib/schema";
import { useEffect } from "react";

export default function Home() {
  const { data: featuredProducts, isLoading } = trpc.products.getFeatured.useQuery();
  const { data: homeReviews, isLoading: reviewsLoading } = trpc.reviews.getForHome.useQuery();
  const { addItem } = useCart();
  const [quickViewProduct, setQuickViewProduct] = useState<any>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // Inject organization schema
  useEffect(() => {
    const cleanup = injectSchema(generateOrganizationSchema());
    return cleanup;
  }, []);

  const handleQuickView = (product: any) => {
    setQuickViewProduct(product);
    setQuickViewOpen(true);
  };

  const handleAddToCart = (product: any) => {
    const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
    const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;
    
    addItem({
      productId: product.id,
      name: product.name,
      price: salePrice || price,
      image: product.images?.[0],
      category: product.category,
    });
    toast.success(`${product.name} added to cart`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <HiddenKeywords page="homepage" />
      <SEO 
        title="Professional Radar Guns & Displays | Sports Radar Ltd - Since 1991"
        description="Buy professional radar guns and LED speed displays. Free shipping on all radar guns. Trusted by law enforcement, sports coaches, and professionals since 1991."
        keywords="radar gun, professional radar gun, baseball radar gun, LED speed display, speed measurement system"
      />
      <Header />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-5 sm:py-6 md:py-8">
        <div className="container">
          <div className="max-w-3xl">
            <h1 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold mb-2 sm:mb-3">
              Professional Radar Guns & Speed Displays
            </h1>
            <p className="text-xs sm:text-sm md:text-base mb-4 sm:mb-5 text-blue-100">
              Accurate, rugged, USA-based radar systems for sports, traffic, training, and events since 1991.
            </p>
            <div className="flex gap-2 sm:gap-3 flex-wrap">
              <Button size="sm" variant="default" className="bg-white text-blue-900 hover:bg-blue-50 text-xs sm:text-sm" asChild>
                <Link href="/products">Shop Now</Link>
              </Button>
              <Button size="sm" variant="outline" className="border-white text-white hover:bg-blue-800 text-xs sm:text-sm" asChild>
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-6 sm:py-8 md:py-12 lg:py-16">
        <div className="container">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-center mb-4 sm:mb-6 md:mb-8 lg:mb-12">
            Featured Products
          </h2>
          
          {isLoading ? (
            <div className="text-center">Loading...</div>
          ) : featuredProducts && featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  size="small"
                  showAddToCart={true}
                  onAddToCart={() => handleAddToCart(product)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground">
              No featured products available
            </div>
          )}

          <div className="text-center mt-6 sm:mt-8 md:mt-12">
            <Button size="default" asChild className="text-sm sm:text-base">
              <Link href="/products">View All Products</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-6 sm:py-8 bg-slate-50">
        <div className="container">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-center mb-4 sm:mb-6">Why Choose Us?</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4">
              <CardHeader className="p-0 pb-2">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-blue-600 mb-1 sm:mb-2" />
                <h3 className="text-xs sm:text-sm md:text-base font-semibold">Precision Accuracy</h3>
              </CardHeader>
              <CardContent className="p-0">
                <p className="text-[10px] sm:text-xs md:text-sm text-muted-foreground">
                  Professional-grade radar technology for accurate speed measurements
                </p>
              </CardContent>
            </Card>

            <Card className="p-3 sm:p-4">
              <CardHeader className="p-0 pb-2">
                <Shield className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-blue-600 mb-1 sm:mb-2" />
                <h3 className="text-xs sm:text-sm md:text-base font-semibold">Trusted Since 1991</h3>
              </CardHeader>
              <CardContent className="p-0">
                <p className="text-[10px] sm:text-xs md:text-sm text-muted-foreground">
                  30+ years providing reliable equipment with U.S.-based support
                </p>
              </CardContent>
            </Card>

            <Card className="p-3 sm:p-4">
              <CardHeader className="p-0 pb-2">
                <BadgeCheck className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-blue-600 mb-1 sm:mb-2" />
                <h3 className="text-xs sm:text-sm md:text-base font-semibold">Complete Systems</h3>
              </CardHeader>
              <CardContent className="p-0">
                <p className="text-[10px] sm:text-xs md:text-sm text-muted-foreground">
                  Radars, displays, mounts, accessories — all designed together
                </p>
              </CardContent>
            </Card>

            <Card className="p-3 sm:p-4">
              <CardHeader className="p-0 pb-2">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-blue-600 mb-1 sm:mb-2" />
                <h3 className="text-xs sm:text-sm md:text-base font-semibold">Free Shipping</h3>
              </CardHeader>
              <CardContent className="p-0">
                <p className="text-[10px] sm:text-xs md:text-sm text-muted-foreground">
                  On all radar guns and displays (continental US)
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-8 sm:py-12 md:py-16 bg-slate-50">
        <div className="container">
          <div className="text-center mb-6 sm:mb-8 md:mb-12">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3">What Our Customers Say</h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto">
              Trusted by professionals across sports, law enforcement, and traffic management
            </p>
          </div>

          {reviewsLoading ? (
            <div className="text-center">Loading testimonials...</div>
          ) : homeReviews && homeReviews.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {homeReviews.map((review) => (
                <Card key={review.id} className="relative">
                  <CardHeader className="pb-2 sm:pb-4">
                    <div className="flex items-start justify-between">
                      <Quote className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 opacity-20" />
                      {review.verifiedPurchase && (
                        <div className="flex items-center gap-1">
                          <BadgeCheck className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                          <span className="text-[10px] sm:text-xs text-green-600 font-medium">Verified</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <StarRating rating={review.rating} />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-[11px] sm:text-xs text-muted-foreground mb-3 sm:mb-4 italic leading-relaxed line-clamp-4 sm:line-clamp-none">
                      "{review.comment}"
                    </p>
                    {review.media && review.media.length > 0 && (
                      <div className="mb-3 sm:mb-4">
                        {review.media.map((media: any, index: number) => {
                          // Handle both string URLs (old format) and object format (new with YouTube)
                          const mediaUrl = typeof media === 'string' ? media : media.url;
                          const youtubeId = typeof media === 'object' ? media.youtubeId : null;
                          const isVideo = typeof media === 'string'
                            ? (media.endsWith('.mp4') || media.endsWith('.mov') || media.endsWith('.webm') || media.endsWith('.avi'))
                            : media.type === 'video';
                          
                          if (isVideo) {
                            // If video has YouTube ID from media object, use it
                            if (youtubeId) {
                              return (
                                <div key={index} className="relative rounded-lg overflow-hidden aspect-video bg-black">
                                  <iframe
                                    src={`https://www.youtube.com/embed/${youtubeId}`}
                                    className="w-full h-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                </div>
                              );
                            }
                            
                            // Otherwise show local video
                            return (
                              <video
                                key={index}
                                controls
                                className="w-full rounded"
                              >
                                <source src={mediaUrl} type="video/mp4" />
                                Your browser does not support the video tag.
                              </video>
                            );
                          }
                          
                          return (
                            <img
                              key={index}
                              src={mediaUrl}
                              alt={`Review media ${index + 1}`}
                              className="w-full rounded cursor-pointer hover:opacity-80"
                              onClick={() => window.open(mediaUrl, "_blank")}
                            />
                          );
                        })}
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-xs sm:text-sm">{review.reviewerName}</h3>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground">No testimonials available yet</div>
          )}

          <div className="text-center mt-6 sm:mt-8">
            <Button size="default" asChild className="text-sm sm:text-base">
              <Link href="/products">Shop Now</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
      
      {/* Quick View Modal */}
      <ProductQuickView
        product={quickViewProduct}
        open={quickViewOpen}
        onOpenChange={setQuickViewOpen}
      />
    </div>
  );
}
