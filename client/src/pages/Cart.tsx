import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, Minus, Calendar, Package } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Cart() {
  const { 
    items, 
    removeItem, 
    updateQuantity, 
    totalPrice,
    rentalItems,
    removeRentalItem,
    totalRentalSubtotal,
    totalRentalDeposit,
    totalRentalGrandTotal,
    hasRentals,
    hasPurchases,
    combinedItemCount
  } = useCart();

  const isEmpty = combinedItemCount === 0;

  if (isEmpty) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-6 sm:py-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">Shopping Cart</h1>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground mb-4 text-sm sm:text-base">Your cart is empty</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button asChild>
                  <Link href="/products">Shop Products</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/rentals">Browse Rentals</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      <main className="flex-1 container py-4 sm:py-6 md:py-8">
        <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 md:mb-8">Shopping Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-6">
            {/* Rental Items Section */}
            {hasRentals && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-semibold">Rental Items</h2>
                  <Badge variant="secondary">{rentalItems.length}</Badge>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  {rentalItems.map((rental) => (
                    <Card key={rental.id}>
                      <CardContent className="p-3 sm:p-4 md:pt-6">
                        <div className="flex gap-3 sm:gap-4">
                          {/* Product Image */}
                          <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                            {rental.image ? (
                              <img
                                src={rental.image}
                                alt={rental.name}
                                className="w-full h-full object-contain bg-white p-1"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-[10px] sm:text-xs">
                                No Image
                              </div>
                            )}
                          </div>

                          {/* Product Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-bold text-sm sm:text-base md:text-lg mb-0.5 sm:mb-1 line-clamp-2">
                                  {rental.name}
                                </h3>
                                <Badge variant="outline" className="mb-2">Rental</Badge>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeRentalItem(rental.id)}
                                className="text-destructive hover:text-destructive h-7 sm:h-8 px-1 sm:px-2"
                              >
                                <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>
                            
                            <div className="text-xs sm:text-sm text-muted-foreground space-y-1">
                              <p>
                                <span className="font-medium">Period:</span>{' '}
                                {new Date(rental.startDate).toLocaleDateString()} - {new Date(rental.endDate).toLocaleDateString()}
                              </p>
                              <p>
                                <span className="font-medium">Duration:</span>{' '}
                                {rental.rentalDays} days ({rental.rentalType} rate)
                              </p>
                              {rental.accessories.length > 0 && (
                                <p>
                                  <span className="font-medium">Accessories:</span>{' '}
                                  {rental.accessories.map(a => a.accessoryName).join(', ')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Rental Pricing Breakdown */}
                        <div className="mt-3 pt-3 border-t text-sm">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Rental Fee</span>
                            <span>${rental.subtotal.toFixed(2)}</span>
                          </div>
                          {rental.accessories.length > 0 && (
                            <div className="flex justify-between text-muted-foreground">
                              <span>Accessories</span>
                              <span>${rental.accessories.reduce((sum, a) => sum + a.subtotal, 0).toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-muted-foreground">
                            <span>Security Deposit</span>
                            <span>${rental.deposit.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between font-semibold mt-1 pt-1 border-t">
                            <span>Subtotal</span>
                            <span>
                              ${(rental.subtotal + rental.accessories.reduce((sum, a) => sum + a.subtotal, 0) + rental.deposit).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Purchase Items Section */}
            {hasPurchases && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Package className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-semibold">Purchase Items</h2>
                  <Badge variant="secondary">{items.length}</Badge>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  {items.map((item) => (
                    <Card key={item.productId}>
                      <CardContent className="p-3 sm:p-4 md:pt-6">
                        <div className="flex gap-3 sm:gap-4">
                          {/* Product Image */}
                          <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-[10px] sm:text-xs">
                                No Image
                              </div>
                            )}
                          </div>

                          {/* Product Info */}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-sm sm:text-base md:text-lg mb-0.5 sm:mb-1 line-clamp-2">{item.name}</h3>
                            <p className="text-muted-foreground text-xs sm:text-sm mb-2">
                              ${item.price.toFixed(2)} each
                            </p>

                            {/* Quantity Controls */}
                            <div className="flex items-center gap-1 sm:gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              >
                                <Minus className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                              <span className="w-8 sm:w-12 text-center font-semibold text-sm sm:text-base">
                                {item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              >
                                <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Price & Remove */}
                          <div className="text-right flex flex-col justify-between items-end">
                            <p className="font-bold text-sm sm:text-base md:text-lg">
                              ${(item.price * item.quantity).toFixed(2)}
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(item.productId)}
                              className="text-destructive hover:text-destructive h-7 sm:h-8 px-1 sm:px-2 text-xs sm:text-sm"
                            >
                              <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                              <span className="hidden sm:inline">Remove</span>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-20">
              <CardContent className="p-4 sm:pt-6">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold mb-3 sm:mb-4">Order Summary</h2>
                
                <div className="space-y-2 mb-3 sm:mb-4">
                  {/* Rental Summary */}
                  {hasRentals && (
                    <>
                      <div className="text-sm font-medium text-muted-foreground mb-1">Rentals</div>
                      <div className="flex justify-between text-sm sm:text-base">
                        <span>Rental Fees</span>
                        <span>${totalRentalSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm sm:text-base">
                        <span>Security Deposits</span>
                        <span>${totalRentalDeposit.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm sm:text-base font-medium">
                        <span>Rental Total</span>
                        <span>${totalRentalGrandTotal.toFixed(2)}</span>
                      </div>
                    </>
                  )}

                  {/* Purchase Summary */}
                  {hasPurchases && (
                    <>
                      {hasRentals && <Separator className="my-2" />}
                      <div className="text-sm font-medium text-muted-foreground mb-1">Purchases</div>
                      <div className="flex justify-between text-sm sm:text-base">
                        <span>Products Subtotal</span>
                        <span>${totalPrice.toFixed(2)}</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between text-xs sm:text-sm text-muted-foreground">
                    <span>Shipping:</span>
                    <span>Calculated at checkout</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm text-muted-foreground">
                    <span>Tax:</span>
                    <span>Calculated at checkout</span>
                  </div>
                </div>

                <div className="border-t pt-3 sm:pt-4 mb-4 sm:mb-6">
                  <div className="flex justify-between text-base sm:text-lg md:text-xl font-bold">
                    <span>Estimated Total:</span>
                    <span>${(totalPrice + totalRentalGrandTotal).toFixed(2)}</span>
                  </div>
                  {hasRentals && (
                    <p className="text-xs text-muted-foreground mt-1">
                      * Rental deposits are refundable upon equipment return
                    </p>
                  )}
                </div>

                {/* Warning about prepaid cards for rentals */}
                {hasRentals && (
                  <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                      <strong>Note:</strong> Prepaid cards are not accepted for rental orders. A credit or debit card is required.
                    </p>
                  </div>
                )}

                <Button className="w-full text-sm sm:text-base" size="default" asChild>
                  <Link href="/checkout">
                    Proceed to Checkout
                  </Link>
                </Button>

                <div className="flex flex-col sm:flex-row gap-2 mt-2">
                  <Button variant="outline" className="flex-1 text-sm sm:text-base" asChild>
                    <Link href="/products">
                      Shop Products
                    </Link>
                  </Button>
                  <Button variant="outline" className="flex-1 text-sm sm:text-base" asChild>
                    <Link href="/rentals">
                      Browse Rentals
                    </Link>
                  </Button>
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
