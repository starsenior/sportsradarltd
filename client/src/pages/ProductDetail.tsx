import { useParams, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, ArrowLeft, ChevronLeft, ChevronRight, Package, Clock, CalendarClock } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useEffect, useState } from "react";
import ReviewList from "@/components/ReviewList";
import ReviewForm from "@/components/ReviewForm";
import FrequentlyBoughtTogether from "@/components/FrequentlyBoughtTogether";
import CustomersAlsoViewed from "@/components/CustomersAlsoViewed";
import RelatedProducts from "@/components/RelatedProducts";
import { Breadcrumb } from "@/components/Breadcrumb";
import SEO from "@/components/SEO";

export default function ProductDetail() {
  const { productId } = useParams();
  const { data: product, isLoading } = trpc.products.getByProductId.useQuery({
    productId: productId || "",
  });
  const { data: reviews } = trpc.reviews.getByProduct.useQuery({ productId: product?.id || 0 });
  const { data: avgRating } = trpc.reviews.getAverageRating.useQuery({ productId: product?.id || 0 });
  const { data: rentalProducts } = trpc.rental.getProducts.useQuery();
  const { addItem } = useCart();
  
  // Check if product is available for rental AND showOnProductPage is enabled
  const rentalProduct = rentalProducts?.find(rp => rp.productId === product?.id && rp.isActive && rp.showOnProductPage);
  const trackViewMutation = trpc.productViews.trackView.useMutation();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Track product view
  useEffect(() => {
    if (product?.id) {
      trackViewMutation.mutate({ productId: product.id });
    }
  }, [product?.id]);

  // Inject structured data - must be before early returns
  useEffect(() => {
    if (!product) return;
    
    const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
    const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": product.name,
      "description": product.seoDescription || product.shortDescription || product.name,
      "image": product.images || [],
      "brand": {
        "@type": "Brand",
        "name": "Sports Radar Ltd"
      },
      "offers": {
        "@type": "Offer",
        "price": salePrice || price,
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "seller": {
          "@type": "Organization",
          "name": "Sports Radar Ltd"
        }
      },
      "category": product.category,
      "sku": product.productId || `SR-${product.id}`,
      ...(avgRating && {
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": avgRating.average.toFixed(1),
          "reviewCount": avgRating.count
        }
      }),
      ...(reviews && reviews.length > 0 && {
        "review": reviews.map(r => ({
          "@type": "Review",
          "author": {
            "@type": "Person",
            "name": r.reviewerName
          },
          "datePublished": new Date(r.createdAt).toISOString(),
          "reviewBody": r.comment,
          "name": r.title,
          "reviewRating": {
            "@type": "Rating",
            "ratingValue": r.rating,
            "bestRating": 5
          }
        }))
      })
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(structuredData);
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, [product, avgRating, reviews]);

  const handleAddToCart = () => {
    if (!product) return;
    const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
    const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;
    
    addItem({
      productId: product.id,
      name: product.name,
      price: salePrice || price,
      image: product.images?.[0],
      category: product.category,
      freeShipping: product.freeShipping || false,
    });
    toast.success(`${product.name} added to cart`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-4 sm:py-6 md:py-8">
          <Skeleton className="h-96 w-full" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-4 sm:py-6 md:py-8">
          <p>Product not found</p>
        </main>
        <Footer />
      </div>
    );
  }

  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {product && (
        <SEO
          title={product.seoMetaTitle || product.seoTitle || `${product.name} | Sports Radar Ltd`}
          description={product.seoMetaDescription || product.seoDescription || product.shortDescription || `Buy ${product.name} from Sports Radar Ltd. Professional speed measurement equipment.`}
          keywords={product.seoKeywords || product.name}
        />
      )}
      <Header />
      
      <main className="flex-1 container py-4 sm:py-6 md:py-8">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { name: "Products", url: "/products" },
            { name: product.category, url: `/products?category=${encodeURIComponent(product.category)}` },
            { name: product.name, url: `/product/${product.productId}` }
          ]}
        />

        <Button variant="ghost" size="sm" className="mb-2 sm:mb-4 text-xs sm:text-sm" asChild>
          <Link href="/products">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Products
          </Link>
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
          {/* Product Images */}
          <div className="space-y-4">
            {product.images && product.images.length > 0 ? (
              <>
                {/* Main Image with Navigation */}
                <div className="relative group">
                  {/* Sale Badge */}
                  {salePrice && (
                    <div className="absolute top-2 right-2 sm:top-4 sm:right-4 bg-red-600 text-white px-2 py-1 sm:px-4 sm:py-2 rounded-full font-bold text-xs sm:text-lg z-10 shadow-lg">
                      {price - salePrice > 0 ? `Save $${(price - salePrice).toFixed(0)}` : 'SALE'}
                    </div>
                  )}
                  <div className="w-full rounded-lg bg-white flex items-center justify-center p-4 sm:p-6 md:p-8" style={{ minHeight: '250px', maxHeight: '400px' }}>
                    <img
                      src={product.images[selectedImageIndex]}
                      alt={`${product.name} - Image ${selectedImageIndex + 1}`}
                      className="max-w-full object-contain"
                      style={{ maxHeight: '350px' }}
                    />
                  </div>
                  
                  {/* Navigation Arrows - Only show if multiple images */}
                  {product.images.length > 1 && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white"
                        onClick={() => setSelectedImageIndex((prev) => prev === 0 ? product.images!.length - 1 : prev - 1)}
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white"
                        onClick={() => setSelectedImageIndex((prev) => prev === product.images!.length - 1 ? 0 : prev + 1)}
                      >
                        <ChevronRight className="h-6 w-6" />
                      </Button>
                    </>
                  )}
                </div>
                
                {/* Thumbnail Gallery - Only show if multiple images */}
                {product.images.length > 1 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1.5 sm:gap-2">
                    {product.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`relative aspect-square rounded-md overflow-hidden border-2 transition-all ${
                          selectedImageIndex === idx
                            ? 'border-primary ring-2 ring-primary'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${product.name} thumbnail ${idx + 1}`}
                          className="w-full h-full object-contain bg-white"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="w-full aspect-square bg-muted rounded-lg flex items-center justify-center">
                No Image
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-2 sm:mb-4">{product.name}</h1>
            
            <div className="mb-3 sm:mb-6">
              {salePrice ? (
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary">
                    ${salePrice.toFixed(2)}
                  </span>
                  <span className="text-lg sm:text-xl md:text-2xl text-muted-foreground line-through">
                    ${price.toFixed(2)}
                  </span>
                </div>
              ) : (
                <span className="text-2xl sm:text-3xl md:text-4xl font-bold">${price.toFixed(2)}</span>
              )}
            </div>

            <p className="text-sm sm:text-base md:text-lg mb-3 sm:mb-6">{product.shortDescription}</p>

            {/* Stock Status Badge */}
            <div className="mb-3 sm:mb-4">
              {product.stockStatus === 'in_stock' && (
                <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 bg-green-100 text-green-800 rounded-md font-medium text-xs sm:text-sm">
                  <Package className="h-4 w-4" />
                  In Stock
                </div>
              )}
              {product.stockStatus === 'low_stock' && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-yellow-100 text-yellow-800 rounded-md font-medium">
                  <Package className="h-4 w-4" />
                  Low Stock - Order Soon
                </div>
              )}
              {product.stockStatus === 'out_of_stock' && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-100 text-red-800 rounded-md font-medium">
                  <Package className="h-4 w-4" />
                  Out of Stock
                  {product.leadTimeDays && (
                    <span className="ml-2 flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {product.leadTimeDays} days lead time
                    </span>
                  )}
                </div>
              )}
              {product.stockStatus === 'pre_order' && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 rounded-md font-medium">
                  <Clock className="h-4 w-4" />
                  Pre-Order
                  {product.leadTimeDays && (
                    <span className="ml-2">Ships in {product.leadTimeDays} days</span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="default" onClick={handleAddToCart} className="w-full sm:w-auto text-sm sm:text-base">
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
              
              {/* Rental Button - Only show if product is available for rental */}
              {rentalProduct && (
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="w-full sm:w-auto border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                  asChild
                >
                  <Link href={`/rent/${product.productId}`}>
                    <CalendarClock className="mr-2 h-5 w-5" />
                    Rent from ${Number(rentalProduct.dailyRate).toFixed(2)}/day
                  </Link>
                </Button>
              )}
            </div>

            {product.freeShipping && (
              <p className="text-green-600 font-semibold mt-4">
                ✓ Free Ground Shipping
              </p>
            )}

            {/* Description moved here beside the image */}
            <Card className="mt-4">
              <CardContent className="p-3 pt-3">
                <h2 className="text-base font-bold mb-2">Description</h2>
                <p className="whitespace-pre-wrap text-sm">{product.fullDescription}</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Product Video Section - Only show if videos exist */}
        {product.videos && product.videos.length > 0 && (
          <div className="mt-6 sm:mt-8">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold mb-4 pb-2 border-b-2 border-primary">Product Video</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {product.videos.map((video: string, idx: number) => {
                // Extract YouTube video ID
                const youtubePatterns = [
                  /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
                  /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
                ];
                let youtubeId: string | null = null;
                for (const pattern of youtubePatterns) {
                  const match = video.match(pattern);
                  if (match) {
                    youtubeId = match[1];
                    break;
                  }
                }

                if (youtubeId) {
                  return (
                    <div key={idx} className="aspect-video rounded-lg overflow-hidden shadow-lg">
                      <iframe
                        src={`https://www.youtube.com/embed/${youtubeId}`}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        title={`${product.name} Video ${idx + 1}`}
                      />
                    </div>
                  );
                }

                // Fallback for non-YouTube videos
                return (
                  <video key={idx} controls className="w-full rounded-lg shadow-lg">
                    <source src={video} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                );
              })}
            </div>
          </div>
        )}

        {/* Specifications and Features - Side by Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {/* Specifications on the left */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <Card>
              <CardContent className="p-3 pt-3">
                <h2 className="text-base font-bold mb-2 pb-1 border-b border-primary">Specifications</h2>
                <dl className="space-y-1">
                  {Object.entries(product.specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between border-b pb-1 text-sm">
                      <dt className="font-medium text-foreground">{key}:</dt>
                      <dd className="text-muted-foreground text-right">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          {/* Features on the right */}
          {product.features && product.features.length > 0 && (
            <Card>
              <CardContent className="p-3 pt-3">
                <h2 className="text-base font-bold mb-2 pb-1 border-b border-primary">Features</h2>
                <ul className="space-y-1">
                  {product.features.map((feature: string, idx: number) => (
                    <li key={idx} className="flex items-start text-sm">
                      <span className="text-primary font-bold mr-2">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Frequently Bought Together and Reviews - Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          {/* Frequently Bought Together on the left */}
          <div>
            <FrequentlyBoughtTogether 
              productId={product.id} 
              mainProduct={{
                id: product.id,
                name: product.name,
                price: product.price,
                salePrice: product.salePrice,
                images: product.images,
              }}
            />
          </div>

          {/* Reviews on the right */}
          <div>
            <h2 className="text-lg font-bold mb-2 pb-1 border-b border-primary">Customer Reviews</h2>
            <div className="mb-3">
              <ReviewForm productId={product.id} onSuccess={() => window.location.reload()} />
            </div>
            <div className="mt-6">
              <ReviewList productId={product.id} />
            </div>
          </div>
        </div>

        {/* Related Products - Category-based recommendations */}
        <RelatedProducts category={product.category} currentProductId={product.id} limit={6} />

        {/* Customers Also Viewed - Behavior-based recommendations */}
        <CustomersAlsoViewed productId={product.id} />
      </main>

      <Footer />
    </div>
  );
}
