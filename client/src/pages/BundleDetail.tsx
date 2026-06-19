import { useRoute, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, Check, ArrowLeft, Package } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

export default function BundleDetail() {
  const [, params] = useRoute("/bundles/:bundleId");
  const bundleId = params?.bundleId;

  const { data: bundle, isLoading } = trpc.packageBundles.getByBundleId.useQuery(
    { bundleId: bundleId || "" },
    { enabled: !!bundleId }
  );

  const { addToCart } = useCart();

  const handleAddBundleToCart = () => {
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
  };

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading bundle...</div>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="container py-12">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Package className="w-16 h-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center text-lg mb-4">
              Bundle not found
            </p>
            <Button asChild>
              <Link href="/bundles">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Bundles
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPrice = bundle.items?.reduce((sum: number, item: any) => {
    const price = parseFloat(item.product.price);
    return sum + (price * item.quantity);
  }, 0) || 0;

  const bundlePrice = bundle.pricingType === 'fixed' && bundle.bundlePrice
    ? parseFloat(bundle.bundlePrice)
    : bundle.pricingType === 'percentage' && bundle.discountPercent
    ? totalPrice * (1 - bundle.discountPercent / 100)
    : totalPrice;

  const savings = totalPrice - bundlePrice;
  const savingsPercent = totalPrice > 0 ? Math.round((savings / totalPrice) * 100) : 0;

  const images = bundle.images ? JSON.parse(bundle.images) : [];
  const displayImages = images.length > 0 ? images : bundle.items?.map((item: any) => item.product.images?.[0]).filter(Boolean) || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Breadcrumb */}
      <div className="border-b">
        <div className="container py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <span>/</span>
            <Link href="/bundles" className="hover:text-foreground">Bundles</Link>
            <span>/</span>
            <span className="text-foreground">{bundle.name}</span>
          </div>
        </div>
      </div>

      <div className="container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Images */}
          <div>
            <div className="aspect-square bg-muted rounded-lg overflow-hidden mb-4">
              {displayImages[0] ? (
                <img
                  src={displayImages[0]}
                  alt={bundle.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package className="w-24 h-24 text-muted-foreground" />
                </div>
              )}
            </div>
            {displayImages.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {displayImages.slice(1, 5).map((img: string, idx: number) => (
                  <div key={idx} className="aspect-square bg-muted rounded-lg overflow-hidden">
                    <img
                      src={img}
                      alt={`${bundle.name} ${idx + 2}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <div className="flex items-start gap-3 mb-4">
              <h1 className="text-3xl md:text-4xl font-bold">{bundle.name}</h1>
              {bundle.featured && (
                <Badge variant="secondary">Featured</Badge>
              )}
            </div>

            {bundle.shortDescription && (
              <p className="text-lg text-muted-foreground mb-6">
                {bundle.shortDescription}
              </p>
            )}

            {/* Pricing */}
            <Card className="mb-6">
              <CardContent className="p-6">
                {savings > 0 && (
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-lg text-muted-foreground line-through">
                      Regular Price: ${totalPrice.toFixed(2)}
                    </span>
                    <Badge variant="destructive" className="text-sm">
                      Save {savingsPercent}%
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xl font-semibold">Bundle Price:</span>
                  <span className="text-3xl font-bold text-primary">
                    ${bundlePrice.toFixed(2)}
                  </span>
                </div>
                {savings > 0 && (
                  <p className="text-sm text-green-600 text-right">
                    You save ${savings.toFixed(2)}!
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Add to Cart */}
            <Button
              size="lg"
              className="w-full mb-6"
              onClick={handleAddBundleToCart}
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Add Complete Bundle to Cart
            </Button>

            <Separator className="my-6" />

            {/* What's Included */}
            <div>
              <h2 className="text-2xl font-bold mb-4">What's Included</h2>
              <p className="text-sm text-muted-foreground mb-4">Click on any item to view product details</p>
              <div className="space-y-4">
                {bundle.items?.map((item: any) => (
                  <Link key={item.id} href={`/product/${item.product.productId}`}>
                    <div className="flex gap-4 p-4 border rounded-lg cursor-pointer hover:border-primary hover:bg-accent/50 transition-colors">
                      <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                        {item.product.images?.[0] ? (
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="w-8 h-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold flex items-center gap-2 text-primary hover:underline">
                              <Check className="w-4 h-4 text-green-600" />
                              {item.product.name}
                            </h3>
                            {item.quantity > 1 && (
                              <p className="text-sm text-muted-foreground">
                                Quantity: {item.quantity}
                              </p>
                            )}
                          </div>
                          <span className="text-sm font-medium whitespace-nowrap">
                            ${parseFloat(item.product.price).toFixed(2)}
                            {item.quantity > 1 && ` × ${item.quantity}`}
                          </span>
                        </div>
                        {item.product.shortDescription && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {item.product.shortDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {bundle.description && (
              <>
                <Separator className="my-6" />
                <div>
                  <h2 className="text-2xl font-bold mb-4">Description</h2>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {bundle.description}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
