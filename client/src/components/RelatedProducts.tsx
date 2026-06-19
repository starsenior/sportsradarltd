import { trpc } from "@/lib/trpc";
import { ProductCard } from "@/components/ProductCard";
import { Sparkles } from "lucide-react";

interface RelatedProductsProps {
  category: string;
  currentProductId: number;
  limit?: number;
}

export default function RelatedProducts({ category, currentProductId, limit = 6 }: RelatedProductsProps) {
  const { data: products, isLoading } = trpc.products.getByCategory.useQuery({ 
    category 
  });

  if (isLoading || !products || products.length === 0) {
    return null;
  }

  // Filter out current product and limit results
  const relatedProducts = products
    .filter((p: any) => p.id !== currentProductId)
    .slice(0, limit);

  if (relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="mt-12">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">You May Also Like</h2>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {relatedProducts.map((product: any) => (
          <ProductCard key={product.id} product={product} size="small" />
        ))}
      </div>
    </div>
  );
}
