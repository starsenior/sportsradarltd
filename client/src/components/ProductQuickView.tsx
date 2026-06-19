import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

interface Product {
  id: number;
  productId?: string;
  name: string;
  price: string | number;
  salePrice?: string | number | null;
  shortDescription?: string;
  description?: string;
  imageUrl?: string;
  images?: string | string[];
  category?: string;
  inStock?: boolean;
  buildToOrder?: boolean;
  handlingDays?: number;
  handlingTimeUnit?: string;
  freeShipping?: boolean;
}

interface ProductQuickViewProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ProductQuickView({ product, open, onOpenChange }: ProductQuickViewProps) {
  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState(0);

  if (!product) return null;

  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const salePrice = product.salePrice ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice) : null;
  const displayPrice = salePrice || price;

  // Parse images - handle both array and comma-separated string formats
  const imageUrls = product.images
    ? (Array.isArray(product.images)
        ? product.images.filter(Boolean)
        : product.images.split(',').map(url => url.trim()).filter(Boolean))
    : product.imageUrl
    ? [product.imageUrl]
    : [];

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: displayPrice,
      image: imageUrls[0] || '/placeholder.png',
      category: product.category || 'Uncategorized',
      freeShipping: product.freeShipping || false,
    });
    toast.success(`${product.name} added to cart!`);
  };

  const handleViewFullDetails = () => {
    onOpenChange(false);
    window.location.href = `/product/${product.productId || product.id}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold pr-8">{product.name}</DialogTitle>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-6 mt-4">
          {/* Left Column - Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="aspect-square bg-white rounded-lg overflow-hidden border flex items-center justify-center p-4">
              {imageUrls.length > 0 ? (
                <img
                  src={imageUrls[selectedImage]}
                  alt={product.name}
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <div className="text-muted-foreground">No Image</div>
              )}
            </div>

            {/* Thumbnail Gallery */}
            {imageUrls.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {imageUrls.map((url, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square bg-white rounded border-2 overflow-hidden hover:border-primary transition ${
                      selectedImage === index ? 'border-primary' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} view ${index + 1}`}
                      className="w-full h-full object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column - Details */}
          <div className="space-y-4">
            {/* Price */}
            <div>
              {salePrice ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-primary">
                    ${salePrice.toFixed(2)}
                  </span>
                  <span className="text-xl text-muted-foreground line-through">
                    ${price.toFixed(2)}
                  </span>
                  <Badge variant="destructive">Sale</Badge>
                </div>
              ) : (
                <span className="text-3xl font-bold">
                  ${price.toFixed(2)}
                </span>
              )}
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              {product.inStock && (
                <Badge variant="default" className="bg-green-600">
                  In Stock
                </Badge>
              )}
              {product.buildToOrder && product.handlingDays && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-300">
                  Build to Order - Ships in {product.handlingDays} {product.handlingTimeUnit || 'days'}
                </Badge>
              )}
              {product.freeShipping && (
                <Badge variant="outline" className="border-blue-500 text-blue-700">
                  Free Shipping
                </Badge>
              )}
            </div>

            {/* Category */}
            {product.category && (
              <div className="text-sm text-muted-foreground">
                Category: <span className="font-medium">{product.category}</span>
              </div>
            )}

            {/* Short Description */}
            {product.shortDescription && (
              <p className="text-base leading-relaxed">{product.shortDescription}</p>
            )}

            {/* Description */}
            {product.description && (
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-6">
                  {product.description}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-4">
              <Button onClick={handleAddToCart} size="lg" className="w-full">
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
              <Button onClick={handleViewFullDetails} variant="outline" size="lg" className="w-full">
                View Full Details
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
