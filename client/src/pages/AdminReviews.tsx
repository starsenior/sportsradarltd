import { useState } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Star, ArrowLeft, Eye, EyeOff, Trash2 } from "lucide-react";

import StarRating from "@/components/StarRating";

export default function AdminReviews() {
  const { data: reviews, isLoading, refetch } = trpc.reviews.getAll.useQuery();
  const toggleVisibilityMutation = trpc.reviews.toggleVisibility.useMutation();
  const deleteMutation = trpc.reviews.delete.useMutation();

  const handleToggleVisibility = async (reviewId: number) => {
    try {
      await toggleVisibilityMutation.mutateAsync({ id: reviewId });
      toast.success("Review visibility updated");
      refetch();
    } catch (error: any) {
      toast.error(`Failed to update visibility: ${error.message}`);
    }
  };

  const handleDelete = async (reviewId: number) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteMutation.mutateAsync({ id: reviewId });
      toast.success("Review deleted successfully");
      refetch();
    } catch (error: any) {
      toast.error(`Failed to delete review: ${error.message}`);
    }
  };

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
              <h1 className="text-xl font-bold">Reviews Management</h1>
              <p className="text-sm text-blue-100">Manage customer reviews and testimonials</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                All Reviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reviews && reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review: any) => (
                      <div key={review.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <StarRating rating={review.rating} />
                              {review.verifiedPurchase && (
                                <Badge variant="secondary" className="text-xs">Verified Purchase</Badge>
                              )}
                              {!review.isVisible && (
                                <Badge variant="outline" className="text-xs">Hidden</Badge>
                              )}
                            </div>
                            <p className="font-medium">{review.reviewerName}</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </p>
                            {review.productName && (
                              <p className="text-sm text-blue-600 mt-1">Product: {review.productName}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleToggleVisibility(review.id)}
                            >
                              {review.isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleDelete(review.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm">{review.comment}</p>
                        {review.media && review.media.length > 0 && (
                          <div className="flex gap-2 flex-wrap">
                            {review.media.map((mediaItem: any, index: number) => {
                              const mediaUrl = typeof mediaItem === 'string' ? mediaItem : mediaItem.url;
                              const isVideo = typeof mediaItem === 'string'
                                ? (mediaItem.endsWith('.mp4') || mediaItem.endsWith('.mov') || mediaItem.endsWith('.webm'))
                                : mediaItem.type === 'video';
                              
                              if (isVideo) {
                                return (
                                  <video key={index} controls className="w-32 h-32 object-cover rounded">
                                    <source src={mediaUrl} type="video/mp4" />
                                  </video>
                                );
                              }
                              return (
                                <img 
                                  key={index} 
                                  src={mediaUrl} 
                                  alt={`Review media ${index + 1}`}
                                  className="w-32 h-32 object-cover rounded"
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No reviews yet.</p>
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
