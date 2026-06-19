import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Calendar, ArrowLeft, Package, ShoppingCart, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { Link, useParams } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { generateArticleSchema, generateBreadcrumbSchema, injectSchema } from "@/lib/schema";
import { useEffect } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import SEO from "@/components/SEO";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function ApplicationDetail() {
  const params = useParams();
  const slug = params.slug || "";
  const { addItem } = useCart();
  const [expandedBundles, setExpandedBundles] = useState<Set<number>>(new Set());

  const { data: note, isLoading, error } = trpc.applicationNotes.getBySlug.useQuery({ slug });
  const { data: products } = trpc.applicationNotes.getProducts.useQuery(
    { applicationNoteId: note?.id || 0 },
    { enabled: !!note?.id }
  );

  const { data: sections } = trpc.applicationNotes.getSections.useQuery(
    { applicationNoteId: note?.id || 0 },
    { enabled: !!note?.id }
  );

  // Fetch recommended bundles for this application
  const { data: recommendedBundles } = trpc.packageBundles.getByApplicationId.useQuery(
    { applicationId: note?.id || 0 },
    { enabled: !!note?.id }
  );

  const toggleBundle = (bundleId: number) => {
    setExpandedBundles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(bundleId)) {
        newSet.delete(bundleId);
      } else {
        newSet.add(bundleId);
      }
      return newSet;
    });
  };

  const handleAddToCart = (product: any) => {
    const images = product.images ? 
      (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) 
      : [];
    addItem({
      productId: product.id,
      name: product.name,
      price: parseFloat(product.price),
      quantity: 1,
      image: images[0] || "",
      category: product.category,
    });
    toast.success(`${product.name} added to cart`);
  };

  const handleAddBundleToCart = (bundle: any) => {
    if (!bundle.items || bundle.items.length === 0) {
      toast.error("This bundle has no products");
      return;
    }

    // Add each product in the bundle to cart
    bundle.items.forEach((item: any) => {
      const product = item.product;
      if (!product) return;
      
      const images = product.images ? 
        (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) 
        : [];
      
      addItem({
        productId: product.id,
        name: product.name,
        price: parseFloat(product.price),
        quantity: item.quantity,
        image: images[0] || "",
        category: product.category,
      });
    });

    toast.success(`${bundle.name} added to cart!`);
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Calculate bundle pricing
  const calculateBundlePrice = (bundle: any) => {
    if (!bundle.items || bundle.items.length === 0) return { original: 0, final: 0, savings: 0 };
    
    let originalPrice = 0;
    bundle.items.forEach((item: any) => {
      const price = parseFloat(item.product?.price || 0);
      originalPrice += price * item.quantity;
    });

    let finalPrice = originalPrice;
    if (bundle.pricingType === "percentage" && bundle.discountPercent) {
      finalPrice = originalPrice * (1 - bundle.discountPercent / 100);
    } else if (bundle.pricingType === "fixed" && bundle.bundlePrice) {
      finalPrice = parseFloat(bundle.bundlePrice);
    }

    return {
      original: originalPrice,
      final: finalPrice,
      savings: originalPrice - finalPrice,
    };
  };

  // Get product image
  const getProductImage = (product: any) => {
    if (!product) return "";
    const images = product.images ? 
      (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) 
      : [];
    return images[0] || "";
  };

  // Inject article and breadcrumb schema
  useEffect(() => {
    if (!note) return;
    
    const articleSchema = generateArticleSchema({
      title: note.title,
      excerpt: note.excerpt,
      content: note.content,
      featuredImage: note.featuredImage,
      publishedAt: note.publishedAt,
      slug: note.slug
    });
    
    const breadcrumbSchema = generateBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Applications", url: "/applications" },
      { name: note.title, url: `/applications/${note.slug}` }
    ]);
    
    const cleanup1 = injectSchema(articleSchema);
    const cleanup2 = injectSchema(breadcrumbSchema);
    
    return () => {
      cleanup1?.();
      cleanup2?.();
    };
  }, [note]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Application Not Found</h1>
            <Link href="/applications">
              <Button>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Applications
              </Button>
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title={note.metaTitle || `${note.title} | Sports Radar Ltd`}
        description={note.metaDescription || note.excerpt || `Learn about ${note.title} with Sports Radar Ltd professional speed measurement systems.`}
        keywords={note.metaKeywords || note.title}
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Image - Full Width */}
        {note.heroImage && (
          <div className="w-full h-48 overflow-hidden bg-gray-100">
            <img
              src={note.heroImage}
              alt={note.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Main Content */}
        <article className="py-12">
          <div className="container">
            {/* Breadcrumb Navigation */}
            <Breadcrumb
              items={[
                { name: "Applications", url: "/applications" },
                { name: note.title, url: `/applications/${note.slug}` }
              ]}
            />

            {/* Back Button */}
            <Link href="/applications">
              <Button variant="ghost" className="mb-6">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Applications
              </Button>
            </Link>

            {/* THREE COLUMN LAYOUT: Image | Text | Recommended Equipment */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Featured Image (2 cols - 50% smaller) */}
              <div className="lg:col-span-2">
                {note.featuredImage && (
                  <div className="sticky top-4">
                    <img
                      src={note.featuredImage}
                      alt={note.title}
                      className="w-full max-w-[150px] h-auto object-cover rounded-lg shadow-lg"
                    />
                  </div>
                )}
              </div>

              {/* Center Column: Application Content (6 cols - expanded to use freed space) */}
              <div className="lg:col-span-6">
                {/* Title and Meta */}
                <h1 className="text-lg md:text-xl font-bold mb-3">{note.title}</h1>
                {note.publishedAt && (
                  <div className="flex items-center text-muted-foreground text-xs mb-4">
                    <Calendar className="mr-2 h-3 w-3" />
                    <span>{formatDate(note.publishedAt)}</span>
                  </div>
                )}

                {/* Content */}
                <div className="prose prose-xs prose-blue max-w-none text-xs leading-relaxed">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {note.content}
                  </ReactMarkdown>
                </div>
              </div>

              {/* Right Column: Recommended Equipment & Bundles (4 cols) */}
              <div className="lg:col-span-4">
                <div className="sticky top-4 space-y-6">
                  {/* Recommended Equipment - Small Thumbnails */}
                  {products && products.length > 0 && (
                    <Card>
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-lg mb-4">Recommended Equipment</h3>
                        <div className="space-y-3">
                          {products.map((product: any) => {
                            const image = getProductImage(product);
                            return (
                              <Link 
                                key={product.id} 
                                href={`/products/${product.slug || product.id}`}
                                className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
                              >
                                {/* Small Product Thumbnail */}
                                <div className="w-12 h-12 flex-shrink-0 rounded-md overflow-hidden bg-gray-100 border">
                                  {image ? (
                                    <img
                                      src={image}
                                      alt={product.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                                      <Package className="h-5 w-5" />
                                    </div>
                                  )}
                                </div>
                                {/* Product Info */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                                    {product.name}
                                  </p>
                                  <p className="text-sm text-green-600 font-semibold">
                                    ${parseFloat(product.price).toFixed(2)}
                                  </p>
                                </div>
                                <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                              </Link>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Recommended Bundles - Expandable */}
                  {recommendedBundles && recommendedBundles.length > 0 && (
                    <Card>
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-lg mb-4">Recommended Bundles</h3>
                        <div className="space-y-3">
                          {recommendedBundles.map((bundle: any) => {
                            const pricing = calculateBundlePrice(bundle);
                            const isExpanded = expandedBundles.has(bundle.id);
                            
                            return (
                              <Collapsible 
                                key={bundle.id} 
                                open={isExpanded}
                                onOpenChange={() => toggleBundle(bundle.id)}
                              >
                                <div className="border rounded-lg overflow-hidden">
                                  {/* Bundle Header - Clickable to expand */}
                                  <CollapsibleTrigger className="w-full">
                                    <div className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors cursor-pointer">
                                      <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                                        <Package className="h-5 w-5 text-blue-600" />
                                      </div>
                                      <div className="flex-1 text-left min-w-0">
                                        <p className="font-medium text-sm truncate">{bundle.name}</p>
                                        <div className="flex items-center gap-2">
                                          <span className="text-sm text-green-600 font-semibold">
                                            ${pricing.final.toFixed(2)}
                                          </span>
                                          {pricing.savings > 0 && (
                                            <>
                                              <span className="text-xs text-muted-foreground line-through">
                                                ${pricing.original.toFixed(2)}
                                              </span>
                                              <span className="text-xs text-green-600">
                                                Save ${pricing.savings.toFixed(2)}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                      {isExpanded ? (
                                        <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                      )}
                                    </div>
                                  </CollapsibleTrigger>
                                  
                                  {/* Expanded Bundle Items */}
                                  <CollapsibleContent>
                                    <div className="border-t bg-muted/30 p-3">
                                      <p className="text-xs text-muted-foreground mb-2">Includes:</p>
                                      <div className="space-y-2">
                                        {bundle.items?.map((item: any) => {
                                          const product = item.product;
                                          if (!product) return null;
                                          const image = getProductImage(product);
                                          
                                          return (
                                            <Link 
                                              key={item.id}
                                              href={`/products/${product.slug || product.id}`}
                                              className="flex items-center gap-2 p-2 rounded hover:bg-background transition-colors cursor-pointer group"
                                            >
                                              {/* Tiny Product Thumbnail */}
                                              <div className="w-8 h-8 flex-shrink-0 rounded overflow-hidden bg-white border">
                                                {image ? (
                                                  <img
                                                    src={image}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover"
                                                  />
                                                ) : (
                                                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    <Package className="h-3 w-3" />
                                                  </div>
                                                )}
                                              </div>
                                              <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium truncate group-hover:text-primary transition-colors">
                                                  {item.quantity > 1 && <span className="text-muted-foreground">{item.quantity}x </span>}
                                                  {product.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                  ${parseFloat(product.price).toFixed(2)}
                                                </p>
                                              </div>
                                              <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                                            </Link>
                                          );
                                        })}
                                      </div>
                                      
                                      {/* Add Bundle to Cart Button */}
                                      <Button 
                                        size="sm"
                                        className="w-full mt-3" 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleAddBundleToCart(bundle);
                                        }}
                                      >
                                        <ShoppingCart className="mr-2 h-3 w-3" />
                                        Add Bundle to Cart
                                      </Button>
                                    </div>
                                  </CollapsibleContent>
                                </div>
                              </Collapsible>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>

            {/* Application Sections - Full Width Below */}
            {sections && sections.length > 0 && (
              <div className="space-y-12 mt-16 pt-12 border-t">
                <h2 className="text-3xl font-bold mb-8">Solutions & Recommendations</h2>
                {sections.map((section: any, index: number) => {
                  const sectionProducts = section.products || [];
                  return (
                    <div key={section.id || index} className="pb-12 border-b last:border-0">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                        {/* Left: Scenario Image (2 cols - 50% smaller) */}
                        <div className="lg:col-span-2">
                          {section.image && (
                            <img
                              src={section.image}
                              alt={`${note.title} application scenario ${index + 1}`}
                              className="w-full max-w-[150px] h-auto object-cover rounded-lg shadow-md"
                            />
                          )}
                        </div>

                        {/* Center: Description (6 cols - expanded) */}
                        <div className="lg:col-span-6 flex items-center">
                          <div className="prose prose-xs prose-blue">
                            <p className="text-xs leading-relaxed">{section.content}</p>
                          </div>
                        </div>

                        {/* Right: Section Products with Small Thumbnails (4 cols) */}
                        {sectionProducts.length > 0 && (
                          <div className="lg:col-span-4">
                            <Card>
                              <CardContent className="p-4">
                                <h4 className="font-semibold text-sm mb-3">Recommended for this scenario</h4>
                                <div className="space-y-2">
                                  {sectionProducts.map((product: any) => {
                                    const image = getProductImage(product);
                                    return (
                                      <Link 
                                        key={product.id} 
                                        href={`/products/${product.slug || product.id}`}
                                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
                                      >
                                        {/* Small Product Thumbnail */}
                                        <div className="w-10 h-10 flex-shrink-0 rounded overflow-hidden bg-gray-100 border">
                                          {image ? (
                                            <img
                                              src={image}
                                              alt={product.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                              <Package className="h-4 w-4" />
                                            </div>
                                          )}
                                        </div>
                                        {/* Product Info */}
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium text-xs truncate group-hover:text-primary transition-colors">
                                            {product.name}
                                          </p>
                                          <p className="text-xs text-green-600 font-semibold">
                                            ${parseFloat(product.price).toFixed(2)}
                                          </p>
                                        </div>
                                        <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                      </Link>
                                    );
                                  })}
                                </div>
                              </CardContent>
                            </Card>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
