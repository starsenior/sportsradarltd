import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, ShoppingCart, Check } from "lucide-react";
import { Link } from "wouter";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

export default function Bundles() {
  const { data: bundles, isLoading } = trpc.packageBundles.getActive.useQuery();
  const { addToCart } = useCart();

  const handleAddBundleToCart = async (bundleId: number) => {
    try {
      const bundle = await trpc.packageBundles.getById.useQuery({ id: bundleId });
      if (!bundle || !bundle.items) {
        toast.error("Bundle not found");
        return;
      }

      // Add all bundle items to cart
      for (const item of bundle.items) {
        for (let i = 0; i < item.quantity; i++) {
          addToCart(item.product);
        }
      }

      toast.success(`${bundle.name} added to cart!`);
    } catch (error) {
      toast.error("Failed to add bundle to cart");
    }
  };

  const calculateBundlePrice = (bundle: any, items: any[]) => {
    if (!items || items.length === 0) return 0;

    const totalPrice = items.reduce((sum, item) => {
      const price = parseFloat(item.product.price);
      return sum + (price * item.quantity);
    }, 0);

    if (bundle.pricingType === 'fixed' && bundle.bundlePrice) {
      return parseFloat(bundle.bundlePrice);
    }

    if (bundle.pricingType === 'percentage' && bundle.discountPercent) {
      return totalPrice * (1 - bundle.discountPercent / 100);
    }

    return totalPrice;
  };

  const calculateSavings = (bundle: any, items: any[]) => {
    if (!items || items.length === 0) return 0;

    const totalPrice = items.reduce((sum, item) => {
      const price = parseFloat(item.product.price);
      return sum + (price * item.quantity);
    }, 0);

    const bundlePrice = calculateBundlePrice(bundle, items);
    return totalPrice - bundlePrice;
  };

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading bundles...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16">
        <div className="container">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Complete Packages
            </h1>
            <p className="text-xl text-blue-100">
              Save money with our carefully curated product bundles. Everything you need in one package.
            </p>
          </div>
        </div>
      </section>

      {/* Bundles Grid */}
      <section className="py-12">
        <div className="container">
          {bundles && bundles.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Package className="w-16 h-16 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center text-lg">
                  No bundles available at this time. Check back soon!
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {bundles?.map((bundle) => (
              <BundleCard
                key={bundle.id}
                bundle={bundle}
                onAddToCart={handleAddBundleToCart}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function BundleCard({ bundle, onAddToCart }: { bundle: any; onAddToCart: (id: number) => void }) {
  const { data: bundleWithProducts } = trpc.packageBundles.getById.useQuery({ id: bundle.id });

  if (!bundleWithProducts) {
    return null;
  }

  const totalPrice = bundleWithProducts.items?.reduce((sum: number, item: any) => {
    const price = parseFloat(item.product.price);
    return sum + (price * item.quantity);
  }, 0) || 0;

  const bundlePrice = bundleWithProducts.pricingType === 'fixed' && bundleWithProducts.bundlePrice
    ? parseFloat(bundleWithProducts.bundlePrice)
    : bundleWithProducts.pricingType === 'percentage' && bundleWithProducts.discountPercent
    ? totalPrice * (1 - bundleWithProducts.discountPercent / 100)
    : totalPrice;

  const savings = totalPrice - bundlePrice;
  const savingsPercent = totalPrice > 0 ? Math.round((savings / totalPrice) * 100) : 0;

  const images = bundleWithProducts.images ? JSON.parse(bundleWithProducts.images) : [];
  const firstImage = images[0] || bundleWithProducts.items?.[0]?.product?.images?.[0] || '/placeholder.png';

  return (
    <Card className="flex flex-col h-full hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="aspect-video bg-muted rounded-lg mb-4 overflow-hidden">
          <img
            src={firstImage}
            alt={bundleWithProducts.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-xl">{bundleWithProducts.name}</CardTitle>
          {bundleWithProducts.featured && (
            <Badge variant="secondary">Featured</Badge>
          )}
        </div>
        {bundleWithProducts.shortDescription && (
          <CardDescription>{bundleWithProducts.shortDescription}</CardDescription>
        )}
      </CardHeader>

      <CardContent className="flex-1">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">Includes:</p>
            <ul className="space-y-1">
              {bundleWithProducts.items?.map((item: any) => (
                <li key={item.id} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <Link href={`/product/${item.product.productId}`} className="hover:text-primary hover:underline">
                    {item.quantity > 1 && `${item.quantity}x `}
                    {item.product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t">
            {savings > 0 && (
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground line-through">
                  ${totalPrice.toFixed(2)}
                </span>
                <Badge variant="destructive" className="text-xs">
                  Save {savingsPercent}%
                </Badge>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Bundle Price:</span>
              <span className="text-2xl font-bold text-primary">
                ${bundlePrice.toFixed(2)}
              </span>
            </div>
            {savings > 0 && (
              <p className="text-xs text-green-600 text-right mt-1">
                You save ${savings.toFixed(2)}
              </p>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button
          className="flex-1"
          onClick={() => onAddToCart(bundle.id)}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          Add to Cart
        </Button>
        <Button variant="outline" asChild>
          <Link href={`/bundles/${bundleWithProducts.bundleId}`}>
            View Details
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
