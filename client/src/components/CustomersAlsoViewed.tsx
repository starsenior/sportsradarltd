import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Eye } from "lucide-react";

interface CustomersAlsoViewedProps {
  productId: number;
}

export default function CustomersAlsoViewed({ productId }: CustomersAlsoViewedProps) {
  const { data: relatedProducts, isLoading } = trpc.productViews.getRelatedProducts.useQuery({ 
    productId,
    limit: 6 
  });

  if (isLoading || !relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="mt-12">
      <div className="flex items-center gap-2 mb-4">
        <Eye className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Customers Also Viewed</h2>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {relatedProducts.map((product: any) => {
          // Parse images
          let productImages: string[] = [];
          if (product.images) {
            if (typeof product.images === 'string') {
              try {
                productImages = JSON.parse(product.images);
              } catch (e) {
                productImages = [];
              }
            } else if (Array.isArray(product.images)) {
              productImages = product.images;
            }
          }

          const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
          const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;
          const effectivePrice = salePrice || price;

          return (
            <Link key={product.id} href={`/product/${product.productId}`}>
              <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
                <CardContent className="p-4">
                  <div className="aspect-square bg-muted rounded-lg overflow-hidden mb-3 flex items-center justify-center">
                    {productImages[0] ? (
                      <img
                        src={productImages[0]}
                        alt={product.name}
                        className="w-full h-full object-contain p-2"
                      />
                    ) : (
                      <div className="text-xs text-muted-foreground">No Image</div>
                    )}
                  </div>
                  <h3 className="font-semibold text-sm mb-2 line-clamp-2 min-h-[2.5rem]">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    {salePrice ? (
                      <>
                        <span className="text-sm text-muted-foreground line-through">
                          ${price.toFixed(2)}
                        </span>
                        <span className="text-lg font-bold text-primary">
                          ${effectivePrice.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="text-lg font-bold text-primary">
                        ${effectivePrice.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <Button variant="outline" size="sm" className="w-full mt-3">
                    View Details
                  </Button>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
