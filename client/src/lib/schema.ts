import { COMPANY_INFO } from "../../../shared/constants";

/**
 * Generate Organization schema markup
 */
export function generateOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": COMPANY_INFO.name,
    "url": "https://www.sportsradarltd.com",
    "logo": "https://www.sportsradarltd.com/logo.jpg",
    "description": "Professional speed measurement systems for sports, law enforcement, and traffic monitoring",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": COMPANY_INFO.address.street,
      "addressLocality": COMPANY_INFO.address.city,
      "addressRegion": COMPANY_INFO.address.state,
      "postalCode": COMPANY_INFO.address.zip,
      "addressCountry": "US"
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": COMPANY_INFO.phone,
      "contactType": "customer service",
      "email": COMPANY_INFO.email
    },
    "sameAs": [
      COMPANY_INFO.social.facebook,
      COMPANY_INFO.social.twitter,
      COMPANY_INFO.social.instagram,
      COMPANY_INFO.social.linkedin,
      COMPANY_INFO.social.youtube
    ]
  };
}

/**
 * Generate Product schema markup
 */
export function generateProductSchema(product: {
  productId: string;
  name: string;
  description?: string | null;
  price: number | string;
  salePrice?: number | string | null;
  images?: string[];
  inStock?: boolean;
  category?: string;
  brand?: string;
  sku?: string;
}) {
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const salePrice = product.salePrice 
    ? (typeof product.salePrice === 'string' ? parseFloat(product.salePrice) : product.salePrice)
    : null;
  const effectivePrice = salePrice || price;
  
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description || `${product.name} - Professional speed measurement equipment`,
    "image": product.images?.[0] || "https://www.sportsradarltd.com/logo.jpg",
    "brand": {
      "@type": "Brand",
      "name": product.brand || COMPANY_INFO.name
    },
    "sku": product.sku || product.productId,
    "offers": {
      "@type": "Offer",
      "url": `https://www.sportsradarltd.com/product/${product.productId}`,
      "priceCurrency": "USD",
      "price": effectivePrice.toFixed(2),
      "availability": product.inStock !== false 
        ? "https://schema.org/InStock" 
        : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "Organization",
        "name": COMPANY_INFO.name
      }
    },
    "category": product.category || "Sports Equipment"
  };
}

/**
 * Generate BreadcrumbList schema markup
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": `https://www.sportsradarltd.com${item.url}`
    }))
  };
}

/**
 * Generate Article schema markup for application notes
 */
export function generateArticleSchema(article: {
  title: string;
  excerpt?: string | null;
  content: string;
  featuredImage?: string | null;
  publishedAt?: string | Date | null;
  slug: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": article.title,
    "description": article.excerpt || article.title,
    "image": article.featuredImage || "https://www.sportsradarltd.com/logo.jpg",
    "datePublished": article.publishedAt 
      ? new Date(article.publishedAt).toISOString() 
      : new Date().toISOString(),
    "author": {
      "@type": "Organization",
      "name": COMPANY_INFO.name
    },
    "publisher": {
      "@type": "Organization",
      "name": COMPANY_INFO.name,
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.sportsradarltd.com/logo.jpg"
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://www.sportsradarltd.com/applications/${article.slug}`
    }
  };
}

/**
 * Generate Review schema markup
 */
export function generateReviewSchema(review: {
  rating: number;
  reviewBody: string;
  author: string;
  datePublished: string | Date;
  productName: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Review",
    "reviewRating": {
      "@type": "Rating",
      "ratingValue": review.rating,
      "bestRating": 5
    },
    "author": {
      "@type": "Person",
      "name": review.author
    },
    "reviewBody": review.reviewBody,
    "datePublished": new Date(review.datePublished).toISOString(),
    "itemReviewed": {
      "@type": "Product",
      "name": review.productName
    }
  };
}

/**
 * Helper to inject schema markup into page head
 */
export function injectSchema(schema: object) {
  if (typeof window === 'undefined') return;
  
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.text = JSON.stringify(schema);
  document.head.appendChild(script);
  
  return () => {
    document.head.removeChild(script);
  };
}
