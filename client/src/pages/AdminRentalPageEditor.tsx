import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp,
  FileText,
  Settings,
  HelpCircle,
  Image,
  Search,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';

interface FAQ {
  question: string;
  answer: string;
}

export default function AdminRentalPageEditor() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const rentalProductId = parseInt(id || '0');
  
  const [activeTab, setActiveTab] = useState('content');
  const [specsOpen, setSpecsOpen] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    pageTitle: '',
    pageSubtitle: 'Equipment Rental',
    customDescription: '',
    rentalFeatures: [] as string[],
    rentalTerms: '',
    rentalFaqs: [] as FAQ[],
    heroImage: '',
    showSpecifications: true,
    showQuoteForm: true,
    customCta: '',
    metaTitle: '',
    metaDescription: '',
  });
  
  const [newFeature, setNewFeature] = useState('');
  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });

  // Fetch rental page content
  const { data: rentalData, isLoading, refetch } = trpc.rental.adminGetRentalPageContent.useQuery(
    { id: rentalProductId },
    { enabled: rentalProductId > 0 }
  );

  // Update mutation
  const updateMutation = trpc.rental.adminUpdateRentalPageContent.useMutation({
    onSuccess: () => {
      toast.success('Rental page content saved successfully');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to save changes');
    },
  });

  // Load data into form
  useEffect(() => {
    if (rentalData) {
      setFormData({
        pageTitle: rentalData.pageTitle || '',
        pageSubtitle: rentalData.pageSubtitle || 'Equipment Rental',
        customDescription: rentalData.customDescription || '',
        rentalFeatures: rentalData.rentalFeatures || [],
        rentalTerms: rentalData.rentalTerms || '',
        rentalFaqs: rentalData.rentalFaqs || [],
        heroImage: rentalData.heroImage || '',
        showSpecifications: rentalData.showSpecifications ?? true,
        showQuoteForm: rentalData.showQuoteForm ?? true,
        customCta: rentalData.customCta || '',
        metaTitle: rentalData.metaTitle || '',
        metaDescription: rentalData.metaDescription || '',
      });
    }
  }, [rentalData]);

  const handleSave = () => {
    updateMutation.mutate({
      id: rentalProductId,
      ...formData,
    });
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      setFormData(prev => ({
        ...prev,
        rentalFeatures: [...prev.rentalFeatures, newFeature.trim()],
      }));
      setNewFeature('');
    }
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      rentalFeatures: prev.rentalFeatures.filter((_, i) => i !== index),
    }));
  };

  const addFaq = () => {
    if (newFaq.question.trim() && newFaq.answer.trim()) {
      setFormData(prev => ({
        ...prev,
        rentalFaqs: [...prev.rentalFaqs, { ...newFaq }],
      }));
      setNewFaq({ question: '', answer: '' });
    }
  };

  const removeFaq = (index: number) => {
    setFormData(prev => ({
      ...prev,
      rentalFaqs: prev.rentalFaqs.filter((_, i) => i !== index),
    }));
  };

  const updateFaq = (index: number, field: 'question' | 'answer', value: string) => {
    setFormData(prev => ({
      ...prev,
      rentalFaqs: prev.rentalFaqs.map((faq, i) => 
        i === index ? { ...faq, [field]: value } : faq
      ),
    }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  if (!rentalData) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <h2 className="text-xl font-semibold mb-2">Rental Product Not Found</h2>
              <p className="text-muted-foreground mb-4">
                The rental product you're looking for doesn't exist.
              </p>
              <Button onClick={() => setLocation('/admin/rental-products')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Rental Products
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const product = rentalData.product;
  const productImages = product?.images ? (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => setLocation('/admin/rental-products')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-bold">Edit Rental Page: {product?.name}</h1>
                <p className="text-sm text-muted-foreground">Customize the rental page content and settings</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => window.open(`/rent/${product?.productId}`, '_blank')}
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview Page
              </Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Editor Panel */}
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="content">
                  <FileText className="mr-2 h-4 w-4" />
                  Content
                </TabsTrigger>
                <TabsTrigger value="features">
                  <Plus className="mr-2 h-4 w-4" />
                  Features
                </TabsTrigger>
                <TabsTrigger value="faqs">
                  <HelpCircle className="mr-2 h-4 w-4" />
                  FAQs
                </TabsTrigger>
                <TabsTrigger value="seo">
                  <Search className="mr-2 h-4 w-4" />
                  SEO
                </TabsTrigger>
              </TabsList>

              {/* Content Tab */}
              <TabsContent value="content" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Page Content</CardTitle>
                    <CardDescription>Customize the main content displayed on the rental page</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="pageTitle">Page Title</Label>
                        <Input
                          id="pageTitle"
                          value={formData.pageTitle}
                          onChange={(e) => setFormData(prev => ({ ...prev, pageTitle: e.target.value }))}
                          placeholder={product?.name || 'Product Name'}
                        />
                        <p className="text-xs text-muted-foreground">Leave empty to use product name</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="pageSubtitle">Page Subtitle</Label>
                        <Input
                          id="pageSubtitle"
                          value={formData.pageSubtitle}
                          onChange={(e) => setFormData(prev => ({ ...prev, pageSubtitle: e.target.value }))}
                          placeholder="Equipment Rental"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="customDescription">Custom Description</Label>
                      <Textarea
                        id="customDescription"
                        value={formData.customDescription}
                        onChange={(e) => setFormData(prev => ({ ...prev, customDescription: e.target.value }))}
                        placeholder="Enter a custom description for this rental product..."
                        rows={5}
                      />
                      <p className="text-xs text-muted-foreground">Leave empty to use the product's default description</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="rentalTerms">Rental Terms & Conditions</Label>
                      <Textarea
                        id="rentalTerms"
                        value={formData.rentalTerms}
                        onChange={(e) => setFormData(prev => ({ ...prev, rentalTerms: e.target.value }))}
                        placeholder="Enter specific rental terms for this product..."
                        rows={4}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="customCta">Custom CTA Button Text</Label>
                      <Input
                        id="customCta"
                        value={formData.customCta}
                        onChange={(e) => setFormData(prev => ({ ...prev, customCta: e.target.value }))}
                        placeholder="Continue to Accessories"
                      />
                      <p className="text-xs text-muted-foreground">Leave empty for default button text</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Display Settings</CardTitle>
                    <CardDescription>Control what sections are shown on the rental page</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Show Specifications</Label>
                        <p className="text-sm text-muted-foreground">Display product specifications section</p>
                      </div>
                      <Switch
                        checked={formData.showSpecifications}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, showSpecifications: checked }))}
                      />
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Show Quote Form</Label>
                        <p className="text-sm text-muted-foreground">Display the quote request form</p>
                      </div>
                      <Switch
                        checked={formData.showQuoteForm}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, showQuoteForm: checked }))}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Hero Image</CardTitle>
                    <CardDescription>Optional custom banner image for the rental page</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Label htmlFor="heroImage">Hero Image URL</Label>
                      <Input
                        id="heroImage"
                        value={formData.heroImage}
                        onChange={(e) => setFormData(prev => ({ ...prev, heroImage: e.target.value }))}
                        placeholder="https://example.com/image.jpg"
                      />
                      {formData.heroImage && (
                        <div className="mt-2 rounded-lg overflow-hidden border">
                          <img 
                            src={formData.heroImage} 
                            alt="Hero preview" 
                            className="w-full h-32 object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Features Tab */}
              <TabsContent value="features" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Rental Features</CardTitle>
                    <CardDescription>Highlight key benefits and features of renting this product</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        value={newFeature}
                        onChange={(e) => setNewFeature(e.target.value)}
                        placeholder="Enter a feature or benefit..."
                        onKeyDown={(e) => e.key === 'Enter' && addFeature()}
                      />
                      <Button onClick={addFeature}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    {formData.rentalFeatures.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No features added yet</p>
                        <p className="text-sm">Add features to highlight the benefits of renting this product</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {formData.rentalFeatures.map((feature, index) => (
                          <div key={index} className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                            <span className="flex-1">{feature}</span>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => removeFeature(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* FAQs Tab */}
              <TabsContent value="faqs" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Rental FAQs</CardTitle>
                    <CardDescription>Add frequently asked questions specific to this rental product</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 p-4 border rounded-lg bg-muted/50">
                      <Label>Add New FAQ</Label>
                      <Input
                        value={newFaq.question}
                        onChange={(e) => setNewFaq(prev => ({ ...prev, question: e.target.value }))}
                        placeholder="Question..."
                        className="mb-2"
                      />
                      <Textarea
                        value={newFaq.answer}
                        onChange={(e) => setNewFaq(prev => ({ ...prev, answer: e.target.value }))}
                        placeholder="Answer..."
                        rows={3}
                      />
                      <Button onClick={addFaq} className="mt-2">
                        <Plus className="mr-2 h-4 w-4" />
                        Add FAQ
                      </Button>
                    </div>

                    {formData.rentalFaqs.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No FAQs added yet</p>
                        <p className="text-sm">Add FAQs to help customers understand the rental process</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {formData.rentalFaqs.map((faq, index) => (
                          <Card key={index}>
                            <CardContent className="pt-4">
                              <div className="space-y-2">
                                <div className="flex items-start gap-2">
                                  <Input
                                    value={faq.question}
                                    onChange={(e) => updateFaq(index, 'question', e.target.value)}
                                    placeholder="Question"
                                    className="flex-1"
                                  />
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => removeFaq(index)}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                                <Textarea
                                  value={faq.answer}
                                  onChange={(e) => updateFaq(index, 'answer', e.target.value)}
                                  placeholder="Answer"
                                  rows={2}
                                />
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* SEO Tab */}
              <TabsContent value="seo" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>SEO Settings</CardTitle>
                    <CardDescription>Optimize this rental page for search engines</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="metaTitle">Meta Title</Label>
                      <Input
                        id="metaTitle"
                        value={formData.metaTitle}
                        onChange={(e) => setFormData(prev => ({ ...prev, metaTitle: e.target.value }))}
                        placeholder={`Rent ${product?.name} - Sports Radar Ltd`}
                      />
                      <p className="text-xs text-muted-foreground">
                        {formData.metaTitle.length}/60 characters (recommended)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="metaDescription">Meta Description</Label>
                      <Textarea
                        id="metaDescription"
                        value={formData.metaDescription}
                        onChange={(e) => setFormData(prev => ({ ...prev, metaDescription: e.target.value }))}
                        placeholder="Enter a compelling description for search results..."
                        rows={3}
                      />
                      <p className="text-xs text-muted-foreground">
                        {formData.metaDescription.length}/160 characters (recommended)
                      </p>
                    </div>

                    {/* SEO Preview */}
                    <div className="p-4 border rounded-lg bg-muted/50">
                      <Label className="mb-2 block">Search Result Preview</Label>
                      <div className="space-y-1">
                        <p className="text-blue-600 text-lg hover:underline cursor-pointer">
                          {formData.metaTitle || `Rent ${product?.name} - Sports Radar Ltd`}
                        </p>
                        <p className="text-green-700 text-sm">
                          sportsradarltd.com/rent/{product?.productId}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formData.metaDescription || product?.shortDescription || 'Professional speed measurement equipment available for rent. Daily and weekly rates available.'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Live Preview
                </CardTitle>
                <CardDescription>See how changes will appear</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Mini Preview */}
                <div className="border rounded-lg overflow-hidden bg-background">
                  {/* Product Image */}
                  <div className="aspect-video bg-white flex items-center justify-center p-4">
                    {productImages[0] ? (
                      <img 
                        src={productImages[0]} 
                        alt={product?.name}
                        className="max-h-full object-contain"
                      />
                    ) : (
                      <div className="text-muted-foreground">No image</div>
                    )}
                  </div>
                  
                  {/* Content Preview */}
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-bold text-lg">
                        {formData.pageTitle || product?.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {formData.pageSubtitle}
                      </p>
                    </div>
                    
                    {formData.customDescription && (
                      <p className="text-sm line-clamp-3">
                        {formData.customDescription}
                      </p>
                    )}
                    
                    {formData.rentalFeatures.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground">FEATURES</p>
                        <ul className="text-xs space-y-1">
                          {formData.rentalFeatures.slice(0, 3).map((f, i) => (
                            <li key={i} className="flex items-center gap-1">
                              <span className="text-green-500">✓</span> {f}
                            </li>
                          ))}
                          {formData.rentalFeatures.length > 3 && (
                            <li className="text-muted-foreground">
                              +{formData.rentalFeatures.length - 3} more...
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                    
                    <div className="pt-2 border-t">
                      <div className="flex justify-between text-sm">
                        <span>Daily Rate:</span>
                        <span className="font-semibold">${Number(rentalData.dailyRate).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Weekly Rate:</span>
                        <span className="font-semibold">${Number(rentalData.weeklyRate).toFixed(2)}</span>
                      </div>
                    </div>
                    
                    <Button className="w-full" size="sm">
                      {formData.customCta || 'Continue to Accessories'}
                    </Button>
                  </div>
                </div>

                <div className="mt-4">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => window.open(`/rent/${product?.productId}`, '_blank')}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Full Preview
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
