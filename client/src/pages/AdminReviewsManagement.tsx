import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Star, ThumbsUp, Trophy, MessageSquare, ArrowUp, ArrowDown, Plus, ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import StarRating from '@/components/StarRating';

export function AdminReviewsManagement() {
  const { data: approvedReviews, refetch } = trpc.reviews.getAllApproved.useQuery();
  const { data: products } = trpc.products.getAll.useQuery();
  const updateSettingsMutation = trpc.reviews.updateSettings.useMutation();
  const addResponseMutation = trpc.reviews.addResponse.useMutation();
  const deleteReviewMutation = trpc.reviews.delete.useMutation();

  const [editingResponse, setEditingResponse] = useState<number | null>(null);
  const [responseText, setResponseText] = useState<Record<number, string>>({});
  const [editingProducts, setEditingProducts] = useState<number | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<Record<number, string[]>>({});
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newReview, setNewReview] = useState({
    productId: '',
    rating: 5,
    title: '',
    comment: '',
    reviewerName: '',
    reviewerEmail: '',
  });

  const createReviewMutation = trpc.reviews.createManual.useMutation();

  const handleToggleFeatured = async (reviewId: number, currentLocations: string[]) => {
    const isFeatured = currentLocations.includes('home');
    const newLocations = isFeatured
      ? currentLocations.filter(l => l !== 'home')
      : [...currentLocations, 'home'];
    
    try {
      await updateSettingsMutation.mutateAsync({
        reviewId,
        displayLocations: newLocations,
      });
      toast.success(isFeatured ? 'Removed from featured' : 'Added to featured');
      refetch();
    } catch (error) {
      toast.error('Failed to update featured status');
    }
  };

  const handleToggleVerifiedPurchase = async (reviewId: number, verified: boolean) => {
    try {
      await updateSettingsMutation.mutateAsync({
        reviewId,
        verifiedPurchase: verified,
      });
      toast.success(verified ? 'Marked as verified purchase' : 'Removed verified purchase status');
      refetch();
    } catch (error) {
      toast.error('Failed to update verified purchase status');
    }
  };

  // Most Helpful is now automatic based on customer votes, no manual toggle needed

  const handleUpdatePriority = async (reviewId: number, currentOrder: number, direction: 'up' | 'down') => {
    const newOrder = direction === 'up' ? currentOrder + 10 : Math.max(0, currentOrder - 10);
    try {
      await updateSettingsMutation.mutateAsync({
        reviewId,
        displayOrder: newOrder,
      });
      toast.success('Priority updated');
      refetch();
    } catch (error) {
      toast.error('Failed to update priority');
    }
  };

  const handleAddResponse = async (reviewId: number) => {
    const response = responseText[reviewId];
    if (!response || response.trim() === '') {
      toast.error('Please enter a response');
      return;
    }

    try {
      await addResponseMutation.mutateAsync({
        reviewId,
        response: response.trim(),
      });
      toast.success('Response added successfully');
      setEditingResponse(null);
      setResponseText({ ...responseText, [reviewId]: '' });
      refetch();
    } catch (error) {
      toast.error('Failed to add response');
    }
  };

  const handleUpdateProducts = async (reviewId: number, currentLocations: string[]) => {
    const productIds = selectedProducts[reviewId] || [];
    const homeLocation = currentLocations.includes('home') ? ['home'] : [];
    const newLocations = [...homeLocation, ...productIds];

    try {
      await updateSettingsMutation.mutateAsync({
        reviewId,
        displayLocations: newLocations,
      });
      toast.success('Product associations updated');
      setEditingProducts(null);
      refetch();
    } catch (error) {
      toast.error('Failed to update product associations');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteReviewMutation.mutateAsync({ reviewId });
      toast.success('Review deleted successfully');
      refetch();
    } catch (error) {
      toast.error('Failed to delete review');
    }
  };

  if (!approvedReviews) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Back to Admin Button */}
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Dashboard
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Approved Reviews Management
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                Manage featured status, priority, product associations, and admin responses for approved reviews.
              </p>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Manual Review
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Manual Review</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="product">Product *</Label>
                  <Select
                    value={newReview.productId}
                    onValueChange={(value) => setNewReview({ ...newReview, productId: value })}
                  >
                    <SelectTrigger id="product">
                      <SelectValue placeholder="Select a product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products?.map(product => (
                        <SelectItem key={product.id} value={product.productId}>
                          {product.productId.toUpperCase()} - {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rating">Rating *</Label>
                  <Select
                    value={String(newReview.rating)}
                    onValueChange={(value) => setNewReview({ ...newReview, rating: parseInt(value) })}
                  >
                    <SelectTrigger id="rating">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 Stars</SelectItem>
                      <SelectItem value="4">4 Stars</SelectItem>
                      <SelectItem value="3">3 Stars</SelectItem>
                      <SelectItem value="2">2 Stars</SelectItem>
                      <SelectItem value="1">1 Star</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="reviewerName">Reviewer Name *</Label>
                  <Input
                    id="reviewerName"
                    value={newReview.reviewerName}
                    onChange={(e) => setNewReview({ ...newReview, reviewerName: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <Label htmlFor="reviewerEmail">Reviewer Email (optional)</Label>
                  <Input
                    id="reviewerEmail"
                    type="email"
                    value={newReview.reviewerEmail}
                    onChange={(e) => setNewReview({ ...newReview, reviewerEmail: e.target.value })}
                    placeholder="john@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="title">Review Title *</Label>
                  <Input
                    id="title"
                    value={newReview.title}
                    onChange={(e) => setNewReview({ ...newReview, title: e.target.value })}
                    placeholder="Great product!"
                  />
                </div>
                <div>
                  <Label htmlFor="comment">Review Comment *</Label>
                  <Textarea
                    id="comment"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    placeholder="Share your experience with this product..."
                    rows={6}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreateDialog(false);
                      setNewReview({
                        productId: '',
                        rating: 5,
                        title: '',
                        comment: '',
                        reviewerName: '',
                        reviewerEmail: '',
                      });
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={async () => {
                      if (!newReview.productId || !newReview.title || !newReview.comment || !newReview.reviewerName) {
                        toast.error('Please fill in all required fields');
                        return;
                      }
                      try {
                        await createReviewMutation.mutateAsync({
                          productId: newReview.productId,
                          rating: newReview.rating,
                          title: newReview.title,
                          comment: newReview.comment,
                          reviewerName: newReview.reviewerName,
                          reviewerEmail: newReview.reviewerEmail || undefined,
                        });
                        toast.success('Review created and approved successfully');
                        setShowCreateDialog(false);
                        setNewReview({
                          productId: '',
                          rating: 5,
                          title: '',
                          comment: '',
                          reviewerName: '',
                          reviewerEmail: '',
                        });
                        refetch();
                      } catch (error) {
                        toast.error('Failed to create review');
                      }
                    }}
                  >
                    Create Review
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {approvedReviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No approved reviews yet</div>
        ) : (
          <div className="space-y-6">
            {approvedReviews.map(review => {
              const displayLocations = review.displayLocations || [];
              const isFeatured = displayLocations.includes('home');
              const productLocations = displayLocations.filter((l: string) => l !== 'home');

              return (
                <Card key={review.id} className="border-2">
                  <CardContent className="pt-6">
                    {/* Header with badges */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <StarRating rating={review.rating} size={20} />
                          <span className="font-semibold text-lg">{review.title}</span>
                          {isFeatured && (
                            <Badge className="bg-yellow-500 text-white">
                              ⭐ Featured
                            </Badge>
                          )}
                          {review.isMostHelpful && (
                            <Badge className="bg-purple-500 text-white">
                              <Trophy className="h-3 w-3 mr-1" />
                              Most Helpful
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground mb-2">
                          by {review.reviewerName} • {review.helpful || 0} helpful votes
                        </div>
                        <p className="mt-3">{review.comment}</p>

                        {/* Admin Response Display */}
                        {review.adminResponse && (
                          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950 border-l-4 border-blue-500 rounded">
                            <div className="flex items-start gap-2">
                              <MessageSquare className="h-4 w-4 text-blue-600 mt-1" />
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">Admin Response:</p>
                                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">{review.adminResponse}</p>
                                {review.adminResponseAt && (
                                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                                    {new Date(review.adminResponseAt).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Management Controls */}
                    <div className="space-y-4 mt-6 p-4 bg-muted rounded-lg">
                      {/* Featured and Verified Purchase Controls */}
                      <div className="flex flex-wrap gap-4">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`featured-${review.id}`}
                            checked={isFeatured}
                            onCheckedChange={() => handleToggleFeatured(review.id, displayLocations)}
                          />
                          <label htmlFor={`featured-${review.id}`} className="text-sm font-medium cursor-pointer">
                            ⭐ Featured on Home Page
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`verified-${review.id}`}
                            checked={review.verifiedPurchase || false}
                            onCheckedChange={(checked) => handleToggleVerifiedPurchase(review.id, checked as boolean)}
                          />
                          <label htmlFor={`verified-${review.id}`} className="text-sm font-medium cursor-pointer">
                            ✓ Verified Purchase
                          </label>
                        </div>
                      </div>
                      
                      {/* Most Helpful Badge (Automatic based on customer votes) */}
                      {review.helpfulVotes > 0 && (
                        <div className="text-sm text-muted-foreground">
                          <Trophy className="h-4 w-4 inline mr-1 text-yellow-600" />
                          {review.helpfulVotes} customer{review.helpfulVotes === 1 ? '' : 's'} found this helpful
                        </div>
                      )}

                      {/* Priority Controls */}
                      <div className="flex items-center gap-2">
                        <Label className="text-sm font-medium">Display Priority:</Label>
                        <span className="text-sm text-muted-foreground">{review.displayOrder || 0}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdatePriority(review.id, review.displayOrder || 0, 'up')}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdatePriority(review.id, review.displayOrder || 0, 'down')}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <span className="text-xs text-muted-foreground ml-2">
                          (Higher priority shows first)
                        </span>
                      </div>

                      {/* Product Associations */}
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Product Pages:</Label>
                        {productLocations.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {productLocations.map((productId: string) => (
                              <Badge key={productId} variant="secondary">
                                {productId.toUpperCase()}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {editingProducts === review.id ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2 border rounded">
                              {products?.map(product => (
                                <div key={product.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`product-${review.id}-${product.productId}`}
                                     checked={(selectedProducts[review.id] || productLocations).some(p => p.toUpperCase() === product.productId.toUpperCase())}
                                    onCheckedChange={(checked) => {
                                      const current = selectedProducts[review.id] || productLocations;
                                       const updated = checked
                                        ? [...current, product.productId]
                                        : current.filter(p => p.toUpperCase() !== product.productId.toUpperCase());
                                      setSelectedProducts({ ...selectedProducts, [review.id]: updated });
                                    }}
                                  />
                                   <label
                                    htmlFor={`product-${review.id}-${product.productId}`}
                                    className="text-xs cursor-pointer"
                                  >
                                    {product.productId.toUpperCase()}
                                  </label>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleUpdateProducts(review.id, displayLocations)}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingProducts(null);
                                  setSelectedProducts({ ...selectedProducts, [review.id]: productLocations });
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingProducts(review.id);
                              setSelectedProducts({ ...selectedProducts, [review.id]: productLocations });
                            }}
                          >
                            Edit Products
                          </Button>
                        )}
                      </div>

                      {/* Admin Response */}
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Admin Response:</Label>
                        {editingResponse === review.id ? (
                          <div className="space-y-2">
                            <Textarea
                              placeholder="Write a public response to this review..."
                              value={responseText[review.id] || review.adminResponse || ''}
                              onChange={(e) => setResponseText({ ...responseText, [review.id]: e.target.value })}
                              rows={3}
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleAddResponse(review.id)}
                              >
                                {review.adminResponse ? 'Update Response' : 'Add Response'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingResponse(null);
                                  setResponseText({ ...responseText, [review.id]: '' });
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingResponse(review.id);
                              setResponseText({ ...responseText, [review.id]: review.adminResponse || '' });
                            }}
                          >
                            <MessageSquare className="h-4 w-4 mr-2" />
                            {review.adminResponse ? 'Edit Response' : 'Add Response'}
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Delete Button */}
                    <div className="mt-4 pt-4 border-t">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteReview(review.id)}
                      >
                        Delete Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
}
