import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Camera, Upload, X, Loader2 } from 'lucide-react';
import PhotoGallery from './PhotoGallery';
import { toast } from 'sonner';

interface ConditionPhotoUploadProps {
  title: string;
  description: string;
  existingPhotos?: string[];
  existingNotes?: string;
  onUpload: (photos: File[], notes: string) => Promise<void>;
  maxPhotos?: number;
  disabled?: boolean;
}

export default function ConditionPhotoUpload({
  title,
  description,
  existingPhotos = [],
  existingNotes = '',
  onUpload,
  maxPhotos = 10,
  disabled = false,
}: ConditionPhotoUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [notes, setNotes] = useState(existingNotes);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Validate file types
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image file`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error(`${file.name} is too large (max 10MB)`);
        return false;
      }
      return true;
    });

    // Check max photos limit
    const totalPhotos = existingPhotos.length + selectedFiles.length + validFiles.length;
    if (totalPhotos > maxPhotos) {
      toast.error(`Maximum ${maxPhotos} photos allowed`);
      return;
    }

    // Create preview URLs
    const newPreviewUrls = validFiles.map(file => URL.createObjectURL(file));
    
    setSelectedFiles(prev => [...prev, ...validFiles]);
    setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
  };

  const handleRemoveFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (selectedFiles.length === 0 && !notes.trim()) {
      toast.error('Please add photos or notes');
      return;
    }

    setIsUploading(true);
    try {
      await onUpload(selectedFiles, notes);
      // Clear selections after successful upload
      previewUrls.forEach(url => URL.revokeObjectURL(url));
      setSelectedFiles([]);
      setPreviewUrls([]);
      toast.success('Condition report submitted successfully');
    } catch (error) {
      toast.error('Failed to upload condition report');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div>
          <h3 className="font-semibold text-lg">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        {/* Existing Photos */}
        {existingPhotos.length > 0 && (
          <div>
            <Label className="text-sm font-medium">Previously Uploaded Photos</Label>
            <div className="mt-2">
              <PhotoGallery 
                photos={existingPhotos} 
                title="Condition Photos"
                thumbnailSize="md"
              />
            </div>
          </div>
        )}

        {/* New Photo Upload */}
        {!disabled && (
          <>
            <div>
              <Label className="text-sm font-medium">
                Add Photos ({selectedFiles.length + existingPhotos.length}/{maxPhotos})
              </Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {/* Preview of selected files */}
                {previewUrls.map((url, idx) => (
                  <div key={idx} className="relative w-20 h-20 group">
                    <img
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="w-full h-full object-cover rounded-lg border"
                    />
                    <button
                      onClick={() => handleRemoveFile(idx)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}

                {/* Upload button */}
                {selectedFiles.length + existingPhotos.length < maxPhotos && (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-20 h-20 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center hover:border-primary hover:bg-muted/50 transition-colors"
                  >
                    <Camera className="h-6 w-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-1">Add</span>
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Supported: JPG, PNG, GIF (max 10MB each)
              </p>
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="condition-notes" className="text-sm font-medium">
                Condition Notes
              </Label>
              <Textarea
                id="condition-notes"
                placeholder="Describe any damage, scratches, or issues you notice..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-2"
                rows={3}
              />
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={isUploading || (selectedFiles.length === 0 && !notes.trim())}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Submit Condition Report
                </>
              )}
            </Button>
          </>
        )}

        {/* Existing Notes Display */}
        {existingNotes && disabled && (
          <div>
            <Label className="text-sm font-medium">Condition Notes</Label>
            <p className="mt-1 text-sm bg-muted p-3 rounded-lg">{existingNotes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
