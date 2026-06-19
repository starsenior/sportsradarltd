import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  ArrowRight,
  Package,
  Check,
  ShoppingCart,
  ShoppingBag
} from 'lucide-react';

interface RentalDetails {
  productId: number;
  productProductId: string;
  rentalProductId: number;
  rentalType: 'daily' | 'weekly';
  startDate: string;
  rentalDays: number;
  endDate: string;
  dailyRate: number;
  weeklyRate: number;
  deposit: number;
  subtotal: number;
  purchasePrice: number;
  productName: string;
  productImage: string;
}

interface SelectedAccessory {
  bundleId: number;
  accessoryProductId: number;
  accessoryName: string;
  accessoryImage: string;
  dailyRate: number;
  weeklyRate: number;
  subtotal: number;
}

export default function RentalAccessoriesPage() {
  const { productId } = useParams();
  const [, setLocation] = useLocation();
  const { addRentalItem } = useCart();
  
  const [rentalDetails, setRentalDetails] = useState<RentalDetails | null>(null);
  const [selectedAccessories, setSelectedAccessories] = useState<SelectedAccessory[]>([]);

  useEffect(() => {
    const stored = sessionStorage.getItem('rentalDetails');
    if (stored) {
      setRentalDetails(JSON.parse(stored));
    } else {
      setLocation(`/rent/${productId}`);
    }
  }, [productId, setLocation]);

  const { data: bundles, isLoading: bundlesLoading } = trpc.rental.getBundles.useQuery(
    rentalDetails ? { rentalProductId: rentalDetails.rentalProductId } : undefined,
    { enabled: !!rentalDetails }
  );
  
  // The bundles are already filtered by mainProductId (which is rentalProductId) in the backend query
  // No need to filter again - the backend returns bundles where mainProductId matches rentalProductId
  const availableBundles = bundles || [];

  const { data: products } = trpc.products.getAll.useQuery();
  const { data: rentalProducts } = trpc.rental.getProducts.useQuery();

  const toggleAccessory = (bundle: typeof availableBundles[0]) => {
    const accessoryProduct = products?.find(p => p.id === bundle.accessoryProductId);
    const accessoryRentalProduct = rentalProducts?.find(rp => rp.productId === bundle.accessoryProductId);
    
    if (!accessoryProduct || !accessoryRentalProduct || !rentalDetails) return;

    const isSelected = selectedAccessories.some(a => a.bundleId === bundle.id);
    
    if (isSelected) {
      setSelectedAccessories(prev => prev.filter(a => a.bundleId !== bundle.id));
    } else {
      const dailyRate = Number(accessoryRentalProduct.dailyRate);
      const weeklyRate = Number(accessoryRentalProduct.weeklyRate);
      
      let subtotal = 0;
      if (rentalDetails.rentalType === 'weekly') {
        const weeks = Math.ceil(rentalDetails.rentalDays / 7);
        subtotal = weeks * weeklyRate;
      } else {
        subtotal = rentalDetails.rentalDays * dailyRate;
      }
      
      setSelectedAccessories(prev => [...prev, {
        bundleId: bundle.id,
        accessoryProductId: bundle.accessoryProductId,
        accessoryName: accessoryProduct.name,
        accessoryImage: accessoryProduct.images?.[0] || '',
        dailyRate,
        weeklyRate,
        subtotal,
      }]);
    }
  };

  const calculateTotals = () => {
    if (!rentalDetails) return { mainSubtotal: 0, accessoriesSubtotal: 0, totalSubtotal: 0, deposit: 0, grandTotal: 0 };
    
    const mainSubtotal = rentalDetails.subtotal;
    const accessoriesSubtotal = selectedAccessories.reduce((sum, a) => sum + a.subtotal, 0);
    const totalSubtotal = mainSubtotal + accessoriesSubtotal;
    const deposit = rentalDetails.deposit;
    const grandTotal = totalSubtotal + deposit;
    
    return { mainSubtotal, accessoriesSubtotal, totalSubtotal, deposit, grandTotal };
  };

  const totals = calculateTotals();

  // Add rental to cart and continue shopping
  const handleAddToCartAndContinue = () => {
    if (!rentalDetails) return;
    
    // Add rental item to cart
    addRentalItem({
      productId: rentalDetails.productId,
      productProductId: rentalDetails.productProductId,
      rentalProductId: rentalDetails.rentalProductId,
      name: rentalDetails.productName,
      image: rentalDetails.productImage,
      rentalType: rentalDetails.rentalType,
      startDate: rentalDetails.startDate,
      rentalDays: rentalDetails.rentalDays,
      endDate: rentalDetails.endDate,
      dailyRate: rentalDetails.dailyRate,
      weeklyRate: rentalDetails.weeklyRate,
      deposit: rentalDetails.deposit,
      subtotal: rentalDetails.subtotal,
      purchasePrice: rentalDetails.purchasePrice,
      accessories: selectedAccessories,
    });
    
    // Clear session storage
    sessionStorage.removeItem('rentalDetails');
    sessionStorage.removeItem('rentalContractData');
    
    toast.success('Rental added to cart!');
    setLocation('/rentals');
  };

  // Proceed directly to contract (existing flow)
  const handleContinueToContract = () => {
    if (!rentalDetails) return;
    
    const contractData = {
      ...rentalDetails,
      selectedAccessories,
      totalSubtotal: totals.totalSubtotal,
      grandTotal: totals.grandTotal,
    };
    
    sessionStorage.setItem('rentalContractData', JSON.stringify(contractData));
    setLocation(`/rent/${productId}/contract`);
  };

  const handleBack = () => {
    setLocation(`/rent/${productId}`);
  };

  if (!rentalDetails) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Skeleton className="h-96 w-full" />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8">
        <Button variant="ghost" className="mb-4" onClick={handleBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Product
        </Button>

        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
              <Check className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Product</span>
          </div>
          <div className="w-16 h-0.5 bg-primary mx-2" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
              2
            </div>
            <span className="text-sm font-medium">Accessories</span>
          </div>
          <div className="w-16 h-0.5 bg-muted mx-2" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-semibold">
              3
            </div>
            <span className="text-sm text-muted-foreground">Contract</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Bundle Accessories
                </CardTitle>
                <CardDescription>
                  Add accessories to your rental for a complete setup
                </CardDescription>
              </CardHeader>
              <CardContent>
                {bundlesLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                ) : availableBundles.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      No accessories available for this product.
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">
                      You can proceed to checkout or continue shopping.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {availableBundles.map(bundle => {
                      const accessoryProduct = products?.find(p => p.id === bundle.accessoryProductId);
                      const accessoryRentalProduct = rentalProducts?.find(rp => rp.productId === bundle.accessoryProductId);
                      const isSelected = selectedAccessories.some(a => a.bundleId === bundle.id);
                      
                      if (!accessoryProduct || !accessoryRentalProduct) return null;
                      
                      const dailyRate = Number(accessoryRentalProduct.dailyRate);
                      const weeklyRate = Number(accessoryRentalProduct.weeklyRate);
                      
                      return (
                        <div
                          key={bundle.id}
                          className={`border rounded-lg p-4 cursor-pointer transition-all ${
                            isSelected 
                              ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                              : 'hover:border-muted-foreground/50'
                          }`}
                          onClick={() => toggleAccessory(bundle)}
                        >
                          <div className="flex items-start gap-4">
                            <Checkbox checked={isSelected} className="mt-1" />
                            {accessoryProduct.images?.[0] && (
                              <div className="w-20 h-20 bg-white rounded border overflow-hidden flex-shrink-0">
                                <img
                                  src={accessoryProduct.images[0]}
                                  alt={accessoryProduct.name}
                                  className="w-full h-full object-contain p-1"
                                />
                              </div>
                            )}
                            <div className="flex-1">
                              <h4 className="font-semibold">{accessoryProduct.name}</h4>
                              {bundle.bundleDiscount && Number(bundle.bundleDiscount) > 0 && (
                                <Badge variant="secondary" className="mt-1">
                                  {Number(bundle.bundleDiscount)}% Bundle Discount
                                </Badge>
                              )}
                              <p className="text-sm text-muted-foreground mt-1">
                                {accessoryProduct.shortDescription}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-primary">
                                ${dailyRate.toFixed(2)}/day
                              </p>
                              <p className="text-sm text-muted-foreground">
                                ${weeklyRate.toFixed(2)}/week
                              </p>
                              {isSelected && (
                                <p className="text-sm font-medium mt-2">
                                  +${selectedAccessories.find(a => a.bundleId === bundle.id)?.subtotal.toFixed(2)}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <Separator className="my-6" />

                {/* Action Buttons */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button variant="outline" onClick={handleBack} className="flex-1">
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={handleAddToCartAndContinue}
                      className="flex-1"
                    >
                      <ShoppingBag className="mr-2 h-4 w-4" />
                      Add to Cart & Continue Shopping
                    </Button>
                  </div>
                  <Button 
                    size="lg" 
                    onClick={handleContinueToContract}
                    className="w-full"
                  >
                    Proceed to Contract & Checkout
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-3 mb-4">
                  {rentalDetails.productImage && (
                    <div className="w-16 h-16 bg-white rounded border overflow-hidden flex-shrink-0">
                      <img
                        src={rentalDetails.productImage}
                        alt={rentalDetails.productName}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{rentalDetails.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {rentalDetails.rentalDays} days • {rentalDetails.rentalType} rate
                    </p>
                    <p className="text-sm font-medium mt-1">
                      ${rentalDetails.subtotal.toFixed(2)}
                    </p>
                  </div>
                </div>

                {selectedAccessories.length > 0 && (
                  <>
                    <Separator className="my-4" />
                    <p className="text-sm font-medium mb-2">Accessories</p>
                    {selectedAccessories.map(accessory => (
                      <div key={accessory.bundleId} className="flex items-start gap-3 mb-3">
                        {accessory.accessoryImage && (
                          <div className="w-12 h-12 bg-white rounded border overflow-hidden flex-shrink-0">
                            <img
                              src={accessory.accessoryImage}
                              alt={accessory.accessoryName}
                              className="w-full h-full object-contain p-1"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="text-sm">{accessory.accessoryName}</p>
                          <p className="text-sm font-medium">
                            +${accessory.subtotal.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                <Separator className="my-4" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Main Product</span>
                    <span>${totals.mainSubtotal.toFixed(2)}</span>
                  </div>
                  {selectedAccessories.length > 0 && (
                    <div className="flex justify-between">
                      <span>Accessories ({selectedAccessories.length})</span>
                      <span>${totals.accessoriesSubtotal.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Security Deposit</span>
                    <span>${totals.deposit.toFixed(2)}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total</span>
                    <span className="text-primary">${totals.grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground">Rental Period</p>
                  <p className="text-sm font-medium">
                    {new Date(rentalDetails.startDate).toLocaleDateString()} - {new Date(rentalDetails.endDate).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ({rentalDetails.rentalDays} days)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
