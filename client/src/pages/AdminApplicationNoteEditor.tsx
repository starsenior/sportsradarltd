import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Save, ArrowLeft, Upload, X } from "lucide-react";
import { useLocation, useParams } from "wouter";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Checkbox } from "@/components/ui/checkbox";
import ApplicationSectionManager from "@/components/ApplicationSectionManager";

export default function AdminApplicationNoteEditor() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const isEdit = params.id && params.id !== "new";
  const noteId = isEdit ? parseInt(params.id!) : null;

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState(""); // Legacy field for backward compatibility
  
  // Structured content fields
  const [subtitle, setSubtitle] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [safetyApplications, setSafetyApplications] = useState("");
  const [keyBenefits, setKeyBenefits] = useState("");
  const [features, setFeatures] = useState("");
  const [idealProductsText, setIdealProductsText] = useState("");
  
  const [featuredImage, setFeaturedImage] = useState("");
  const [heroImage, setHeroImage] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [sections, setSections] = useState<any[]>([]);

  // Fetch existing note if editing
  const { data: note, isLoading: loadingNote } = trpc.applicationNotes.getById.useQuery(
    { id: noteId! },
    { enabled: !!noteId }
  );

  // Fetch all products for selection
  const { data: products } = trpc.products.getAll.useQuery();

  // Fetch linked products if editing
  const { data: linkedProducts } = trpc.applicationNotes.getProducts.useQuery(
    { applicationNoteId: noteId! },
    { enabled: !!noteId }
  );

  // Fetch sections if editing
  const { data: existingSections } = trpc.applicationNotes.getSections.useQuery(
    { applicationNoteId: noteId! },
    { enabled: !!noteId }
  );

  const createMutation = trpc.applicationNotes.create.useMutation({
    onSuccess: () => {
      toast.success("Application note created successfully");
      setLocation("/admin/application-notes");
    },
    onError: (error) => {
      toast.error(`Failed to create: ${error.message}`);
    },
  });

  const updateMutation = trpc.applicationNotes.update.useMutation({
    onSuccess: () => {
      toast.success("Application note updated successfully");
      setLocation("/admin/application-notes");
    },
    onError: (error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const uploadImageMutation = trpc.applicationNotes.uploadImage.useMutation({
    onSuccess: (data) => {
      setFeaturedImage(data.url);
      setUploading(false);
      toast.success("Image uploaded successfully");
    },
    onError: (error) => {
      toast.error(`Failed to upload image: ${error.message}`);
      setUploading(false);
    },
  });

  // Parse markdown content into structured fields
  const parseMarkdownContent = (markdown: string) => {
    const lines = markdown.split('\n');
    let currentSection = '';
    const sections: Record<string, string[]> = {
      subtitle: [],
      introduction: [],
      safetyApplications: [],
      keyBenefits: [],
      features: [],
      idealProducts: []
    };
    
    for (const line of lines) {
      if (line.startsWith('## ')) {
        const heading = line.replace('## ', '').trim();
        if (heading.includes('Speed Monitoring') || heading.includes('Subtitle')) {
          currentSection = 'subtitle';
          sections.subtitle.push(heading);
        } else if (heading.includes('Safety Applications')) {
          currentSection = 'safetyApplications';
        } else if (heading.includes('Key Benefits')) {
          currentSection = 'keyBenefits';
        } else if (heading.includes('Features')) {
          currentSection = 'features';
        } else if (heading.includes('Ideal Products')) {
          currentSection = 'idealProducts';
        }
      } else if (line.startsWith('### ')) {
        // Skip sub-headings for now
      } else if (line.trim() && !line.startsWith('#')) {
        if (currentSection === '' && sections.introduction.length === 0) {
          sections.introduction.push(line);
        } else if (currentSection) {
          sections[currentSection].push(line);
        }
      }
    }
    
    return {
      subtitle: sections.subtitle.join('\n'),
      introduction: sections.introduction.join('\n'),
      safetyApplications: sections.safetyApplications.filter(l => l.trim().startsWith('*') || l.trim().startsWith('-')).map(l => l.replace(/^[*-]\s*/, '').replace(/^\*\*(.+?)\*\*:/, '$1:')).join('\n'),
      keyBenefits: sections.keyBenefits.filter(l => l.trim().startsWith('*') || l.trim().startsWith('-')).map(l => l.replace(/^[*-]\s*/, '')).join('\n'),
      features: sections.features.filter(l => l.trim().startsWith('*') || l.trim().startsWith('-')).map(l => l.replace(/^[*-]\s*/, '')).join('\n'),
      idealProducts: sections.idealProducts.filter(l => !l.trim().startsWith('*') && !l.trim().startsWith('-')).join('\n')
    };
  };

  // Load existing data
  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setSlug(note.slug);
      setExcerpt(note.excerpt || "");
      setContent(note.content);
      setFeaturedImage(note.featuredImage || "");
      setHeroImage(note.heroImage || "");
      setStatus(note.status);
      setMetaTitle(note.metaTitle || "");
      setMetaDescription(note.metaDescription || "");
      setMetaKeywords(note.metaKeywords || "");
      
      // Parse markdown into structured fields
      const parsed = parseMarkdownContent(note.content);
      setSubtitle(parsed.subtitle);
      setIntroduction(parsed.introduction);
      setSafetyApplications(parsed.safetyApplications);
      setKeyBenefits(parsed.keyBenefits);
      setFeatures(parsed.features);
      setIdealProductsText(parsed.idealProducts);
    }
  }, [note]);

  useEffect(() => {
    if (linkedProducts) {
      setSelectedProducts(linkedProducts.map((p: any) => p.id));
    }
  }, [linkedProducts]);

  useEffect(() => {
    if (existingSections) {
      setSections(existingSections.map((s: any) => ({
        id: s.id,
        content: s.content,
        image: s.image || "",
        displayOrder: s.displayOrder,
        productIds: s.products?.map((p: any) => p.id) || [],
      })));
    }
  }, [existingSections]);

  // Auto-generate slug from title
  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!isEdit) {
      const generatedSlug = value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      setSlug(generatedSlug);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result?.toString().split(",")[1];
      if (base64) {
        uploadImageMutation.mutate({
          filename: file.name,
          contentType: file.type,
          data: base64,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setUploadingHero(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result?.toString().split(",")[1];
      if (base64) {
        try {
          const result = await uploadImageMutation.mutateAsync({
            filename: file.name,
            contentType: file.type,
            data: base64,
          });
          setHeroImage(result.url);
          setUploadingHero(false);
          toast.success("Hero image uploaded successfully");
        } catch (error: any) {
          setUploadingHero(false);
          toast.error(error.message || "Failed to upload hero image");
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!title || !slug) {
      toast.error("Please fill in title and URL slug");
      return;
    }

    // Generate markdown from structured fields
    const generateMarkdown = () => {
      let md = '';
      
      if (subtitle) {
        md += `## ${subtitle}\n\n`;
      }
      
      if (introduction) {
        md += `${introduction}\n\n`;
      }
      
      if (safetyApplications) {
        md += `### Safety Applications\n\n`;
        safetyApplications.split('\n').filter(l => l.trim()).forEach(line => {
          md += `* ${line}\n`;
        });
        md += '\n';
      }
      
      if (keyBenefits) {
        md += `### Key Benefits\n\n`;
        keyBenefits.split('\n').filter(l => l.trim()).forEach(line => {
          md += `* ${line}\n`;
        });
        md += '\n';
      }
      
      if (features) {
        md += `### Features\n\n`;
        features.split('\n').filter(l => l.trim()).forEach(line => {
          md += `* ${line}\n`;
        });
        md += '\n';
      }
      
      if (idealProductsText) {
        md += `### Ideal Products\n\n${idealProductsText}\n\n`;
      }
      
      return md.trim();
    };

    const generatedContent = generateMarkdown();

    const data = {
      title,
      slug,
      excerpt: excerpt || undefined,
      content: generatedContent,
      featuredImage: featuredImage || undefined,
      heroImage: heroImage || undefined,
      status,
      metaTitle: metaTitle || undefined,
      metaDescription: metaDescription || undefined,
      metaKeywords: metaKeywords || undefined,
      productIds: selectedProducts,
      sections: sections.map((s) => ({
        id: s.id,
        content: s.content,
        image: s.image || undefined,
        displayOrder: s.displayOrder,
        productIds: s.productIds,
      })),
    };

    if (isEdit && noteId) {
      updateMutation.mutate({ id: noteId, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const toggleProduct = (productId: number) => {
    setSelectedProducts((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  if (loadingNote) {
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
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1 bg-background">
      {/* Header */}
      <div className="border-b bg-background sticky top-0 z-10">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/admin/application-notes")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="text-2xl font-bold">
              {isEdit ? "Edit Application" : "New Application"}
            </h1>
          </div>
          <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
            {(createMutation.isPending || updateMutation.isPending) ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Split Screen Editor */}
      <div className="grid grid-cols-2 gap-0 h-[calc(100vh-73px)]">
        {/* LEFT: Editor */}
        <div className="border-r overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Title */}
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Enter application title"
                className="mt-1"
              />
            </div>

            {/* Featured Image - Moved up for better visibility */}
            {/* Featured Image */}
            <div>
              <Label>Featured Image (Card Thumbnail)</Label>
              <p className="text-xs text-muted-foreground mb-2">Shown on Applications grid page (recommended: 800x600px)</p>
              {featuredImage ? (
                <div className="mt-2 relative">
                  <img
                    src={featuredImage}
                    alt="Featured"
                    className="w-full h-48 object-cover rounded border"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setFeaturedImage("")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="mt-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="hidden"
                    id="image-upload"
                  />
                  <Label htmlFor="image-upload">
                    <div className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors">
                      {uploading ? (
                        <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                      ) : (
                        <>
                          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload featured image
                          </p>
                        </>
                      )}
                    </div>
                  </Label>
                </div>
              )}
            </div>

            {/* Hero Image */}
            <div>
              <Label>Hero Image (Large Panoramic Banner)</Label>
              <p className="text-xs text-muted-foreground mb-2">Large banner at top of application detail page</p>
              {heroImage ? (
                <div className="mt-2 relative">
                  <img
                    src={heroImage}
                    alt="Hero"
                    className="w-full h-32 object-cover rounded border"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setHeroImage("")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="mt-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroImageUpload}
                    disabled={uploadingHero}
                    className="hidden"
                    id="hero-image-upload"
                  />
                  <Label htmlFor="hero-image-upload">
                    <div className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors">
                      {uploadingHero ? (
                        <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                      ) : (
                        <>
                          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload hero image (recommended: 1920x400px)
                          </p>
                        </>
                      )}
                    </div>
                  </Label>
                </div>
              )}
            </div>

            {/* Slug */}
            <div>
              <Label htmlFor="slug">URL Slug *</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="url-friendly-slug"
                className="mt-1"
              />
              <p className="text-sm text-muted-foreground mt-1">
                URL: /applications/{slug || "your-slug"}
              </p>
            </div>

            {/* Excerpt */}
            <div>
              <Label htmlFor="excerpt">Excerpt</Label>
              <Textarea
                id="excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short description for listing page"
                rows={3}
                className="mt-1"
              />
            </div>

            {/* Structured Content Fields */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">Application Content</h3>
              <p className="text-sm text-muted-foreground">Fill in the fields below. Each field will be automatically formatted with proper headings.</p>
              
              {/* Subtitle */}
              <div>
                <Label htmlFor="subtitle">Subtitle</Label>
                <Input
                  id="subtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g., Speed Monitoring for Material Handling Equipment"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">This will appear as a large heading below the title</p>
              </div>
              
              {/* Introduction */}
              <div>
                <Label htmlFor="introduction">Introduction</Label>
                <Textarea
                  id="introduction"
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  placeholder="Brief overview paragraph describing this application..."
                  rows={3}
                  className="mt-1"
                />
              </div>
              
              {/* Safety Applications */}
              <div>
                <Label htmlFor="safetyApplications">Safety Applications</Label>
                <Textarea
                  id="safetyApplications"
                  value={safetyApplications}
                  onChange={(e) => setSafetyApplications(e.target.value)}
                  placeholder="Forklift Speed Control: Monitor and enforce safe operating speeds\nLoading Dock Safety: Ensure vehicles approach docks at safe speeds\nPedestrian Safety Zones: Alert operators when speeds exceed limits"
                  rows={5}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">One item per line. Will be shown as bullet points.</p>
              </div>
              
              {/* Key Benefits */}
              <div>
                <Label htmlFor="keyBenefits">Key Benefits</Label>
                <Textarea
                  id="keyBenefits"
                  value={keyBenefits}
                  onChange={(e) => setKeyBenefits(e.target.value)}
                  placeholder="Reduce workplace accidents by up to 60%\nLower insurance premiums through documented safety measures\nImprove operational efficiency with speed optimization data"
                  rows={5}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">One benefit per line. Will be shown as bullet points.</p>
              </div>
              
              {/* Features */}
              <div>
                <Label htmlFor="features">Features</Label>
                <Textarea
                  id="features"
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                  placeholder="Durable construction for industrial environments\nWireless connectivity for real-time alerts\nCustomizable speed thresholds and warning zones"
                  rows={5}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">One feature per line. Will be shown as bullet points.</p>
              </div>
              
              {/* Ideal Products Text */}
              <div>
                <Label htmlFor="idealProductsText">Ideal Products Description</Label>
                <Textarea
                  id="idealProductsText"
                  value={idealProductsText}
                  onChange={(e) => setIdealProductsText(e.target.value)}
                  placeholder="The SR4000 and SR5000 PRO systems offer the durability and precision needed for demanding industrial applications."
                  rows={2}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">Brief text describing which products are ideal for this application</p>
              </div>
            </div>

            {/* Status */}
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={(v: "draft" | "published") => setStatus(v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Application Sections */}
            <ApplicationSectionManager
              sections={sections}
              products={products || []}
              onSectionsChange={setSections}
              onUploadImage={async (file: File) => {
                return new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = async () => {
                    const base64 = reader.result?.toString().split(",")[1];
                    if (base64) {
                      try {
                        const result = await uploadImageMutation.mutateAsync({
                          filename: file.name,
                          contentType: file.type,
                          data: base64,
                        });
                        resolve(result.url);
                      } catch (error) {
                        reject(error);
                      }
                    } else {
                      reject(new Error("Failed to read file"));
                    }
                  };
                  reader.onerror = () => reject(new Error("Failed to read file"));
                  reader.readAsDataURL(file);
                });
              }}
            />

            {/* SEO Section */}
            <Card>
              <CardHeader>
                <CardTitle>SEO Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="metaTitle">Meta Title</Label>
                    <span className={`text-xs ${
                      metaTitle.length >= 50 && metaTitle.length <= 60 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`}>
                      {60 - metaTitle.length} chars remaining (optimal: 50-60)
                    </span>
                  </div>
                  <Input
                    id="metaTitle"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder={title || "SEO title for search engines"}
                    className="mt-1"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="metaDescription">Meta Description</Label>
                    <span className={`text-xs ${
                      metaDescription.length >= 150 && metaDescription.length <= 160 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`}>
                      {160 - metaDescription.length} chars remaining (optimal: 150-160)
                    </span>
                  </div>
                  <Textarea
                    id="metaDescription"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="SEO description for search engines"
                    rows={3}
                    className="mt-1"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="metaKeywords">Keywords</Label>
                    <span className="text-xs text-muted-foreground">
                      {metaKeywords.split(',').filter(k => k.trim()).length} keywords (optimal: 5-7)
                    </span>
                  </div>
                  <Input
                    id="metaKeywords"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    placeholder="radar, speed, baseball, training"
                    className="mt-1"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Recommended Products */}
            <Card>
              <CardHeader>
                <CardTitle>Recommended Products</CardTitle>
              </CardHeader>
              <CardContent>
                {products && products.length > 0 ? (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {products.map((product: any) => {
                      let images: string[] = [];
                      try {
                        images = product.images ? JSON.parse(product.images) : [];
                      } catch {
                        images = product.images ? [product.images] : [];
                      }
                      
                      return (
                        <div key={product.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded">
                          <Checkbox
                            checked={selectedProducts.includes(product.id)}
                            onCheckedChange={() => toggleProduct(product.id)}
                          />
                          {images[0] ? (
                            <img
                              src={images[0]}
                              alt={product.name}
                              className="w-12 h-12 object-cover rounded"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded flex items-center justify-center text-xs text-muted-foreground">
                              No img
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{product.name}</p>
                            <p className="text-sm text-muted-foreground">${product.price}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No products available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* RIGHT: Live Preview */}
        <div className="overflow-y-auto bg-muted/30">
          <div className="sticky top-0 bg-background border-b px-6 py-3 z-10">
            <h2 className="font-semibold">Live Preview</h2>
          </div>
          <div className="p-6">
            <div className="max-w-4xl mx-auto bg-background rounded-lg shadow-lg overflow-hidden">
              {/* Preview Hero Image */}
              {featuredImage && (
                <img
                  src={featuredImage}
                  alt={title}
                  className="w-full h-64 object-cover"
                />
              )}

              {/* Preview Content */}
              <div className="p-8">
                <h1 className="text-4xl font-bold mb-4">{title || "Your Title Here"}</h1>
                {excerpt && (
                  <p className="text-lg text-muted-foreground mb-6">{excerpt}</p>
                )}
                <div className="prose prose-blue max-w-none">
                  {subtitle && <h2 className="text-2xl font-bold mt-6 mb-3">{subtitle}</h2>}
                  {introduction && <p className="text-base mb-6">{introduction}</p>}
                  
                  {safetyApplications && (
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold mb-3">Safety Applications</h3>
                      <ul className="list-disc pl-6 space-y-2">
                        {safetyApplications.split('\n').filter(l => l.trim()).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {keyBenefits && (
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold mb-3">Key Benefits</h3>
                      <ul className="list-disc pl-6 space-y-2">
                        {keyBenefits.split('\n').filter(l => l.trim()).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {features && (
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold mb-3">Features</h3>
                      <ul className="list-disc pl-6 space-y-2">
                        {features.split('\n').filter(l => l.trim()).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {idealProductsText && (
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold mb-3">Ideal Products</h3>
                      <p>{idealProductsText}</p>
                    </div>
                  )}
                  
                  {!subtitle && !introduction && !safetyApplications && !keyBenefits && !features && !idealProductsText && (
                    <p className="text-muted-foreground italic">Start filling in the content fields to see preview...</p>
                  )}
                </div>

                {/* Preview Recommended Products */}
                {selectedProducts.length > 0 && products && (
                  <div className="mt-12 p-6 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <h2 className="text-2xl font-bold mb-6">Recommended Equipment for This Application</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {selectedProducts.slice(0, 3).map((productId) => {
                        const product = products.find((p: any) => p.id === productId);
                        if (!product) return null;
                        
                        let images: string[] = [];
                        try {
                          images = product.images ? JSON.parse(product.images) : [];
                        } catch (e) {
                          images = product.images ? [product.images] : [];
                        }
                        return (
                          <div key={product.id} className="bg-white dark:bg-gray-900 rounded-lg p-4 shadow">
                            {images[0] ? (
                              <img
                                src={images[0]}
                                alt={product.name}
                                className="w-full h-32 object-cover rounded mb-3"
                                onError={(e) => {
                                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="128" viewBox="0 0 200 128"%3E%3Crect fill="%23f3f4f6" width="200" height="128"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%239ca3af"%3ENo Image%3C/text%3E%3C/svg%3E';
                                }}
                              />
                            ) : (
                              <div className="w-full h-32 bg-gray-100 dark:bg-gray-800 rounded mb-3 flex items-center justify-center text-sm text-muted-foreground">
                                No Image
                              </div>
                            )}
                            <h3 className="font-semibold mb-1">{product.name}</h3>
                            <p className="text-lg font-bold text-blue-600 mb-2">${product.price}</p>
                            <Button size="sm" className="w-full">View Product</Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
