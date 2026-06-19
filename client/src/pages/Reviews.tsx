import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import StarRating from "@/components/StarRating";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Package, CheckCircle, Play, ThumbsUp, Trophy, MessageSquare, Shield, Zap, Users, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";

export default function Reviews() {
  const { data: reviews, isLoading, refetch } = trpc.reviews.getApproved.useQuery();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 5 | 4 | 3 | 2 | 1>('all');
  const [votedReviews, setVotedReviews] = useState<Set<number>>(new Set());
  const voteHelpfulMutation = trpc.reviews.voteHelpful.useMutation();

  const filteredReviews = reviews?.filter(review => 
    selectedFilter === 'all' || review.rating === selectedFilter
  );

  const averageRating = reviews && reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const ratingCounts = reviews?.reduce((acc, review) => {
    acc[review.rating] = (acc[review.rating] || 0) + 1;
    return acc;
  }, {} as Record<number, number>) || {};

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO
        title="Customer Reviews | Sports Radar Ltd"
        description="Read verified customer reviews of Sports Radar Ltd professional radar guns and speed displays. See why coaches, athletes, and professionals trust our speed measurement systems."
        keywords="Sports Radar reviews, radar gun reviews, customer testimonials, product ratings, speed measurement reviews"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary/10 via-background to-accent/10 py-6">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-2xl md:text-3xl font-bold mb-2">Customer Reviews</h1>
              <p className="text-base text-muted-foreground mb-3">
                See what our customers are saying about Sports Radar Ltd products
              </p>
              
              {reviews && reviews.length > 0 && (
                <div className="flex items-center justify-center gap-4 mt-3">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary mb-1">
                      {averageRating.toFixed(1)}
                    </div>
                    <StarRating rating={averageRating} size={18} />
                    <p className="text-xs text-muted-foreground mt-1">
                      Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Rating Filter */}
        <section className="py-3 border-b">
          <div className="container">
            <div className="flex flex-wrap gap-3 justify-center">
              <button
                onClick={() => setSelectedFilter('all')}
                className={`px-4 py-2 rounded-full border-2 transition-colors ${
                  selectedFilter === 'all'
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background border-border hover:border-primary'
                }`}
              >
                All Reviews ({reviews?.length || 0})
              </button>
              {[5, 4, 3, 2, 1].map(rating => (
                <button
                  key={rating}
                  onClick={() => setSelectedFilter(rating as 5 | 4 | 3 | 2 | 1)}
                  className={`px-4 py-2 rounded-full border-2 transition-colors flex items-center gap-2 ${
                    selectedFilter === rating
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-primary'
                  }`}
                >
                  <StarRating rating={rating} size={16} />
                  <span>({ratingCounts[rating] || 0})</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Reviews Grid */}
        <section className="py-12">
          <div className="container">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                <p className="mt-4 text-muted-foreground">Loading reviews...</p>
              </div>
            ) : !filteredReviews || filteredReviews.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-xl text-muted-foreground">
                  {selectedFilter === 'all' 
                    ? 'No reviews yet. Be the first to leave a review!'
                    : `No ${selectedFilter}-star reviews yet.`}
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredReviews.map(review => (
                  <Card key={review.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="pt-6">
                      {/* Rating, Verified Badge, and Most Helpful Badge */}
                      <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
                        <StarRating rating={review.rating} size={20} />
                        <div className="flex gap-2">
                          {review.isMostHelpful && (
                            <Badge className="bg-purple-500 text-white flex items-center gap-1">
                              <Trophy className="h-3 w-3" />
                              Most Helpful
                            </Badge>
                          )}
                          {review.verifiedPurchase && (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Verified
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                        {review.title}
                      </h3>

                      {/* Comment */}
                      <p className="text-muted-foreground text-sm mb-4 line-clamp-4">
                        {review.comment}
                      </p>

                      {/* Media Preview */}
                      {review.media && Array.isArray(review.media) && review.media.length > 0 && (
                        <div className="mb-4">
                          {review.media.map((media: any, index: number) => {
                            // Handle both string URLs (old format) and object format (new with YouTube)
                            const mediaUrl = typeof media === 'string' ? media : media.url;
                            const youtubeId = typeof media === 'object' ? media.youtubeId : null;
                            const isVideo = typeof media === 'string'
                              ? (media.includes('.mp4') || media.includes('.mov') || media.includes('.webm') || media.includes('youtube.com') || media.includes('youtu.be'))
                              : media.type === 'video';
                            
                            if (isVideo) {
                              // If video has YouTube ID from media object, use it
                              if (youtubeId) {
                                return (
                                  <div key={index} className="relative rounded-lg overflow-hidden aspect-video bg-black">
                                    <iframe
                                      src={`https://www.youtube.com/embed/${youtubeId}`}
                                      className="w-full h-full"
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                    />
                                  </div>
                                );
                              }
                              
                              return (
                                <div key={index} className="relative rounded-lg overflow-hidden">
                                  <video
                                    src={mediaUrl}
                                    controls
                                    className="w-full rounded-lg"
                                  />
                                </div>
                              );
                            }
                            
                            return (
                              <img
                                key={index}
                                src={mediaUrl}
                                alt={`Customer review photo ${index + 1} for ${review.title}`}
                                className="w-full rounded-lg object-cover"
                              />
                            );
                          })}
                        </div>
                      )}

                      {/* Video Caption */}
                      {review.videoCaption && (
                        <p className="text-sm italic text-muted-foreground mb-4 border-l-4 border-primary pl-3">
                          {review.videoCaption}
                        </p>
                      )}

                      {/* Admin Response */}
                      {review.adminResponse && (
                        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950 border-l-4 border-blue-500 rounded">
                          <div className="flex items-start gap-2">
                            <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-blue-900 dark:text-blue-100 mb-1">Response from Sports Radar Ltd:</p>
                              <p className="text-sm text-blue-800 dark:text-blue-200">{review.adminResponse}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Helpful Voting */}
                      <div className="flex items-center gap-2 mb-3 pt-3 border-t">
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
                        {votedReviews.has(review.id) && (
                          <span className="text-xs text-muted-foreground">Thanks for voting!</span>
                        )}
                      </div>

                      {/* Reviewer Info */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{review.reviewerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(review.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                        
                        {review.productId && (
                          <Link href={`/product/${review.productId}`}>
                            <button className="text-xs text-primary hover:underline flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              View Product
                            </button>
                          </Link>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
        
        {/* SEO Content Sections - Boxed Layout */}
        <section className="py-8 sm:py-12 bg-muted/30">
          <div className="container">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-center mb-4 sm:mb-6">Why Customers Trust Sports Radar Ltd</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card className="p-3 sm:p-4">
                <CardContent className="p-0">
                  <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-semibold mb-1 sm:mb-2">Trusted Since 1991</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Over 30 years of excellence in professional speed measurement systems with U.S.-based support and service.
                  </p>
                </CardContent>
              </Card>

              <Card className="p-3 sm:p-4">
                <CardContent className="p-0">
                  <Award className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-semibold mb-1 sm:mb-2">Real Customer Experiences</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    From youth coaches to professional scouts, our systems are trusted across all levels of competition.
                  </p>
                </CardContent>
              </Card>

              <Card className="p-3 sm:p-4">
                <CardContent className="p-0">
                  <Zap className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-semibold mb-1 sm:mb-2">Professional-Grade Quality</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Engineered in the USA with precision accuracy for baseball, racing, law enforcement, and industrial use.
                  </p>
                </CardContent>
              </Card>

              <Card className="p-3 sm:p-4">
                <CardContent className="p-0">
                  <Users className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-semibold mb-1 sm:mb-2">Trusted Across Industries</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Sports teams, law enforcement, racing facilities, and industrial sites rely on our versatile products.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
