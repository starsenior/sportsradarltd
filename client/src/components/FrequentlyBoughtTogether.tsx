import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ShoppingCart, Plus, Truck } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { Link } from "wouter";

interface FrequentlyBoughtTogetherProps {
  productId: number;
  mainProduct: {
    id: number;
    productId: string;
    name: string;
    price: number | string;
    salePrice?: number | string | null;
    images?: string[];
  };
}

export default function FrequentlyBoughtTogether({ productId, mainProduct }: FrequentlyBoughtTogetherProps) {
  const { data: bundleData, isLoading } = trpc.bundles.getByProduct.useQuery({ productId });
  const { addItem } = useCart();
  
  // State for checkbox selections (main product + bundle products)
  const [selectedItems, setSelectedItems] = useState<Record<number, boolean>>({});

  // Initialize all items as checked when bundle data loads
  useEffect(() => {
    if (bundleData && bundleData.length > 0) {
      const initialSelections: Record<number, boolean> = {
        [mainProduct.id]: true, // Main product always checked by default
      };
      bundleData.forEach((bundle: any) => {
        if (bundle.product) {
          initialSelections[bundle.product.id] = true;
        }
      });
      setSelectedItems(initialSelections);
    }
  }, [bundleData, mainProduct.id]);

  // Early return after all hooks
  if (isLoading || !bundleData || bundleData.length === 0) {
    return null;
  }

  const mainPrice = typeof mainProduct.price === 'string' ? parseFloat(mainProduct.price) : mainProduct.price;
  const mainSalePrice = mainProduct.salePrice ? (typeof mainProduct.salePrice === 'string' ? parseFloat(mainProduct.salePrice) : mainProduct.salePrice) : null;
  const mainEffectivePrice = mainSalePrice || mainPrice;

  // Parse images for main product
  let mainProductImages: string[] = [];
  if (mainProduct.images) {
    if (typeof mainProduct.images === 'string') {
      try {
        mainProductImages = JSON.parse(mainProduct.images);
      } catch (e) {
        mainProductImages = [];
      }
    } else if (Array.isArray(mainProduct.images)) {
      mainProductImages = mainProduct.images;
    }
  }

  // Remove duplicate products
  const uniqueBundles = bundleData.filter((bundle: any, index: number, self: any[]) => 
    index === self.findIndex((b: any) => b.product?.id === bundle.product?.id)
  );
  
  const bundleItems = uniqueBundles.map((bundle: any) => {
    const bundleProduct = bundle.product;
    const bundlePrice = typeof bundleProduct.price === 'string' ? parseFloat(bundleProduct.price) : bundleProduct.price;
    const bundleSalePrice = bundleProduct.salePrice ? (typeof bundleProduct.salePrice === 'string' ? parseFloat(bundleProduct.salePrice) : bundleProduct.salePrice) : null;
    
    let productImages: string[] = [];
    if (bundleProduct.images) {
      if (typeof bundleProduct.images === 'string') {
        try {
          productImages = JSON.parse(bundleProduct.images);
        } catch (e) {
          productImages = [];
        }
      } else if (Array.isArray(bundleProduct.images)) {
        productImages = bundleProduct.images;
      }
    }

    return {
      ...bundleProduct,
      discountPercent: bundle.discountPercent || 0,
      parsedImages: productImages,
      effectivePrice: bundleSalePrice || bundlePrice,
    };
  });

  // Calculate total price based on SELECTED items only
  const selectedBundleItems = bundleItems.filter(item => selectedItems[item.id]);
  const mainProductSelected = selectedItems[mainProduct.id];
  
  const originalTotalPrice = (
    (mainProductSelected ? mainEffectivePrice : 0) + 
    selectedBundleItems.reduce((sum, item) => sum + item.effectivePrice, 0)
  );
  
  // Calculate bundle discount (use the highest discount from all bundles)
  const maxDiscountPercent = Math.max(...bundleItems.map(item => item.discountPercent), 0);
  const bundleDiscount = maxDiscountPercent > 0 ? (originalTotalPrice * maxDiscountPercent / 100) : 0;
  const finalTotalPrice = originalTotalPrice - bundleDiscount;
  
  // Count selected items
  const selectedCount = (mainProductSelected ? 1 : 0) + selectedBundleItems.length;

  const handleAddAllToCart = () => {
    if (selectedCount === 0) {
      toast.error('Please select at least one item');
      return;
    }

    // Add main product if selected
    if (mainProductSelected) {
      addItem({
        productId: mainProduct.id,
        name: mainProduct.name,
        price: mainEffectivePrice,
        image: mainProductImages[0],
        category: 'bundle',
        freeShipping: true, // Bundle items get free shipping
      });
    }

    // Add only selected bundle products
    selectedBundleItems.forEach((bundleProduct) => {
      addItem({
        productId: bundleProduct.id,
        name: bundleProduct.name,
        price: bundleProduct.effectivePrice,
        image: bundleProduct.parsedImages[0],
        category: bundleProduct.category,
        freeShipping: true, // Bundle items get free shipping
      });
    });

    toast.success(`${selectedCount} item${selectedCount > 1 ? 's' : ''} added to cart!`);
  };

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-2">
        <h2 className="text-lg font-bold">Frequently Bought Together</h2>
        <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-300 flex items-center gap-1">
          <Truck className="h-3 w-3" />
          Free Shipping
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground mb-2">Bundle & Save on Shipping! Get free domestic shipping when you buy these items together.</p>
      
      <Card>
        <CardContent className="p-3">
          {/* Discount Badge - Removed per user request */}

          {/* Products Row - Compact layout for 4 items per line */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {/* Main Product */}
            <div className="flex items-start gap-1">
              <Checkbox
                checked={selectedItems[mainProduct.id] || false}
                onCheckedChange={(checked) => {
                  setSelectedItems(prev => ({ ...prev, [mainProduct.id]: checked as boolean }));
                }}
                className="mt-0.5 h-4 w-4"
              />
              <Link href={`/product/${mainProduct.productId}`}>
                <div className="cursor-pointer group">
                  <div className="w-16 h-16 bg-muted rounded overflow-hidden flex items-center justify-center border border-transparent group-hover:border-primary transition-colors">
                    {mainProductImages[0] ? (
                      <img
                        src={mainProductImages[0]}
                        alt={mainProduct.name}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <div className="text-[10px] text-muted-foreground">No Image</div>
                    )}
                  </div>
                </div>
              </Link>
            </div>

            {/* Bundle Products with Plus Signs and Checkboxes */}
            {bundleItems.map((bundleProduct) => (
              <div key={bundleProduct.id} className="flex items-center gap-2">
                <Plus className="text-muted-foreground flex-shrink-0" size={14} />
                <div className="flex items-start gap-1">
                  <Checkbox
                    checked={selectedItems[bundleProduct.id] || false}
                    onCheckedChange={(checked) => {
                      setSelectedItems(prev => ({ ...prev, [bundleProduct.id]: checked as boolean }));
                    }}
                    className="mt-0.5 h-4 w-4"
                  />
                  <Link href={`/product/${bundleProduct.productId}`}>
                    <div className="cursor-pointer group">
                      <div className="w-16 h-16 bg-muted rounded overflow-hidden flex items-center justify-center border border-transparent group-hover:border-primary transition-colors">
                        {bundleProduct.parsedImages[0] ? (
                          <img
                            src={bundleProduct.parsedImages[0]}
                            alt={bundleProduct.name}
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <div className="text-[10px] text-muted-foreground">No Image</div>
                        )}
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Price and Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex-1">
              <div className="text-xs text-muted-foreground">
                Total for {selectedCount} item{selectedCount !== 1 ? 's' : ''}:
              </div>
              {maxDiscountPercent > 0 ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-sm text-muted-foreground line-through">
                    ${originalTotalPrice.toFixed(2)}
                  </div>
                  <div className="text-lg font-bold text-primary">
                    ${finalTotalPrice.toFixed(2)}
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Save ${bundleDiscount.toFixed(2)}
                  </Badge>
                </div>
              ) : (
                <div className="text-lg font-bold text-primary">
                  ${originalTotalPrice.toFixed(2)}
                </div>
              )}
            </div>
            <Button 
              size="sm"
              onClick={handleAddAllToCart}
              className="w-full sm:w-auto"
            >
              <ShoppingCart className="mr-2 h-4 w-4" />
              Add All to Cart
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
