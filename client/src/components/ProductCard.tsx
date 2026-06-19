import { Link } from 'wouter';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Eye, ShoppingCart } from 'lucide-react';

interface ProductCardProps {
  product: {
    id: number;
    productId: string;
    name: string;
    price: string | number;
    salePrice?: string | number | null;
    discountPercent?: string | number | null;
    shortDescription?: string | null;
    images?: string | string[];
    inStock?: boolean;
  };
  size?: 'small' | 'medium' | 'large';
  showAddToCart?: boolean;
  onAddToCart?: () => void;
}

export function ProductCard({ 
  product, 
  size = 'medium',
  showAddToCart = false,
  onAddToCart 
}: ProductCardProps) {
  // Parse price values
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;
  const discountPercent = product.discountPercent ? parseFloat(String(product.discountPercent)) : null;
  
  // Parse images
  let imageArray: string[] = [];
  if (product.images) {
    try {
      imageArray = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
    } catch (e) {
      console.error('Failed to parse product images:', e);
    }
  }

  // Calculate savings
  const savings = salePrice ? price - salePrice : 0;
  const isOnSale = salePrice && salePrice < price;
  
  // Determine badge text - show % if available, otherwise show dollar amount
  const badgeText = discountPercent 
    ? `${discountPercent}% OFF` 
    : `$${savings.toFixed(0)} OFF`;

  return (
    <Link href={`/product/${product.productId}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col group">
        <div className="relative aspect-square bg-white">
          {imageArray[0] ? (
            <div className="absolute inset-0 flex items-center justify-center p-2 sm:p-3 md:p-4">
              <img
                src={imageArray[0]}
                alt={product.name}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
              No image
            </div>
          )}
          
          {/* Sale Badge */}
          {isOnSale && (
            <div className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-red-600 text-white rounded-full font-bold shadow-lg z-10 text-[9px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1">
              {badgeText}
            </div>
          )}
        </div>
        
        <div className="flex-1 flex flex-col p-2 sm:p-3">
          <h3 className="text-[11px] sm:text-xs md:text-sm font-semibold mb-1 leading-tight line-clamp-2">
            {product.name}
          </h3>
          
          {product.shortDescription && size !== 'small' && (
            <p className="text-[10px] sm:text-xs text-muted-foreground line-clamp-2 flex-1 mb-1 sm:mb-2 hidden sm:block">
              {product.shortDescription}
            </p>
          )}
          
          <div className="mt-auto">
            <div className="flex items-baseline gap-1 mb-1.5 flex-wrap">
              {isOnSale ? (
                <>
                  <span className="font-bold text-red-600 text-xs sm:text-sm md:text-base">
                    ${salePrice.toFixed(2)}
                  </span>
                  <span className="text-muted-foreground line-through text-[10px] sm:text-xs">
                    ${price.toFixed(2)}
                  </span>
                </>
              ) : (
                <span className="font-bold text-xs sm:text-sm md:text-base">${price.toFixed(2)}</span>
              )}
            </div>
            
            {showAddToCart ? (
              <div className="flex gap-1 sm:gap-2">
                <Button 
                  className="flex-1 text-[10px] sm:text-xs h-7 sm:h-8 px-1 sm:px-2" 
                  variant="outline"
                  onClick={(e) => {
                    e.preventDefault();
                    // View will be handled by Link
                  }}
                >
                  <Eye className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                  <span className="hidden sm:inline">View</span>
                </Button>
                <Button 
                  className="flex-1 text-[10px] sm:text-xs h-7 sm:h-8 px-1 sm:px-2"
                  onClick={(e) => {
                    e.preventDefault();
                    onAddToCart?.();
                  }}
                >
                  <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Add</span>
                </Button>
              </div>
            ) : (
              <Button className="w-full text-[10px] sm:text-xs h-7 sm:h-8" variant="default">
                <span className="sm:hidden">View</span>
                <span className="hidden sm:inline">View Details</span>
              </Button>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
