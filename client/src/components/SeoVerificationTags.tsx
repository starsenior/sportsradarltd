import { useEffect } from "react";
import { trpc } from "@/lib/trpc";

/**
 * Component that injects SEO verification meta tags into the document head.
 * These tags are used by search engines (Bing, Yahoo, Google, etc.) to verify site ownership.
 */
export default function SeoVerificationTags() {
  const { data: verificationCodes } = trpc.seoVerification.getActive.useQuery();

  useEffect(() => {
    if (!verificationCodes || verificationCodes.length === 0) return;

    // Store references to created meta tags for cleanup
    const createdTags: HTMLMetaElement[] = [];

    verificationCodes.forEach((code: any) => {
      // Check if tag already exists
      const existingTag = document.querySelector(`meta[name="${code.metaTagName}"]`);
      if (existingTag) {
        // Update existing tag
        existingTag.setAttribute("content", code.verificationCode);
      } else {
        // Create new meta tag
        const metaTag = document.createElement("meta");
        metaTag.setAttribute("name", code.metaTagName);
        metaTag.setAttribute("content", code.verificationCode);
        document.head.appendChild(metaTag);
        createdTags.push(metaTag);
      }
    });

    // Cleanup function to remove tags when component unmounts
    return () => {
      createdTags.forEach((tag) => {
        if (tag.parentNode) {
          tag.parentNode.removeChild(tag);
        }
      });
    };
  }, [verificationCodes]);

  // This component doesn't render anything visible
  return null;
}
