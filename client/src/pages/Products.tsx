import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Eye } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import HiddenKeywords from "@/components/HiddenKeywords";
import ProductQuickView from "@/components/ProductQuickView";

export default function Products() {
  const { category } = useParams();
  const [location] = useLocation();
  
  // Parse query parameters
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  const sportFilter = searchParams.get('sport');
  const categoryFilter = searchParams.get('category');
  
  const { data: allProducts, isLoading } = category
    ? trpc.products.getByCategory.useQuery({ category })
    : trpc.products.getAll.useQuery();
  
  // Filter products by sport if sport parameter is present
  const products = sportFilter && allProducts
    ? allProducts.filter((product: any) => {
        const sports = product.sports || [];
        return sports.some((s: string) => s.toLowerCase() === sportFilter.toLowerCase());
      })
    : categoryFilter && allProducts
    ? allProducts.filter((product: any) => product.category === categoryFilter)
    : allProducts;
  const { data: activeSales } = trpc.salesManagement.getActive.useQuery();
  const { addItem } = useCart();
  const [quickViewProduct, setQuickViewProduct] = useState<any>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // Calculate sale price for a product
  const getSalePrice = (product: any) => {
    if (!activeSales) return null;
    const sale = activeSales.find((s: any) => s.productId === product.id);
    if (!sale) return null;
    
    const originalPrice = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
    
    if (sale.salePrice) {
      return typeof sale.salePrice === 'string' ? parseFloat(sale.salePrice) : sale.salePrice;
    } else if (sale.discountPercent) {
      const discount = typeof sale.discountPercent === 'string' ? parseFloat(sale.discountPercent) : sale.discountPercent;
      return originalPrice * (1 - discount / 100);
    }
    return null;
  };

  const handleQuickView = (product: any) => {
    setQuickViewProduct(product);
    setQuickViewOpen(true);
  };

  const handleAddToCart = (product: {
    id: number;
    name: string;
    price: string | number;
    salePrice?: string | number | null;
    images: string[];
    category: string;
    shortDescription: string | null;
  }) => {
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
      <HiddenKeywords page={category || "products"} />
      <SEO 
        title={category ? `${category} - Professional Radar Guns | Sports Radar Ltd` : "Shop Professional Radar Guns & Speed Displays | Sports Radar Ltd"}
        description={category ? `Browse our selection of professional ${category.toLowerCase()} radar guns and speed measurement equipment. Free shipping on all orders.` : "Shop professional radar guns, LED speed displays, and speed measurement systems. Free shipping. Trusted by law enforcement and sports professionals since 1991."}
        keywords="radar gun for sale, buy radar gun online, professional radar gun, baseball radar gun, sports radar gun, speed measurement equipment, LED display, radar accessories"
        ogUrl="https://www.sportsradarltd.com/products"
      />
      <Header />
      
      <main className="flex-1 container py-4 sm:py-6 md:py-8">
        <div className="mb-4 sm:mb-6 md:mb-8">
          <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold mb-1 sm:mb-2">
            {category ? `Professional ${category.replace('-', ' ')}` : 'Professional Radar Guns & Speed Displays'}
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
            Professional speed measurement systems and accessories
          </p>
        </div>

        {/* Category Filter - Scrollable on mobile */}
        <div className="mb-4 sm:mb-6 md:mb-8 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 sm:flex-wrap scrollbar-hide">
            <Button variant={!category ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products">All</Link>
            </Button>
            <Button variant={category === "radar-guns" ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products/radar-guns">Radar Guns</Link>
            </Button>
            <Button variant={category === "kits" ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products/kits">Kits</Link>
            </Button>
            <Button variant={category === "displays" ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products/displays">Displays</Link>
            </Button>
            <Button variant={category === "software" ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products/software">Software</Link>
            </Button>
            <Button variant={category === "accessories" ? "default" : "outline"} size="sm" className="flex-shrink-0 text-xs sm:text-sm" asChild>
              <Link href="/products/accessories">Accessories</Link>
            </Button>
          </div>
        </div>

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
            {[...Array(10)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="p-2 sm:p-3">
                  <Skeleton className="aspect-square w-full" />
                </CardHeader>
                <CardContent className="p-2 sm:p-3 pt-0">
                  <Skeleton className="h-3 sm:h-4 w-3/4 mb-2" />
                  <Skeleton className="h-2 sm:h-3 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : products && products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
            {products.map((product) => {
              const salePrice = getSalePrice(product);
              return (
                <ProductCard
                  key={product.id}
                  product={{
                    ...product,
                    salePrice: salePrice
                  }}
                  size="medium"
                  showAddToCart={true}
                  onAddToCart={() => handleAddToCart({ ...product, salePrice })}
                />
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 sm:py-12">
            <p className="text-muted-foreground text-sm sm:text-base">No products found in this category.</p>
          </div>
        )}
      </main>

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
