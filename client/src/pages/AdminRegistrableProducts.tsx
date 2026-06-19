import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Package, ArrowLeft, Edit, Trash2 } from "lucide-react";


export default function AdminRegistrableProducts() {
  const { data: registrableProducts, isLoading } = trpc.registrableProducts.getAll.useQuery();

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
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="border-white text-white hover:bg-blue-800" onClick={() => window.history.back()}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Registrable Products Management</h1>
              <p className="text-sm text-blue-100">Manage products that require customer registration</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Registrable Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Products marked as requiring registration. Customers who purchase these products will be prompted to register them.
                </p>
                
                {registrableProducts && registrableProducts.length > 0 ? (
                  <div className="border rounded-lg divide-y">
                    {registrableProducts.map((product: any) => (
                      <div key={product.id} className="p-4 flex items-center justify-between hover:bg-muted/50">
                        <div className="flex items-center gap-4">
                          <div>
                            <div className="font-medium">{product.modelNumber}</div>
                            <div className="text-sm text-muted-foreground">
                              {product.category} • Warranty: {product.warrantyYears} year{product.warrantyYears !== 1 ? 's' : ''}{product.warrantyMonths > 0 ? ` ${product.warrantyMonths} month${product.warrantyMonths !== 1 ? 's' : ''}` : ''}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {product.active ? '✓ Active' : '✗ Inactive'}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => toast.info("Edit functionality coming soon")}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => toast.info("Delete functionality coming soon")}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No registrable products found. Add products in the registrable products management section.</p>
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
