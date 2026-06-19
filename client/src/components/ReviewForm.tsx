import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import StarRating from "./StarRating";
import { trpc } from "@/lib/trpc";
import { Upload, X } from "lucide-react";


interface ReviewFormProps {
  productId: number;
  onSuccess?: () => void;
}

export default function ReviewForm({ productId, onSuccess }: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [mediaFiles, setMediaFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [captionCertification, setCaptionCertification] = useState<boolean | null>(null);
  const [audienceSetting, setAudienceSetting] = useState<'made_for_kids' | 'not_made_for_kids' | null>(null);
  const [ageRestriction, setAgeRestriction] = useState<'none' | 'age_18_plus'>('none');
  

  const submitReview = trpc.reviews.submit.useMutation();
  const uploadMedia = trpc.reviews.uploadMedia.useMutation();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const newMedia: string[] = [];

    try {
      for (const file of Array.from(files)) {
        // Convert file to base64 for upload
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        const base64Data = await base64Promise;
        
        // Upload to S3 via tRPC
        const result = await uploadMedia.mutateAsync({
          fileName: file.name,
          fileData: base64Data,
          contentType: file.type,
        });
        
        newMedia.push(result.url);
      }

      setMediaFiles([...mediaFiles, ...newMedia]);
    } catch (error) {
      alert("Failed to upload media. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const removeMedia = (index: number) => {
    setMediaFiles(mediaFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !comment || !reviewerName) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      await submitReview.mutateAsync({
        productId,
        rating,
        title,
        comment,
        reviewerName,
        reviewerEmail,
        media: mediaFiles,
        captionCertification,
        audienceSetting,
        ageRestriction,
      });

      alert("Review submitted! It will be published after approval.");

      // Reset form
      setRating(5);
      setTitle("");
      setComment("");
      setReviewerName("");
      setReviewerEmail("");
      setMediaFiles([]);

      onSuccess?.();
    } catch (error) {
      alert("Failed to submit review. Please try again.");
    }
  };

  return (
    <Card>
      <CardContent className="p-3 pt-3">
        <h3 className="text-base font-bold mb-2">Write a Review</h3>
        <form onSubmit={handleSubmit} className="space-y-2">
          <div>
            <Label className="text-sm">Rating *</Label>
            <StarRating
              rating={rating}
              onRatingChange={setRating}
              interactive
              size={24}
            />
          </div>

          <div>
            <Label htmlFor="title" className="text-sm">Review Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sum up your experience"
              required
              className="h-8 text-sm"
            />
          </div>

          <div>
            <Label htmlFor="comment" className="text-sm">Your Review *</Label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your thoughts about this product"
              rows={3}
              required
              className="text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <Label htmlFor="name" className="text-sm">Your Name * <span className="text-xs text-muted-foreground font-normal">(First & Initial)</span></Label>
              <Input
                id="name"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="First & Initial"
                required
                className="h-8 text-sm"
              />
            </div>

            <div>
              <Label htmlFor="email" className="text-sm">Your Email <span className="text-xs text-muted-foreground font-normal">(Optional)</span></Label>
              <Input
                id="email"
                type="email"
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
                placeholder="john@example.com"
                className="h-8 text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="media" className="text-sm">Add Photos or Videos (Optional)</Label>
            <div className="mt-1">
              <label
                htmlFor="media"
                className="flex items-center gap-2 px-3 py-1.5 border border-input rounded-md cursor-pointer hover:bg-accent w-fit text-sm"
              >
                <Upload size={16} />
                <span>Upload Media</span>
              </label>
              <input
                id="media"
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-4">
                {mediaFiles.map((url, index) => (
                  <div key={index} className="relative">
                    <img
                      src={url}
                      alt={`Upload ${index + 1}`}
                      className="w-full h-24 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(index)}
                      className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* YouTube Metadata Fields - Only show if video is uploaded */}
          {mediaFiles.some(url => url.includes('youtube.com') || url.includes('youtu.be') || url.includes('.mp4') || url.includes('.mov') || url.includes('.webm')) && (
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">YouTube Video Settings</h3>
              <p className="text-sm text-muted-foreground">These settings are required for video uploads to YouTube</p>
              
              <div>
                <Label htmlFor="captionCertification">Caption Certification *</Label>
                <p className="text-sm text-muted-foreground mb-2">Has this content never aired on television?</p>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="captionCertification"
                      checked={captionCertification === true}
                      onChange={() => setCaptionCertification(true)}
                      required
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="captionCertification"
                      checked={captionCertification === false}
                      onChange={() => setCaptionCertification(false)}
                      required
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              <div>
                <Label htmlFor="audienceSetting">Audience *</Label>
                <p className="text-sm text-muted-foreground mb-2">Is this content made for kids?</p>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="audienceSetting"
                      checked={audienceSetting === 'made_for_kids'}
                      onChange={() => setAudienceSetting('made_for_kids')}
                      required
                    />
                    <span>Yes, it's made for kids</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="audienceSetting"
                      checked={audienceSetting === 'not_made_for_kids'}
                      onChange={() => setAudienceSetting('not_made_for_kids')}
                      required
                    />
                    <span>No, it's not made for kids</span>
                  </label>
                </div>
              </div>

              <div>
                <Label htmlFor="ageRestriction">Age Restriction</Label>
                <p className="text-sm text-muted-foreground mb-2">Should this video be age-restricted?</p>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="ageRestriction"
                      checked={ageRestriction === 'none'}
                      onChange={() => setAgeRestriction('none')}
                    />
                    <span>None</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="ageRestriction"
                      checked={ageRestriction === 'age_18_plus'}
                      onChange={() => setAgeRestriction('age_18_plus')}
                    />
                    <span>18+ Only</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <Button type="submit" size="sm" disabled={submitReview.isPending || uploading}>
            {submitReview.isPending ? "Submitting..." : "Submit Review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
