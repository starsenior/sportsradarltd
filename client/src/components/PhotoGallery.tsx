import { useState } from 'react';
import { ZoomIn } from 'lucide-react';
import ImageLightbox from './ImageLightbox';

interface PhotoGalleryProps {
  photos: string[];
  title?: string;
  thumbnailSize?: 'sm' | 'md' | 'lg';
  maxVisible?: number;
}

export default function PhotoGallery({ 
  photos, 
  title,
  thumbnailSize = 'md',
  maxVisible = 5 
}: PhotoGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!photos || photos.length === 0) return null;

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-28 h-28',
  };

  const visiblePhotos = photos.slice(0, maxVisible);
  const remainingCount = photos.length - maxVisible;

  const handlePhotoClick = (index: number) => {
    setSelectedIndex(index);
    setLightboxOpen(true);
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {visiblePhotos.map((photo, idx) => (
          <button
            key={idx}
            onClick={() => handlePhotoClick(idx)}
            className={`${sizeClasses[thumbnailSize]} rounded-lg overflow-hidden border-2 border-border hover:border-primary transition-all hover:shadow-lg cursor-pointer relative group`}
            title="Click to view full size"
          >
            <img
              src={photo}
              alt={`Photo ${idx + 1}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
              <ZoomIn className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>
        ))}
        {remainingCount > 0 && (
          <button
            onClick={() => handlePhotoClick(maxVisible)}
            className={`${sizeClasses[thumbnailSize]} rounded-lg overflow-hidden border-2 border-border hover:border-primary transition-all bg-muted flex items-center justify-center cursor-pointer`}
            title={`View ${remainingCount} more photos`}
          >
            <span className="text-sm font-medium text-muted-foreground">
              +{remainingCount}
            </span>
          </button>
        )}
      </div>

      <ImageLightbox
        images={photos}
        initialIndex={selectedIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={title}
      />
    </>
  );
}
