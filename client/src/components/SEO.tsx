import { useEffect } from 'react';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
}

export default function SEO({ 
  title = "Sports Radar Ltd - Professional Speed Measurement Systems",
  description = "Professional radar guns, LED displays, and speed measurement systems since 1991. Free shipping on radar guns and displays. Trusted by law enforcement and sports professionals.",
  keywords = "radar gun, speed radar, sports radar, speed measurement, LED display, traffic radar, baseball radar gun, police radar, speed detector",
  ogImage = "/logo.png",
  ogUrl = "https://www.sportsradarltd.com",
  ogType = "website"
}: SEOProps) {
  useEffect(() => {
    document.title = title;
    
    const metaTags = [
      { name: 'description', content: description },
      { name: 'keywords', content: keywords },
      { name: 'robots', content: 'index, follow' },
      { name: 'author', content: 'Sports Radar Ltd' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
      
      // Open Graph tags
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: ogImage },
      { property: 'og:url', content: ogUrl },
      { property: 'og:type', content: ogType },
      { property: 'og:site_name', content: 'Sports Radar Ltd' },
      { property: 'og:locale', content: 'en_US' },
      
      // Twitter Card tags
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: ogImage },
      { name: 'twitter:site', content: '@SportsRadarLtd' },
    ];

    metaTags.forEach(({ name, property, content }) => {
      const selector = name ? `meta[name="${name}"]` : `meta[property="${property}"]`;
      let meta = document.querySelector(selector);
      
      if (!meta) {
        meta = document.createElement('meta');
        if (name) meta.setAttribute('name', name);
        if (property) meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      
      meta.setAttribute('content', content);
    });
  }, [title, description, keywords, ogImage]);

  return null;
}
