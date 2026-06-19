import { Link } from "wouter";
import { COMPANY_INFO } from "../../../shared/constants";
import BotProtectedPhone from "./BotProtectedPhone";
import { Facebook, Twitter, Linkedin, Instagram, Youtube, Globe } from "lucide-react";
import { trpc } from "@/lib/trpc";
import SeoBacklinks from "./SeoBacklinks";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { data: socialLinks = [] } = trpc.socialMediaLinks.getActive.useQuery();
  
  // Only show active links
  const activeLinks = socialLinks.filter((link: any) => link.isActive && link.url);
  
  const getIcon = (icon: string) => {
    const iconName = icon.toLowerCase().trim();
    switch (iconName) {
      case 'facebook': return <Facebook className="h-5 w-5 sm:h-6 sm:w-6" />;
      case 'twitter': 
      case 'x': return <Twitter className="h-5 w-5 sm:h-6 sm:w-6" />;
      case 'linkedin': return <Linkedin className="h-5 w-5 sm:h-6 sm:w-6" />;
      case 'instagram': return <Instagram className="h-5 w-5 sm:h-6 sm:w-6" />;
      case 'youtube': return <Youtube className="h-5 w-5 sm:h-6 sm:w-6" />;
      // Fallback for unrecognized icons - still show the link
      default: return <Globe className="h-5 w-5 sm:h-6 sm:w-6" />;
    }
  };

  // Common link styles for proper mobile touch targets
  const linkClassName = "inline-flex items-center min-h-[44px] text-xs sm:text-sm hover:text-white transition-colors active:text-white";

  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="container py-8 sm:py-10 md:py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Company Info */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="text-white font-bold text-sm sm:text-base md:text-lg mb-3 sm:mb-4">{COMPANY_INFO.name}</h3>
            <p className="text-xs sm:text-sm mb-1 sm:mb-2">{COMPANY_INFO.tagline}</p>
            <p className="text-xs sm:text-sm">EST. {COMPANY_INFO.founded}</p>
            <div className="mt-3 sm:mt-4">
              <p className="text-xs sm:text-sm font-semibold text-white mb-1">Address:</p>
              <p className="text-xs sm:text-sm">
                {COMPANY_INFO.address.street}<br />
                {COMPANY_INFO.address.city}, {COMPANY_INFO.address.state} {COMPANY_INFO.address.zip}
              </p>
            </div>
            <div className="mt-3 sm:mt-4">
              <p className="text-xs sm:text-sm font-semibold text-white mb-1">Phone:</p>
              <BotProtectedPhone className="text-xs sm:text-sm hover:text-white transition" />
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-bold text-sm sm:text-base md:text-lg mb-3 sm:mb-4">Quick Links</h3>
            <nav aria-label="Quick links">
              <ul className="flex flex-col -my-1">
                <li>
                  <Link href="/" className={linkClassName}>
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/about" className={linkClassName}>
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className={linkClassName}>
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/policies" className={linkClassName}>
                    Policies
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className={linkClassName}>
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className={linkClassName}>
                    Admin
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          {/* Product Categories */}
          <div>
            <h3 className="text-white font-bold text-sm sm:text-base md:text-lg mb-3 sm:mb-4">Products</h3>
            <nav aria-label="Product categories">
              <ul className="flex flex-col -my-1">
                <li>
                  <Link href="/products/radar-guns" className={linkClassName}>
                    Radar Guns
                  </Link>
                </li>
                <li>
                  <Link href="/products/displays" className={linkClassName}>
                    LED Displays
                  </Link>
                </li>
                <li>
                  <Link href="/products/kits" className={linkClassName}>
                    Complete Kits
                  </Link>
                </li>
                <li>
                  <Link href="/products/software" className={linkClassName}>
                    Software
                  </Link>
                </li>
                <li>
                  <Link href="/products/accessories" className={linkClassName}>
                    Accessories
                  </Link>
                </li>
                <li>
                  <Link href="/rentals" className={linkClassName}>
                    Rentals
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="border-t border-slate-700 mt-6 sm:mt-8 pt-6 sm:pt-8">
          {/* Social Media Links - Only show if links exist */}
          {activeLinks.length > 0 && (
            <div className="flex justify-center gap-4 sm:gap-6 mb-4 sm:mb-6">
              {activeLinks.map((link: any) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center min-w-[44px] min-h-[44px] text-slate-400 hover:text-white active:text-white transition-colors"
                  aria-label={link.platform}
                >
                  {getIcon(link.icon)}
                </a>
              ))}
            </div>
          )}
          
          <p className="text-center text-xs sm:text-sm">
            &copy; {currentYear} {COMPANY_INFO.name}. All rights reserved.
          </p>
        </div>
      </div>
      {/* Hidden SEO Backlinks - visible to search engines only */}
      <SeoBacklinks />
    </footer>
  );
}
