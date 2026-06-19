import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Upload, X, Search, Loader2 } from "lucide-react";

interface MediaLibraryModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (urls: string[]) => void;
  multiSelect?: boolean;
}

export default function MediaLibraryModal({ open, onClose, onSelect, multiSelect = true }: MediaLibraryModalProps) {
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data: mediaItems, refetch } = trpc.mediaLibrary.getAllMedia.useQuery(undefined, {
    enabled: open
  });
  
  const uploadToLibraryMutation = trpc.mediaLibrary.uploadToLibrary.useMutation();
  const deleteFromLibraryMutation = trpc.mediaLibrary.deleteFromLibrary.useMutation();

  const filteredItems = mediaItems?.filter(item =>
    item.filename.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      for (const file of Array.from(files)) {
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        const base64Data = await base64Promise;

        await uploadToLibraryMutation.mutateAsync({
          fileName: file.name,
          fileData: base64Data,
          contentType: file.type,
          size: file.size,
        });
      }

      toast.success(`${files.length} image(s) uploaded to library`);
      refetch();
    } catch (error) {
      toast.error("Failed to upload images");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this image from the library?")) return;

    try {
      await deleteFromLibraryMutation.mutateAsync({ id });
      toast.success("Image deleted from library");
      refetch();
    } catch (error) {
      toast.error("Failed to delete image");
    }
  };

  const toggleSelection = (url: string) => {
    if (multiSelect) {
      setSelectedUrls(prev =>
        prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]
      );
    } else {
      setSelectedUrls([url]);
    }
  };

  const handleConfirm = () => {
    onSelect(selectedUrls);
    setSelectedUrls([]);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Media Library</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* Search and Upload */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search images..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <label className="cursor-pointer">
              <Button type="button" disabled={uploading} asChild>
                <span>
                  {uploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
                  <span className="ml-2">Upload</span>
                </span>
              </Button>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Image Gallery */}
          <div className="flex-1 overflow-y-auto border rounded-md p-4">
            {filteredItems.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                {searchTerm ? "No images found" : "No images in library. Upload some images to get started."}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-4">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className={`relative group cursor-pointer border-2 rounded-lg overflow-hidden ${
                      selectedUrls.includes(item.url) ? "border-primary" : "border-transparent"
                    }`}
                    onClick={() => toggleSelection(item.url)}
                  >
                    <img
                      src={item.url}
                      alt={item.filename}
                      className="w-full h-32 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item.id);
                        }}
                        className="h-8 w-8 p-0"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                    {selectedUrls.includes(item.url) && (
                      <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                        ✓
                      </div>
                    )}
                    <div className="p-2 bg-background">
                      <p className="text-xs truncate" title={item.filename}>{item.filename}</p>
                      <p className="text-xs text-muted-foreground">{(item.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleConfirm} disabled={selectedUrls.length === 0}>
            Add Selected ({selectedUrls.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
