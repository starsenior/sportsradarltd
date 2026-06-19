import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wand2, AlertCircle, CheckCircle2 } from 'lucide-react';

interface SEOData {
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  focusKeyword?: string;
  slug?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

interface SEOEditorProps {
  data: SEOData;
  onChange: (data: SEOData) => void;
  contentType: 'product' | 'category' | 'sport' | 'case-study' | 'blog' | 'rental';
  contentTitle?: string;
  contentDescription?: string;
  onAutoGenerate?: () => void;
}

export default function SEOEditor({ 
  data, 
  onChange, 
  contentType,
  contentTitle = '',
  contentDescription = '',
  onAutoGenerate 
}: SEOEditorProps) {
  const [localData, setLocalData] = useState<SEOData>(data);

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleChange = (field: keyof SEOData, value: string) => {
    const updated = { ...localData, [field]: value };
    setLocalData(updated);
    onChange(updated);
  };

  const getCharacterCount = (text: string | undefined) => text?.length || 0;

  const getTitleStatus = (length: number) => {
    if (length === 0) return { color: 'destructive', text: 'Required' };
    if (length < 50) return { color: 'warning', text: 'Too short' };
    if (length > 60) return { color: 'warning', text: 'Too long' };
    return { color: 'success', text: 'Optimal' };
  };

  const getDescriptionStatus = (length: number) => {
    if (length === 0) return { color: 'destructive', text: 'Required' };
    if (length < 120) return { color: 'warning', text: 'Too short' };
    if (length > 160) return { color: 'warning', text: 'Too long' };
    return { color: 'success', text: 'Optimal' };
  };

  const titleLength = getCharacterCount(localData.metaTitle);
  const descLength = getCharacterCount(localData.metaDescription);
  const titleStatus = getTitleStatus(titleLength);
  const descStatus = getDescriptionStatus(descLength);

  const autoGenerateSEO = () => {
    if (!contentTitle) return;

    // Auto-generate meta title (50-60 chars optimal)
    let metaTitle = contentTitle;
    if (contentType === 'product') {
      metaTitle = `${contentTitle} | Professional Speed Radar | Sports Radar Ltd`;
    } else if (contentType === 'sport') {
      metaTitle = `${contentTitle} Radar Guns & Speed Measurement | Sports Radar Ltd`;
    } else if (contentType === 'blog') {
      metaTitle = `${contentTitle} | Sports Radar Ltd Blog`;
    }
    // Truncate if too long
    if (metaTitle.length > 60) {
      metaTitle = metaTitle.substring(0, 57) + '...';
    }

    // Auto-generate meta description (120-160 chars optimal)
    let metaDescription = contentDescription || '';
    if (!metaDescription && contentType === 'product') {
      metaDescription = `Professional ${contentTitle} for accurate speed measurement. Trusted by coaches, law enforcement, and sports professionals worldwide. Shop now at Sports Radar Ltd.`;
    } else if (!metaDescription && contentType === 'sport') {
      metaDescription = `Discover professional radar guns and speed measurement systems for ${contentTitle}. Accurate, reliable equipment trusted by professionals. Free shipping available.`;
    } else if (!metaDescription && contentType === 'blog') {
      metaDescription = `${contentTitle} - Expert insights and tips from Sports Radar Ltd. Learn about speed measurement technology and applications.`;
    }
    // Truncate if too long
    if (metaDescription.length > 160) {
      metaDescription = metaDescription.substring(0, 157) + '...';
    }

    // Auto-generate keywords based on content type
    let metaKeywords = '';
    if (contentType === 'product') {
      metaKeywords = `${contentTitle}, radar gun, speed measurement, sports radar, professional radar gun, speed gun`;
    } else if (contentType === 'sport') {
      metaKeywords = `${contentTitle} radar gun, ${contentTitle} speed measurement, sports radar, speed gun for ${contentTitle}, professional radar`;
    } else if (contentType === 'blog') {
      metaKeywords = `sports radar, speed measurement, radar technology, ${contentTitle}`;
    }

    // Generate slug from title
    const slug = contentTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const updated = {
      ...localData,
      metaTitle,
      metaDescription,
      metaKeywords,
      slug,
      ogTitle: metaTitle,
      ogDescription: metaDescription,
    };

    setLocalData(updated);
    onChange(updated);
    
    if (onAutoGenerate) {
      onAutoGenerate();
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>SEO Settings</CardTitle>
            <CardDescription>
              Optimize for Google, Bing, and DuckDuckGo search engines
            </CardDescription>
          </div>
          {contentTitle && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={autoGenerateSEO}
            >
              <Wand2 className="mr-2 h-4 w-4" />
              Auto-Generate
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Meta Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="metaTitle">Meta Title *</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {titleLength}/60
              </span>
              <Badge variant={titleStatus.color === 'success' ? 'default' : titleStatus.color === 'warning' ? 'secondary' : 'destructive'}>
                {titleStatus.text}
              </Badge>
            </div>
          </div>
          <Input
            id="metaTitle"
            value={localData.metaTitle || ''}
            onChange={(e) => handleChange('metaTitle', e.target.value)}
            placeholder="Enter page title (50-60 characters)"
            maxLength={70}
          />
          <p className="text-xs text-muted-foreground">
            Appears in search results and browser tabs. Include primary keyword at the beginning.
          </p>
        </div>

        {/* Meta Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="metaDescription">Meta Description *</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {descLength}/160
              </span>
              <Badge variant={descStatus.color === 'success' ? 'default' : descStatus.color === 'warning' ? 'secondary' : 'destructive'}>
                {descStatus.text}
              </Badge>
            </div>
          </div>
          <Textarea
            id="metaDescription"
            value={localData.metaDescription || ''}
            onChange={(e) => handleChange('metaDescription', e.target.value)}
            placeholder="Enter page description (120-160 characters)"
            rows={3}
            maxLength={200}
          />
          <p className="text-xs text-muted-foreground">
            Appears below the title in search results. Compelling description increases click-through rate.
          </p>
        </div>

        {/* Focus Keyword */}
        <div className="space-y-2">
          <Label htmlFor="focusKeyword">Focus Keyword</Label>
          <Input
            id="focusKeyword"
            value={localData.focusKeyword || ''}
            onChange={(e) => handleChange('focusKeyword', e.target.value)}
            placeholder="e.g., baseball radar gun"
          />
          <p className="text-xs text-muted-foreground">
            Primary keyword to target. Use in title, headings, and first 100 words of content.
          </p>
        </div>

        {/* Meta Keywords */}
        <div className="space-y-2">
          <Label htmlFor="metaKeywords">Meta Keywords</Label>
          <Textarea
            id="metaKeywords"
            value={localData.metaKeywords || ''}
            onChange={(e) => handleChange('metaKeywords', e.target.value)}
            placeholder="radar gun, speed measurement, sports radar, professional radar gun"
            rows={2}
          />
          <p className="text-xs text-muted-foreground">
            Comma-separated keywords. Bing and DuckDuckGo still use these. Recommended: 5-10 keywords.
          </p>
        </div>

        {/* URL Slug */}
        <div className="space-y-2">
          <Label htmlFor="slug">URL Slug</Label>
          <Input
            id="slug"
            value={localData.slug || ''}
            onChange={(e) => handleChange('slug', e.target.value)}
            placeholder="product-name-keywords"
          />
          <p className="text-xs text-muted-foreground">
            URL-friendly version. Use hyphens, lowercase, include keywords.
          </p>
        </div>

        {/* Open Graph Settings */}
        <div className="border-t pt-6 space-y-4">
          <h4 className="font-semibold text-sm">Social Media Preview (Open Graph)</h4>
          
          <div className="space-y-2">
            <Label htmlFor="ogTitle">OG Title</Label>
            <Input
              id="ogTitle"
              value={localData.ogTitle || ''}
              onChange={(e) => handleChange('ogTitle', e.target.value)}
              placeholder="Leave empty to use Meta Title"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ogDescription">OG Description</Label>
            <Textarea
              id="ogDescription"
              value={localData.ogDescription || ''}
              onChange={(e) => handleChange('ogDescription', e.target.value)}
              placeholder="Leave empty to use Meta Description"
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ogImage">OG Image URL</Label>
            <Input
              id="ogImage"
              value={localData.ogImage || ''}
              onChange={(e) => handleChange('ogImage', e.target.value)}
              placeholder="https://..."
            />
            <p className="text-xs text-muted-foreground">
              Image shown when shared on social media. Recommended: 1200x630px.
            </p>
          </div>
        </div>

        {/* SEO Tips */}
        <div className="bg-muted p-4 rounded-lg space-y-2">
          <h4 className="font-semibold text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            SEO Best Practices
          </h4>
          <ul className="text-xs space-y-1 text-muted-foreground">
            <li>• Include focus keyword in meta title (preferably at the beginning)</li>
            <li>• Use focus keyword naturally in meta description</li>
            <li>• Bing prioritizes exact keyword matches more than Google</li>
            <li>• Keep meta title under 60 characters to avoid truncation</li>
            <li>• Keep meta description between 120-160 characters</li>
            <li>• Use unique titles and descriptions for each page</li>
            <li>• Include brand name in title for recognition</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
