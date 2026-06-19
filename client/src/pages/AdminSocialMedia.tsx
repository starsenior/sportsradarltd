import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, GripVertical, ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Link } from 'wouter';
import { toast } from 'sonner';

const PLATFORMS = [
  { value: 'facebook', label: 'Facebook', icon: 'facebook' },
  { value: 'twitter', label: 'Twitter / X', icon: 'twitter' },
  { value: 'linkedin', label: 'LinkedIn', icon: 'linkedin' },
  { value: 'instagram', label: 'Instagram', icon: 'instagram' },
  { value: 'youtube', label: 'YouTube', icon: 'youtube' },
  { value: 'tiktok', label: 'TikTok', icon: 'tiktok' },
  { value: 'pinterest', label: 'Pinterest', icon: 'pinterest' },
  { value: 'reddit', label: 'Reddit', icon: 'reddit' },
];

export default function AdminSocialMedia() {

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: links = [], refetch } = trpc.socialMediaLinks.getAll.useQuery();
  const createMutation = trpc.socialMediaLinks.create.useMutation();
  const updateMutation = trpc.socialMediaLinks.update.useMutation();
  const deleteMutation = trpc.socialMediaLinks.delete.useMutation();

  const [formData, setFormData] = useState({
    platform: '',
    url: '',
    icon: '',
    isActive: true,
  });

  const resetForm = () => {
    setFormData({
      platform: '',
      url: '',
      icon: '',
      isActive: true,
    });
    setEditingId(null);
  };

  const handleEdit = (link: any) => {
    setFormData({
      platform: link.platform || '',
      url: link.url || '',
      icon: link.icon || '',
      isActive: link.isActive ?? true,
    });
    setEditingId(link.id);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, ...formData });
        toast.success('Social media link updated successfully');
      } else {
        const nextOrder = links.length > 0 ? Math.max(...links.map((l: any) => l.displayOrder || 0)) + 1 : 1;
        await createMutation.mutateAsync({ ...formData, displayOrder: nextOrder });
        toast.success('Social media link added successfully');
      }
      
      refetch();
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save social media link');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this social media link?')) return;
    
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success('Social media link deleted successfully');
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete social media link');
    }
  };

  const handlePlatformChange = (value: string) => {
    const platform = PLATFORMS.find(p => p.value === value);
    if (platform) {
      setFormData({
        ...formData,
        platform: platform.label,
        icon: platform.icon,
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="container mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Button asChild variant="outline" size="icon">
          <Link href="/admin">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Social Media Links</h1>
          <p className="text-muted-foreground">Manage social media links displayed in the footer</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Link
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit' : 'Add'} Social Media Link</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="platform">Platform *</Label>
                <Select
                  value={PLATFORMS.find(p => p.label === formData.platform)?.value || ''}
                  onValueChange={handlePlatformChange}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map(platform => (
                      <SelectItem key={platform.value} value={platform.value}>
                        {platform.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">Profile URL *</Label>
                <Input
                  id="url"
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://..."
                  required
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
                <Label htmlFor="isActive">Active (show in footer)</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingId ? 'Update' : 'Add'} Link
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="grid gap-4">
        {links.map((link: any) => (
          <Card key={link.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <GripVertical className="h-5 w-5 text-muted-foreground cursor-move" />
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {link.platform}
                      {link.isActive ? (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">Inactive</span>
                      )}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{link.url}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(link)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(link.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}

        {links.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No social media links yet. Add your first one!</p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="mt-6 p-4 bg-muted rounded-lg">
        <h3 className="font-semibold mb-2">💡 Tip</h3>
        <p className="text-sm text-muted-foreground">
          Social media links will appear in the website footer. You can drag and drop to reorder them.
          Only active links will be visible to customers.
        </p>
      </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
