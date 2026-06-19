import { Link } from 'wouter';
import { trpc } from '@/lib/trpc';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Loader2, Tag } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';

export function Sale() {
  const { data: products, isLoading } = trpc.products.getOnSale.useQuery();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 md:py-7">
          <div className="container">
            <div className="flex items-center gap-3 mb-2">
              <Tag className="w-8 h-8" />
              <h1 className="text-xl md:text-2xl font-bold">Sale Items</h1>
            </div>
            <p className="text-sm md:text-base text-blue-100">
              Save big on professional radar systems - limited time offers!
            </p>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-16">
          <div className="container">
            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    size="medium"
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <Tag className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-2xl font-semibold mb-2">No Sale Items Available</h2>
                <p className="text-muted-foreground mb-6">
                  Check back soon for great deals on professional radar systems!
                </p>
                <Button asChild>
                  <Link href="/products">Browse All Products</Link>
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}
