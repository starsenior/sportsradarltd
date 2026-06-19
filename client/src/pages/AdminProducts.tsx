import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Package, ArrowLeft, Edit, Trash2, Plus } from "lucide-react";
import ProductEditor from "@/components/ProductEditor";
import ProductCreator from "@/components/ProductCreator";

export default function AdminProducts() {
  const { data: products, isLoading, refetch } = trpc.products.getAll.useQuery();
  const createProductMutation = trpc.products.create.useMutation();
  const updateProductMutation = trpc.products.update.useMutation();
  const deleteProductMutation = trpc.products.delete.useMutation();

  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  const handleEdit = (product: any) => {
    // Parse JSON fields if they're strings
    const parsedProduct = {
      ...product,
      features: typeof product.features === 'string' ? JSON.parse(product.features) : (product.features || []),
      specifications: typeof product.specifications === 'string' ? JSON.parse(product.specifications) : (product.specifications || {}),
      images: typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []),
      videos: typeof product.videos === 'string' ? JSON.parse(product.videos) : (product.videos || []),
      sports: typeof product.sports === 'string' ? JSON.parse(product.sports) : (product.sports || []),
    };
    setEditingProduct(parsedProduct);
    setIsEditorOpen(true);
  };

  const handleSaveEdit = async (data: any) => {
    if (!editingProduct) return;

    await updateProductMutation.mutateAsync({
      id: editingProduct.id,
      data: {
        name: data.name,
        upc: data.upc,
        price: data.price,
        inStock: data.inStock,
        stockStatus: data.stockStatus,
        leadTimeDays: data.leadTimeDays,
        shortDescription: data.shortDescription,
        fullDescription: data.fullDescription,
        features: data.features,
        specifications: data.specifications,
        images: data.images,
        videos: data.videos,
        sports: data.sports,
        hsCode: data.hsCode,
        countryOfOrigin: data.countryOfOrigin,
      }
    });
    toast.success("Product updated successfully");
    setIsEditorOpen(false);
    setEditingProduct(null);
    refetch();
  };

  const handleCloseEditor = () => {
    setIsEditorOpen(false);
    setEditingProduct(null);
  };

  const handleCreateProduct = async (data: any) => {
    await createProductMutation.mutateAsync(data);
    toast.success("Product created successfully");
    setIsCreatorOpen(false);
    refetch();
  };

  const handleCloseCreator = () => {
    setIsCreatorOpen(false);
  };

  const handleDelete = async (productId: number, productName: string) => {
    if (!confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteProductMutation.mutateAsync({ id: productId });
      toast.success("Product deleted successfully");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete product");
    }
  };

  // Show full-screen creator when adding new product
  if (isCreatorOpen) {
    return (
      <ProductCreator
        onSave={handleCreateProduct}
        onClose={handleCloseCreator}
        isSaving={createProductMutation.isPending}
      />
    );
  }

  // Show full-screen editor when editing
  if (isEditorOpen && editingProduct) {
    return (
      <ProductEditor
        product={editingProduct}
        onSave={handleSaveEdit}
        onClose={handleCloseEditor}
        isSaving={updateProductMutation.isPending}
      />
    );
  }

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

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      {/* Narrow Hero Header */}
      <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-3">
        <div className="container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="icon" className="border-white text-white hover:bg-blue-800" onClick={() => window.history.back()}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">Products Management</h1>
                <p className="text-sm text-blue-100">Manage your product catalog, pricing, and inventory</p>
              </div>
            </div>
            <Button 
              onClick={() => setIsCreatorOpen(true)}
              className="bg-white text-blue-900 hover:bg-blue-50"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add New Product
            </Button>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                All Products ({products?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {products && products.length > 0 ? (
                  <div className="border rounded-lg divide-y">
                    {products.map((product: any) => (
                      <div key={product.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/50">
                        <div className="flex items-center gap-4">
                          {product.images && product.images.length > 0 && (
                            <img 
                              src={typeof product.images === 'string' ? JSON.parse(product.images)[0] : product.images[0]} 
                              alt={product.name}
                              className="w-16 h-16 object-cover rounded flex-shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-medium truncate">{product.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {product.category} • ${Number(product.price).toFixed(2)}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="touch-manipulation min-h-[44px] min-w-[44px]"
                            onClick={() => handleEdit(product)}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            <span className="sm:inline">Edit</span>
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            className="touch-manipulation min-h-[44px] min-w-[44px]"
                            onClick={() => handleDelete(product.id, product.name)}
                            disabled={deleteProductMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span className="sm:inline">Delete</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">No products found. Add your first product to get started.</p>
                    <Button onClick={() => setIsCreatorOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add New Product
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
