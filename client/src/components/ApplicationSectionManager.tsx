import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Upload, X, GripVertical } from "lucide-react";
import { toast } from "sonner";

interface Section {
  id?: number;
  title?: string;
  content: string;
  image?: string;
  displayOrder: number;
  productIds: number[];
}

interface Product {
  id: number;
  name: string;
  price: string | number;
  images?: string[];
}

interface ApplicationSectionManagerProps {
  applicationNoteId?: number;
  sections: Section[];
  products: Product[];
  onSectionsChange: (sections: Section[]) => void;
  onUploadImage: (file: File) => Promise<string>;
}

export default function ApplicationSectionManager({
  sections,
  products,
  onSectionsChange,
  onUploadImage,
}: ApplicationSectionManagerProps) {
  const [uploading, setUploading] = useState<number | null>(null);

  const addSection = () => {
    const newSection: Section = {
      content: "",
      displayOrder: sections.length,
      productIds: [],
    };
    onSectionsChange([...sections, newSection]);
  };

  const removeSection = (index: number) => {
    const updated = sections.filter((_, i) => i !== index);
    // Reorder remaining sections
    updated.forEach((section, i) => {
      section.displayOrder = i;
    });
    onSectionsChange(updated);
  };

  const updateSection = (index: number, updates: Partial<Section>) => {
    const updated = [...sections];
    updated[index] = { ...updated[index], ...updates };
    onSectionsChange(updated);
  };

  const toggleProduct = (sectionIndex: number, productId: number) => {
    const section = sections[sectionIndex];
    const productIds = section.productIds.includes(productId)
      ? section.productIds.filter((id) => id !== productId)
      : [...section.productIds, productId];
    updateSection(sectionIndex, { productIds });
  };

  const handleImageUpload = async (sectionIndex: number, file: File) => {
    setUploading(sectionIndex);
    try {
      const imageUrl = await onUploadImage(file);
      updateSection(sectionIndex, { image: imageUrl });
      toast.success("Image uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload image");
    } finally {
      setUploading(null);
    }
  };

  const moveSection = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === sections.length - 1)
    ) {
      return;
    }

    const updated = [...sections];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    
    // Update display orders
    updated.forEach((section, i) => {
      section.displayOrder = i;
    });
    
    onSectionsChange(updated);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Application Sections</CardTitle>
          <Button onClick={addSection} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Section
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Create multiple sections to showcase different scenarios and products
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {sections.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No sections yet. Click "Add Section" to create your first section.</p>
          </div>
        ) : (
          sections.map((section, index) => (
            <Card key={index} className="border-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold">Section {index + 1}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(index, "up")}
                      disabled={index === 0}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(index, "down")}
                      disabled={index === sections.length - 1}
                    >
                      ↓
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSection(index)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Section Image */}
                <div>
                  <Label>Scenario Image</Label>
                  {section.image ? (
                    <div className="relative mt-2">
                      <img
                        src={section.image}
                        alt="Section"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => updateSection(index, { image: "" })}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="mt-2 flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="h-10 w-10 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">
                          {uploading === index ? "Uploading..." : "Click to upload scenario image"}
                        </p>
                      </div>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(index, file);
                        }}
                        disabled={uploading === index}
                      />
                    </label>
                  )}
                </div>

                {/* Section Content */}
                <div>
                  <Label htmlFor={`content-${index}`}>Description</Label>
                  <Textarea
                    id={`content-${index}`}
                    value={section.content}
                    onChange={(e) => updateSection(index, { content: e.target.value })}
                    placeholder="Describe this use case scenario..."
                    rows={4}
                    className="mt-1"
                  />
                </div>

                {/* Product Selection */}
                <div>
                  <Label>Recommended Products (Select 1-3)</Label>
                  {products && products.length > 0 ? (
                    <div className="mt-2 space-y-2 max-h-64 overflow-y-auto border rounded-lg p-3">
                      {products.map((product) => {
                        const images = product.images || [];
                        return (
                          <div
                            key={product.id}
                            className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded"
                          >
                            <Checkbox
                              checked={section.productIds.includes(product.id)}
                              onCheckedChange={() => toggleProduct(index, product.id)}
                              disabled={
                                !section.productIds.includes(product.id) &&
                                section.productIds.length >= 3
                              }
                            />
                            {images[0] && (
                              <img
                                src={images[0]}
                                alt={product.name}
                                className="w-12 h-12 object-cover rounded"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{product.name}</p>
                              <p className="text-sm text-muted-foreground">
                                ${typeof product.price === "string" ? product.price : product.price.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-2">No products available</p>
                  )}
                  {section.productIds.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {section.productIds.length} product(s) selected
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </CardContent>
    </Card>
  );
}
