import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarClock, Truck, Phone, CheckCircle } from "lucide-react";
import RentalInquiryForm from "@/components/RentalInquiryForm";
import { ProductCard } from "@/components/ProductCard";

export default function Rentals() {
  const { data: rentalProducts, isLoading } = trpc.rental.getProducts.useQuery();

  // Filter to only show products available for standalone rental (not bundle-only accessories)
  const activeRentals = (rentalProducts || []).filter((rp: any) => rp.availableStandalone !== false);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-2 md:py-3">
          <div className="container">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-6 h-6" />
              <h1 className="text-lg md:text-xl font-bold">Equipment Rentals</h1>
            </div>
            <p className="text-xs md:text-sm text-blue-100">
              Need professional speed measurement equipment for a short-term project, event, or training session? Rent our top-quality radar guns and displays at competitive daily and weekly rates.
            </p>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-6 bg-muted/30">
          <div className="container">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <CalendarClock className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Flexible Terms</h3>
                  <p className="text-sm text-muted-foreground">Daily or weekly rates to fit your needs</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Truck className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Fast Shipping</h3>
                  <p className="text-sm text-muted-foreground">Quick delivery with prepaid return labels</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Phone className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Expert Support</h3>
                  <p className="text-sm text-muted-foreground">Technical assistance throughout your rental</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Rental Products */}
        <section className="py-8">
          <div className="container">
            <h2 className="text-2xl font-bold mb-8">Available for Rent</h2>
            
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-48 w-full rounded-lg" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : activeRentals.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  No rental equipment is currently available. Please check back soon or contact us for custom rental arrangements.
                </p>
                <Button asChild>
                  <Link href="/contact">Contact Us</Link>
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
                {activeRentals.map(rental => {
                  const product = rental.product;
                  if (!product) return null;
                  
                  // Parse images
                  let imageArray: string[] = [];
                  if (product.images) {
                    try {
                      imageArray = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
                    } catch (e) {
                      console.error('Failed to parse rental product images:', e);
                    }
                  }
                  
                  return (
                    <Link key={rental.id} href={`/rent/${product.productId}`}>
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
                        </div>
                        
                        <div className="flex-1 flex flex-col p-2 sm:p-3">
                          <h3 className="text-[11px] sm:text-xs md:text-sm font-semibold mb-1 leading-tight line-clamp-2">
                            {product.name}
                          </h3>
                          
                          <div className="mt-auto">
                            <div className="space-y-1 text-xs mb-2 flex-1">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Daily:</span>
                                <span className="font-semibold text-primary">
                                  ${Number(rental.dailyRate).toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Weekly:</span>
                                <span className="font-semibold text-primary">
                                  ${Number(rental.weeklyRate).toFixed(2)}
                                </span>
                              </div>
                            </div>
                            <Button className="w-full text-[10px] sm:text-xs h-7 sm:h-8" onClick={(e) => e.preventDefault()}>
                              <CalendarClock className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                              <span className="hidden sm:inline">Rent Now</span>
                              <span className="sm:hidden">Rent</span>
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )
            }
          </div>
        </section>

        {/* How It Works */}
        <section className="py-8 bg-muted/30">
          <div className="container">
            <h2 className="text-2xl font-bold mb-8 text-center">How Renting Works</h2>
            <div className="grid md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  1
                </div>
                <h3 className="font-semibold mb-2">Choose Equipment</h3>
                <p className="text-sm text-muted-foreground">Select the radar gun or display you need</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  2
                </div>
                <h3 className="font-semibold mb-2">Book Your Dates</h3>
                <p className="text-sm text-muted-foreground">Pick your rental period and complete checkout</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  3
                </div>
                <h3 className="font-semibold mb-2">Receive & Use</h3>
                <p className="text-sm text-muted-foreground">Equipment ships fast with full instructions</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  4
                </div>
                <h3 className="font-semibold mb-2">Easy Return</h3>
                <p className="text-sm text-muted-foreground">Use the prepaid label to ship it back</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-8">
          <div className="container">
            <Card className="bg-primary text-primary-foreground p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Need a Custom Rental Arrangement?</h2>
              <p className="mb-6 opacity-90">
                For long-term rentals, bulk equipment needs, or special events, contact us for custom pricing.
              </p>
              <RentalInquiryForm triggerText="Contact Our Team" />
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
