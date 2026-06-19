import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Eye, Plus, Trash2, GripVertical, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

type EntityType = "page" | "product" | "application" | "sport";

interface SelectedEntity {
  type: EntityType;
  id?: number;
  slug?: string;
  name: string;
}

interface SEOSection {
  id?: number;
  heading: string;
  content: string;
  sectionOrder: number;
}

export default function SEOManager() {
  const [, setLocation] = useLocation();
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(null);
  const [activeTab, setActiveTab] = useState("meta");
  const [isSaving, setIsSaving] = useState(false);
  
  // SEO Data State
  const [seoH1, setSeoH1] = useState("");
  const [seoMetaTitle, setSeoMetaTitle] = useState("");
  const [seoMetaDescription, setSeoMetaDescription] = useState("");
  const [seoPrimaryKeyword, setSeoPrimaryKeyword] = useState("");
  const [seoSecondaryKeywords, setSeoSecondaryKeywords] = useState("");
  const [seoLongTailKeywords, setSeoLongTailKeywords] = useState("");
  const [seoHiddenKeywords, setSeoHiddenKeywords] = useState("");
  const [seoImages, setSeoImages] = useState("");
  const [seoVideos, setSeoVideos] = useState<string[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [draggedVideoIndex, setDraggedVideoIndex] = useState<number | null>(null);
  const [sections, setSections] = useState<SEOSection[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Fetch all products for selection
  const { data: products } = trpc.products.getAll.useQuery();
  
  // Fetch all application notes for selection
  const { data: applicationNotes } = trpc.applicationNotes.getAll.useQuery();
  
  // Fetch all sports for selection
  const { data: sports } = trpc.sportDescriptions.getAll.useQuery();
  
  // Fetch sport SEO data when sport is selected
  const { data: sportSeoData, refetch: refetchSportSEO } = trpc.sportDescriptions.get.useQuery(
    { sportName: selectedEntity?.name! },
    { enabled: selectedEntity?.type === "sport" && !!selectedEntity?.name }
  );
  
  // Sport SEO mutation
  const updateSportSEOMutation = trpc.sportDescriptions.updateSEO.useMutation();
  
  // Fetch SEO data when product is selected
  const { data: seoData, refetch: refetchSEO } = trpc.seo.getProductSEO.useQuery(
    { productId: selectedEntity?.id! },
    { enabled: selectedEntity?.type === "product" && !!selectedEntity?.id }
  );
  
  // Fetch static page SEO data when page is selected
  const { data: staticPageSeoData, refetch: refetchStaticPageSEO } = trpc.seo.getStaticPageSEO.useQuery(
    { pageSlug: selectedEntity?.slug! },
    { enabled: selectedEntity?.type === "page" && !!selectedEntity?.slug }
  );
  
  // Fetch SEO sections
  const { data: seoSections, refetch: refetchSections } = trpc.seo.getSections.useQuery(
    { productId: selectedEntity?.id! },
    { enabled: selectedEntity?.type === "product" && !!selectedEntity?.id }
  );
  
  // Fetch sport SEO sections
  const { data: sportSeoSections, refetch: refetchSportSections } = trpc.sportDescriptions.getSections.useQuery(
    { sportDescriptionId: selectedEntity?.id! },
    { enabled: selectedEntity?.type === "sport" && !!selectedEntity?.id }
  );
  
  // Fetch application SEO sections
  const { data: applicationSeoSections, refetch: refetchApplicationSections } = trpc.applicationNotes.getSections.useQuery(
    { applicationNoteId: selectedEntity?.id! },
    { enabled: selectedEntity?.type === "application" && !!selectedEntity?.id }
  );

  // Mutations
  const updateSEOMutation = trpc.seo.updateProductSEO.useMutation();
  const updateStaticPageSEOMutation = trpc.seo.updateStaticPageSEO.useMutation();
  const createSectionMutation = trpc.seo.createSection.useMutation();
  const updateSectionMutation = trpc.seo.updateSection.useMutation();
  const deleteSectionMutation = trpc.seo.deleteSection.useMutation();
  const reorderSectionsMutation = trpc.seo.reorderSections.useMutation();
  
  // Sport section mutations
  const createSportSectionMutation = trpc.sportDescriptions.createSection.useMutation();
  const updateSportSectionMutation = trpc.sportDescriptions.updateSection.useMutation();
  const deleteSportSectionMutation = trpc.sportDescriptions.deleteSection.useMutation();
  const reorderSportSectionsMutation = trpc.sportDescriptions.reorderSections.useMutation();
  
  // Application section mutations
  const createApplicationSectionMutation = trpc.applicationNotes.createSection.useMutation();
  const updateApplicationSectionMutation = trpc.applicationNotes.updateSection.useMutation();
  const deleteApplicationSectionMutation = trpc.applicationNotes.deleteSection.useMutation();
  const reorderApplicationSectionsMutation = trpc.applicationNotes.reorderSections.useMutation();

  const staticPages = [
    { slug: "home", name: "Home Page" },
    { slug: "products", name: "Products Page" },
    { slug: "about", name: "About Page" },
    { slug: "contact", name: "Contact Page" },
    { slug: "documentation", name: "Documentation Page" },
    { slug: "applications", name: "Applications Page" },
    { slug: "faq", name: "FAQ Page" },
    { slug: "reviews", name: "Reviews Page" },
  ];

  // Load SEO data when it's fetched
  useEffect(() => {
    if (seoData) {
      setSeoH1(seoData.seoH1 || "");
      setSeoMetaTitle(seoData.seoMetaTitle || "");
      setSeoMetaDescription(seoData.seoMetaDescription || "");
      setSeoPrimaryKeyword(seoData.seoPrimaryKeyword || "");
      setSeoSecondaryKeywords(Array.isArray(seoData.seoSecondaryKeywords) ? seoData.seoSecondaryKeywords.join(", ") : (seoData.seoSecondaryKeywords || ""));
      setSeoLongTailKeywords(Array.isArray(seoData.seoLongTailKeywords) ? seoData.seoLongTailKeywords.join(", ") : (seoData.seoLongTailKeywords || ""));
      setSeoHiddenKeywords(Array.isArray(seoData.seoHiddenKeywords) ? seoData.seoHiddenKeywords.join(", ") : (seoData.seoHiddenKeywords || ""));
      setSeoImages(Array.isArray(seoData.images) ? seoData.images.join(", ") : (seoData.images || ""));
      // Load videos array
      if (seoData.videos) {
        const videosArray = Array.isArray(seoData.videos) ? seoData.videos : JSON.parse(seoData.videos || '[]');
        setSeoVideos(videosArray);
      } else {
        setSeoVideos([]);
      }
    }
  }, [seoData]);
  
  // Load static page SEO data when it's fetched
  useEffect(() => {
    if (staticPageSeoData) {
      setSeoH1(staticPageSeoData.seoH1 || "");
      setSeoMetaTitle(staticPageSeoData.seoMetaTitle || "");
      setSeoMetaDescription(staticPageSeoData.seoMetaDescription || "");
      setSeoPrimaryKeyword(staticPageSeoData.seoPrimaryKeyword || "");
      setSeoSecondaryKeywords(Array.isArray(staticPageSeoData.seoSecondaryKeywords) ? staticPageSeoData.seoSecondaryKeywords.join(", ") : (staticPageSeoData.seoSecondaryKeywords || ""));
      setSeoLongTailKeywords(Array.isArray(staticPageSeoData.seoLongTailKeywords) ? staticPageSeoData.seoLongTailKeywords.join(", ") : (staticPageSeoData.seoLongTailKeywords || ""));
      setSeoHiddenKeywords(Array.isArray(staticPageSeoData.seoHiddenKeywords) ? staticPageSeoData.seoHiddenKeywords.join(", ") : (staticPageSeoData.seoHiddenKeywords || ""));
      setSeoImages(""); // Static pages don't have images in SEO
      setSeoVideos([]);
    }
  }, [staticPageSeoData]);
  
  // Load sport SEO data when it's fetched
  useEffect(() => {
    if (sportSeoData) {
      setSeoH1(sportSeoData.seoH1 || "");
      setSeoMetaTitle(sportSeoData.seoMetaTitle || "");
      setSeoMetaDescription(sportSeoData.seoMetaDescription || "");
      setSeoPrimaryKeyword(sportSeoData.seoPrimaryKeyword || "");
      setSeoSecondaryKeywords(Array.isArray(sportSeoData.seoSecondaryKeywords) ? sportSeoData.seoSecondaryKeywords.join(", ") : (sportSeoData.seoSecondaryKeywords ? JSON.parse(sportSeoData.seoSecondaryKeywords).join(", ") : ""));
      setSeoLongTailKeywords(Array.isArray(sportSeoData.seoLongTailKeywords) ? sportSeoData.seoLongTailKeywords.join(", ") : (sportSeoData.seoLongTailKeywords ? JSON.parse(sportSeoData.seoLongTailKeywords).join(", ") : ""));
      setSeoHiddenKeywords(Array.isArray(sportSeoData.seoHiddenKeywords) ? sportSeoData.seoHiddenKeywords.join(", ") : (sportSeoData.seoHiddenKeywords ? JSON.parse(sportSeoData.seoHiddenKeywords).join(", ") : ""));
      setSeoImages(""); // Sports don't have images in SEO
      setSeoVideos([]);
    }
  }, [sportSeoData]);

  // Load sections when they're fetched
  useEffect(() => {
    if (seoSections) {
      setSections(seoSections.map(s => ({
        id: s.id,
        heading: s.heading,
        content: s.content,
        sectionOrder: s.sectionOrder,
      })));
    }
  }, [seoSections]);
  
  // Load sport sections when they're fetched
  useEffect(() => {
    if (sportSeoSections) {
      setSections(sportSeoSections.map(s => ({
        id: s.id,
        heading: s.heading,
        content: s.content,
        sectionOrder: s.sectionOrder,
      })));
    }
  }, [sportSeoSections]);
  
  // Load application sections when they're fetched
  useEffect(() => {
    if (applicationSeoSections) {
      setSections(applicationSeoSections.map(s => ({
        id: s.id,
        heading: s.heading,
        content: s.content,
        sectionOrder: s.sectionOrder,
      })));
    }
  }, [applicationSeoSections]);

  const handleSelectEntity = (entity: SelectedEntity) => {
    setSelectedEntity(entity);
    setActiveTab("meta");
    // Don't reset state - let useEffect handle loading data
  };

  const handleSave = async () => {
    if (!selectedEntity) return;
    
    // Validation warnings
    const warnings: string[] = [];
    
    if (seoMetaTitle.length < 30 || seoMetaTitle.length > 60) {
      warnings.push(`Meta Title is ${seoMetaTitle.length} characters (optimal: 30-60)`);
    }
    
    if (seoMetaDescription.length < 120 || seoMetaDescription.length > 160) {
      warnings.push(`Meta Description is ${seoMetaDescription.length} characters (optimal: 120-160)`);
    }
    
    const secondaryCount = seoSecondaryKeywords.split(',').filter(k => k.trim()).length;
    if (secondaryCount > 7) {
      warnings.push(`Secondary Keywords: ${secondaryCount} keywords (recommended: 5-7 maximum)`);
    }
    
    const longTailCount = seoLongTailKeywords.split(',').filter(k => k.trim()).length;
    if (longTailCount > 5) {
      warnings.push(`Long-Tail Keywords: ${longTailCount} phrases (recommended: 3-5 maximum)`);
    }
    
    const hiddenCount = seoHiddenKeywords.split(',').filter(k => k.trim()).length;
    if (hiddenCount > 15) {
      warnings.push(`Hidden Keywords: ${hiddenCount} keywords (recommended: 10-15 maximum)`);
    }
    
    // Show confirmation if there are warnings
    if (warnings.length > 0) {
      const message = `The following fields are outside optimal SEO ranges:\n\n${warnings.join('\n')}\n\nThis may negatively impact search engine rankings. Do you want to continue?`;
      if (!window.confirm(message)) {
        return;
      }
    }
    
    // Handle sport save
    if (selectedEntity.type === "sport" && selectedEntity.name) {
      setIsSaving(true);
      try {
        await updateSportSEOMutation.mutateAsync({
          sportName: selectedEntity.name,
          seoH1,
          seoMetaTitle,
          seoMetaDescription,
          seoPrimaryKeyword,
          seoSecondaryKeywords,
          seoLongTailKeywords,
          seoHiddenKeywords,
        });
        await refetchSportSEO();
        toast.success("Sport SEO updated successfully");
      } catch (error) {
        toast.error("Failed to update sport SEO");
      } finally {
        setIsSaving(false);
      }
      return;
    }
    
    // Handle static page save
    if (selectedEntity.type === "page" && selectedEntity.slug) {
      setIsSaving(true);
      try {
        await updateStaticPageSEOMutation.mutateAsync({
          pageSlug: selectedEntity.slug,
          seoH1,
          seoMetaTitle,
          seoMetaDescription,
          seoPrimaryKeyword,
          seoSecondaryKeywords,
          seoLongTailKeywords,
          seoHiddenKeywords,
        });
        await refetchStaticPageSEO();
        toast.success("Static page SEO updated successfully");
      } catch (error) {
        toast.error("Failed to update static page SEO");
      } finally {
        setIsSaving(false);
      }
      return;
    }
    
    // Handle product save
    if (selectedEntity.type !== "product" || !selectedEntity.id) return;
    
    setIsSaving(true);
    try {
      await updateSEOMutation.mutateAsync({
        productId: selectedEntity.id,
        seoH1,
        seoMetaTitle,
        seoMetaDescription,
        seoPrimaryKeyword,
        seoSecondaryKeywords,
        seoLongTailKeywords,
        seoHiddenKeywords,
        images: seoImages,
        videos: seoVideos,
      });
      
      toast.success("SEO data saved successfully");
      refetchSEO();
    } catch (error) {
      toast.error("Failed to save SEO data");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSection = async () => {
    if (!selectedEntity || !selectedEntity.id) return;
    
    // Only allow sections for products, sports, and applications
    if (selectedEntity.type !== "product" && selectedEntity.type !== "sport" && selectedEntity.type !== "application") return;
    
    const newSection: SEOSection = {
      heading: "",
      content: "",
      sectionOrder: sections.length,
    };
    
    setSections([...sections, newSection]);
  };

  const handleUpdateSection = (index: number, field: keyof SEOSection, value: string) => {
    const updated = [...sections];
    updated[index] = { ...updated[index], [field]: value };
    setSections(updated);
  };

  const handleSaveSection = async (index: number) => {
    if (!selectedEntity || !selectedEntity.id) return;
    if (selectedEntity.type !== "product" && selectedEntity.type !== "sport" && selectedEntity.type !== "application") return;
    
    const section = sections[index];
    try {
      if (selectedEntity.type === "application") {
        // Application section handling
        if (section.id) {
          // Update existing
          await updateApplicationSectionMutation.mutateAsync({
            id: section.id,
            heading: section.heading,
            content: section.content,
          });
        } else {
          // Create new
          const result = await createApplicationSectionMutation.mutateAsync({
            applicationNoteId: selectedEntity.id,
            heading: section.heading,
            content: section.content,
            sectionOrder: section.sectionOrder,
          });
          
          // Update with new ID
          const updated = [...sections];
          updated[index] = { ...updated[index], id: result };
          setSections(updated);
        }
        toast.success("Section saved");
        refetchApplicationSections();
      } else if (selectedEntity.type === "sport") {
        // Sport section handling
        if (section.id) {
          // Update existing
          await updateSportSectionMutation.mutateAsync({
            id: section.id,
            heading: section.heading,
            content: section.content,
          });
        } else {
          // Create new
          const result = await createSportSectionMutation.mutateAsync({
            sportDescriptionId: selectedEntity.id,
            heading: section.heading,
            content: section.content,
            sectionOrder: section.sectionOrder,
          });
          
          // Update with new ID
          const updated = [...sections];
          updated[index] = { ...updated[index], id: result };
          setSections(updated);
        }
        toast.success("Section saved");
        refetchSportSections();
      } else {
        // Product section handling
        if (section.id) {
          // Update existing
          await updateSectionMutation.mutateAsync({
            id: section.id,
            heading: section.heading,
            content: section.content,
          });
        } else {
          // Create new
          const result = await createSectionMutation.mutateAsync({
            productId: selectedEntity.id,
            heading: section.heading,
            content: section.content,
            sectionOrder: section.sectionOrder,
          });
          
          // Update with new ID
          const updated = [...sections];
          updated[index] = { ...updated[index], id: result.id };
          setSections(updated);
        }
        toast.success("Section saved");
        refetchSections();
      }
    } catch (error) {
      toast.error("Failed to save section");
      console.error(error);
    }
  };

  const handleDeleteSection = async (index: number) => {
    const section = sections[index];
    
    if (section.id) {
      try {
        if (selectedEntity?.type === "application") {
          await deleteApplicationSectionMutation.mutateAsync({ id: section.id });
        } else if (selectedEntity?.type === "sport") {
          await deleteSportSectionMutation.mutateAsync({ id: section.id });
        } else {
          await deleteSectionMutation.mutateAsync({ id: section.id });
        }
        toast.success("Section deleted");
      } catch (error) {
        toast.error("Failed to delete section");
        console.error(error);
      }
    }
    
    const updated = sections.filter((_, i) => i !== index);
    setSections(updated);
    
    if (selectedEntity?.type === "application") {
      refetchApplicationSections();
    } else if (selectedEntity?.type === "sport") {
      refetchSportSections();
    } else {
      refetchSections();
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const updated = [...sections];
    const draggedItem = updated[draggedIndex];
    updated.splice(draggedIndex, 1);
    updated.splice(index, 0, draggedItem);
    
    // Update section orders
    updated.forEach((section, idx) => {
      section.sectionOrder = idx;
    });
    
    setSections(updated);
    setDraggedIndex(index);
  };

  const handleDragEnd = async () => {
    setDraggedIndex(null);
    
    // Save new order to database
    if (selectedEntity?.id && (selectedEntity.type === "product" || selectedEntity.type === "sport" || selectedEntity.type === "application")) {
      const sectionsWithIds = sections.filter(s => s.id);
      if (sectionsWithIds.length > 0) {
        try {
          if (selectedEntity.type === "application") {
            await reorderApplicationSectionsMutation.mutateAsync({
              sections: sectionsWithIds.map(s => ({ id: s.id!, sectionOrder: s.sectionOrder })),
            });
          } else if (selectedEntity.type === "sport") {
            await reorderSportSectionsMutation.mutateAsync({
              sections: sectionsWithIds.map(s => ({ id: s.id!, sectionOrder: s.sectionOrder })),
            });
          } else {
            await reorderSectionsMutation.mutateAsync({
              sections: sectionsWithIds.map(s => ({ id: s.id!, sectionOrder: s.sectionOrder })),
            });
          }
        } catch (error) {
          console.error("Error reordering sections:", error);
        }
      }
    }
  };

  return (
    <>
      <Header />
      
      <div className="bg-white border-b">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/admin")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Admin
              </Button>
              <div>
                <h1 className="text-2xl font-bold">SEO Manager</h1>
                <p className="text-sm text-muted-foreground">
                  Manage SEO elements for all pages and products
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-6">
        {!selectedEntity ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Pages</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {staticPages.map((page) => (
                  <div
                    key={page.slug}
                    className="flex items-center justify-between p-1.5 border rounded hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSelectEntity({ type: "page", slug: page.slug, name: page.name })}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-100 rounded flex items-center justify-center text-xs">
                        📄
                      </div>
                      <span className="text-sm">{page.name}</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-6 px-2 text-xs">
                      Edit SEO
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Products ({products?.length || 0})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                {products?.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-1.5 border rounded hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSelectEntity({ type: "product", id: product.id, name: product.name })}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-green-100 rounded flex items-center justify-center text-xs">
                        🎯
                      </div>
                      <span className="text-sm">{product.name}</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-6 px-2 text-xs">
                      Edit SEO
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Applications ({applicationNotes?.length || 0})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                {applicationNotes?.map((app: any) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between p-1.5 border rounded hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSelectEntity({ type: "application", id: app.id, slug: app.slug, name: app.title })}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-purple-100 rounded flex items-center justify-center text-xs">
                        📱
                      </div>
                      <span className="text-sm">{app.title}</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-6 px-2 text-xs">
                      Edit SEO
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Sports & Industries ({sports?.length || 0})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                {sports?.map((sport: any) => (
                  <div
                    key={sport.id}
                    className="flex items-center justify-between p-1.5 border rounded hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSelectEntity({ type: "sport", id: sport.id, name: sport.sportName })}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-orange-100 rounded flex items-center justify-center text-xs">
                        ⚾
                      </div>
                      <span className="text-sm">{sport.sportName}</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-6 px-2 text-xs">
                      Edit SEO
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{selectedEntity.name}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {selectedEntity.type === "page" ? "Static Page" : selectedEntity.type === "product" ? "Product" : "Application"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedEntity(null)}
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back to List
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-5">
                      <TabsTrigger value="meta">Meta Info</TabsTrigger>
                      <TabsTrigger value="content">Content</TabsTrigger>
                      <TabsTrigger value="media">Images & Videos</TabsTrigger>
                      <TabsTrigger value="keywords">Keywords</TabsTrigger>
                      <TabsTrigger value="hidden">Hidden Keywords</TabsTrigger>
                    </TabsList>

                    <TabsContent value="meta" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="seoH1">H1 Headline</Label>
                        <Input
                          id="seoH1"
                          value={seoH1}
                          onChange={(e) => setSeoH1(e.target.value)}
                          placeholder="Main headline for this page"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="metaTitle">Meta Title</Label>
                        <Input
                          id="metaTitle"
                          value={seoMetaTitle}
                          onChange={(e) => setSeoMetaTitle(e.target.value)}
                          placeholder="Page title for search engines"
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Optimal: 30-60 characters
                          </span>
                          <span className={`font-medium ${
                            seoMetaTitle.length < 30 || seoMetaTitle.length > 60
                              ? 'text-red-600' 
                              : 'text-green-600'
                          }`}>
                            {seoMetaTitle.length}/60 characters ({60 - seoMetaTitle.length} remaining)
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="metaDescription">Meta Description</Label>
                        <Textarea
                          id="metaDescription"
                          value={seoMetaDescription}
                          onChange={(e) => setSeoMetaDescription(e.target.value)}
                          placeholder="Brief description for search results"
                          rows={3}
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Optimal: 120-160 characters
                          </span>
                          <span className={`font-medium ${
                            seoMetaDescription.length < 120 || seoMetaDescription.length > 160
                              ? 'text-red-600' 
                              : 'text-green-600'
                          }`}>
                            {seoMetaDescription.length}/160 characters ({160 - seoMetaDescription.length} remaining)
                          </span>
                        </div>
                      </div>

                      <Button onClick={handleSave} disabled={isSaving}>
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? "Saving..." : "Save Meta Info"}
                      </Button>
                    </TabsContent>

                    <TabsContent value="content" className="space-y-4 mt-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">H2 Content Sections</h3>
                        <Button onClick={handleAddSection} size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Section
                        </Button>
                      </div>

                      {sections.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <AlertCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                          <p>No content sections yet. Click "Add Section" to create one.</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {sections.map((section, index) => (
                            <div
                              key={index}
                              draggable
                              onDragStart={() => handleDragStart(index)}
                              onDragOver={(e) => handleDragOver(e, index)}
                              onDragEnd={handleDragEnd}
                              className="border rounded-lg p-4 space-y-3 bg-white cursor-move hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="h-5 w-5 text-muted-foreground" />
                                <Badge variant="outline">Section {index + 1}</Badge>
                                <div className="ml-auto flex gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => handleSaveSection(index)}
                                  >
                                    <Save className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleDeleteSection(index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <Label>H2 Heading</Label>
                                <Input
                                  value={section.heading}
                                  onChange={(e) => handleUpdateSection(index, "heading", e.target.value)}
                                  placeholder="Section heading"
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>Content</Label>
                                <Textarea
                                  value={section.content}
                                  onChange={(e) => handleUpdateSection(index, "content", e.target.value)}
                                  placeholder="Section content"
                                  rows={4}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="media" className="space-y-4 mt-4">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Current Product Images</Label>
                          {seoData?.images && Array.isArray(seoData.images) && seoData.images.length > 0 ? (
                            <div className="grid grid-cols-3 gap-4">
                              {seoData.images.map((img: string, idx: number) => (
                                <div key={idx} className="relative group">
                                  <img src={img} alt={`Product ${idx + 1}`} className="w-full h-32 object-contain bg-gray-50 rounded border" />
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => {
                                      const images = [...seoData.images];
                                      images.splice(idx, 1);
                                      setSeoImages(images.join(', '));
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">No images uploaded yet</p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="imageUpload">Upload New Images</Label>
                          <Input
                            id="imageUpload"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={async (e) => {
                              const files = e.target.files;
                              if (!files || files.length === 0) return;
                              
                              setIsSaving(true);
                              try {
                                const uploadedUrls: string[] = [];
                                
                                for (const file of Array.from(files)) {
                                  const formData = new FormData();
                                  formData.append('file', file);
                                  
                                  const response = await fetch('/api/upload-image', {
                                    method: 'POST',
                                    body: formData,
                                  });
                                  
                                  if (response.ok) {
                                    const data = await response.json();
                                    uploadedUrls.push(data.url);
                                  }
                                }
                                
                                // Append to existing images
                                const existingImages = seoImages ? seoImages.split(',').map(s => s.trim()).filter(s => s) : [];
                                const allImages = [...existingImages, ...uploadedUrls];
                                setSeoImages(allImages.join(', '));
                                
                                toast.success(`${uploadedUrls.length} image(s) uploaded successfully`);
                              } catch (error) {
                                toast.error('Failed to upload images');
                              } finally {
                                setIsSaving(false);
                                e.target.value = ''; // Reset file input
                              }
                            }}
                          />
                          <p className="text-xs text-muted-foreground">
                            Upload product images (JPG, PNG, WebP). Multiple files supported.
                          </p>
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label>Product Videos</Label>
                            <Badge variant="secondary">{seoVideos.length} video(s)</Badge>
                          </div>
                          
                          {seoVideos.length > 0 && (
                            <div className="space-y-2">
                              {seoVideos.map((videoUrl, idx) => (
                                <div
                                  key={idx}
                                  draggable
                                  onDragStart={() => setDraggedVideoIndex(idx)}
                                  onDragEnd={() => setDraggedVideoIndex(null)}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    if (draggedVideoIndex === null || draggedVideoIndex === idx) return;
                                    
                                    const newVideos = [...seoVideos];
                                    const draggedVideo = newVideos[draggedVideoIndex];
                                    newVideos.splice(draggedVideoIndex, 1);
                                    newVideos.splice(idx, 0, draggedVideo);
                                    setSeoVideos(newVideos);
                                    setDraggedVideoIndex(idx);
                                  }}
                                  className={`flex items-center gap-2 p-3 border rounded-lg transition-all ${
                                    draggedVideoIndex === idx ? 'opacity-50 scale-95' : 'opacity-100 scale-100'
                                  } cursor-move hover:border-primary/50`}
                                >
                                  <GripVertical className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{videoUrl}</p>
                                    {(videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) && (
                                      <p className="text-xs text-muted-foreground">YouTube Video</p>
                                    )}
                                    {videoUrl.includes('vimeo.com') && (
                                      <p className="text-xs text-muted-foreground">Vimeo Video</p>
                                    )}
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => window.open(videoUrl, '_blank')}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => {
                                      const updated = seoVideos.filter((_, i) => i !== idx);
                                      setSeoVideos(updated);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                          
                          <div className="flex gap-2">
                            <Input
                              placeholder="Enter YouTube, Vimeo, or direct video URL"
                              value={newVideoUrl}
                              onChange={(e) => setNewVideoUrl(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && newVideoUrl.trim()) {
                                  setSeoVideos([...seoVideos, newVideoUrl.trim()]);
                                  setNewVideoUrl('');
                                }
                              }}
                            />
                            <Button
                              onClick={() => {
                                if (newVideoUrl.trim()) {
                                  setSeoVideos([...seoVideos, newVideoUrl.trim()]);
                                  setNewVideoUrl('');
                                }
                              }}
                              disabled={!newVideoUrl.trim()}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Video
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Add product demonstration videos, tutorials, or reviews. Supports YouTube, Vimeo, and direct video links.
                          </p>
                        </div>

                        <Button onClick={handleSave} disabled={isSaving}>
                          <Save className="h-4 w-4 mr-2" />
                          {isSaving ? "Saving..." : "Save Media"}
                        </Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="keywords" className="space-y-4 mt-4">
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                        <h4 className="font-semibold text-sm mb-2">SEO Keyword Guidelines:</h4>
                        <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                          <li><strong>Primary Keyword:</strong> 1 main keyword (2-4 words recommended)</li>
                          <li><strong>Secondary Keywords:</strong> 5-7 keywords maximum for best results</li>
                          <li><strong>Long-Tail Keywords:</strong> 3-5 specific phrases (4-8 words each)</li>
                          <li>Keep keywords relevant and natural - avoid keyword stuffing</li>
                          <li>Use commas to separate multiple keywords</li>
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="primaryKeyword">Primary Keyword</Label>
                        <Input
                          id="primaryKeyword"
                          value={seoPrimaryKeyword}
                          onChange={(e) => setSeoPrimaryKeyword(e.target.value)}
                          placeholder="Main target keyword for this product"
                        />
                        <p className="text-xs text-muted-foreground">
                          The main keyword you want this product to rank for (recommended: 2-4 words)
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="secondaryKeywords">Secondary Keywords</Label>
                        <Textarea
                          id="secondaryKeywords"
                          value={seoSecondaryKeywords}
                          onChange={(e) => setSeoSecondaryKeywords(e.target.value)}
                          placeholder="Enter keywords separated by commas"
                          rows={3}
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Related keywords and variations (e.g., "speed radar gun, baseball radar, velocity meter")
                          </span>
                          <span className={`font-medium ${
                            seoSecondaryKeywords.split(',').filter(k => k.trim()).length > 7 
                              ? 'text-red-600' 
                              : seoSecondaryKeywords.split(',').filter(k => k.trim()).length >= 5
                              ? 'text-green-600'
                              : 'text-muted-foreground'
                          }`}>
                            {seoSecondaryKeywords.split(',').filter(k => k.trim()).length} keywords (5-7 recommended)
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="longTailKeywords">Long-Tail Keywords</Label>
                        <Textarea
                          id="longTailKeywords"
                          value={seoLongTailKeywords}
                          onChange={(e) => setSeoLongTailKeywords(e.target.value)}
                          placeholder="Enter long-tail keywords separated by commas"
                          rows={3}
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            Specific phrases (e.g., "professional baseball radar gun for coaches", "accurate speed measurement device")
                          </span>
                          <span className={`font-medium ${
                            seoLongTailKeywords.split(',').filter(k => k.trim()).length > 5 
                              ? 'text-red-600' 
                              : seoLongTailKeywords.split(',').filter(k => k.trim()).length >= 3
                              ? 'text-green-600'
                              : 'text-muted-foreground'
                          }`}>
                            {seoLongTailKeywords.split(',').filter(k => k.trim()).length} phrases (3-5 recommended)
                          </span>
                        </div>
                      </div>

                      <Button onClick={handleSave} disabled={isSaving}>
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? "Saving..." : "Save Keywords"}
                      </Button>
                    </TabsContent>

                    <TabsContent value="hidden" className="space-y-4 mt-4">
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          Hidden Keywords Guidelines:
                        </h4>
                        <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                          <li><strong>Recommended:</strong> 10-15 hidden keywords maximum</li>
                          <li><strong>Purpose:</strong> Help search engines understand context without visible display</li>
                          <li>Include synonyms, common misspellings, and related terms</li>
                          <li>Add industry-specific terminology and model numbers</li>
                          <li><strong>Warning:</strong> Too many keywords can hurt SEO rankings</li>
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="hiddenKeywords">Hidden SEO Keywords</Label>
                        <Textarea
                          id="hiddenKeywords"
                          value={seoHiddenKeywords}
                          onChange={(e) => setSeoHiddenKeywords(e.target.value)}
                          placeholder="Enter hidden keywords separated by commas"
                          rows={6}
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            These keywords help search engines but won't be visible to users
                          </span>
                          <span className={`font-medium ${
                            seoHiddenKeywords.split(',').filter(k => k.trim()).length > 15 
                              ? 'text-red-600' 
                              : seoHiddenKeywords.split(',').filter(k => k.trim()).length >= 10
                              ? 'text-green-600'
                              : 'text-muted-foreground'
                          }`}>
                            {seoHiddenKeywords.split(',').filter(k => k.trim()).length} keywords (10-15 recommended)
                          </span>
                        </div>
                      </div>

                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="font-semibold text-sm mb-2">Best Practices:</h4>
                        <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                          <li>Include common misspellings and variations</li>
                          <li>Add industry-specific terminology</li>
                          <li>Include brand names and model numbers</li>
                          <li>Add location-based keywords if relevant</li>
                          <li>Keep keywords relevant to avoid penalties</li>
                        </ul>
                      </div>

                      <Button onClick={handleSave} disabled={isSaving}>
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? "Saving..." : "Save Hidden Keywords"}
                      </Button>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className="sticky top-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Live Preview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 text-sm">
                    {seoH1 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">H1 Headline:</p>
                        <h1 className="text-2xl font-bold">{seoH1}</h1>
                      </div>
                    )}
                    
                    {seoMetaTitle && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Meta Title:</p>
                        <p className="font-semibold text-blue-600">{seoMetaTitle}</p>
                      </div>
                    )}
                    
                    {seoMetaDescription && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Meta Description:</p>
                        <p className="text-sm text-gray-700">{seoMetaDescription}</p>
                      </div>
                    )}
                    
                    {sections.map((section, index) => (
                      <div key={index} className="space-y-2">
                        {section.heading && (
                          <h2 className="text-xl font-semibold">{section.heading}</h2>
                        )}
                        {section.content && (
                          <p className="text-sm text-gray-700">{section.content}</p>
                        )}
                      </div>
                    ))}
                    
                    {!seoH1 && sections.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center">
                        Preview will show here as you edit
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </>
  );
}
