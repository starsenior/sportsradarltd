import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, FileText, CheckCircle, AlertCircle, Package, Calendar, MapPin, Target } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLocation } from "wouter";

export default function MyRegistrations() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<{ [key: number]: File }>({});

  const { data: customer } = trpc.customers.getByEmail.useQuery(
    { email: user?.email || "" },
    { enabled: !!user?.email }
  );

  const { data: registrations, refetch } = trpc.registrations.getByCustomer.useQuery(
    undefined,
    { enabled: !!user }
  );

  const uploadProofMutation = trpc.registrations.uploadProof.useMutation({
    onSuccess: () => {
      toast.success("Proof of purchase uploaded successfully! Your warranty is now fully activated.");
      refetch();
      setUploadingId(null);
      setSelectedFile({});
    },
    onError: (error) => {
      toast.error(error.message || "Failed to upload proof of purchase");
      setUploadingId(null);
    },
  });

  const handleFileSelect = (registrationId: number, file: File) => {
    setSelectedFile({ ...selectedFile, [registrationId]: file });
  };

  const handleUpload = async (registrationId: number) => {
    const file = selectedFile[registrationId];
    if (!file) {
      toast.error("Please select a file first");
      return;
    }

    setUploadingId(registrationId);

    // Convert file to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      const base64Data = base64.split(",")[1];

      uploadProofMutation.mutate({
        registrationId,
        fileData: base64Data,
        fileName: file.name,
        contentType: file.type,
      });
    };
    reader.readAsDataURL(file);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8 flex items-center justify-center">
          <p>Loading...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto text-center">
            <CardHeader>
              <CardTitle>Sign In Required</CardTitle>
              <CardDescription>Please sign in to view your product registrations</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setLocation("/account")}>Go to Account</Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const incompleteRegistrations = registrations?.filter(r => r.status === "incomplete") || [];
  const completeRegistrations = registrations?.filter(r => r.status === "complete") || [];

  const calculateWarrantyStatus = (purchaseDate: Date) => {
    const purchase = new Date(purchaseDate);
    const warrantyEnd = new Date(purchase);
    warrantyEnd.setFullYear(warrantyEnd.getFullYear() + 2); // 2 year warranty
    
    const now = new Date();
    const daysRemaining = Math.ceil((warrantyEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining < 0) return { status: "expired", label: "Expired", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" };
    if (daysRemaining < 90) return { status: "expiring", label: `${daysRemaining} days left`, color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" };
    return { status: "active", label: "Active", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" };
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Product Registrations</h1>
            <p className="text-muted-foreground">
              View and manage your registered products and warranty coverage
            </p>
          </div>

          {/* Incomplete Registrations */}
          {incompleteRegistrations.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="h-5 w-5 text-orange-500" />
                <h2 className="text-2xl font-semibold">Incomplete Registrations</h2>
                <Badge variant="outline" className="ml-2">{incompleteRegistrations.length}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Upload your proof of purchase to complete these registrations and activate your warranty
              </p>

              <div className="space-y-4">
                {incompleteRegistrations.map((registration) => (
                  <Card key={registration.id} className="border-orange-200 dark:border-orange-800">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5" />
                            {registration.modelNumber}
                          </CardTitle>
                          <CardDescription>
                            Registration #{registration.registrationNumber}
                          </CardDescription>
                        </div>
                        <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                          Incomplete
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-4 mb-4">
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Purchased:</span>
                          <span>{new Date(registration.purchaseDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Store:</span>
                          <span>{registration.purchaseLocation}</span>
                        </div>
                        {registration.serialNumber && (
                          <div className="flex items-center gap-2 text-sm">
                            <Target className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Serial:</span>
                            <span>{registration.serialNumber}</span>
                          </div>
                        )}
                      </div>

                      <div className="bg-orange-50 dark:bg-orange-950 p-4 rounded-lg border border-orange-200 dark:border-orange-800 mb-4">
                        <p className="text-sm font-medium mb-2">⚠️ Action Required: Upload Proof of Purchase</p>
                        <p className="text-sm text-muted-foreground">
                          Please upload your receipt, invoice, or sales confirmation to activate your warranty
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <Label htmlFor={`proof-${registration.id}`}>
                            Proof of Purchase (Receipt, Invoice, or Confirmation)
                          </Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Accepted formats: PDF, JPG, JPEG, PNG, GIF, BMP, WEBP
                          </p>
                          <Input
                            id={`proof-${registration.id}`}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileSelect(registration.id, file);
                            }}
                            disabled={uploadingId === registration.id}
                            className="cursor-pointer"
                          />
                          {selectedFile[registration.id] && (
                            <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              {selectedFile[registration.id].name}
                            </p>
                          )}
                        </div>

                        <Button
                          onClick={() => handleUpload(registration.id)}
                          disabled={!selectedFile[registration.id] || uploadingId === registration.id}
                          className="w-full"
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {uploadingId === registration.id ? "Uploading..." : "Upload & Activate Warranty"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Complete Registrations */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <h2 className="text-2xl font-semibold">Complete Registrations</h2>
              <Badge variant="outline" className="ml-2">{completeRegistrations.length}</Badge>
            </div>

            {completeRegistrations.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No complete registrations yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Complete the registrations above to see them here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {completeRegistrations.map((registration) => {
                  const warranty = calculateWarrantyStatus(registration.purchaseDate);
                  return (
                    <Card key={registration.id} className="border-green-200 dark:border-green-800">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              <Package className="h-5 w-5" />
                              {registration.modelNumber}
                            </CardTitle>
                            <CardDescription>
                              Registration #{registration.registrationNumber}
                            </CardDescription>
                          </div>
                          <div className="flex gap-2">
                            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                              Complete
                            </Badge>
                            <Badge className={warranty.color}>
                              {warranty.label}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Purchased:</span>
                            <span>{new Date(registration.purchaseDate).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Store:</span>
                            <span>{registration.purchaseLocation}</span>
                          </div>
                          {registration.serialNumber && (
                            <div className="flex items-center gap-2 text-sm">
                              <Target className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">Serial:</span>
                              <span>{registration.serialNumber}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-sm">
                            <Target className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Primary Use:</span>
                            <span>{registration.primaryUse}</span>
                          </div>
                        </div>
                        {registration.proofOfPurchaseUrl && (
                          <div className="mt-4 pt-4 border-t">
                            <a
                              href={registration.proofOfPurchaseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-2"
                            >
                              <FileText className="h-4 w-4" />
                              View Proof of Purchase
                            </a>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {!registrations || registrations.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="h-20 w-20 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No Product Registrations</h3>
                <p className="text-muted-foreground mb-6">
                  You haven't registered any products yet
                </p>
                <Button onClick={() => setLocation("/register-product")}>
                  Register Your First Product
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
