import { Link } from "wouter";
import { ShoppingCart, Menu, X, AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useState, useEffect } from "react";
import { COMPANY_INFO } from "../../../shared/constants";
import { trpc } from "@/lib/trpc";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function Header() {
  const { combinedItemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const { data: activeSales } = trpc.salesManagement.getActive.useQuery();
  const { data: activeBundles } = trpc.packageBundles.getActive.useQuery();
  const { data: sportsWithProducts } = trpc.products.getSportsWithProducts.useQuery();
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  // Update countdown timer every second
  useEffect(() => {
    if (!activeSales || activeSales.length === 0) return;
    
    const timer = setInterval(() => {
      const sale = activeSales[0];
      const now = new Date().getTime();
      const end = new Date(sale.endDate).getTime();
      const distance = end - now;
      
      if (distance < 0) {
        setTimeRemaining('Sale ended');
        return;
      }
      
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);
      
      if (days > 0) {
        setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeRemaining(`${minutes}m ${seconds}s`);
      }
    }, 1000);
    
    return () => clearInterval(timer);
  }, [activeSales]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setShopOpen(false);
    setSupportOpen(false);
  };

  return (
    <>
      {/* Promotional Banner */}
      {activeSales && activeSales.length > 0 && (
        <Link href="/sale">
          <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white py-2 px-4 text-center cursor-pointer hover:from-red-700 hover:to-orange-700 transition-colors">
            <div className="container flex items-center justify-center gap-2 text-xs sm:text-sm md:text-base font-semibold">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">
                🔥 SALE: Save {activeSales[0].discountPercent ? `${activeSales[0].discountPercent}%` : `up to $${Number(activeSales[0].salePrice).toFixed(2)}`}!
              </span>
              {timeRemaining && (
                <span className="hidden sm:inline whitespace-nowrap">
                  • Ends: <span className="font-bold">{timeRemaining}</span>
                </span>
              )}
            </div>
          </div>
        </Link>
      )}
      
      <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
        <div className="container">
          {/* Top Bar */}
          <div className="flex items-center justify-between py-2 md:py-3 gap-2">
            {/* Logo */}
            <div className="flex items-center cursor-pointer flex-shrink-0" onClick={() => window.location.href = '/'}>
              <img
                src="/logo.jpg"
                alt={COMPANY_INFO.name}
                className="h-8 sm:h-10 md:h-12 w-auto"
              />
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-4">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/">Home</Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1">
                    Shop <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link href="/products" className="w-full cursor-pointer">
                      All Products
                    </Link>
                  </DropdownMenuItem>
                  {sportsWithProducts && sportsWithProducts.map((sport) => (
                    <DropdownMenuItem key={sport} asChild>
                      <Link href={`/sport/${encodeURIComponent(sport)}`} className="w-full cursor-pointer">
                        {sport}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {activeBundles && activeBundles.length > 0 && (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/bundles">Bundles</Link>
                </Button>
              )}
              {activeSales && activeSales.length > 0 && (
                <Button variant="ghost" size="sm" asChild className="text-red-600 hover:text-red-700 font-semibold">
                  <Link href="/sale">Sale 🔥</Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" asChild>
                <Link href="/rentals">Rentals</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/applications">Applications</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/reviews">Reviews</Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1">
                    Support <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link href="/documentation" className="w-full cursor-pointer">
                      Manuals
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/registration" className="w-full cursor-pointer">
                      Product Registration
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/faq" className="w-full cursor-pointer">
                      FAQ
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/contact" className="w-full cursor-pointer">
                      Contact Us
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/policies" className="w-full cursor-pointer">
                      Policies
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/support/rma" className="w-full cursor-pointer">
                      Request RMA
                    </Link>
                  </DropdownMenuItem>

                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/account">Account</Link>
              </Button>
            </nav>

            {/* Cart & Mobile Menu */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button variant="outline" size="sm" className="relative h-9 w-9 p-0" asChild>
                <Link href="/cart">
                  <ShoppingCart className="h-4 w-4" />
                  {combinedItemCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-medium">
                      {combinedItemCount > 9 ? '9+' : combinedItemCount}
                    </span>
                  )}
                </Link>
              </Button>

              {/* Mobile Menu Toggle */}
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="lg:hidden h-9 w-9 p-0"
                  >
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[350px] p-0">
                  <SheetHeader className="p-4 border-b">
                    <SheetTitle className="text-left">Menu</SheetTitle>
                  </SheetHeader>
                  <nav className="flex flex-col overflow-y-auto max-h-[calc(100vh-80px)]">
                    <SheetClose asChild>
                      <Link href="/" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                        Home
                      </Link>
                    </SheetClose>
                    
                    {/* Shop Collapsible */}
                    <Collapsible open={shopOpen} onOpenChange={setShopOpen}>
                      <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-3 hover:bg-accent transition-colors border-b">
                        <span>Shop</span>
                        <ChevronRight className={`h-4 w-4 transition-transform ${shopOpen ? 'rotate-90' : ''}`} />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="bg-muted/50">
                          <SheetClose asChild>
                            <Link href="/products" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              All Products
                            </Link>
                          </SheetClose>
                          {sportsWithProducts && sportsWithProducts.map((sport) => (
                            <SheetClose key={sport} asChild>
                              <Link href={`/sport/${encodeURIComponent(sport)}`} className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                                {sport}
                              </Link>
                            </SheetClose>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>

                    {activeBundles && activeBundles.length > 0 && (
                      <SheetClose asChild>
                        <Link href="/bundles" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                          Bundles
                        </Link>
                      </SheetClose>
                    )}
                    
                    {activeSales && activeSales.length > 0 && (
                      <SheetClose asChild>
                        <Link href="/sale" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b text-red-600 font-semibold">
                          Sale 🔥
                        </Link>
                      </SheetClose>
                    )}
                    
                    <SheetClose asChild>
                      <Link href="/rentals" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                        Rentals
                      </Link>
                    </SheetClose>
                    
                    <SheetClose asChild>
                      <Link href="/applications" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                        Applications
                      </Link>
                    </SheetClose>
                    
                    <SheetClose asChild>
                      <Link href="/reviews" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                        Reviews
                      </Link>
                    </SheetClose>

                    {/* Support Collapsible */}
                    <Collapsible open={supportOpen} onOpenChange={setSupportOpen}>
                      <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-3 hover:bg-accent transition-colors border-b">
                        <span>Support</span>
                        <ChevronRight className={`h-4 w-4 transition-transform ${supportOpen ? 'rotate-90' : ''}`} />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="bg-muted/50">
                          <SheetClose asChild>
                            <Link href="/documentation" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              Manuals
                            </Link>
                          </SheetClose>
                          <SheetClose asChild>
                            <Link href="/registration" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              Product Registration
                            </Link>
                          </SheetClose>
                          <SheetClose asChild>
                            <Link href="/faq" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              FAQ
                            </Link>
                          </SheetClose>
                          <SheetClose asChild>
                            <Link href="/contact" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              Contact Us
                            </Link>
                          </SheetClose>
                          <SheetClose asChild>
                            <Link href="/policies" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              Policies
                            </Link>
                          </SheetClose>
                          <SheetClose asChild>
                            <Link href="/support/rma" className="flex items-center px-6 py-2.5 hover:bg-accent transition-colors text-sm">
                              Request RMA
                            </Link>
                          </SheetClose>

                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                    
                    <SheetClose asChild>
                      <Link href="/account" className="flex items-center px-4 py-3 hover:bg-accent transition-colors border-b">
                        Account
                      </Link>
                    </SheetClose>
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
