import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { 
  Loader2, Save, X, ArrowLeft, Package, ChevronLeft, ChevronRight,
  Plus, Trash2, Image as ImageIcon, Video, Tag, Settings, FileText,
  Upload, Globe, Youtube, DollarSign, Truck, GripVertical, Star, ArrowUp, ArrowDown
} from "lucide-react";

interface ProductFormData {
  productId: string;
  upc: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  inStock: boolean;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'pre_order';
  stockQuantity: number;
  lowStockThreshold: number;
  leadTimeDays: number | null;
  featured: boolean;
  freeShipping: boolean;
  isDigitalDownload: boolean;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  specifications: Record<string, string>;
  images: string[];
  videos: string[];
  sports: string[];
  shippingWeight: number;
  boxSize: string;
  packageLength: number | null;
  packageWidth: number | null;
  packageHeight: number | null;
  handlingDays: number;
  hsCode: string;
  countryOfOrigin: string;
}

interface ProductCreatorProps {
  onSave: (data: any) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
}

// Extract YouTube video ID from URL
function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Live preview component that mirrors the product detail page
function ProductPreview({ data }: { data: ProductFormData }) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const images = data.images || [];
  const videos = data.videos || [];
  const features = data.features || [];
  const specifications = data.specifications || {};

  return (
    <div className="bg-background text-foreground min-h-full">
      <div className="p-4 lg:p-6">
        {/* Breadcrumb Preview */}
        <div className="text-xs text-muted-foreground mb-4">
          Products / {data.category || 'Category'} / <span className="text-foreground">{data.name || 'Product Name'}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Product Images */}
          <div className="space-y-4">
            {images.length > 0 ? (
              <>
                <div className="relative group">
                  <div className="w-full rounded-lg bg-white flex items-center justify-center p-4 aspect-square">
                    <img
                      src={images[selectedImageIndex]}
                      alt={`${data.name} - Image ${selectedImageIndex + 1}`}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  
                  {images.length > 1 && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white h-8 w-8"
                        onClick={() => setSelectedImageIndex((prev) => prev === 0 ? images.length - 1 : prev - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white h-8 w-8"
                        onClick={() => setSelectedImageIndex((prev) => prev === images.length - 1 ? 0 : prev + 1)}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                
                {images.length > 1 && (
                  <div className="grid grid-cols-6 gap-1.5">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`relative aspect-square rounded-md overflow-hidden border-2 transition-all ${
                          selectedImageIndex === idx
                            ? 'border-primary ring-2 ring-primary'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${data.name} thumbnail ${idx + 1}`}
                          className="w-full h-full object-contain bg-white"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="w-full aspect-square bg-muted rounded-lg flex items-center justify-center">
                <ImageIcon className="h-12 w-12 text-muted-foreground" />
              </div>
            )}

            {/* Video Preview - Only show if videos exist */}
            {videos.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Product Video</h3>
                {videos.map((video, idx) => {
                  const youtubeId = extractYouTubeVideoId(video);
                  if (youtubeId) {
                    return (
                      <div key={idx} className="aspect-video rounded-lg overflow-hidden">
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
                    <video key={idx} controls className="w-full rounded-lg">
                      <source src={video} type="video/mp4" />
                    </video>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-xl lg:text-2xl font-bold mb-2">{data.name || 'Product Name'}</h1>
            
            <div className="mb-4">
              <span className="text-2xl lg:text-3xl font-bold text-primary">
                ${data.price.toFixed(2)}
              </span>
            </div>

            <p className="text-sm mb-4">{data.shortDescription || 'Short description will appear here...'}</p>

            {/* Stock Status Badge */}
            <div className="mb-4">
              {data.stockStatus === 'in_stock' && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-green-100 text-green-800 rounded-md font-medium text-xs">
                  <Package className="h-3 w-3" />
                  In Stock
                </div>
              )}
              {data.stockStatus === 'low_stock' && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-md font-medium text-xs">
                  <Package className="h-3 w-3" />
                  Low Stock
                </div>
              )}
              {data.stockStatus === 'out_of_stock' && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-red-100 text-red-800 rounded-md font-medium text-xs">
                  <Package className="h-3 w-3" />
                  Out of Stock
                </div>
              )}
              {data.stockStatus === 'pre_order' && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-blue-100 text-blue-800 rounded-md font-medium text-xs">
                  <Package className="h-3 w-3" />
                  Pre-Order
                </div>
              )}
            </div>

            {data.freeShipping && (
              <p className="text-green-600 font-semibold text-sm mb-4">
                ✓ Free Ground Shipping
              </p>
            )}

            {/* HS Code & Country of Origin for International Shipping */}
            {(data.hsCode || data.countryOfOrigin) && (
              <div className="bg-muted/50 rounded-lg p-3 mb-4">
                <h3 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                  <Globe className="h-3 w-3" />
                  International Shipping Info
                </h3>
                {data.hsCode && (
                  <p className="text-xs"><span className="font-medium">HS Code:</span> {data.hsCode}</p>
                )}
                {data.countryOfOrigin && (
                  <p className="text-xs"><span className="font-medium">Country of Origin:</span> {data.countryOfOrigin}</p>
                )}
              </div>
            )}

            {/* Description */}
            <Card className="mt-4">
              <CardContent className="p-3">
                <h2 className="text-base font-bold mb-2">Description</h2>
                <p className="text-sm whitespace-pre-wrap">{data.fullDescription || 'Full description will appear here...'}</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Specifications and Features */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
          {Object.keys(specifications).length > 0 && (
            <Card className="text-sm">
              <CardContent className="pt-4 pb-4">
                <h2 className="text-base font-bold mb-3 pb-1.5 border-b border-primary">Specifications</h2>
                <dl className="space-y-1.5">
                  {Object.entries(specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between border-b pb-1.5 text-xs">
                      <dt className="font-semibold">{key}:</dt>
                      <dd className="text-muted-foreground text-right">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          {features.length > 0 && (
            <Card className="text-sm">
              <CardContent className="pt-4 pb-4">
                <h2 className="text-base font-bold mb-3 pb-1.5 border-b border-primary">Features</h2>
                <ul className="space-y-1.5">
                  {features.map((feature, idx) => (
                    <li key={idx} className="flex items-start text-xs">
                      <span className="text-primary font-bold mr-2 mt-0.5">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// Category options
const CATEGORIES = [
  { value: 'radar-guns', label: 'Radar Guns' },
  { value: 'displays', label: 'Displays' },
  { value: 'software', label: 'Software' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'bundles', label: 'Bundles' },
  { value: 'kits', label: 'Complete Kits' },
];

// Subcategory options by category
const SUBCATEGORIES: Record<string, { value: string; label: string }[]> = {
  'accessories': [
    { value: 'power', label: 'Power Supplies' },
    { value: 'cables', label: 'Cables' },
    { value: 'cases', label: 'Cases & Bags' },
    { value: 'mounting', label: 'Mounting' },
    { value: 'tripods', label: 'Tripods' },
    { value: 'other', label: 'Other' },
  ],
  'displays': [
    { value: 'led', label: 'LED Displays' },
    { value: 'lcd', label: 'LCD Displays' },
    { value: 'portable', label: 'Portable' },
  ],
};

// Sports options
const SPORTS_OPTIONS = [
  'Baseball', 'Softball', 'Cricket', 'Tennis', 'Golf', 'Soccer', 
  'Hockey', 'Lacrosse', 'Volleyball', 'Racing', 'Law Enforcement', 'Industrial'
];

export default function ProductCreator({ onSave, onClose, isSaving }: ProductCreatorProps) {
  // Form state - initialize with defaults for new product
  const [formData, setFormData] = useState<ProductFormData>({
    productId: '',
    upc: '',
    name: '',
    category: 'radar-guns',
    subcategory: '',
    price: 0,
    inStock: true,
    stockStatus: 'in_stock',
    stockQuantity: 0,
    lowStockThreshold: 5,
    leadTimeDays: null,
    featured: false,
    freeShipping: false,
    isDigitalDownload: false,
    shortDescription: '',
    fullDescription: '',
    features: [],
    specifications: {},
    images: [],
    videos: [],
    sports: [],
    shippingWeight: 1,
    boxSize: '',
    packageLength: null,
    packageWidth: null,
    packageHeight: null,
    handlingDays: 2,
    hsCode: '',
    countryOfOrigin: 'US',
  });

  // Feature editing
  const [newFeature, setNewFeature] = useState('');
  
  // Specification editing
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  // Image upload state
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Drag and drop state for images
  const [draggedImageIndex, setDraggedImageIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Video upload state
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const videoInputRef = useRef<HTMLInputElement>(null);

  // tRPC mutations
  const uploadImageMutation = trpc.products.uploadImage.useMutation();
  const uploadVideoMutation = trpc.youtube.uploadVideo.useMutation();
  const youtubeStatus = trpc.youtube.getCredentialsStatus.useQuery();

  const handleSave = async () => {
    // Validate required fields
    if (!formData.productId.trim()) {
      toast.error('Product ID is required');
      return;
    }
    if (!formData.name.trim()) {
      toast.error('Product name is required');
      return;
    }
    if (!formData.category) {
      toast.error('Category is required');
      return;
    }
    if (formData.price <= 0) {
      toast.error('Price must be greater than 0');
      return;
    }
    if (!formData.shortDescription.trim()) {
      toast.error('Short description is required');
      return;
    }
    if (!formData.fullDescription.trim()) {
      toast.error('Full description is required');
      return;
    }
    if (formData.shippingWeight <= 0) {
      toast.error('Shipping weight must be greater than 0');
      return;
    }

    try {
      await onSave({
        productId: formData.productId.trim().toLowerCase().replace(/\s+/g, '-'),
        name: formData.name.trim(),
        category: formData.category,
        subcategory: formData.subcategory || undefined,
        price: formData.price,
        inStock: formData.inStock,
        featured: formData.featured,
        freeShipping: formData.freeShipping,
        shortDescription: formData.shortDescription.trim(),
        fullDescription: formData.fullDescription.trim(),
        features: formData.features,
        specifications: formData.specifications,
        images: formData.images,
        shippingWeight: formData.shippingWeight,
        boxSize: formData.boxSize || undefined,
      });
    } catch (error: any) {
      toast.error(error.message || "Failed to create product");
    }
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature.trim()]
      }));
      setNewFeature('');
    }
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const addSpecification = () => {
    if (newSpecKey.trim() && newSpecValue.trim()) {
      setFormData(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          [newSpecKey.trim()]: newSpecValue.trim()
        }
      }));
      setNewSpecKey('');
      setNewSpecValue('');
    }
  };

  const removeSpecification = (key: string) => {
    setFormData(prev => {
      const newSpecs = { ...prev.specifications };
      delete newSpecs[key];
      return { ...prev, specifications: newSpecs };
    });
  };

  // Handle image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImage(true);
    try {
      for (const file of Array.from(files)) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image file`);
          continue;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`${file.name} is too large (max 10MB)`);
          continue;
        }

        // Convert to base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
        });
        reader.readAsDataURL(file);
        const base64Data = await base64Promise;

        // Upload to S3
        const result = await uploadImageMutation.mutateAsync({
          fileName: file.name,
          fileData: base64Data,
          contentType: file.type,
        });

        // Add to images array
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, result.url]
        }));

        toast.success(`${file.name} uploaded successfully`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to upload image");
    } finally {
      setIsUploadingImage(false);
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  };

  // Image reordering functions
  const moveImageUp = (index: number) => {
    if (index === 0) return;
    setFormData(prev => {
      const newImages = [...prev.images];
      [newImages[index - 1], newImages[index]] = [newImages[index], newImages[index - 1]];
      return { ...prev, images: newImages };
    });
  };

  const moveImageDown = (index: number) => {
    if (index === formData.images.length - 1) return;
    setFormData(prev => {
      const newImages = [...prev.images];
      [newImages[index], newImages[index + 1]] = [newImages[index + 1], newImages[index]];
      return { ...prev, images: newImages };
    });
  };

  const setAsMainImage = (index: number) => {
    if (index === 0) return;
    setFormData(prev => {
      const newImages = [...prev.images];
      const [movedImage] = newImages.splice(index, 1);
      newImages.unshift(movedImage);
      return { ...prev, images: newImages };
    });
    toast.success('Image set as main image');
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedImageIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedImageIndex === null || draggedImageIndex === dropIndex) {
      setDraggedImageIndex(null);
      setDragOverIndex(null);
      return;
    }

    setFormData(prev => {
      const newImages = [...prev.images];
      const [draggedImage] = newImages.splice(draggedImageIndex, 1);
      newImages.splice(dropIndex, 0, draggedImage);
      return { ...prev, images: newImages };
    });

    setDraggedImageIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedImageIndex(null);
    setDragOverIndex(null);
  };

  // Handle video file upload to YouTube
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    if (!file.type.startsWith('video/')) {
      toast.error('Please select a video file');
      return;
    }

    // Validate file size (max 100MB for YouTube upload)
    if (file.size > 100 * 1024 * 1024) {
      toast.error('Video file is too large (max 100MB)');
      return;
    }

    // Check if YouTube is configured
    if (!youtubeStatus.data?.authorized) {
      toast.error('YouTube is not configured. Please set up YouTube API credentials in admin settings.');
      return;
    }

    setIsUploadingVideo(true);
    try {
      // Convert to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64Data = await base64Promise;

      // Upload to YouTube
      const result = await uploadVideoMutation.mutateAsync({
        videoData: base64Data,
        title: `${formData.name || 'New Product'} - Product Video`,
        description: `Product video for ${formData.name || 'New Product'} from Sports Radar Ltd.\n\n${formData.shortDescription || ''}`,
        tags: ['Sports Radar Ltd', 'product video', formData.category, formData.name || 'product'],
        privacyStatus: 'public',
      });

      // Add YouTube URL to videos array
      setFormData(prev => ({
        ...prev,
        videos: [...prev.videos, result.videoUrl]
      }));

      toast.success('Video uploaded to YouTube successfully');
    } catch (error: any) {
      toast.error(error.message || "Failed to upload video to YouTube");
    } finally {
      setIsUploadingVideo(false);
      if (videoInputRef.current) {
        videoInputRef.current.value = '';
      }
    }
  };

  // Add video URL manually
  const addVideoUrl = () => {
    if (newVideoUrl.trim()) {
      // Validate YouTube URL
      const youtubeId = extractYouTubeVideoId(newVideoUrl.trim());
      if (!youtubeId && !newVideoUrl.includes('http')) {
        toast.error('Please enter a valid YouTube URL');
        return;
      }

      setFormData(prev => ({
        ...prev,
        videos: [...prev.videos, newVideoUrl.trim()]
      }));
      setNewVideoUrl('');
      toast.success('Video URL added');
    }
  };

  const removeVideo = (index: number) => {
    setFormData(prev => ({
      ...prev,
      videos: prev.videos.filter((_, i) => i !== index)
    }));
  };

  const toggleSport = (sport: string) => {
    setFormData(prev => ({
      ...prev,
      sports: prev.sports.includes(sport)
        ? prev.sports.filter(s => s !== sport)
        : [...prev.sports, sport]
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-background">
      {/* Header */}
      <div className="h-14 border-b flex items-center justify-between px-4 bg-background">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-semibold">Add New Product</h1>
            <p className="text-xs text-muted-foreground">Create a new product with live preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Create Product
          </Button>
        </div>
      </div>

      {/* Main Content - Split View */}
      <div className="flex h-[calc(100vh-3.5rem)]">
        {/* Left Panel - Edit Form */}
        <div className="w-1/2 border-r">
          <ScrollArea className="h-full">
            <div className="p-6">
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-6 mb-6">
                  <TabsTrigger value="basic" className="text-xs">
                    <FileText className="h-3 w-3 mr-1" />
                    Basic
                  </TabsTrigger>
                  <TabsTrigger value="description" className="text-xs">
                    <FileText className="h-3 w-3 mr-1" />
                    Description
                  </TabsTrigger>
                  <TabsTrigger value="features" className="text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    Features
                  </TabsTrigger>
                  <TabsTrigger value="media" className="text-xs">
                    <ImageIcon className="h-3 w-3 mr-1" />
                    Media
                  </TabsTrigger>
                  <TabsTrigger value="inventory" className="text-xs">
                    <Settings className="h-3 w-3 mr-1" />
                    Inventory
                  </TabsTrigger>
                  <TabsTrigger value="shipping" className="text-xs">
                    <Truck className="h-3 w-3 mr-1" />
                    Shipping
                  </TabsTrigger>
                </TabsList>

                {/* Basic Info Tab */}
                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="productId">Product ID *</Label>
                      <Input
                        id="productId"
                        value={formData.productId}
                        onChange={(e) => setFormData(prev => ({ ...prev, productId: e.target.value }))}
                        className="mt-1"
                        placeholder="e.g., sr4000"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Unique identifier (lowercase, no spaces)</p>
                    </div>
                    <div>
                      <Label htmlFor="upc">UPC Code</Label>
                      <Input
                        id="upc"
                        value={formData.upc}
                        onChange={(e) => setFormData(prev => ({ ...prev, upc: e.target.value }))}
                        className="mt-1"
                        placeholder="Universal Product Code"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="name">Product Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="mt-1"
                      placeholder="e.g., SR4000 Professional Radar Gun"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category">Category *</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, category: value, subcategory: '' }))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="subcategory">Subcategory</Label>
                      <Select
                        value={formData.subcategory}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, subcategory: value }))}
                        disabled={!SUBCATEGORIES[formData.category]}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select subcategory" />
                        </SelectTrigger>
                        <SelectContent>
                          {(SUBCATEGORIES[formData.category] || []).map(sub => (
                            <SelectItem key={sub.value} value={sub.value}>{sub.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price">Price ($) *</Label>
                      <div className="relative mt-1">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.price || ''}
                          onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                          className="pl-9"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="stockStatus">Stock Status</Label>
                      <Select
                        value={formData.stockStatus}
                        onValueChange={(value: any) => setFormData(prev => ({ ...prev, stockStatus: value }))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in_stock">In Stock</SelectItem>
                          <SelectItem value="low_stock">Low Stock</SelectItem>
                          <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                          <SelectItem value="pre_order">Pre-Order</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>In Stock</Label>
                        <p className="text-xs text-muted-foreground">Product is available for purchase</p>
                      </div>
                      <Switch
                        checked={formData.inStock}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, inStock: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Featured Product</Label>
                        <p className="text-xs text-muted-foreground">Show on homepage</p>
                      </div>
                      <Switch
                        checked={formData.featured}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, featured: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Free Shipping</Label>
                        <p className="text-xs text-muted-foreground">Offer free ground shipping</p>
                      </div>
                      <Switch
                        checked={formData.freeShipping}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, freeShipping: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Digital Download</Label>
                        <p className="text-xs text-muted-foreground">No physical shipping required</p>
                      </div>
                      <Switch
                        checked={formData.isDigitalDownload}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isDigitalDownload: checked }))}
                      />
                    </div>
                  </div>

                  {/* Sports Selection */}
                  <div className="pt-4 border-t">
                    <Label>Applicable Sports</Label>
                    <p className="text-xs text-muted-foreground mb-2">Select sports this product is designed for</p>
                    <div className="flex flex-wrap gap-2">
                      {SPORTS_OPTIONS.map(sport => (
                        <Button
                          key={sport}
                          type="button"
                          variant={formData.sports.includes(sport) ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleSport(sport)}
                          className="text-xs"
                        >
                          {sport}
                        </Button>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* Description Tab */}
                <TabsContent value="description" className="space-y-4">
                  <div>
                    <Label htmlFor="shortDescription">Short Description *</Label>
                    <p className="text-xs text-muted-foreground mb-1">Brief summary shown in product listings (1-2 sentences)</p>
                    <Textarea
                      id="shortDescription"
                      value={formData.shortDescription}
                      onChange={(e) => setFormData(prev => ({ ...prev, shortDescription: e.target.value }))}
                      rows={3}
                      placeholder="A brief summary of the product..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="fullDescription">Full Description *</Label>
                    <p className="text-xs text-muted-foreground mb-1">Detailed product description</p>
                    <Textarea
                      id="fullDescription"
                      value={formData.fullDescription}
                      onChange={(e) => setFormData(prev => ({ ...prev, fullDescription: e.target.value }))}
                      rows={10}
                      placeholder="Provide a detailed description of the product, its uses, benefits, and any other relevant information..."
                    />
                  </div>
                </TabsContent>

                {/* Features & Specs Tab */}
                <TabsContent value="features" className="space-y-6">
                  {/* Features */}
                  <div>
                    <Label className="text-base font-semibold">Features</Label>
                    <p className="text-xs text-muted-foreground mb-2">Key product features shown as bullet points</p>
                    
                    <div className="space-y-2 mb-3">
                      {formData.features.map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-muted p-2 rounded">
                          <span className="flex-1 text-sm">{feature}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => removeFeature(idx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={newFeature}
                        onChange={(e) => setNewFeature(e.target.value)}
                        placeholder="Add a feature..."
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                      />
                      <Button onClick={addFeature} size="sm">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Specifications */}
                  <div>
                    <Label className="text-base font-semibold">Specifications</Label>
                    <p className="text-xs text-muted-foreground mb-2">Technical specifications table</p>
                    
                    <div className="space-y-2 mb-3">
                      {Object.entries(formData.specifications).map(([key, value]) => (
                        <div key={key} className="flex items-center gap-2 bg-muted p-2 rounded">
                          <span className="font-medium text-sm w-1/3">{key}:</span>
                          <span className="flex-1 text-sm">{value}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => removeSpecification(key)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={newSpecKey}
                        onChange={(e) => setNewSpecKey(e.target.value)}
                        placeholder="Spec name"
                        className="w-1/3"
                      />
                      <Input
                        value={newSpecValue}
                        onChange={(e) => setNewSpecValue(e.target.value)}
                        placeholder="Spec value"
                        className="flex-1"
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecification())}
                      />
                      <Button onClick={addSpecification} size="sm">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                {/* Media Tab */}
                <TabsContent value="media" className="space-y-6">
                  {/* Images */}
                  <div>
                    <Label className="text-base font-semibold">Product Images</Label>
                    <p className="text-xs text-muted-foreground mb-2">Images shown in product gallery. First image is the main image.</p>
                    
                    {/* Recommended Size Banner */}
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-white/20 rounded-lg p-2">
                          <ImageIcon className="h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Recommended Image Size</h4>
                          <p className="text-sm text-blue-100">
                            <strong>800 × 800 pixels</strong> (square) or <strong>800 × 600 pixels</strong> (landscape)
                          </p>
                          <p className="text-xs text-blue-200 mt-1">
                            Images larger than 800px will be automatically resized. Use PNG or JPG format for best results.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Image Grid with Drag & Drop */}
                    {formData.images.length > 0 && (
                      <div className="space-y-2 mb-4">
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <GripVertical className="h-3 w-3" />
                          Drag images to reorder. First image is the main product image.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          {formData.images.map((img, idx) => (
                            <div
                              key={idx}
                              draggable
                              onDragStart={(e) => handleDragStart(e, idx)}
                              onDragOver={(e) => handleDragOver(e, idx)}
                              onDragLeave={handleDragLeave}
                              onDrop={(e) => handleDrop(e, idx)}
                              onDragEnd={handleDragEnd}
                              className={`relative group rounded-lg border-2 transition-all ${
                                dragOverIndex === idx 
                                  ? 'border-primary border-dashed bg-primary/5' 
                                  : idx === 0 
                                    ? 'border-primary' 
                                    : 'border-border'
                              } ${draggedImageIndex === idx ? 'opacity-50' : ''}`}
                            >
                              {/* Main Image Badge */}
                              {idx === 0 && (
                                <Badge className="absolute top-2 left-2 z-10 bg-primary">
                                  <Star className="h-3 w-3 mr-1" />
                                  Main Image
                                </Badge>
                              )}
                              
                              {/* Image Container */}
                              <div className="aspect-square bg-white rounded-lg overflow-hidden flex items-center justify-center p-2">
                                <img 
                                  src={img} 
                                  alt={`Product ${idx + 1}`} 
                                  className="max-w-full max-h-full object-contain"
                                  draggable={false}
                                />
                              </div>
                              
                              {/* Drag Handle */}
                              <div className="absolute top-2 right-2 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="bg-background/90 rounded p-1">
                                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                                </div>
                              </div>
                              
                              {/* Action Buttons */}
                              <div className="absolute bottom-2 left-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {idx !== 0 && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="h-7 text-xs flex-1"
                                    onClick={() => setAsMainImage(idx)}
                                  >
                                    <Star className="h-3 w-3 mr-1" />
                                    Set Main
                                  </Button>
                                )}
                                <Button
                                  variant="secondary"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => moveImageUp(idx)}
                                  disabled={idx === 0}
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => moveImageDown(idx)}
                                  disabled={idx === formData.images.length - 1}
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => removeImage(idx)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Upload Button */}
                    <div className="flex gap-2">
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={isUploadingImage}
                        className="w-full h-20 border-dashed"
                      >
                        {isUploadingImage ? (
                          <>
                            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <div className="flex flex-col items-center">
                            <Upload className="h-5 w-5 mb-1" />
                            <span>Click to upload images</span>
                            <span className="text-xs text-muted-foreground">PNG, JPG up to 10MB each</span>
                          </div>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Videos */}
                  <div>
                    <Label className="text-base font-semibold">Product Videos</Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Upload to YouTube or add YouTube URL. Videos only display if uploaded.
                    </p>
                    
                    <div className="space-y-2 mb-3">
                      {formData.videos.map((video, idx) => {
                        const youtubeId = extractYouTubeVideoId(video);
                        return (
                          <div key={idx} className="flex items-center gap-2 bg-muted p-2 rounded">
                            {youtubeId ? (
                              <Youtube className="h-4 w-4 text-red-600 flex-shrink-0" />
                            ) : (
                              <Video className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            )}
                            <span className="flex-1 text-sm truncate">{video}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => removeVideo(idx)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Video Upload to YouTube */}
                    <div className="space-y-2">
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleVideoUpload}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        onClick={() => videoInputRef.current?.click()}
                        disabled={isUploadingVideo || !youtubeStatus.data?.authorized}
                        className="w-full"
                      >
                        {isUploadingVideo ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Youtube className="h-4 w-4 mr-2" />
                        )}
                        Upload Video to YouTube
                      </Button>
                      {!youtubeStatus.data?.authorized && (
                        <p className="text-xs text-amber-600">
                          YouTube API not configured. Configure in Admin Settings to enable video upload.
                        </p>
                      )}

                      {/* Manual YouTube URL */}
                      <div className="flex gap-2 mt-2">
                        <Input
                          value={newVideoUrl}
                          onChange={(e) => setNewVideoUrl(e.target.value)}
                          placeholder="Or paste YouTube URL..."
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addVideoUrl())}
                        />
                        <Button onClick={addVideoUrl} size="sm">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Inventory Tab */}
                <TabsContent value="inventory" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="stockQuantity">Stock Quantity</Label>
                      <Input
                        id="stockQuantity"
                        type="number"
                        min="0"
                        value={formData.stockQuantity}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          stockQuantity: parseInt(e.target.value) || 0 
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                      <Input
                        id="lowStockThreshold"
                        type="number"
                        min="0"
                        value={formData.lowStockThreshold}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          lowStockThreshold: parseInt(e.target.value) || 5 
                        }))}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="leadTimeDays">Lead Time (Days)</Label>
                    <p className="text-xs text-muted-foreground mb-1">For pre-order or out-of-stock items</p>
                    <Input
                      id="leadTimeDays"
                      type="number"
                      min="0"
                      value={formData.leadTimeDays || ''}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        leadTimeDays: e.target.value ? parseInt(e.target.value) : null 
                      }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="handlingDays">Handling Days</Label>
                    <p className="text-xs text-muted-foreground mb-1">Days to process before shipping</p>
                    <Input
                      id="handlingDays"
                      type="number"
                      min="0"
                      value={formData.handlingDays}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        handlingDays: parseInt(e.target.value) || 2 
                      }))}
                    />
                  </div>
                </TabsContent>

                {/* Shipping Tab */}
                <TabsContent value="shipping" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="shippingWeight">Shipping Weight (lbs) *</Label>
                      <Input
                        id="shippingWeight"
                        type="number"
                        min="0"
                        step="0.1"
                        value={formData.shippingWeight}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          shippingWeight: parseFloat(e.target.value) || 1 
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="boxSize">Box Size</Label>
                      <Input
                        id="boxSize"
                        value={formData.boxSize}
                        onChange={(e) => setFormData(prev => ({ ...prev, boxSize: e.target.value }))}
                        className="mt-1"
                        placeholder='e.g., 12" x 10" x 5"'
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="packageLength">Length (in)</Label>
                      <Input
                        id="packageLength"
                        type="number"
                        min="0"
                        value={formData.packageLength || ''}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          packageLength: e.target.value ? parseInt(e.target.value) : null 
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="packageWidth">Width (in)</Label>
                      <Input
                        id="packageWidth"
                        type="number"
                        min="0"
                        value={formData.packageWidth || ''}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          packageWidth: e.target.value ? parseInt(e.target.value) : null 
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="packageHeight">Height (in)</Label>
                      <Input
                        id="packageHeight"
                        type="number"
                        min="0"
                        value={formData.packageHeight || ''}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          packageHeight: e.target.value ? parseInt(e.target.value) : null 
                        }))}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      International Shipping & Customs
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      HS codes and country of origin are required for international shipments to clear customs.
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="hsCode">HS Code (Harmonized System)</Label>
                    <p className="text-xs text-muted-foreground mb-1">
                      6-10 digit code used by customs worldwide. 
                      <a 
                        href="https://hts.usitc.gov/" 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline ml-1"
                      >
                        Look up HS codes
                      </a>
                    </p>
                    <Input
                      id="hsCode"
                      value={formData.hsCode}
                      onChange={(e) => setFormData(prev => ({ ...prev, hsCode: e.target.value }))}
                      className="mt-1"
                      placeholder="e.g., 9015.80.2000 (Speed measuring instruments)"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Common HS codes for radar equipment: 9015.80 (Surveying instruments), 8526.10 (Radar apparatus)
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="countryOfOrigin">Country of Origin</Label>
                    <p className="text-xs text-muted-foreground mb-1">
                      ISO 2-letter country code where the product was manufactured
                    </p>
                    <Select
                      value={formData.countryOfOrigin}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, countryOfOrigin: value }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="US">United States (US)</SelectItem>
                        <SelectItem value="CN">China (CN)</SelectItem>
                        <SelectItem value="TW">Taiwan (TW)</SelectItem>
                        <SelectItem value="JP">Japan (JP)</SelectItem>
                        <SelectItem value="KR">South Korea (KR)</SelectItem>
                        <SelectItem value="DE">Germany (DE)</SelectItem>
                        <SelectItem value="GB">United Kingdom (GB)</SelectItem>
                        <SelectItem value="MX">Mexico (MX)</SelectItem>
                        <SelectItem value="CA">Canada (CA)</SelectItem>
                        <SelectItem value="VN">Vietnam (VN)</SelectItem>
                        <SelectItem value="IN">India (IN)</SelectItem>
                        <SelectItem value="TH">Thailand (TH)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mt-4">
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      <strong>Note:</strong> Incorrect HS codes can result in customs delays, additional duties, or seizure of goods. 
                      Consult with a customs broker if unsure about the correct classification.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </ScrollArea>
        </div>

        {/* Right Panel - Live Preview */}
        <div className="w-1/2 bg-muted/30">
          <div className="h-10 border-b flex items-center px-4 bg-background">
            <span className="text-sm font-medium">Live Preview</span>
          </div>
          <ScrollArea className="h-[calc(100%-2.5rem)]">
            <ProductPreview data={formData} />
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
