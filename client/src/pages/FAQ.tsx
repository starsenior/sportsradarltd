import { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { trpc } from "@/lib/trpc";

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<string | null>(null);
  const { data: faqs, isLoading } = trpc.faqs.getPublished.useQuery();
  const { data: categoryOrders } = trpc.faqCategoryOrders.getAll.useQuery();
  const trackViewMutation = trpc.faqs.trackView.useMutation();

  const toggleFAQ = (id: string, faqId: number) => {
    const newOpenIndex = openIndex === id ? null : id;
    setOpenIndex(newOpenIndex);
    
    // Track view when FAQ is opened (not closed)
    if (newOpenIndex !== null) {
      trackViewMutation.mutate({ faqId });
    }
  };

  // Group FAQs by category
  const faqsByCategory = faqs?.reduce((acc: any, faq: any) => {
    if (!acc[faq.category]) {
      acc[faq.category] = [];
    }
    acc[faq.category].push(faq);
    return acc;
  }, {}) || {};

  // Sort categories by their order from database
  const sortedCategories = Object.keys(faqsByCategory).sort((a, b) => {
    const orderA = categoryOrders?.find((o: any) => o.category === a)?.displayOrder ?? 999;
    const orderB = categoryOrders?.find((o: any) => o.category === b)?.displayOrder ?? 999;
    return orderA - orderB;
  });

  // Generate JSON-LD schema markup for FAQs
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs?.map((faq: any) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    })) || []
  };

  // Inject JSON-LD schema into page head
  useEffect(() => {
    if (faqs && faqs.length > 0) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.text = JSON.stringify(faqSchema);
      script.id = 'faq-schema';
      document.head.appendChild(script);

      return () => {
        const existingScript = document.getElementById('faq-schema');
        if (existingScript) {
          document.head.removeChild(existingScript);
        }
      };
    }
  }, [faqs]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 to-white">
      <SEO
        title="FAQ - Frequently Asked Questions | Sports Radar Ltd"
        description="Find answers to common questions about radar guns, speed displays, and speed measurement systems. Learn about accuracy, range, sports applications, and more."
        keywords="radar gun FAQ, speed display questions, speed measurement help"
      />
      <Header />
      
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-4">
        <div className="container">
          <h1 className="text-lg md:text-xl font-bold mb-1">
            Frequently Asked Questions
          </h1>
          <p className="text-xs md:text-sm text-blue-100 max-w-3xl">
            Find answers to common questions about our speed measurement systems, products, and services.
          </p>
        </div>
      </div>

      {/* FAQ Content */}
      <div className="container py-16">
        <div className="max-w-4xl mx-auto">
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-slate-600">Loading FAQs...</p>
            </div>
          ) : Object.keys(faqsByCategory).length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-600">No FAQs available at this time.</p>
            </div>
          ) : (
            <div className="space-y-12">
              {sortedCategories.map((category) => (
                <div key={category}>
                  <h2 className="text-2xl font-bold text-slate-900 mb-6 pb-2 border-b-2 border-blue-600">
                    {category}
                  </h2>
                  <div className="space-y-4">
                    {faqsByCategory[category].map((faq: any) => (
                      <div
                        key={faq.id}
                        className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden transition-all hover:shadow-md"
                      >
                        <button
                          onClick={() => toggleFAQ(`${category}-${faq.id}`, faq.id)}
                          className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                          aria-expanded={openIndex === `${category}-${faq.id}`}
                        >
                          <span className="text-lg font-semibold text-slate-900 pr-4">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`flex-shrink-0 w-5 h-5 text-blue-600 transition-transform ${
                              openIndex === `${category}-${faq.id}` ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {openIndex === `${category}-${faq.id}` && (
                          <div className="px-6 pb-5 pt-2">
                            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {faq.answer}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Contact CTA */}
          <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              Still have questions?
            </h2>
            <p className="text-slate-700 mb-6">
              Our team is here to help you find the perfect speed measurement solution for your needs.
            </p>
            <a
              href="/contact"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Contact Us
            </a>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
