import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import StarRating from "./StarRating";
import { trpc } from "@/lib/trpc";
import { CheckCircle, ThumbsUp, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface ReviewListProps {
  productId: number;
}

export default function ReviewList({ productId }: ReviewListProps) {
  const { data: reviews, isLoading, refetch } = trpc.reviews.getByProduct.useQuery({ productId });
  const { data: avgRating } = trpc.reviews.getAverageRating.useQuery({ productId });
  const [votedReviews, setVotedReviews] = useState<Set<number>>(new Set());
  const voteHelpfulMutation = trpc.reviews.voteHelpful.useMutation();

  if (isLoading) {
    return <div className="text-center py-8">Loading reviews...</div>;
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No reviews yet. Be the first to review this product!
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {avgRating && (
        <div className="flex items-center gap-4 pb-4 border-b">
          <div className="text-4xl font-bold">{avgRating.average.toFixed(1)}</div>
          <div>
            <StarRating rating={Math.round(avgRating.average)} size={24} />
            <div className="text-sm text-muted-foreground mt-1">
              Based on {avgRating.count} {avgRating.count === 1 ? "review" : "reviews"}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {reviews.map((review) => (
          <Card key={review.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <StarRating rating={review.rating} size={16} />
                    <span className="font-semibold">{review.title}</span>
                    {review.verifiedPurchase && (
                      <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-100 dark:border-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified Purchase
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    by {review.reviewerName} on{" "}
                    {new Date(review.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <p className="text-xs mt-3 leading-relaxed">{review.comment}</p>

              {/* Helpful Voting */}
              <div className="flex items-center gap-2 mt-4 pt-3 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs"
                  disabled={votedReviews.has(review.id)}
                  onClick={async () => {
                    try {
                      await voteHelpfulMutation.mutateAsync({
                        reviewId: review.id,
                        isHelpful: true,
                      });
                      setVotedReviews(new Set(votedReviews).add(review.id));
                      toast.success('Thank you for your feedback!');
                      refetch();
                    } catch (error) {
                      toast.error('Failed to submit vote');
                    }
                  }}
                >
                  <ThumbsUp className="h-3 w-3 mr-1" />
                  Helpful {review.helpful > 0 && `(${review.helpful})`}
                </Button>
                {review.isMostHelpful && (
                  <Badge className="bg-purple-500 text-white flex items-center gap-1">
                    <Trophy className="h-3 w-3" />
                    Most Helpful
                  </Badge>
                )}
                {votedReviews.has(review.id) && (
                  <span className="text-xs text-muted-foreground">Thanks for voting!</span>
                )}
              </div>

              {review.media && review.media.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mt-4">
                  {review.media.map((media: any, index: number) => {
                    // Handle both string URLs (old format) and object format (new with YouTube)
                    const mediaUrl = typeof media === 'string' ? media : media.url;
                    const youtubeId = typeof media === 'object' ? media.youtubeId : null;
                    const isVideo = typeof media === 'string' 
                      ? (media.endsWith('.mp4') || media.endsWith('.mov') || media.endsWith('.webm') || media.endsWith('.avi'))
                      : media.type === 'video';
                    
                    if (isVideo) {
                      // If video has YouTube ID, show YouTube embed
                      if (youtubeId) {
                        return (
                          <div key={index} className="w-full h-24 rounded overflow-hidden">
                            <iframe
                              src={`https://www.youtube.com/embed/${youtubeId}`}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        );
                      }
                      
                      // Otherwise show local video
                      return (
                        <video
                          key={index}
                          controls
                          className="w-full h-24 object-cover rounded"
                        >
                          <source src={mediaUrl} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                      );
                    }
                    
                    return (
                      <img
                        key={index}
                        src={mediaUrl}
                        alt={`Review media ${index + 1}`}
                        className="w-full h-24 object-cover rounded cursor-pointer hover:opacity-80"
                        onClick={() => window.open(mediaUrl, "_blank")}
                      />
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
