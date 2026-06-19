import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Save, Trash2, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ALL_SPORTS } from "../../../shared/sports";

export default function AdminSportDescriptions() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: descriptions, refetch } = trpc.sportDescriptions.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: sportsWithProducts } = trpc.products.getSportsWithProducts.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  
  const upsertMutation = trpc.sportDescriptions.upsert.useMutation();
  const deleteMutation = trpc.sportDescriptions.delete.useMutation();
  
  const [editingDescriptions, setEditingDescriptions] = useState<Record<string, string>>({});
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
            <p className="text-muted-foreground mb-4">You need admin privileges to access this page.</p>
            <Button asChild>
              <Link href="/">Go Home</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const getDescription = (sportName: string) => {
    if (editingDescriptions[sportName] !== undefined) {
      return editingDescriptions[sportName];
    }
    const existing = descriptions?.find(d => d.sportName === sportName);
    return existing?.description || '';
  };

  const handleSave = async (sportName: string) => {
    const description = editingDescriptions[sportName] || '';
    
    if (!description.trim()) {
      toast.error('Description cannot be empty');
      return;
    }

    setSavingStates(prev => ({ ...prev, [sportName]: true }));
    
    try {
      await upsertMutation.mutateAsync({
        sportName,
        description: description.trim()
      });
      toast.success(`Description saved for ${sportName}`);
      refetch();
      // Clear editing state after successful save
      setEditingDescriptions(prev => {
        const newState = { ...prev };
        delete newState[sportName];
        return newState;
      });
    } catch (error: any) {
      toast.error(`Failed to save: ${error.message}`);
    } finally {
      setSavingStates(prev => ({ ...prev, [sportName]: false }));
    }
  };

  const handleDelete = async (sportName: string) => {
    if (!confirm(`Delete description for ${sportName}?`)) return;
    
    try {
      await deleteMutation.mutateAsync({ sportName });
      toast.success(`Description deleted for ${sportName}`);
      refetch();
      setEditingDescriptions(prev => {
        const newState = { ...prev };
        delete newState[sportName];
        return newState;
      });
    } catch (error: any) {
      toast.error(`Failed to delete: ${error.message}`);
    }
  };

  // Only show sports that have products
  const relevantSports = sportsWithProducts || [];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-8">
        <div className="container max-w-4xl">
          <div>
            <div className="flex items-center gap-4 mb-4">
              <Button asChild variant="outline" size="icon">
                <Link href="/admin">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <h1 className="text-3xl font-bold">Sport Page Descriptions</h1>
            </div>
            <p className="text-muted-foreground">
              Add custom descriptions for each sport/application page. Only sports with assigned products are shown.
            </p>
          </div>

          {relevantSports.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">
                  No sports with products found. Assign sports to products in the Products tab first.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {relevantSports.map((sportName) => {
                const existing = descriptions?.find(d => d.sportName === sportName);
                const hasDescription = !!existing?.description;
                
                return (
                  <Card key={sportName}>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center justify-between">
                        <span>{sportName}</span>
                        {hasDescription && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(sportName)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor={`desc-${sportName}`}>
                            Page Description
                          </Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Short blurb displayed below the hero section. Leave empty to hide.
                          </p>
                          <Textarea
                            id={`desc-${sportName}`}
                            value={getDescription(sportName)}
                            onChange={(e) => setEditingDescriptions(prev => ({
                              ...prev,
                              [sportName]: e.target.value
                            }))}
                            placeholder={`Enter a description for ${sportName} page...`}
                            rows={3}
                          />
                        </div>
                        <Button
                          onClick={() => handleSave(sportName)}
                          disabled={savingStates[sportName]}
                        >
                          {savingStates[sportName] ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Save Description
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
