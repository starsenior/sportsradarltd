import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Package, User, Download, Plus, Star, Search, ShoppingCart, Edit, Trash2, FileText, BarChart3, GripVertical, Upload, X, Copy, AlertCircle, FileDown, Mail, Printer, Building2, Link2, Eye, EyeOff } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StarRating from "@/components/StarRating";
import OrderDetailModal from "@/components/OrderDetailModal";
import MediaLibraryModal from "@/components/MediaLibraryModal";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import AdminSalesAnalytics from "@/pages/AdminSalesAnalytics";
import { AdminReviewsManagement } from "@/pages/AdminReviewsManagement";
import { SPORTS_BY_CATEGORY } from "../../../shared/sports";
import { COMPANY_INFO } from "../../../shared/constants";

export default function Admin() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: orders, isLoading: ordersLoading, refetch: refetchOrders } = trpc.orders.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: customers, isLoading: customersLoading } = trpc.customers.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: products, refetch: refetchProducts } = trpc.products.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: pendingReviews, refetch: refetchReviews } = trpc.reviews.getPending.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: bundles, refetch: refetchBundles } = trpc.bundles.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: registrations, refetch: refetchRegistrations } = trpc.registrations.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: registrableProducts, refetch: refetchRegistrableProducts } = trpc.registrableProducts.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const utils = trpc.useUtils();
  const deleteRegistrationMutation = trpc.registrations.delete.useMutation({
    onSuccess: () => {
      toast.success("Registration deleted successfully");
      utils.registrations.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(`Error deleting registration: ${error.message}`);
    },
  });
  
  const updateTrackingMutation = trpc.orders.updateTracking.useMutation();
  const approveReviewMutation = trpc.reviews.approve.useMutation();
  const deleteReviewMutation = trpc.reviews.delete.useMutation();
  const createBundleMutation = trpc.bundles.create.useMutation();
  const deleteBundleMutation = trpc.bundles.delete.useMutation();
  const updateBundleMutation = trpc.bundles.updateDiscount.useMutation();
  const createProductMutation = trpc.products.create.useMutation();
  const updateProductMutation = trpc.products.update.useMutation();
  const deleteProductMutation = trpc.products.delete.useMutation();
  const uploadProductImageMutation = trpc.products.uploadImage.useMutation();
  const uploadVideoMutation = trpc.products.uploadVideo.useMutation();
  const deleteCustomerMutation = trpc.customers.delete.useMutation({
    onSuccess: () => {
      toast.success("Customer deleted successfully");
      utils.customers.getAll.invalidate();
      setSelectedCustomers([]);
    },
    onError: (error) => {
      toast.error(`Error deleting customer: ${error.message}`);
    },
  });
  
  const bulkDeleteCustomersMutation = trpc.customers.bulkDelete.useMutation({
    onSuccess: (result: { count: number }) => {
      toast.success(`Successfully deleted ${result.count} customer(s)`);
      utils.customers.getAll.invalidate();
      setSelectedCustomers([]);
    },
    onError: (error: any) => {
      toast.error(`Error deleting customers: ${error.message}`);
    },
  });
  
  const handleBulkDelete = () => {
    if (selectedCustomers.length === 0) {
      toast.error("Please select customers to delete");
      return;
    }
    
    if (confirm(`Delete ${selectedCustomers.length} selected customer(s)? This action cannot be undone.`)) {
      bulkDeleteCustomersMutation.mutate({ customerIds: selectedCustomers });
    }
  };
  
  const toggleSelectAll = () => {
    if (selectedCustomers.length === customers?.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(customers?.map(c => c.id) || []);
    }
  };
  
  const toggleSelectCustomer = (customerId: number) => {
    setSelectedCustomers(prev => 
      prev.includes(customerId)
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };
  
  const handleEditCustomer = (customer: any) => {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      billingAddress1: customer.billingAddress1 || '',
      billingAddress2: customer.billingAddress2 || '',
      billingCity: customer.billingCity || '',
      billingState: customer.billingState || '',
      billingZip: customer.billingZip || '',
      billingCountry: customer.billingCountry || 'USA',
      shippingAddress1: customer.shippingAddress1 || '',
      shippingAddress2: customer.shippingAddress2 || '',
      shippingCity: customer.shippingCity || '',
      shippingState: customer.shippingState || '',
      shippingZip: customer.shippingZip || '',
      shippingCountry: customer.shippingCountry || 'USA',
      emailMarketingOptIn: customer.emailMarketingOptIn ?? true,
      referralSource: customer.referralSource || '',
      referralSourceOther: customer.referralSourceOther || '',
    });
    setEditCustomerDialogOpen(true);
  };
  
  const handleSaveCustomer = () => {
    if (!editingCustomer) return;
    
    updateCustomerMutation.mutate({
      customerId: editingCustomer.id,
      ...customerForm,
    });
  };
  // Cancel order mutation not implemented in backend
  // const cancelOrderMutation = trpc.orders.cancel.useMutation({
  //   onSuccess: () => {
  //     toast.success("Order cancelled successfully");
  //     utils.orders.getAll.invalidate();
  //   },
  //   onError: (error) => {
  //     toast.error(`Error cancelling order: ${error.message}`);
  //   },
  // });
  const deleteOrderMutation = trpc.orders.delete.useMutation({
    onSuccess: () => {
      toast.success("Order deleted successfully");
      refetchOrders();
    },
    onError: (error) => {
      toast.error(`Error deleting order: ${error.message}`);
    },
  });
  
  const generateInvoiceMutation = trpc.orders.generateInvoice.useMutation();
  const generatePackingSlipMutation = trpc.orders.generatePackingSlip.useMutation();
  const emailInvoiceMutation = trpc.orders.emailInvoice.useMutation();
  
  const [trackingNumbers, setTrackingNumbers] = useState<Record<number, string>>({});
  const [trackingCarriers, setTrackingCarriers] = useState<Record<number, string>>({});
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedMainProduct, setSelectedMainProduct] = useState<number | null>(null);
  const [selectedBundleProducts, setSelectedBundleProducts] = useState<number[]>([]);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    upc: '',
    shortDescription: '',
    fullDescription: '',
    price: '',
    category: '',
    images: [] as string[],
    videos: [] as string[],
    sports: [] as string[],
    stockStatus: 'in_stock',
    leadTimeDays: '',
    hsCode: '',
    isDigitalDownload: false
  });
  const [bundleDialogOpen, setBundleDialogOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<any>(null);
  const [bundleDiscountPercent, setBundleDiscountPercent] = useState('0');
  const [registrationSearch, setRegistrationSearch] = useState('');
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [selectedCustomers, setSelectedCustomers] = useState<number[]>([]);
  const [editCustomerDialogOpen, setEditCustomerDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    billingAddress1: '',
    billingAddress2: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCountry: 'USA',
    shippingAddress1: '',
    shippingAddress2: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    shippingCountry: 'USA',
    emailMarketingOptIn: true,
    referralSource: '',
    referralSourceOther: '',
  });
  const updateCustomerMutation = trpc.customers.update.useMutation({
    onSuccess: () => {
      toast.success("Customer updated successfully");
      utils.customers.getAll.invalidate();
      setEditCustomerDialogOpen(false);
      setEditingCustomer(null);
    },
    onError: (error) => {
      toast.error(`Error updating customer: ${error.message}`);
    },
  });
  const [registrableProductDialogOpen, setRegistrableProductDialogOpen] = useState(false);
  const [editingRegistrableProduct, setEditingRegistrableProduct] = useState<any>(null);
  const [registrableProductForm, setRegistrableProductForm] = useState({
    modelNumber: '',
    category: '',
    warrantyYears: 1,
    warrantyMonths: 0,
  });
  const createRegistrableProductMutation = trpc.registrableProducts.create.useMutation();
  const updateRegistrableProductMutation = trpc.registrableProducts.update.useMutation();
  const deleteRegistrableProductMutation = trpc.registrableProducts.delete.useMutation();
  
  // Filter registrations by search
  const filteredRegistrations = useMemo(() => {
    if (!registrations) return [];
    if (!registrationSearch.trim()) return registrations;
    
    const search = registrationSearch.toLowerCase();
    return (registrations as any[]).filter((reg: any) => 
      reg.customerName?.toLowerCase().includes(search) ||
      reg.customerEmail?.toLowerCase().includes(search) ||
      reg.orderNumber?.toLowerCase().includes(search) ||
      reg.customerPhone?.includes(search)
    );
  }, [registrations, registrationSearch]);
  
  // Documentation state
  const [docTitle, setDocTitle] = useState('');
  const [docProductModel, setDocProductModel] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [draggedDocIndex, setDraggedDocIndex] = useState<number | null>(null);
  const [localDocuments, setLocalDocuments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("orders");
  const [showCredentials, setShowCredentials] = useState(false);
  const [videoUploadLimit, setVideoUploadLimit] = useState('250');
  const [showVideoComplianceDialog, setShowVideoComplianceDialog] = useState(false);
  const [youtubePrivacy, setYoutubePrivacy] = useState<Record<number, string>>({});
  const [saleDialogOpen, setSaleDialogOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<any>(null);
  const [saleForm, setSaleForm] = useState({
    productId: 0,
    salePrice: '',
    discountPercent: '',
    startDate: '',
    endDate: '',
    active: true,
    bulkSale: false,
    selectedProductIds: [] as number[],
  });
  const { data: documents, isLoading: documentsLoading, refetch: refetchDocuments } = trpc.documents.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const { data: videoLimitSetting } = trpc.settings.get.useQuery(
    { key: 'video_upload_limit_mb' },
    { enabled: user?.role === 'admin' }
  );
  const updateVideoLimitMutation = trpc.settings.update.useMutation();
  const { data: videosExceedingLimit, refetch: refetchVideosExceedingLimit } = trpc.videoMetadata.getExceedingLimit.useQuery(
    { limitMb: Number(videoUploadLimit) },
    { enabled: user?.role === 'admin' && !!videoUploadLimit }
  );
  const { data: sales, refetch: refetchSales } = trpc.salesManagement.getAll.useQuery(undefined, {
    enabled: user?.role === 'admin'
  });
  const createSaleMutation = trpc.salesManagement.create.useMutation();
  const updateSaleMutation = trpc.salesManagement.update.useMutation();
  const deleteSaleMutation = trpc.salesManagement.delete.useMutation();
  const createDocumentMutation = trpc.documents.create.useMutation();
  const deleteDocumentMutation = trpc.documents.delete.useMutation();
  const reorderDocumentMutation = trpc.documents.reorder.useMutation();

  // Initialize video upload limit from database
  useEffect(() => {
    if (videoLimitSetting?.settingValue) {
      setVideoUploadLimit(videoLimitSetting.settingValue);
    }
  }, [videoLimitSetting]);

  const handleVideoLimitChange = async (value: string) => {
    setVideoUploadLimit(value);
    try {
      await updateVideoLimitMutation.mutateAsync({
        key: 'video_upload_limit_mb',
        value: value,
        description: 'Maximum file size for video uploads in megabytes'
      });
      toast.success(`Video upload limit updated to ${value === '1024' ? '1 GB' : value + ' MB'}`);
      // Refetch videos exceeding the new limit
      refetchVideosExceedingLimit();
    } catch (error: any) {
      toast.error(`Failed to update video limit: ${error.message}`);
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      upc: '',
      shortDescription: '',
      fullDescription: '',
      price: '',
      category: '',
      images: [],
      videos: [],
      sports: [],
      stockStatus: 'in_stock',
      leadTimeDays: '',
      hsCode: ''
    });
    setProductDialogOpen(true);
  };

  const handleEditProduct = (product: any) => {
    setEditingProduct(product);
    // Parse images from JSON string if needed
    let imageArray: string[] = [];
    if (product.images) {
      try {
        imageArray = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
      } catch (e) {
        console.error('Failed to parse product images:', e);
      }
    }
    // Parse videos from JSON string if needed
    let videoArray: string[] = [];
    if (product.videos) {
      try {
        videoArray = typeof product.videos === 'string' ? JSON.parse(product.videos) : product.videos;
      } catch (e) {
        console.error('Failed to parse product videos:', e);
      }
    }
    // Parse sports from JSON string if needed
    let sportsArray: string[] = [];
    if (product.sports) {
      try {
        sportsArray = typeof product.sports === 'string' ? JSON.parse(product.sports) : product.sports;
      } catch (e) {
        console.error('Failed to parse product sports:', e);
      }
    }
    setProductForm({
      name: product.name,
      upc: product.upc || '',
      shortDescription: product.shortDescription || '',
      fullDescription: product.fullDescription || '',
      price: product.price,
      category: product.category,
      images: imageArray,
      videos: videoArray,
      sports: sportsArray,
      stockStatus: product.stockStatus || 'in_stock',
      leadTimeDays: product.leadTimeDays || '',
      hsCode: product.hsCode || '',
      isDigitalDownload: product.isDigitalDownload || false
    });
    setProductDialogOpen(true);
  };

  const handleDuplicateProduct = (product: any) => {
    // Parse images from JSON string if needed
    let imageArray: string[] = [];
    if (product.images) {
      try {
        imageArray = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
      } catch (e) {
        console.error('Failed to parse product images:', e);
      }
    }
    // Parse videos from JSON string if needed
    let videoArray: string[] = [];
    if (product.videos) {
      try {
        videoArray = typeof product.videos === 'string' ? JSON.parse(product.videos) : product.videos;
      } catch (e) {
        console.error('Failed to parse product videos:', e);
      }
    }
    // Parse sports from JSON string if needed
    let sportsArray: string[] = [];
    if (product.sports) {
      try {
        sportsArray = typeof product.sports === 'string' ? JSON.parse(product.sports) : product.sports;
      } catch (e) {
        console.error('Failed to parse product sports:', e);
      }
    }
    // Copy all product data but clear the editing product so it creates a new one
    setEditingProduct(null);
    setProductForm({
      name: `${product.name} (Copy)`,
      upc: '', // Clear UPC for duplicate
      shortDescription: product.shortDescription || '',
      fullDescription: product.fullDescription || '',
      price: product.price,
      category: product.category,
      images: imageArray,
      videos: videoArray,
      sports: sportsArray,
      stockStatus: product.stockStatus || 'in_stock',
      leadTimeDays: product.leadTimeDays || '',
      hsCode: product.hsCode || '',
      isDigitalDownload: product.isDigitalDownload || false
    });
    setProductDialogOpen(true);
    toast.info('Product duplicated. Modify the details and save to create a new product.');
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await deleteProductMutation.mutateAsync({ id: productId });
      toast.success('Product deleted successfully');
      refetchProducts();
      // Invalidate sports list to update dropdown menu
      utils.products.getSportsWithProducts.invalidate();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete product');
    }
  };

  const handleSaveProduct = async () => {
    try {
      if (editingProduct) {
        // Update existing product
        await updateProductMutation.mutateAsync({
          id: editingProduct.id,
          data: {
            name: productForm.name,
            upc: productForm.upc || null,
            shortDescription: productForm.shortDescription,
            fullDescription: productForm.fullDescription,
            price: parseFloat(productForm.price),
            inStock: productForm.stockStatus === 'in_stock',
            stockStatus: productForm.stockStatus as 'in_stock' | 'low_stock' | 'out_of_stock' | 'pre_order',
            leadTimeDays: productForm.leadTimeDays ? parseInt(productForm.leadTimeDays) : null,
            isDigitalDownload: productForm.isDigitalDownload,
            // hsCode: productForm.hsCode || null, // Not in products schema
            images: JSON.stringify(productForm.images),
            videos: JSON.stringify(productForm.videos),
            sports: JSON.stringify(productForm.sports)
          }
        });
        toast.success('Product updated successfully');
      } else {
        // Create new product - note: this may need adjustment based on your create endpoint
        toast.error('Product creation not fully implemented yet. Please use Database UI to create products.');
        return;
      }
      
      setProductDialogOpen(false);
      refetchProducts();
      // Invalidate sports list to update dropdown menu
      utils.products.getSportsWithProducts.invalidate();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save product');
    }
  };

  // Image management functions
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const videoLimitMb = Number(videoUploadLimit);
    const videoLimitBytes = videoLimitMb * 1024 * 1024;

    // Validate each file size before uploading
    for (const file of Array.from(files)) {
      if (file.size > videoLimitBytes) {
        const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2);
        const limitDisplay = videoLimitMb === 1024 ? '1 GB' : `${videoLimitMb} MB`;
        toast.error(`Video "${file.name}" (${fileSizeMb} MB) exceeds the ${limitDisplay} upload limit`);
        e.target.value = ''; // Clear the input
        return;
      }
    }

    const uploadPromises = Array.from(files).map(async (file) => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64Data = reader.result as string;
            // Upload video via tRPC
            const result = await uploadVideoMutation.mutateAsync({
              fileName: file.name,
              fileData: base64Data,
              contentType: file.type,
              fileSize: file.size
            });
            resolve(result.url);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    try {
      const uploadedUrls = await Promise.all(uploadPromises);
      setProductForm({
        ...productForm,
        videos: [...productForm.videos, ...uploadedUrls]
      });
      toast.success(`${uploadedUrls.length} video(s) uploaded successfully`);
      e.target.value = ''; // Clear the input
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload video(s)');
      e.target.value = ''; // Clear the input
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadPromises = Array.from(files).map(async (file) => {
      // Convert file to base64
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64Data = reader.result as string;
            // Upload to S3 via tRPC
            const result = await uploadProductImageMutation.mutateAsync({
              fileName: file.name,
              fileData: base64Data,
              contentType: file.type
            });
            resolve(result.url);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    try {
      const uploadedUrls = await Promise.all(uploadPromises);
      setProductForm({
        ...productForm,
        images: [...productForm.images, ...uploadedUrls]
      });
      toast.success(`${uploadedUrls.length} image(s) uploaded successfully`);
    } catch (error) {
      toast.error('Failed to upload images');
    }
  };

  const removeImage = (index: number) => {
    const newImages = productForm.images.filter((_, i) => i !== index);
    setProductForm({ ...productForm, images: newImages });
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    const newImages = [...productForm.images];
    const [movedImage] = newImages.splice(fromIndex, 1);
    newImages.splice(toIndex, 0, movedImage);
    setProductForm({ ...productForm, images: newImages });
  };

  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setDocFile(e.target.files[0]);
    }
  };

  const handleUploadDocument = async () => {
    if (!docTitle || !docCategory || !docFile) {
      toast.error('Please fill in all fields and select a file');
      return;
    }

    setUploadingDoc(true);
    
    // Convert file to base64
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64Data = event.target?.result as string;
        
        // Generate unique fileKey for S3 storage
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(7);
        const fileExtension = docFile.name.split('.').pop();
        const fileKey = `documents/${timestamp}-${randomSuffix}.${fileExtension}`;
        
        await createDocumentMutation.mutateAsync({
          title: docTitle,
          productModel: (docProductModel || undefined) as string | undefined,
          category: docCategory,
          fileUrl: base64Data, // This will be processed by backend to upload to S3
          fileKey: fileKey,
          fileName: docFile.name,
          fileSize: docFile.size,
          mimeType: docFile.type,
          type: docCategory.includes('manual') ? 'manual' : 'application_note',
          displayOrder: 0
        });
        
        toast.success('Document uploaded successfully');
        setDocTitle('');
        setDocProductModel('');
        setDocCategory('');
        setDocFile(null);
        refetchDocuments();
      } catch (error: any) {
        toast.error(error.message || 'Failed to upload document');
      } finally {
        setUploadingDoc(false);
      }
    };
    
    reader.onerror = () => {
      toast.error('Failed to read file');
      setUploadingDoc(false);
    };
    
    reader.readAsDataURL(docFile);
  };

  const handleMoveDocumentUp = async (docId: number, currentOrder: number) => {
    try {
      await reorderDocumentMutation.mutateAsync({ id: docId, displayOrder: currentOrder - 1 });
      refetchDocuments();
      toast.success('Document moved up');
    } catch (error: any) {
      toast.error('Failed to reorder document');
    }
  };

  const handleMoveDocumentDown = async (docId: number, currentOrder: number) => {
    try {
      await reorderDocumentMutation.mutateAsync({ id: docId, displayOrder: currentOrder + 1 });
      refetchDocuments();
      toast.success('Document moved down');
    } catch (error: any) {
      toast.error('Failed to reorder document');
    }
  };

  const handleDeleteDocument = async (docId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await deleteDocumentMutation.mutateAsync({ id: docId });
      toast.success('Document deleted successfully');
      refetchDocuments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete document');
    }
  };

  // Drag and drop handlers for documents
  const handleDocDragStart = (index: number) => {
    setDraggedDocIndex(index);
  };

  const handleDocDragEnd = () => {
    setDraggedDocIndex(null);
  };

  const handleDocDragOver = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedDocIndex === null || draggedDocIndex === targetIndex) return;

    const docs = documents || [];
    const newDocs = [...docs];
    const draggedDoc = newDocs[draggedDocIndex];
    
    // Remove from old position
    newDocs.splice(draggedDocIndex, 1);
    // Insert at new position
    newDocs.splice(targetIndex, 0, draggedDoc);
    
    // Update the dragged index to follow the item
    setDraggedDocIndex(targetIndex);
    setLocalDocuments(newDocs);

    // Update display order in backend
    try {
      await reorderDocumentMutation.mutateAsync({ 
        id: draggedDoc.id, 
        displayOrder: targetIndex 
      });
      refetchDocuments();
    } catch (error) {
      console.error('Failed to reorder document:', error);
    }
  };

  // Sync local documents with fetched documents
  useEffect(() => {
    if (documents) {
      setLocalDocuments(documents);
    }
  }, [documents]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-8"><div className="text-center">Loading...</div></main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16">
          <div className="max-w-md mx-auto text-center space-y-6">
            <User className="h-16 w-16 mx-auto mb-6 text-muted-foreground" />
            <h1 className="text-3xl font-bold mb-4">Admin Dashboard</h1>
            <p className="text-muted-foreground mb-4">Please sign in to access the admin dashboard</p>
            <p className="text-sm text-muted-foreground mb-8">Only authorized administrators can access this area.</p>
            <Button size="lg" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 container py-16">
          <div className="max-w-md mx-auto text-center space-y-6">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-6">
              <h1 className="text-3xl font-bold mb-4 text-destructive">Access Denied</h1>
              <p className="text-lg mb-2">You do not have permission to access this page.</p>
              <p className="text-muted-foreground">This area is restricted to administrators only.</p>
            </div>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">If you believe you should have admin access, please contact support.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" asChild>
                  <Link href="/account">Access Your Account</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/">Go to Homepage</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const handleUpdateTracking = async (orderId: number) => {
    const trackingNumber = trackingNumbers[orderId];
    const trackingCarrier = trackingCarriers[orderId];
    
    if (!trackingNumber) {
      toast.error("Please enter a tracking number");
      return;
    }
    
    if (!trackingCarrier) {
      toast.error("Please select a carrier");
      return;
    }

    try {
      await updateTrackingMutation.mutateAsync({ orderId, trackingNumber, trackingCarrier });
      toast.success("Tracking number updated and customer notified");
      refetchOrders();
      setTrackingNumbers(prev => ({ ...prev, [orderId]: "" }));
      setTrackingCarriers(prev => ({ ...prev, [orderId]: "" }));
    } catch (error) {
      toast.error("Failed to update tracking number");
    }
  };

  const handleGenerateInvoice = async (orderId: number) => {
    try {
      toast.info("Generating invoice...");
      const result = await generateInvoiceMutation.mutateAsync({ orderId });
      
      // Download PDF to PC
      const link = document.createElement('a');
      link.href = result.url;
      link.download = `Invoice-${orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("Invoice downloaded successfully");
    } catch (error: any) {
      toast.error(`Failed to generate invoice: ${error.message}`);
    }
  };

  const handleGeneratePackingSlip = async (orderId: number) => {
    try {
      toast.info("Generating packing slip...");
      const result = await generatePackingSlipMutation.mutateAsync({ orderId });
      
      // Download PDF to PC
      const link = document.createElement('a');
      link.href = result.url;
      link.download = `Packing-Slip-${orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("Packing slip downloaded successfully");
    } catch (error: any) {
      toast.error(`Failed to generate packing slip: ${error.message}`);
    }
  };

  const handleEmailInvoice = async (orderId: number, includePackingSlip: boolean) => {
    try {
      toast.info(includePackingSlip ? "Emailing invoice and packing slip..." : "Emailing invoice...");
      await emailInvoiceMutation.mutateAsync({ orderId, includePackingSlip });
      
      toast.success(includePackingSlip ? "Invoice and packing slip emailed successfully" : "Invoice emailed successfully");
    } catch (error: any) {
      toast.error(`Failed to email: ${error.message}`);
    }
  };

  const handleExportCustomers = (marketingOnly: boolean = false) => {
    if (!customers) return;
    
    // Filter customers if marketingOnly is true
    const customersToExport = marketingOnly 
      ? customers.filter(c => c.emailMarketingOptIn)
      : customers;
    
    if (customersToExport.length === 0) {
      toast.error("No customers match the export criteria");
      return;
    }
    
    const csvContent = [
      ["Name", "Email", "Phone", "City", "State", "Country", "Primary Use", "Marketing Opt-In", "Referral Source", "Created At"],
      ...customersToExport.map(c => [
        c.name,
        c.email,
        c.phone || "",
        (c as any).city || "",
        (c as any).state || "",
        (c as any).country || "",
        (c as any).primaryUse || "",
        c.emailMarketingOptIn ? "Yes" : "No",
        c.referralSource || "",
        new Date(c.createdAt).toLocaleDateString()
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const filename = marketingOnly 
      ? `customers-marketing-${new Date().toISOString().split('T')[0]}.csv`
      : `customers-all-${new Date().toISOString().split('T')[0]}.csv`;
    a.download = filename;
    a.click();
    toast.success(`Exported ${customersToExport.length} customer(s)`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-2 sm:py-3">
          <div className="mb-2 sm:mb-3">
          <h1 className="text-base sm:text-lg md:text-[20px] font-semibold mb-1 pb-2 border-b-2">Admin Panel</h1>
          <div className="flex flex-col gap-2 sm:gap-3 mb-2 sm:mb-3">
            {/* 📁 CONTENT MANAGEMENT */}
            <div className="space-y-1 sm:space-y-1.5">
              <h2 className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.5px] mt-1 sm:mt-2 mb-1 sm:mb-1.5">📁 Content Management</h2>
              <div className="flex flex-wrap gap-1 sm:gap-1.5">
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/application-notes">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Application Notes
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/sport-descriptions">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Sports/Apps
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/case-studies">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Case Studies
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/blog">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Blog
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/faq">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    FAQ Manager
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/documentation">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Documentation
                  </Link>
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/products">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    Products
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/frequently-bought-together">
                    <Link2 className="mr-1 h-3.5 w-3.5" />
                    Bought Together
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/package-bundles">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    Bundles
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/rental-products">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    Rental Products
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/rental-bundles">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    Rental Bundles
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/registrable-products">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    Registrable Products
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-amber-500/50 text-amber-600 hover:bg-amber-500/10">
                  <Link href="/admin/rma">
                    <Package className="mr-1 h-3.5 w-3.5" />
                    RMA Management
                  </Link>
                </Button>
              </div>
            </div>

            {/* 🎯 SEO & MARKETING and 📊 ANALYTICS & REPORTS side by side */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-6">
              <div className="space-y-1.5">
                <h2 className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.5px] mb-1 sm:mb-1.5">🎯 SEO & Marketing</h2>
                <div className="flex flex-wrap gap-1.5">
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/seo-manager">
                      <Search className="mr-1 h-3.5 w-3.5" />
                      SEO Manager
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/keywords">
                      <Search className="mr-1 h-3.5 w-3.5" />
                      Keywords
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/social-media">
                      <FileText className="mr-1 h-3.5 w-3.5" />
                      Social Media
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/email-queue">
                      <Mail className="mr-1 h-3.5 w-3.5" />
                      Email Queue
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/marketing">
                      <Mail className="mr-1 h-3.5 w-3.5" />
                      Marketing Emails
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-green-500/50 text-green-600 hover:bg-green-500/10">
                    <Link href="/admin/seo-verification">
                      <Search className="mr-1 h-3.5 w-3.5" />
                      SEO Verification
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-blue-500/50 text-blue-600 hover:bg-blue-500/10">
                    <Link href="/admin/backlinks">
                      <Link2 className="mr-1 h-3.5 w-3.5" />
                      Backlinks
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.5px] mb-1 sm:mb-1.5">📊 Analytics & Reports</h2>
                <div className="flex flex-wrap gap-1.5">
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/video-analytics">
                      <BarChart3 className="mr-1 h-3.5 w-3.5" />
                      Video Analytics
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/analytics">
                      <BarChart3 className="mr-1 h-3.5 w-3.5" />
                      Analytics
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                    <Link href="/admin/reviews">
                      <Star className="mr-1 h-3.5 w-3.5" />
                      Reviews
                    </Link>
                  </Button>
                </div>
              </div>
            </div>

            {/* ⚙️ SYSTEM & SETTINGS */}
            <div className="space-y-1.5">
              <h2 className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.5px] mb-1 sm:mb-1.5">⚙️ System & Settings</h2>
              <div className="flex flex-wrap gap-1.5">
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/user-management">
                    <User className="mr-1 h-3.5 w-3.5" />
                    User Management
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/backups">
                    <Download className="mr-1 h-3.5 w-3.5" />
                    Backups
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/activity-log">
                    <FileText className="mr-1 h-3.5 w-3.5" />
                    Activity Log
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/email-templates">
                    <Mail className="mr-1 h-3.5 w-3.5" />
                    Email Templates
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/company-settings">
                    <Building2 className="mr-1 h-3.5 w-3.5" />
                    Company Settings
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap"
                  onClick={() => setActiveTab("api-settings")}
                >
                  <FileText className="mr-1 h-3.5 w-3.5" />
                  API
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-blue-500/50 text-blue-600 hover:bg-blue-500/10">
                  <Link href="/admin/api-status">
                    🔌 API Status
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-green-500/50 text-green-600 hover:bg-green-500/10">
                  <Link href="/admin/health-dashboard">
                    📊 Health Dashboard
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-purple-500/50 text-purple-600 hover:bg-purple-500/10">
                  <Link href="/admin/storage-settings">
                    💾 Storage
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-orange-500/50 text-orange-600 hover:bg-orange-500/10">
                  <Link href="/admin/policies">
                    📜 Policies
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-red-500/50 text-red-600 hover:bg-red-500/10">
                  <Link href="/admin/holidays">
                    📅 Holidays
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap"
                  onClick={() => {
                    sessionStorage.removeItem('auth_token');
                    window.location.href = '/';
                  }}
                >
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Tabs - Compact Design */}
        <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="orders" className="space-y-3">
          {/* Mobile: Horizontal scrollable tabs */}
          <div className="md:hidden overflow-x-auto">
            <TabsList className="flex flex-nowrap gap-1.5 p-2.5 mb-3 min-w-max bg-muted/50">
              <TabsTrigger value="orders" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Orders</TabsTrigger>
              <TabsTrigger value="products" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Products</TabsTrigger>
              <TabsTrigger value="product-bundles" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Bundles</TabsTrigger>
              <TabsTrigger value="documentation" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Docs</TabsTrigger>
              <TabsTrigger value="sales" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Sales</TabsTrigger>
              <TabsTrigger value="promo-codes" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Promos</TabsTrigger>
              <TabsTrigger value="customers" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Customers</TabsTrigger>
              <TabsTrigger value="registrations" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Registrations</TabsTrigger>
              <TabsTrigger value="registrable-products" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Registrable Products</TabsTrigger>
              <TabsTrigger value="analytics" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Analytics</TabsTrigger>
              <TabsTrigger value="reviews" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Reviews {pendingReviews && pendingReviews.length > 0 && `(${pendingReviews.length})`}</TabsTrigger>
              <TabsTrigger value="api-settings" className="h-7 px-3 py-1 text-xs whitespace-nowrap">API</TabsTrigger>
              <TabsTrigger value="abandoned-carts" className="h-7 px-3 py-1 text-xs whitespace-nowrap">Carts</TabsTrigger>
              <Link href="/admin/review-requests">
                <Button variant="default" className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 text-sm whitespace-nowrap">Review Requests</Button>
              </Link>
            </TabsList>
          </div>
          
          {/* Desktop: Multi-row compact layout */}
          <div className="hidden md:block bg-muted/50 rounded-md p-2.5 mb-4">
            <h2 className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.5px] mb-1 sm:mb-1.5">📋 Operational Tabs</h2>
            <div className="space-y-1.5">
              {/* Row 1: Orders, Rental Orders, Rental Inquiries, Carts, Customers */}
              <div className="flex flex-wrap gap-1.5 items-center">
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("orders")}>
                  <button>Orders</button>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/rental-orders">Rental Orders</Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/rental-inquiries">Rental Inquiries</Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap border-orange-500/50 text-orange-600 hover:bg-orange-500/10">
                  <Link href="/admin/flagged-payments">⚠️ Flagged Payments</Link>
                </Button>
                <Button asChild variant="outline" className="h-auto min-h-6 sm:min-h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] border-blue-500/50 text-blue-600 hover:bg-blue-500/10 text-center leading-tight">
                  <Link href="/admin/webhook-events">📡 Square<br/>Processor Events</Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("abandoned-carts")}>
                  <button>Carts</button>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("customers")}>
                  <button>Customers</button>
                </Button>
              </div>
              
              {/* Row 2: Registrations, Review Requests, Sales, Promos */}
              <div className="flex flex-wrap gap-1.5 items-center">
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("registrations")}>
                  <button>Registrations</button>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap">
                  <Link href="/admin/review-requests">Review Requests</Link>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("sales")}>
                  <button>Sales</button>
                </Button>
                <Button asChild variant="outline" className="h-6 sm:h-7 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs border-[1.5px] whitespace-nowrap" onClick={() => setActiveTab("promo-codes")}>
                  <button>Promos</button>
                </Button>
              </div>
            </div>
          </div>

          <TabsContent value="orders" className="mt-3">
            <Card className="min-h-[600px]">
              <CardHeader className="py-2 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Package className="h-4 w-4" />
                  Order Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <div className="text-center py-8">Loading orders...</div>
                ) : !orders || orders.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No orders yet</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Order #</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Tracking</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orders.map(order => {
                          const getStatusBadge = (status: string) => {
                            const statusColors: Record<string, string> = {
                              pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
                              processing: "bg-blue-100 text-blue-800 border-blue-300",
                              shipped: "bg-green-100 text-green-800 border-green-300",
                              cancelled: "bg-red-100 text-red-800 border-red-300",
                            };
                            return (
                              <Badge className={`${statusColors[status] || "bg-gray-100 text-gray-800"} border`}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </Badge>
                            );
                          };
                          
                          return (
                            <TableRow key={order.id}>
                            <TableCell className="font-mono text-sm">{order.orderNumber}</TableCell>
                            <TableCell>{order.shippingName}</TableCell>
                            <TableCell>${parseFloat(order.total).toFixed(2)}</TableCell>
                            <TableCell>{getStatusBadge(order.status)}</TableCell>
                            <TableCell>
                              {order.trackingNumber ? (
                                <div className="flex flex-col gap-1">
                                  <span className="font-mono text-sm">{order.trackingNumber}</span>
                                  {order.trackingCarrier && (
                                    <span className="text-xs text-muted-foreground">{order.trackingCarrier}</span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex gap-2">
                                  <select
                                    value={trackingCarriers[order.id] || ""}
                                    onChange={(e) => setTrackingCarriers(prev => ({ ...prev, [order.id]: e.target.value }))}
                                    className="border rounded px-2 py-1 text-sm max-w-[100px]"
                                  >
                                    <option value="">Carrier</option>
                                    <option value="UPS">UPS</option>
                                    <option value="USPS">USPS</option>
                                    <option value="FedEx">FedEx</option>
                                    <option value="DHL">DHL</option>
                                  </select>
                                  <Input
                                    placeholder="Tracking #"
                                    value={trackingNumbers[order.id] || ""}
                                    onChange={(e) => setTrackingNumbers(prev => ({ ...prev, [order.id]: e.target.value }))}
                                    className="max-w-[150px]"
                                  />
                                  <Button size="sm" onClick={() => handleUpdateTracking(order.id)}>
                                    Add
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-2">
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => setSelectedOrderId(order.id)}
                                >
                                  View Details
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleGenerateInvoice(order.id)}
                                  title="Generate & Download Invoice"
                                >
                                  <FileDown className="h-4 w-4 mr-1" />
                                  Invoice
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleGeneratePackingSlip(order.id)}
                                  title="Generate & Download Packing Slip"
                                >
                                  <FileDown className="h-4 w-4 mr-1" />
                                  Packing Slip
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEmailInvoice(order.id, false)}
                                  title="Email Invoice to Customer"
                                >
                                  <Mail className="h-4 w-4 mr-1" />
                                  Email Invoice
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEmailInvoice(order.id, true)}
                                  title="Email Invoice & Packing Slip"
                                >
                                  <Mail className="h-4 w-4 mr-1" />
                                  Email Both
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    if (confirm(`Delete order ${order.orderNumber}? This action cannot be undone.`)) {
                                      deleteOrderMutation.mutate({ orderId: order.id });
                                    }
                                  }}
                                >
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-3">
            <div className="grid gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle>Referral Source Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  {customersLoading ? (
                    <div className="text-center py-8">Loading analytics...</div>
                  ) : !customers || customers.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">No customer data yet</div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {(() => {
                          const referralCounts = customers.reduce((acc: Record<string, number>, c) => {
                            const source = c.referralSource || "Unknown";
                            acc[source] = (acc[source] || 0) + 1;
                            return acc;
                          }, {});
                          const total = customers.length;
                          return Object.entries(referralCounts)
                            .sort(([,a], [,b]) => b - a)
                            .map(([source, count]) => (
                              <Card key={source}>
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-sm font-medium text-muted-foreground">{source}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="text-2xl font-bold">{count}</div>
                                  <p className="text-xs text-muted-foreground">
                                    {((count / total) * 100).toFixed(1)}% of customers
                                  </p>
                                </CardContent>
                              </Card>
                            ));
                        })()}
                      </div>
                      <div className="mt-6">
                        <h3 className="text-lg font-semibold mb-4">Recent Customer Referrals</h3>
                        <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Customer</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead>Referral Source</TableHead>
                              <TableHead>Date</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {customers.slice(0, 10).map(customer => (
                              <TableRow key={customer.id}>
                                <TableCell>{customer.name}</TableCell>
                                <TableCell>{customer.email}</TableCell>
                                <TableCell>{customer.referralSource || "Not specified"}</TableCell>
                                <TableCell>{new Date(customer.createdAt).toLocaleDateString()}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="reviews" className="mt-3">
            {/* Import and render the new management component */}
            <div className="space-y-6">
              <AdminReviewsManagement />
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Pending Reviews
                  </CardTitle>
                </CardHeader>
                <CardContent>
                {!pendingReviews || pendingReviews.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No pending reviews</div>
                ) : (
                  <div className="space-y-4">
                    {pendingReviews.map(review => (
                      <Card key={review.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <StarRating rating={review.rating} size={20} />
                                <span className="font-semibold text-lg">{review.title}</span>
                              </div>
                              <div className="text-sm text-muted-foreground mb-2">
                                by {review.reviewerName} ({review.reviewerEmail}) • Product #{review.productId}
                              </div>
                              <p className="mt-3">{review.comment}</p>
                              
                              {/* Display Location Controls */}
                              <div className="mt-4 p-3 bg-muted rounded-lg">
                                <Label className="text-sm font-semibold mb-3 block">Show this review on:</Label>
                                
                                {/* Featured checkbox */}
                                <div className="flex items-center space-x-2 mb-3">
                                  <Checkbox
                                    id={`featured-${review.id}`}
                                    checked={review.displayLocations?.includes('home')}
                                    onCheckedChange={async (checked) => {
                                      const currentLocations = review.displayLocations || [];
                                      const newLocations = checked
                                        ? [...currentLocations, 'home']
                                        : currentLocations.filter((l: string) => l !== 'home');
                                      try {
                                        await (trpc.reviews.updateSettings as any).mutateAsync({
                                          reviewId: review.id,
                                          displayLocations: newLocations,
                                        });
                                        toast.success('Display location updated');
                                        refetchReviews();
                                      } catch (error) {
                                        toast.error('Failed to update display location');
                                      }
                                    }}
                                  />
                                  <label htmlFor={`featured-${review.id}`} className="text-sm cursor-pointer font-medium">⭐ Featured on Home Page</label>
                                </div>
                                
                                {/* Verified Purchase checkbox */}
                                <div className="flex items-center space-x-2 mb-3">
                                  <Checkbox
                                    id={`verified-${review.id}`}
                                    checked={review.verifiedPurchase || false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        await (trpc.reviews.updateSettings as any).mutateAsync({
                                          reviewId: review.id,
                                          verifiedPurchase: checked,
                                        });
                                        toast.success(checked ? 'Marked as verified purchase' : 'Removed verified purchase status');
                                        refetchReviews();
                                      } catch (error) {
                                        toast.error('Failed to update verified purchase status');
                                      }
                                    }}
                                  />
                                  <label htmlFor={`verified-${review.id}`} className="text-sm cursor-pointer font-medium">✓ Verified Purchase</label>
                                </div>
                                
                                {/* Product selection note */}
                                <div className="text-xs text-muted-foreground mb-2">
                                  Select which product pages should display this review:
                                </div>
                                <div className="text-xs text-muted-foreground italic">
                                  To add products, update displayLocations in database with product IDs (e.g., ["home", "SR5000", "DL431R", "SRDL4-5000-KIT"])
                                </div>
                                
                                {/* Show current product associations */}
                                {review.displayLocations && review.displayLocations.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {review.displayLocations
                                      .filter((loc: string) => loc !== 'home')
                                      .map((productId: string) => (
                                        <span key={productId} className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs">
                                          {productId}
                                        </span>
                                      ))}
                                  </div>
                                )}
                              </div>

                              {/* Video Caption */}
                              {review.videoCaption && (
                                <div className="mt-3 p-3 bg-blue-50 border-l-4 border-blue-500 rounded">
                                  <p className="text-sm font-semibold text-blue-900">Video Caption:</p>
                                  <p className="text-sm text-blue-800 mt-1">{review.videoCaption}</p>
                                </div>
                              )}
                              
                              {review.media && review.media.length > 0 && (
                                <div className="grid grid-cols-4 gap-2 mt-4">
                                  {review.media.map((media: any, index: number) => {
                                    // Handle both string URLs (old format) and object format (new with YouTube)
                                    const mediaUrl = typeof media === 'string' ? media : media.url;
                                    const youtubeId = typeof media === 'object' ? media.youtubeId : null;
                                    const isVideo = typeof media === 'string'
                                      ? (media.includes('.mp4') || media.includes('.mov') || media.includes('.webm'))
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
                                          src={mediaUrl}
                                          controls
                                          className="w-full h-24 object-cover rounded"
                                        />
                                      );
                                    }
                                    
                                    return (
                                      <img
                                        key={index}
                                        src={mediaUrl}
                                        alt={`Review media ${index + 1}`}
                                        className="w-full h-24 object-cover rounded"
                                      />
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* YouTube Privacy Setting */}
                          <div className="mt-4 p-3 bg-gray-50 rounded border">
                            <Label className="text-sm font-semibold mb-2 block">YouTube Privacy (when approved)</Label>
                            <Select
                              value={youtubePrivacy[review.id] || 'private'}
                              onValueChange={(value) => setYoutubePrivacy({ ...youtubePrivacy, [review.id]: value })}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="private">Private (only you can see)</SelectItem>
                                <SelectItem value="unlisted">Unlisted (anyone with link)</SelectItem>
                                <SelectItem value="public">Public (searchable on YouTube)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="flex gap-2 mt-4">
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  await approveReviewMutation.mutateAsync({ 
                                    reviewId: review.id,
                                    youtubePrivacy: youtubePrivacy[review.id] || 'private'
                                  });
                                  toast.success("Review approved");
                                  refetchReviews();
                                } catch (error) {
                                  toast.error("Failed to approve review");
                                }
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'video/mp4,video/quicktime,video/webm';
                                input.onchange = async (e: any) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  
                                  // Check file size (max 50MB)
                                  if (file.size > 50 * 1024 * 1024) {
                                    toast.error('Video file must be less than 50MB');
                                    return;
                                  }
                                  
                                  // Prompt for video caption
                                  const caption = prompt('Enter a caption for this video (optional):');
                                  
                                  toast.info('Uploading video...');
                                  
                                  try {
                                    // Read file as base64
                                    const reader = new FileReader();
                                    reader.onload = async (event) => {
                                      const base64Data = event.target?.result as string;
                                      
                                      // Upload video to S3
                                      const uploadResult = await (trpc.reviews.uploadMedia as any).mutateAsync({
                                        fileName: file.name,
                                        fileData: base64Data,
                                        contentType: file.type,
                                      });
                                      
                                      // Add video URL to review
                                      await (trpc.reviews.addMediaToReview as any).mutateAsync({
                                        reviewId: review.id,
                                        mediaUrl: uploadResult.url,
                                      });
                                      
                                      // Update video caption if provided
                                      if (caption) {
                                        await (trpc.reviews.updateSettings as any).mutateAsync({
                                          reviewId: review.id,
                                          videoCaption: caption,
                                        });
                                      }
                                      
                                      toast.success('Video uploaded successfully');
                                      refetchReviews();
                                    };
                                    reader.readAsDataURL(file);
                                  } catch (error) {
                                    toast.error('Failed to upload video');
                                  }
                                };
                                input.click();
                              }}
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              Add Video
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (confirm("Are you sure you want to delete this review?")) {
                                  try {
                                    await deleteReviewMutation.mutateAsync({ reviewId: review.id });
                                    toast.success("Review deleted");
                                    refetchReviews();
                                  } catch (error) {
                                    toast.error("Failed to delete review");
                                  }
                                }
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="products" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <span>Product Management</span>
                  <Button size="sm" onClick={handleAddProduct}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!products || products.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No products yet</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Stock</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.map(product => (
                          <TableRow key={product.id}>
                            <TableCell className="font-mono text-sm">{product.id}</TableCell>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell className="capitalize">{product.category}</TableCell>
                            <TableCell>${parseFloat(product.price).toFixed(2)}</TableCell>
                            <TableCell>
                              {product.stockStatus === 'in_stock' && (
                                <span className="text-green-600 font-medium">In Stock</span>
                              )}
                              {product.stockStatus === 'low_stock' && (
                                <span className="text-yellow-600 font-medium">Low Stock</span>
                              )}
                              {product.stockStatus === 'out_of_stock' && (
                                <span className="text-red-600 font-medium">Out of Stock</span>
                              )}
                              {product.stockStatus === 'pre_order' && (
                                <span className="text-blue-600 font-medium">Pre-Order</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => handleEditProduct(product)}>
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => handleDuplicateProduct(product)}>
                                  <Copy className="h-4 w-4 mr-1" />
                                  Duplicate
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => handleDeleteProduct(product.id)}>
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sales" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Sales & Promotions
                  </div>
                  <Button onClick={() => {
                    setSaleForm({
                      productId: 0,
                      salePrice: '',
                      discountPercent: '',
                      startDate: '',
                      endDate: '',
                      active: true,
                      bulkSale: false,
                      selectedProductIds: [],
                    });
                    setEditingSale(null);
                    setSaleDialogOpen(true);
                  }}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Sale
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Create and manage scheduled sales with fixed prices or percentage discounts. Active sales appear in the promotional banner.
                </p>
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales && sales.length > 0 ? (
                      sales.map((sale: any) => {
                        const product = products?.find((p: any) => p.id === sale.productId);
                        const now = new Date();
                        const isActive = sale.active && 
                          new Date(sale.startDate) <= now && 
                          new Date(sale.endDate) >= now;
                        
                        return (
                          <TableRow key={sale.id}>
                            <TableCell className="font-medium">
                              {product?.name || `Product #${sale.productId}`}
                            </TableCell>
                            <TableCell>
                              {sale.discountPercent ? 
                                `${sale.discountPercent}% off` : 
                                `$${Number(sale.salePrice).toFixed(2)}`
                              }
                            </TableCell>
                            <TableCell>{new Date(sale.startDate).toLocaleDateString()}</TableCell>
                            <TableCell>{new Date(sale.endDate).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs ${
                                isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                              }`}>
                                {isActive ? 'Active' : 'Inactive'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingSale(sale);
                                    setSaleForm({
                                      productId: sale.productId,
                                      salePrice: sale.salePrice || '',
                                      discountPercent: sale.discountPercent || '',
                                      startDate: new Date(sale.startDate).toISOString().slice(0, 16),
                                      endDate: new Date(sale.endDate).toISOString().slice(0, 16),
                                      active: sale.active,
                                      bulkSale: false,
                                      selectedProductIds: [],
                                    });
                                    setSaleDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    // Duplicate sale - copy all fields but clear dates for user to set new ones
                                    setEditingSale(null);
                                    setSaleForm({
                                      productId: sale.productId,
                                      salePrice: sale.salePrice || '',
                                      discountPercent: sale.discountPercent || '',
                                      startDate: '',
                                      endDate: '',
                                      active: true,
                                      bulkSale: false,
                                      selectedProductIds: [],
                                    });
                                    setSaleDialogOpen(true);
                                    toast.success('Sale copied - set new dates to activate');
                                  }}
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    if (confirm('Delete this sale?')) {
                                      try {
                                        await deleteSaleMutation.mutateAsync({ id: sale.id });
                                        toast.success('Sale deleted');
                                        refetchSales();
                                      } catch (error: any) {
                                        toast.error(`Error: ${error.message}`);
                                      }
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          No sales created yet. Click "Create Sale" to add your first promotion.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="customers" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Customer Management
                  </span>
                  <div className="flex gap-2">
                    {selectedCustomers.length > 0 && (
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={handleBulkDelete}
                        disabled={false}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Selected ({selectedCustomers.length})
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => handleExportCustomers(false)}>
                      <Download className="h-4 w-4 mr-2" />
                      Export All
                    </Button>
                    <Button size="sm" onClick={() => handleExportCustomers(true)}>
                      <Download className="h-4 w-4 mr-2" />
                      Export Marketing Opt-In
                    </Button>
                    <Link href="/admin/customer-import">
                      <Button size="sm" variant="default">
                        <Upload className="h-4 w-4 mr-2" />
                        Import Customers
                      </Button>
                    </Link>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!customers || customers.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No customers yet</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <input
                              type="checkbox"
                              checked={selectedCustomers.length === customers?.length && customers.length > 0}
                              onChange={toggleSelectAll}
                              className="cursor-pointer"
                            />
                          </TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Marketing</TableHead>
                          <TableHead>Referral</TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {customers.map(customer => (
                          <TableRow key={customer.id}>
                            <TableCell>
                              <input
                                type="checkbox"
                                checked={selectedCustomers.includes(customer.id)}
                                onChange={() => toggleSelectCustomer(customer.id)}
                                className="cursor-pointer"
                              />
                            </TableCell>
                            <TableCell>{customer.name}</TableCell>
                            <TableCell>{customer.email}</TableCell>
                            <TableCell>{customer.phone || "-"}</TableCell>
                            <TableCell>{customer.emailMarketingOptIn ? "✓" : "✗"}</TableCell>
                            <TableCell className="text-sm">{customer.referralSource || "-"}</TableCell>
                            <TableCell>{new Date(customer.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditCustomer(customer)}
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    if (confirm(`Delete customer ${customer.name}? This action cannot be undone.`)) {
                                      deleteCustomerMutation.mutate({ customerId: customer.id });
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="registrations" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Product Registrations Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!registrations || (registrations as any[]).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No product registrations yet</div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Search by name, email, phone, or order number..."
                        value={registrationSearch}
                        onChange={(e) => setRegistrationSearch(e.target.value)}
                        className="max-w-md"
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Order #</TableHead>
                            <TableHead>Product</TableHead>
                            <TableHead>Serial #</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(filteredRegistrations as any[]).map((reg: any) => (
                            <TableRow key={reg.id}>
                              <TableCell>{new Date(reg.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell>{reg.customerName}</TableCell>
                              <TableCell>{reg.customerEmail}</TableCell>
                              <TableCell>{reg.customerPhone || "-"}</TableCell>
                              <TableCell className="font-mono text-sm">{reg.orderNumber || "-"}</TableCell>
                              <TableCell>{reg.modelNumber}</TableCell>
                              <TableCell className="font-mono text-sm">{reg.serialNumber || "-"}</TableCell>
                              <TableCell>
                                <span className={`px-2 py-1 rounded text-xs ${
                                  reg.status === 'complete' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {reg.status}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  {reg.proofOfPurchaseUrl && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => window.open(reg.proofOfPurchaseUrl, '_blank')}
                                    >
                                      View Proof
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => {
                                      if (confirm(`Delete registration ${reg.registrationNumber}? This action cannot be undone.`)) {
                                        deleteRegistrationMutation.mutate({ registrationId: reg.id });
                                      }
                                    }}
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="registrable-products" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Registrable Products Management
                  </CardTitle>
                  <Button onClick={() => {
                    setEditingRegistrableProduct(null);
                    setRegistrableProductForm({ modelNumber: '', category: '', warrantyYears: 1, warrantyMonths: 0 });
                    setRegistrableProductDialogOpen(true);
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {!registrableProducts || registrableProducts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No registrable products yet</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Model Number</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Warranty Period</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {registrableProducts.map((product: any) => (
                          <TableRow key={product.id}>
                            <TableCell className="font-medium">{product.modelNumber}</TableCell>
                            <TableCell>{product.category}</TableCell>
                            <TableCell>
                              {product.warrantyYears} {product.warrantyYears === 1 ? 'year' : 'years'}
                              {product.warrantyMonths > 0 && `, ${product.warrantyMonths} ${product.warrantyMonths === 1 ? 'month' : 'months'}`}
                            </TableCell>
                            <TableCell>{new Date(product.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingRegistrableProduct(product);
                                    setRegistrableProductForm({
                                      modelNumber: product.modelNumber,
                                      category: product.category,
                                      warrantyYears: product.warrantyYears,
                                      warrantyMonths: product.warrantyMonths,
                                    });
                                    setRegistrableProductDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    if (confirm(`Delete ${product.modelNumber}? This action cannot be undone.`)) {
                                      deleteRegistrableProductMutation.mutate(
                                        { id: product.id },
                                        {
                                          onSuccess: () => {
                                            toast.success('Product deleted successfully');
                                            refetchRegistrableProducts();
                                          },
                                          onError: (error) => {
                                            toast.error(`Error: ${error.message}`);
                                          },
                                        }
                                      );
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="abandoned-carts" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Abandoned Cart Recovery
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  View and manage abandoned shopping carts. Send follow-up emails to recover lost sales.
                </p>
                <Button asChild>
                  <Link href="/admin/abandoned-carts">
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Manage Abandoned Carts
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sales-analytics" className="mt-3">
            <AdminSalesAnalytics />
          </TabsContent>

          <TabsContent value="promo-codes" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Promo Codes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Create and manage discount codes for your store. Set percentage or fixed discounts with optional usage limits and expiration dates.
                </p>
                <Button asChild>
                  <Link href="/admin/promo-codes">
                    <Plus className="h-4 w-4 mr-2" />
                    Manage Promo Codes
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="product-bundles" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Frequently Bought Together - Product Bundles
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm text-muted-foreground">
                    Configure which products appear together as \"Frequently Bought Together\" bundles. You can add 1-3 complementary products for each main product.
                  </p>
                  <div className="flex gap-2">
                    <Button asChild variant="outline">
                      <Link href="/admin/bundles">
                        <Package className="h-4 w-4 mr-2" />
                        Manage Bundle Discounts
                      </Link>
                    </Button>
                    <Button asChild>
                      <Link href="/admin/package-bundles">
                        <Package className="h-4 w-4 mr-2" />
                        Package Bundles
                      </Link>
                    </Button>
                  </div>
                </div>
                
                {/* Create New Bundle Form */}
                <div className="mb-8 p-4 border rounded-lg">
                  <h3 className="font-semibold mb-4">Create New Bundle</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Main Product</label>
                      <select 
                        className="w-full p-2 border rounded"
                        value={selectedMainProduct || ""}
                        onChange={(e) => setSelectedMainProduct(Number(e.target.value))}
                      >
                        <option value="">Select main product...</option>
                        {products?.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Bundle Product (select 1-3)</label>
                      <select 
                        className="w-full p-2 border rounded"
                        onChange={(e) => {
                          const productId = Number(e.target.value);
                          if (productId && !selectedBundleProducts.includes(productId) && selectedBundleProducts.length < 3) {
                            setSelectedBundleProducts([...selectedBundleProducts, productId]);
                          }
                        }}
                      >
                        <option value="">Add product to bundle...</option>
                        {products?.filter(p => p.id !== selectedMainProduct && !selectedBundleProducts.includes(p.id)).map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedBundleProducts.map(id => {
                          const product = products?.find(p => p.id === id);
                          return (
                            <div key={id} className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                              {product?.name}
                              <button onClick={() => setSelectedBundleProducts(selectedBundleProducts.filter(pid => pid !== id))} className="ml-1 text-blue-600 hover:text-blue-800">×</button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <Button 
                    onClick={async () => {
                      if (!selectedMainProduct || selectedBundleProducts.length === 0) {
                        toast.error("Please select a main product and at least one bundle product");
                        return;
                      }
                      try {
                        for (let i = 0; i < selectedBundleProducts.length; i++) {
                          await createBundleMutation.mutateAsync({
                            mainProductId: selectedMainProduct,
                            bundleProductId: selectedBundleProducts[i],
                            displayOrder: i + 1,
                          });
                        }
                        toast.success("Bundle created successfully");
                        setSelectedMainProduct(null);
                        setSelectedBundleProducts([]);
                        refetchBundles();
                      } catch (error) {
                        toast.error("Failed to create bundle");
                      }
                    }}
                    disabled={!selectedMainProduct || selectedBundleProducts.length === 0}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Bundle
                  </Button>
                </div>

                {/* Existing Bundles Table */}
                <div>
                  <h3 className="font-semibold mb-4">Existing Bundles</h3>
                  {bundles && bundles.length > 0 ? (
                    <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Main Product</TableHead>
                          <TableHead>Bundle Product</TableHead>
                          <TableHead>Display Order</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bundles.map((bundle) => (
                          <TableRow key={bundle.id}>
                            <TableCell>{bundle.mainProduct?.name || "Unknown"}</TableCell>
                            <TableCell>{bundle.bundleProduct?.name || "Unknown"}</TableCell>
                            <TableCell>{bundle.displayOrder}</TableCell>
                            <TableCell>
                              <span className={bundle.active ? "text-green-600" : "text-gray-400"}>
                                {bundle.active ? "Active" : "Inactive"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setEditingBundle(bundle);
                                    setBundleDiscountPercent(String(bundle.discountPercent || 0));
                                    setBundleDialogOpen(true);
                                  }}>
                                  <Edit className="h-4 w-4 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={async () => {
                                    if (!confirm("Are you sure you want to delete this bundle?")) return;
                                    try {
                                      await deleteBundleMutation.mutateAsync({ id: bundle.id });
                                      toast.success("Bundle deleted");
                                      refetchBundles();
                                    } catch (error) {
                                      toast.error("Failed to delete bundle");
                                    }
                                  }}
                                >
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No bundles configured yet. Create your first bundle above.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documentation" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Documentation Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <p className="text-muted-foreground">
                    Upload and manage product documentation, user manuals, and application notes.
                  </p>

                  {/* Upload New Document Form */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <h3 className="font-semibold">Upload New Document</h3>
                    <div className="grid gap-4">
                      <div>
                        <label className="text-sm font-medium">Document Title</label>
                        <input
                          type="text"
                          placeholder="e.g., SR4000 User Manual"
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          value={docTitle}
                          onChange={(e) => setDocTitle(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Product Name/Model (Optional)</label>
                        <input
                          type="text"
                          placeholder="e.g., SR4000, SR3600, or leave blank for general docs"
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          value={docProductModel}
                          onChange={(e) => setDocProductModel(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Specify the product this document relates to (for instruction manuals)
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Category</label>
                        <select
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          value={docCategory === 'custom' ? 'custom' : docCategory}
                          onChange={(e) => {
                            if (e.target.value === 'custom') {
                              setDocCategory('custom');
                            } else {
                              setDocCategory(e.target.value);
                            }
                          }}
                        >
                          <option value="">Select category...</option>
                          <option value="Product Manuals">Product Manuals</option>
                          <option value="Application Notes">Application Notes</option>
                          <option value="custom">+ Add New Category</option>
                        </select>
                        {docCategory === 'custom' && (
                          <input
                            type="text"
                            placeholder="Enter custom category name"
                            className="w-full mt-2 px-3 py-2 border rounded-md"
                            onChange={(e) => setDocCategory(e.target.value)}
                          />
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium">PDF File</label>
                        <input
                          type="file"
                          accept=".pdf"
                          className="w-full mt-1"
                          onChange={handleDocFileChange}
                        />
                      </div>
                      <Button onClick={handleUploadDocument} disabled={uploadingDoc}>
                        {uploadingDoc ? "Uploading..." : "Upload Document"}
                      </Button>
                    </div>
                  </div>

                  {/* Existing Documents List */}
                  <div>
                    <h3 className="font-semibold mb-3">Existing Documents</h3>
                    {documentsLoading ? (
                      <p className="text-sm text-muted-foreground">Loading...</p>
                    ) : localDocuments && localDocuments.length > 0 ? (
                      <div className="border rounded-lg divide-y">
                        {localDocuments.map((doc: any, index: number) => (
                          <div 
                            key={doc.id} 
                            className={`p-3 flex items-center justify-between transition-all cursor-move hover:bg-muted/50 ${
                              draggedDocIndex === index ? 'opacity-50 scale-95' : ''
                            }`}
                            draggable
                            onDragStart={() => handleDocDragStart(index)}
                            onDragEnd={handleDocDragEnd}
                            onDragOver={(e) => handleDocDragOver(e, index)}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <GripVertical className="h-5 w-5 text-muted-foreground" />
                              <div className="flex flex-col gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={() => handleMoveDocumentUp(doc.id, doc.displayOrder)}
                                  disabled={index === 0}
                                >
                                  ↑
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={() => handleMoveDocumentDown(doc.id, doc.displayOrder)}
                                  disabled={index === localDocuments.length - 1}
                                >
                                  ↓
                                </Button>
                              </div>
                              <div>
                                <div className="font-medium">{doc.title}</div>
                                <div className="text-sm text-muted-foreground">
                                  {doc.productModel && <span className="font-semibold text-blue-600">{doc.productModel} • </span>}
                                  {doc.category} • Order: {doc.displayOrder}
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteDocument(doc.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="api-settings" className="mt-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    API Settings & Credentials
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCredentials(!showCredentials)}
                    className="gap-2"
                  >
                    {showCredentials ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showCredentials ? 'Hide Secrets' : 'Show Secrets'}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">VPS/Server Access (HostGator)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">VPS IP Address</p>
                        <p className="font-mono text-sm">198.57.247.245</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">SSH Port</p>
                        <p className="font-mono text-sm">22</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Username</p>
                        <p className="font-mono text-sm">root</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Password</p>
                        <p className="font-mono text-sm">{showCredentials ? 'HostGator2024!Root' : '••••••••••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Application Path</p>
                        <p className="font-mono text-sm">/var/www/sportsradarltd</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">PM2 App Name</p>
                        <p className="font-mono text-sm">sportsradarltd</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">Nginx Config</p>
                        <p className="font-mono text-sm">/etc/nginx/sites-available/sportsradarltd</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">SSH Connection Command</p>
                        <p className="font-mono text-xs">ssh root@198.57.247.245</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">FTP Backup Server</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Host</p>
                        <p className="font-mono text-sm">ftp.sportsradarltd.com</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Port</p>
                        <p className="font-mono text-sm">21</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Username</p>
                        <p className="font-mono text-sm">trina@sportsradarltd.com</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Password</p>
                        <p className="font-mono text-sm">{showCredentials ? '$2a8Q#d*!msr' : '••••••••••••'}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">Backup Directory</p>
                        <p className="font-mono text-sm">/backups/database</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Database Credentials</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Host</p>
                        <p className="font-mono text-sm">gateway01.us-east-1.prod.aws.tidbcloud.com</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Port</p>
                        <p className="font-mono text-sm">4000</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Database Name</p>
                        <p className="font-mono text-sm">sportsradarltd</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Username</p>
                        <p className="font-mono text-sm">sportsradar_admin</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">Password</p>
                        <p className="font-mono text-sm">{showCredentials ? 'SportsRadar2024!Secure' : '••••••••••••••••'}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">SSL</p>
                        <p className="font-mono text-sm">Required (TiDB Cloud)</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">Connection String</p>
                        <p className="font-mono text-xs break-all">
                          {showCredentials 
                            ? 'mysql://sportsradar_admin:SportsRadar2024!Secure@gateway01.us-east-1.prod.aws.tidbcloud.com:4000/sportsradarltd?ssl={"rejectUnauthorized":true}'
                            : 'mysql://sportsradar_admin:••••••••@gateway01.us-east-1.prod.aws.tidbcloud.com:4000/sportsradarltd?ssl=...'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Email Configuration (SMTP)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">SMTP Host</p>
                        <p className="font-mono text-sm">mail.sportsradarltd.com</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">SMTP Port</p>
                        <p className="font-mono text-sm">465 (SSL)</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Email Address</p>
                        <p className="font-mono text-sm">{COMPANY_INFO.emails.noreply}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Password</p>
                        <p className="font-mono text-sm">SportsRadar1991!</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Veeqo (Order Fulfillment)</h3>
                    <div className="grid grid-cols-1 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">API Key</p>
                        <p className="font-mono text-sm break-all">Configured in environment variables</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">UPS Shipping API</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Client ID</p>
                        <p className="font-mono text-sm break-all">Configured in environment variables</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Client Secret</p>
                        <p className="font-mono text-sm">{showCredentials ? 'Configured in environment variables' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Account Number</p>
                        <p className="font-mono text-sm">3231E3</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">USPS Shipping API</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Consumer Key</p>
                        <p className="font-mono text-sm break-all">Configured in environment variables</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Consumer Secret</p>
                        <p className="font-mono text-sm">{showCredentials ? 'Configured in environment variables' : '••••••••'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">FedEx Shipping API</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">API Key</p>
                        <p className="font-mono text-sm break-all">{showCredentials ? 'l7f26d05e76f3c424da19c46896c6e0b13' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Secret Key</p>
                        <p className="font-mono text-sm">{showCredentials ? 'Configured in environment variables' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Account Number (Global)</p>
                        <p className="font-mono text-sm">{showCredentials ? '740561073' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Account Number (Canada)</p>
                        <p className="font-mono text-sm">{showCredentials ? '130125136' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">API URL</p>
                        <p className="font-mono text-sm break-all">https://apis-sandbox.fedex.com</p>
                        <p className="text-xs text-muted-foreground mt-1">Currently using Test/Sandbox environment</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Square Payment Processing</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Application ID</p>
                        <p className="font-mono text-sm break-all">sq0idp-M3xqABzeoInDVR4uMJ91Zw</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Access Token</p>
                        <p className="font-mono text-sm">{showCredentials ? 'Configured in environment variables' : '••••••••'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Environment</p>
                        <p className="font-mono text-sm">Production</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Cloudflare Turnstile (CAPTCHA)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Site Key</p>
                        <p className="font-mono text-sm break-all">0x4AAAAAAADzhj_qDsMSiqfU</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Secret Key</p>
                        <p className="font-mono text-sm">{showCredentials ? '0x4AAAAAAADzhj_qDsMSiqfU_secret' : '••••••••'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Google Analytics</h3>
                    <div className="grid grid-cols-1 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Google Account</p>
                        <p className="font-mono text-sm">sportsradar1991@gmail.com</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Measurement ID</p>
                        <p className="font-mono text-sm">G-LCQDNRXBQF</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">YouTube Data API v3</h3>
                    <div className="grid grid-cols-1 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">API Key</p>
                        <p className="font-mono text-sm break-all">Configured in environment variables</p>
                        <p className="text-xs text-muted-foreground mt-1">Used for uploading customer review videos to YouTube</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">OAuth 2.0 Client</p>
                        <p className="font-mono text-sm">Configured via service account</p>
                        <p className="text-xs text-muted-foreground mt-1">Enables automated video uploads when reviews are approved</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Channel</p>
                        <p className="font-mono text-sm">Sports Radar Ltd Reviews</p>
                        <p className="text-xs text-muted-foreground mt-1">Videos are uploaded to this channel with privacy settings</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Video Upload Limits</h3>
                    <div className="grid grid-cols-1 gap-4 p-4 bg-muted rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Maximum File Size</p>
                        <Select
                          value={videoUploadLimit}
                          onValueChange={(value) => handleVideoLimitChange(value)}
                        >
                          <SelectTrigger className="w-full md:w-64">
                            <SelectValue placeholder="Select limit" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="50">50 MB</SelectItem>
                            <SelectItem value="100">100 MB</SelectItem>
                            <SelectItem value="250">250 MB</SelectItem>
                            <SelectItem value="500">500 MB</SelectItem>
                            <SelectItem value="1024">1 GB</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-sm text-muted-foreground mt-2">
                          Maximum file size for direct video uploads. This applies to video files uploaded through the product editor.
                        </p>
                      </div>
                      
                      {/* Warning for videos exceeding new limit */}
                      {videosExceedingLimit && videosExceedingLimit.length > 0 && (
                        <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-950 rounded-lg border border-orange-200 dark:border-orange-800">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-orange-900 dark:text-orange-100">
                                Warning: {videosExceedingLimit.length} video(s) exceed the current limit
                              </p>
                              <p className="text-sm text-orange-800 dark:text-orange-200 mt-1">
                                These videos were uploaded when the limit was higher. They will remain accessible, but new uploads cannot exceed {videoUploadLimit === '1024' ? '1 GB' : videoUploadLimit + ' MB'}.
                              </p>
                              <Button
                                variant="link"
                                className="h-auto p-0 text-orange-700 dark:text-orange-300 mt-2"
                                onClick={() => setShowVideoComplianceDialog(true)}
                              >
                                View affected videos →
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      <strong>Note:</strong> Sensitive credentials (passwords, secrets, tokens) are stored securely in environment variables and not displayed here. To update credentials, use the Management UI → Settings → Secrets panel.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />

      {/* Product Add/Edit Dialog */}
      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 overflow-y-auto flex-1">
            <div className="grid gap-2">
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                placeholder="SR4000 RADAR GUN"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-upc">UPC Code</Label>
              <p className="text-sm text-muted-foreground">Universal Product Code for Amazon/retail integration</p>
              <Input
                id="product-upc"
                value={productForm.upc}
                onChange={(e) => setProductForm({ ...productForm, upc: e.target.value })}
                placeholder="123456789012"
                maxLength={20}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-hs-code">HS Code (Harmonized System)</Label>
              <p className="text-sm text-muted-foreground">International customs code for shipping (e.g., 9027.80.45)</p>
              <Input
                id="product-hs-code"
                value={productForm.hsCode}
                onChange={(e) => setProductForm({ ...productForm, hsCode: e.target.value })}
                placeholder="9027.80.45"
                maxLength={20}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-short-description">Short Description</Label>
              <p className="text-sm text-muted-foreground">Shown under the price on product page</p>
              <Textarea
                id="product-short-description"
                value={productForm.shortDescription}
                onChange={(e) => setProductForm({ ...productForm, shortDescription: e.target.value })}
                placeholder="Professional radar gun for coaches, players, and enthusiasts. Measures speeds from 10-256 MPH..."
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="product-full-description">Full Description</Label>
              <p className="text-sm text-muted-foreground">Shown in the Description section below Add to Cart</p>
              <Textarea
                id="product-full-description"
                value={productForm.fullDescription}
                onChange={(e) => setProductForm({ ...productForm, fullDescription: e.target.value })}
                placeholder="The SR4000 Radar Gun is a precision training instrument for coaches, players and enthusiasts..."
                rows={5}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="product-price">Price *</Label>
                <Input
                  id="product-price"
                  type="number"
                  step="0.01"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  placeholder="319.99"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-category">Category *</Label>
                <Select value={productForm.category} onValueChange={(value) => setProductForm({ ...productForm, category: value })}>
                  <SelectTrigger id="product-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Radar-Guns">Radar Guns</SelectItem>
                    <SelectItem value="Displays">Displays</SelectItem>
                    <SelectItem value="Software">Software</SelectItem>
                    <SelectItem value="Accessories">Accessories</SelectItem>
                    <SelectItem value="Complete-Kits">Complete Kits</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Image Management Section */}
            <div className="grid gap-4">
              <div>
                <Label>Product Images</Label>
                <p className="text-sm text-muted-foreground">Upload and manage product images</p>
              </div>
              
              {/* Image Upload */}
              <div className="flex gap-2">
                <label
                  htmlFor="image-upload"
                  className="flex items-center gap-2 px-4 py-2 border border-input rounded-md cursor-pointer hover:bg-accent w-fit"
                >
                  <Upload size={20} />
                  <span>Upload Images</span>
                </label>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMediaLibraryOpen(true)}
                >
                  Add from Library
                </Button>
              </div>

              {/* Image Gallery */}
              {productForm.images.length > 0 && (
                <div className="grid grid-cols-2 gap-4">
                  {productForm.images.map((url, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={url}
                        alt={`Product ${index + 1}`}
                        className="w-full h-32 object-contain border rounded"
                      />
                      <div className="absolute top-2 right-2 flex gap-2">
                        {index > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => moveImage(index, index - 1)}
                            className="h-8 w-8 p-0"
                          >
                            ↑
                          </Button>
                        )}
                        {index < productForm.images.length - 1 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => moveImage(index, index + 1)}
                            className="h-8 w-8 p-0"
                          >
                            ↓
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => removeImage(index)}
                          className="h-8 w-8 p-0"
                        >
                          <X size={16} />
                        </Button>
                      </div>
                      {index === 0 && (
                        <div className="absolute bottom-2 left-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                          Primary
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video URLs Section */}
            <div className="grid gap-4">
              <div>
                <Label>Product Videos</Label>
                <p className="text-sm text-muted-foreground">Upload video files or add YouTube, Vimeo, or direct video links</p>
              </div>
              
              {/* Upload Video File */}
              <div className="flex gap-2">
                <label
                  htmlFor="video-upload"
                  className="flex items-center gap-2 px-4 py-2 border border-input rounded-md cursor-pointer hover:bg-accent w-fit"
                >
                  <Upload size={20} />
                  <span>Upload Video File</span>
                </label>
                <input
                  id="video-upload"
                  type="file"
                  accept="video/mp4,video/quicktime,video/x-msvideo,video/webm,video/*"
                  multiple
                  onChange={handleVideoUpload}
                  className="hidden"
                />
                <span className="text-sm text-muted-foreground self-center">
                  Max: {videoUploadLimit === '1024' ? '1 GB' : `${videoUploadLimit} MB`} per file
                </span>
              </div>
              
              {/* Add Video URL */}
              <div className="flex gap-2">
                <Input
                  placeholder="https://www.youtube.com/watch?v=..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const input = e.currentTarget;
                      const url = input.value.trim();
                      if (url && !productForm.videos.includes(url)) {
                        setProductForm({ ...productForm, videos: [...productForm.videos, url] });
                        input.value = '';
                      }
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={(e) => {
                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                    const url = input?.value.trim();
                    if (url && !productForm.videos.includes(url)) {
                      setProductForm({ ...productForm, videos: [...productForm.videos, url] });
                      input.value = '';
                    }
                  }}
                >
                  Add Video
                </Button>
              </div>

              {/* Video List */}
              {productForm.videos.length > 0 && (
                <div className="space-y-2">
                  {productForm.videos.map((url, index) => {
                    const getVideoType = (videoUrl: string) => {
                      if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) return 'YouTube';
                      if (videoUrl.includes('vimeo.com')) return 'Vimeo';
                      return 'Video';
                    };
                    return (
                      <div key={index} className="flex items-center gap-2 p-2 border rounded">
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                          {getVideoType(url)}
                        </span>
                        <span className="flex-1 text-sm truncate">{url}</span>
                        <div className="flex gap-1">
                          {index > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const newVideos = [...productForm.videos];
                                [newVideos[index], newVideos[index - 1]] = [newVideos[index - 1], newVideos[index]];
                                setProductForm({ ...productForm, videos: newVideos });
                              }}
                              className="h-8 w-8 p-0"
                            >
                              ↑
                            </Button>
                          )}
                          {index < productForm.videos.length - 1 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const newVideos = [...productForm.videos];
                                [newVideos[index], newVideos[index + 1]] = [newVideos[index + 1], newVideos[index]];
                                setProductForm({ ...productForm, videos: newVideos });
                              }}
                              className="h-8 w-8 p-0"
                            >
                              ↓
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => window.open(url, '_blank')}
                            className="h-8 w-8 p-0"
                            title="Preview"
                          >
                            👁
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setProductForm({ ...productForm, videos: productForm.videos.filter((_, i) => i !== index) });
                            }}
                            className="h-8 w-8 p-0"
                          >
                            <X size={16} />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sports/Applications Multi-Select */}
            <div className="grid gap-2">
              <Label>Sports/Applications</Label>
              <p className="text-sm text-muted-foreground">Select all sports and applications where this product can be used</p>
              <div className="border rounded-md p-4 max-h-60 overflow-y-auto space-y-3">
                {Object.entries(SPORTS_BY_CATEGORY).map(([category, sports]) => (
                  <div key={category} className="space-y-2">
                    <div className="font-medium text-sm text-muted-foreground">{category}</div>
                    <div className="space-y-2 pl-2">
                      {sports.map((sport) => (
                        <div key={sport} className="flex items-center space-x-2">
                          <Checkbox
                            id={`sport-${sport}`}
                            checked={productForm.sports.includes(sport)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setProductForm({ ...productForm, sports: [...productForm.sports, sport] });
                              } else {
                                setProductForm({ ...productForm, sports: productForm.sports.filter(s => s !== sport) });
                              }
                            }}
                          />
                          <label htmlFor={`sport-${sport}`} className="text-sm cursor-pointer">
                            {sport}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {productForm.sports.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {productForm.sports.map((sport) => (
                    <Badge key={sport} variant="secondary" className="gap-1">
                      {sport}
                      <X
                        size={14}
                        className="cursor-pointer hover:text-destructive"
                        onClick={() => setProductForm({ ...productForm, sports: productForm.sports.filter(s => s !== sport) })}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="product-stock">Stock Status *</Label>
              <Select value={productForm.stockStatus} onValueChange={(value) => setProductForm({ ...productForm, stockStatus: value })}>
                <SelectTrigger id="product-stock">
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
            {(productForm.stockStatus === 'out_of_stock' || productForm.stockStatus === 'pre_order') && (
              <div className="grid gap-2">
                <Label htmlFor="lead-time">Lead Time (days)</Label>
                <Input
                  id="lead-time"
                  type="number"
                  value={productForm.leadTimeDays || ''}
                  onChange={(e) => setProductForm({ ...productForm, leadTimeDays: e.target.value })}
                  placeholder="14"
                />
              </div>
            )}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="digital-download"
                checked={productForm.isDigitalDownload}
                onCheckedChange={(checked) => setProductForm({ ...productForm, isDigitalDownload: !!checked })}
              />
              <label htmlFor="digital-download" className="text-sm cursor-pointer">
                Digital Download (no tracking needed)
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProductDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveProduct}>
              {editingProduct ? 'Update Product' : 'Create Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bundle Edit Dialog */}
      <Dialog open={bundleDialogOpen} onOpenChange={setBundleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Bundle Discount</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Main Product</Label>
              <Input value={editingBundle?.mainProduct?.name || ''} disabled />
            </div>
            <div className="grid gap-2">
              <Label>Bundle Product</Label>
              <Input value={editingBundle?.bundleProduct?.name || ''} disabled />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bundle-discount">Discount Percentage (0-100)</Label>
              <Input
                id="bundle-discount"
                type="number"
                min="0"
                max="100"
                value={bundleDiscountPercent}
                onChange={(e) => setBundleDiscountPercent(e.target.value)}
                placeholder="10"
              />
              <p className="text-sm text-muted-foreground">
                Enter discount percentage (e.g., 10 for 10% off)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBundleDialogOpen(false)}>Cancel</Button>
            <Button onClick={async () => {
              if (!editingBundle) return;
              try {
                const discount = parseFloat(bundleDiscountPercent) || 0;
                if (discount < 0 || discount > 100) {
                  toast.error("Discount must be between 0 and 100");
                  return;
                }
                await updateBundleMutation.mutateAsync({
                  bundleId: editingBundle.id,
                  discountPercent: discount
                });
                toast.success("Bundle discount updated");
                setBundleDialogOpen(false);
                refetchBundles();
              } catch (error) {
                toast.error("Failed to update bundle");
              }
            }}>
              Update Discount
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Detail Modal */}
      <OrderDetailModal 
        orderId={selectedOrderId} 
        onClose={() => {
          setSelectedOrderId(null);
          refetchOrders();
        }} 
      />

      {/* Media Library Modal */}
      <MediaLibraryModal
        open={mediaLibraryOpen}
        onClose={() => setMediaLibraryOpen(false)}
        onSelect={(urls) => {
          setProductForm({
            ...productForm,
            images: [...productForm.images, ...urls]
          });
        }}
        multiSelect={true}
      />

      {/* Registrable Product Dialog */}
      <Dialog open={registrableProductDialogOpen} onOpenChange={setRegistrableProductDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRegistrableProduct ? 'Edit Registrable Product' : 'Add Registrable Product'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="model-number">Model Number *</Label>
              <Input
                id="model-number"
                value={registrableProductForm.modelNumber}
                onChange={(e) => setRegistrableProductForm({ ...registrableProductForm, modelNumber: e.target.value })}
                placeholder="SR4000"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Category *</Label>
              <Input
                id="category"
                value={registrableProductForm.category}
                onChange={(e) => setRegistrableProductForm({ ...registrableProductForm, category: e.target.value })}
                placeholder="Radar Guns"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="warranty-years">Warranty Years</Label>
              <Select
                value={registrableProductForm.warrantyYears.toString()}
                onValueChange={(value) => setRegistrableProductForm({ ...registrableProductForm, warrantyYears: parseInt(value) })}
              >
                <SelectTrigger id="warranty-years">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0 years</SelectItem>
                  <SelectItem value="1">1 year</SelectItem>
                  <SelectItem value="2">2 years</SelectItem>
                  <SelectItem value="3">3 years</SelectItem>
                  <SelectItem value="4">4 years</SelectItem>
                  <SelectItem value="5">5 years</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="warranty-months">Warranty Months</Label>
              <Select
                value={registrableProductForm.warrantyMonths.toString()}
                onValueChange={(value) => setRegistrableProductForm({ ...registrableProductForm, warrantyMonths: parseInt(value) })}
              >
                <SelectTrigger id="warranty-months">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0 months</SelectItem>
                  <SelectItem value="1">1 month</SelectItem>
                  <SelectItem value="2">2 months</SelectItem>
                  <SelectItem value="3">3 months</SelectItem>
                  <SelectItem value="4">4 months</SelectItem>
                  <SelectItem value="5">5 months</SelectItem>
                  <SelectItem value="6">6 months</SelectItem>
                  <SelectItem value="7">7 months</SelectItem>
                  <SelectItem value="8">8 months</SelectItem>
                  <SelectItem value="9">9 months</SelectItem>
                  <SelectItem value="10">10 months</SelectItem>
                  <SelectItem value="11">11 months</SelectItem>
                  <SelectItem value="12">12 months</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegistrableProductDialogOpen(false)}>Cancel</Button>
            <Button onClick={async () => {
              if (!registrableProductForm.modelNumber || !registrableProductForm.category) {
                toast.error('Model Number and Category are required');
                return;
              }
              try {
                if (editingRegistrableProduct) {
                  await updateRegistrableProductMutation.mutateAsync({
                    id: editingRegistrableProduct.id,
                    ...registrableProductForm
                  });
                  toast.success('Product updated successfully');
                } else {
                  await createRegistrableProductMutation.mutateAsync(registrableProductForm);
                  toast.success('Product created successfully');
                }
                setRegistrableProductDialogOpen(false);
                refetchRegistrableProducts();
              } catch (error: any) {
                toast.error(`Error: ${error.message}`);
              }
            }}>
              {editingRegistrableProduct ? 'Update Product' : 'Create Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sale Dialog */}
      <Dialog open={saleDialogOpen} onOpenChange={setSaleDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSale ? 'Edit Sale' : 'Create Sale'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Bulk Sale Option */}
            {!editingSale && (
              <div className="grid gap-2">
                <Label>Sale Type</Label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="saleType"
                      checked={!saleForm.bulkSale}
                      onChange={() => setSaleForm({ ...saleForm, bulkSale: false, selectedProductIds: [] })}
                      className="h-4 w-4"
                    />
                    <span>Single Product</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="saleType"
                      checked={saleForm.bulkSale}
                      onChange={() => setSaleForm({ ...saleForm, bulkSale: true, productId: 0, selectedProductIds: [] })}
                      className="h-4 w-4"
                    />
                    <span>Bulk Sale (Multiple Products)</span>
                  </label>
                </div>
              </div>
            )}
            
            {/* Product Selection (Single) */}
            {!saleForm.bulkSale && (
              <div className="grid gap-2">
                <Label htmlFor="sale-product">Product *</Label>
                <Select
                  value={saleForm.productId.toString()}
                  onValueChange={(value) => setSaleForm({ ...saleForm, productId: parseInt(value) })}
                >
                  <SelectTrigger id="sale-product">
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((product: any) => (
                      <SelectItem key={product.id} value={product.id.toString()}>
                        {product.name} (${Number(product.price).toFixed(2)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Product Selection (Bulk) */}
            {saleForm.bulkSale && (
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Select Products *</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSaleForm({ ...saleForm, selectedProductIds: products?.map((p: any) => p.id) || [] })}
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSaleForm({ ...saleForm, selectedProductIds: [] })}
                    >
                      Clear All
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg p-4 max-h-64 overflow-y-auto space-y-2">
                  {products?.map((product: any) => (
                    <label key={product.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saleForm.selectedProductIds.includes(product.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSaleForm({ ...saleForm, selectedProductIds: [...saleForm.selectedProductIds, product.id] });
                          } else {
                            setSaleForm({ ...saleForm, selectedProductIds: saleForm.selectedProductIds.filter(id => id !== product.id) });
                          }
                        }}
                        className="h-4 w-4"
                      />
                      <div className="flex-1">
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-muted-foreground">${Number(product.price).toFixed(2)} • {product.category}</div>
                      </div>
                    </label>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {saleForm.selectedProductIds.length} product(s) selected
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="sale-price">Fixed Sale Price ($)</Label>
                <Input
                  id="sale-price"
                  type="number"
                  step="0.01"
                  value={saleForm.salePrice}
                  onChange={(e) => setSaleForm({ ...saleForm, salePrice: e.target.value, discountPercent: '' })}
                  placeholder="49.99"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="discount-percent">OR Discount (%)</Label>
                <Input
                  id="discount-percent"
                  type="number"
                  step="0.01"
                  value={saleForm.discountPercent}
                  onChange={(e) => setSaleForm({ ...saleForm, discountPercent: e.target.value, salePrice: '' })}
                  placeholder="25"
                />
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground">
              Enter either a fixed sale price OR a discount percentage (not both)
            </p>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="start-date">Start Date & Time *</Label>
                <Input
                  id="start-date"
                  type="datetime-local"
                  value={saleForm.startDate}
                  onChange={(e) => setSaleForm({ ...saleForm, startDate: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="end-date">End Date & Time *</Label>
                <Input
                  id="end-date"
                  type="datetime-local"
                  value={saleForm.endDate}
                  onChange={(e) => setSaleForm({ ...saleForm, endDate: e.target.value })}
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="sale-active"
                checked={saleForm.active}
                onChange={(e) => setSaleForm({ ...saleForm, active: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="sale-active" className="cursor-pointer">
                Active (sale will run during the specified dates)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaleDialogOpen(false)}>Cancel</Button>
            <Button onClick={async () => {
              // Validation
              if (saleForm.bulkSale && saleForm.selectedProductIds.length === 0) {
                toast.error('Please select at least one product for bulk sale');
                return;
              }
              if (!saleForm.bulkSale && !saleForm.productId) {
                toast.error('Please select a product');
                return;
              }
              if (!saleForm.startDate || !saleForm.endDate) {
                toast.error('Start date and end date are required');
                return;
              }
              if (!saleForm.salePrice && !saleForm.discountPercent) {
                toast.error('Enter either a sale price or discount percentage');
                return;
              }
              
              try {
                if (saleForm.bulkSale) {
                  // Bulk sale - create sales for selected products
                  let successCount = 0;
                  for (const productId of saleForm.selectedProductIds) {
                    const data = {
                      productId,
                      salePrice: saleForm.salePrice ? parseFloat(saleForm.salePrice) : null,
                      discountPercent: saleForm.discountPercent ? parseFloat(saleForm.discountPercent) : null,
                      startDate: new Date(saleForm.startDate).toISOString(),
                      endDate: new Date(saleForm.endDate).toISOString(),
                      active: saleForm.active,
                    };
                    try {
                      await createSaleMutation.mutateAsync(data);
                      successCount++;
                    } catch (err) {
                      console.error(`Failed to create sale for product ${productId}:`, err);
                    }
                  }
                  toast.success(`Created ${successCount} sale(s) for ${successCount} product(s)`);
                } else {
                  // Single product sale
                  const data = {
                    productId: saleForm.productId,
                    salePrice: saleForm.salePrice ? parseFloat(saleForm.salePrice) : null,
                    discountPercent: saleForm.discountPercent ? parseFloat(saleForm.discountPercent) : null,
                    startDate: new Date(saleForm.startDate).toISOString(),
                    endDate: new Date(saleForm.endDate).toISOString(),
                    active: saleForm.active,
                  };
                  
                  if (editingSale) {
                    await updateSaleMutation.mutateAsync({ id: editingSale.id, ...data });
                    toast.success('Sale updated successfully');
                  } else {
                    await createSaleMutation.mutateAsync(data);
                    toast.success('Sale created successfully');
                  }
                }
                
                setSaleDialogOpen(false);
                refetchSales();
              } catch (error: any) {
                toast.error(`Error: ${error.message}`);
              }
            }}>
              {editingSale ? 'Update Sale' : 'Create Sale'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Video Compliance Dialog */}
      <Dialog open={showVideoComplianceDialog} onOpenChange={setShowVideoComplianceDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Videos Exceeding Upload Limit</DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1">
            {videosExceedingLimit && videosExceedingLimit.length > 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  The following videos exceed the current upload limit of {videoUploadLimit === '1024' ? '1 GB' : videoUploadLimit + ' MB'}. 
                  These videos will remain accessible, but new uploads cannot exceed this limit.
                </p>
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product ID</TableHead>
                      <TableHead>Video URL</TableHead>
                      <TableHead>File Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {videosExceedingLimit.map((video: any) => (
                      <TableRow key={video.id}>
                        <TableCell className="font-medium">{video.productId}</TableCell>
                        <TableCell>
                          <a 
                            href={video.videoUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline truncate block max-w-xs"
                          >
                            {video.fileName || video.videoUrl}
                          </a>
                        </TableCell>
                        <TableCell>
                          <span className="text-orange-600 font-semibold">
                            {video.fileSizeMb ? `${Number(video.fileSizeMb).toFixed(2)} MB` : 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell>
                          {new Date(video.uploadedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No videos exceed the current upload limit.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setShowVideoComplianceDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={editCustomerDialogOpen} onOpenChange={setEditCustomerDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Customer Information</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-semibold mb-3">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customer-name">Name *</Label>
                  <Input
                    id="customer-name"
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                    placeholder="Customer name"
                  />
                </div>
                <div>
                  <Label htmlFor="customer-email">Email *</Label>
                  <Input
                    id="customer-email"
                    type="email"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    placeholder="customer@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="customer-phone">Phone</Label>
                  <Input
                    id="customer-phone"
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    placeholder="555-1234"
                  />
                </div>
                <div>
                  <Label htmlFor="customer-referral">Referral Source</Label>
                  <Input
                    id="customer-referral"
                    value={customerForm.referralSource}
                    onChange={(e) => setCustomerForm({ ...customerForm, referralSource: e.target.value })}
                    placeholder="How did they hear about us?"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2 mt-3">
                <Checkbox
                  id="customer-marketing"
                  checked={customerForm.emailMarketingOptIn}
                  onCheckedChange={(checked) => 
                    setCustomerForm({ ...customerForm, emailMarketingOptIn: checked as boolean })
                  }
                />
                <Label htmlFor="customer-marketing" className="cursor-pointer">
                  Email Marketing Opt-In
                </Label>
              </div>
            </div>

            {/* Billing Address */}
            <div>
              <h3 className="text-lg font-semibold mb-3">Billing Address</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="billing-address1">Address Line 1</Label>
                  <Input
                    id="billing-address1"
                    value={customerForm.billingAddress1}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingAddress1: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="billing-address2">Address Line 2</Label>
                  <Input
                    id="billing-address2"
                    value={customerForm.billingAddress2}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingAddress2: e.target.value })}
                    placeholder="Apt, suite, unit, etc. (optional)"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-city">City</Label>
                  <Input
                    id="billing-city"
                    value={customerForm.billingCity}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingCity: e.target.value })}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-state">State</Label>
                  <Input
                    id="billing-state"
                    value={customerForm.billingState}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingState: e.target.value })}
                    placeholder="State"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-zip">ZIP Code</Label>
                  <Input
                    id="billing-zip"
                    value={customerForm.billingZip}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingZip: e.target.value })}
                    placeholder="ZIP"
                  />
                </div>
                <div>
                  <Label htmlFor="billing-country">Country</Label>
                  <Input
                    id="billing-country"
                    value={customerForm.billingCountry}
                    onChange={(e) => setCustomerForm({ ...customerForm, billingCountry: e.target.value })}
                    placeholder="Country"
                  />
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div>
              <h3 className="text-lg font-semibold mb-3">Shipping Address</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="shipping-address1">Address Line 1</Label>
                  <Input
                    id="shipping-address1"
                    value={customerForm.shippingAddress1}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingAddress1: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="shipping-address2">Address Line 2</Label>
                  <Input
                    id="shipping-address2"
                    value={customerForm.shippingAddress2}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingAddress2: e.target.value })}
                    placeholder="Apt, suite, unit, etc. (optional)"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-city">City</Label>
                  <Input
                    id="shipping-city"
                    value={customerForm.shippingCity}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingCity: e.target.value })}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-state">State</Label>
                  <Input
                    id="shipping-state"
                    value={customerForm.shippingState}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingState: e.target.value })}
                    placeholder="State"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-zip">ZIP Code</Label>
                  <Input
                    id="shipping-zip"
                    value={customerForm.shippingZip}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingZip: e.target.value })}
                    placeholder="ZIP"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-country">Country</Label>
                  <Input
                    id="shipping-country"
                    value={customerForm.shippingCountry}
                    onChange={(e) => setCustomerForm({ ...customerForm, shippingCountry: e.target.value })}
                    placeholder="Country"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCustomerDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveCustomer} disabled={updateCustomerMutation.isPending}>
              {updateCustomerMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
