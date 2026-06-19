import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Truck, Package, Shield, Clock, Mail, Phone, Loader2 } from "lucide-react";
import SEO from "@/components/SEO";
import { trpc } from "@/lib/trpc";

// Default shipping policy content (fallback)
const DEFAULT_SHIPPING_POLICY = `## Free Shipping on Most Items

We offer **free ground shipping** on all radar guns and displays within the continental United States. Accessories and smaller items may have a nominal shipping charge based on weight and destination.

## Processing Time

Orders are typically processed and shipped within **2 business days** of payment confirmation. During peak seasons or for custom orders, processing may take up to 5 business days. You will receive an email notification with tracking information once your order ships.

## Shipping Methods & Delivery Times

| Method | Delivery Time |
|--------|---------------|
| Ground Shipping (Free) | 5-7 business days |
| 2-Day Shipping | 2 business days (additional fee) |
| Overnight Shipping | 1 business day (additional fee) |

Expedited shipping options are available at checkout for an additional fee. Delivery times are estimates and may vary based on carrier performance and destination.

## International Shipping

We ship internationally to most countries. Delivery times vary by destination (typically 7-21 business days). Customers are responsible for any customs duties, taxes, or import fees imposed by their country.

## Order Tracking

Once your order ships, you will receive an email with tracking information. You can also track your order by logging into your account and viewing your order history.`;

// Simple markdown to HTML converter
function renderMarkdown(markdown: string) {
  let html = markdown
    // Headers
    .replace(/^## (.+)$/gm, '<h3 class="text-xl font-semibold mb-3 mt-6 first:mt-0">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 class="text-2xl font-bold mb-4">$1</h2>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Tables - convert to styled divs
    .replace(/\|(.+)\|/g, (match) => {
      const cells = match.split('|').filter(c => c.trim());
      if (cells.every(c => c.trim().match(/^-+$/))) {
        return ''; // Skip separator row
      }
      return `<div class="flex justify-between items-center py-2"><span class="font-medium">${cells[0]?.trim() || ''}</span><span class="text-muted-foreground">${cells[1]?.trim() || ''}</span></div>`;
    })
    // Paragraphs
    .replace(/^(?!<[hd]|<div)(.+)$/gm, '<p class="text-muted-foreground leading-relaxed mb-4">$1</p>');
  
  // Wrap consecutive table rows in a container
  html = html.replace(/(<div class="flex justify-between[\s\S]*?<\/div>\n?)+/g, (match) => {
    return `<div class="bg-muted/50 rounded-lg p-6 space-y-1 mb-4">${match}</div>`;
  });
  
  return html;
}

export default function Policies() {
  // Fetch shipping policy from database
  const { data: shippingPolicySetting, isLoading: shippingLoading } = trpc.settings.get.useQuery({ key: 'shipping_policy' });
  
  const shippingPolicyContent = shippingPolicySetting?.settingValue || DEFAULT_SHIPPING_POLICY;
  
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEO 
        title="Shipping, Returns & Warranty Policies - Sports Radar Ltd"
        description="Learn about our shipping options, return policy, warranty coverage, and customer service policies for professional speed measurement equipment."
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-4 md:py-7">
          <div className="container">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Our Policies</h1>
            <p className="text-xl text-blue-100 max-w-2xl">
              Transparent policies and exceptional service for your peace of mind
            </p>
          </div>
        </section>

        {/* Sticky Navigation */}
        <nav className="sticky top-[120px] z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b shadow-sm">
          <div className="container py-3">
            <div className="flex flex-wrap gap-2 md:gap-4 justify-center items-center">
              <a href="#shipping" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">Shipping</a>
              <span className="text-muted-foreground hidden md:inline">•</span>
              <a href="#returns" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">Returns</a>
              <span className="text-muted-foreground hidden md:inline">•</span>
              <a href="#warranty" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">Warranty</a>
              <span className="text-muted-foreground hidden md:inline">•</span>
              <a href="#support" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">Customer Support</a>
              <span className="text-muted-foreground hidden md:inline">•</span>
              <a href="#payment" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">Payment</a>
              <span className="text-muted-foreground hidden md:inline">•</span>
              <a href="#tariffs" className="px-3 py-1.5 text-sm font-medium text-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors">International & Tariffs</a>
            </div>
          </div>
        </nav>

        <div className="container py-12 space-y-12">
          {/* Shipping Policy */}
          <Card id="shipping" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Truck className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">Shipping Policy</h2>
            </div>

            {shippingLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div 
                className="space-y-2"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(shippingPolicyContent) }}
              />
            )}
          </Card>

          {/* Returns Policy */}
          <Card id="returns" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Package className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">Returns & Exchanges</h2>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">15-Day Return Policy</h3>
                <p className="text-muted-foreground leading-relaxed">
                  We want you to be completely satisfied with your purchase. If you're not happy with your order for any reason, 
                  you may return it within <strong>15 days of delivery</strong> for a full refund or exchange. Items must be 
                  in new, unused condition with all original packaging, accessories, and documentation.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Return Process</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Contact our customer service team via the contact form to initiate a return</li>
                  <li>We will provide you with a Return Merchandise Authorization (RMA) number</li>
                  <li>Pack the item securely in its original packaging</li>
                  <li>Include the RMA number on the outside of the package</li>
                  <li>Ship the item back to us using a trackable shipping method</li>
                  <li>Refunds are processed within 5-7 business days of receiving the returned item</li>
                </ol>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Return Shipping Costs</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Customers are responsible for return shipping costs unless the return is due to our error (wrong item shipped, 
                  defective product, etc.). We recommend using a trackable shipping method and purchasing shipping insurance for 
                  high-value items, as we cannot be responsible for items lost in transit.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Non-Returnable Items</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Custom-configured items, software licenses, and items marked as "Final Sale" cannot be returned unless defective. 
                  Please contact us if you receive a defective product.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Exchanges</h3>
                <p className="text-muted-foreground leading-relaxed">
                  If you need to exchange an item for a different model or accessory, please initiate a return and place a new 
                  order. This ensures you receive your replacement as quickly as possible.
                </p>
              </div>
            </div>
          </Card>

          {/* Warranty Policy */}
          <Card id="warranty" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">Warranty Coverage</h2>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">Manufacturer Warranty</h3>
                <p className="text-muted-foreground leading-relaxed">
                  All Sports Radar Ltd products are covered by a <strong>1-year manufacturer warranty</strong> from the date 
                  of purchase. This warranty covers defects in materials and workmanship under normal use. Some premium models 
                  may include extended warranty coverage - please check your product documentation for specific details.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">What's Covered</h3>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Manufacturing defects in materials or workmanship</li>
                  <li>Malfunctioning components under normal use</li>
                  <li>Display or sensor failures not caused by user damage</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">What's Not Covered</h3>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Damage from misuse, abuse, or improper installation</li>
                  <li>Normal wear and tear (scratches, cosmetic damage)</li>
                  <li>Damage from unauthorized modifications or repairs</li>
                  <li>Water damage or exposure to extreme conditions</li>
                  <li>Accessories such as cables, cases, and mounting hardware (90-day warranty)</li>

                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Warranty Service</h3>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  If you experience a problem with your product during the warranty period:
                </p>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Contact our customer service team with your order number and description of the issue</li>
                  <li>We will troubleshoot the problem and determine if warranty service is needed</li>
                  <li>If warranty service is approved, we will provide a RMA number and return shipping instructions, return shipping is at consumers expense</li>
                  <li>Send the product to our service center for evaluation and repair</li>
                  <li>Repairs typically take 7-14 business days</li>
                  <li>We will ship the repaired or replacement unit back to you at no charge</li>
                </ol>
              </div>


            </div>
          </Card>

          {/* Customer Support */}
          <Card id="support" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Mail className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">Customer Support</h2>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">Contact Methods</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Our customer service team is here to help with any questions or concerns:
                </p>
                <div className="bg-muted/50 rounded-lg p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-primary mt-1" />
                    <div>
                      <p className="font-medium">Contact Form</p>
                      <p className="text-sm text-muted-foreground">Use our contact form for non-urgent inquiries</p>
                      <a href="/contact" className="text-sm text-primary hover:underline">Visit Contact Page →</a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-primary mt-1" />
                    <div>
                      <p className="font-medium">Response Time</p>
                      <p className="text-sm text-muted-foreground">We typically respond within 24 business hours</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Business Hours</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Monday - Friday: 9:00 AM - 5:00 PM EST<br />
                  Saturday - Sunday: Closed
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Technical Support</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Our technical support team can help with product setup, troubleshooting, and usage questions. 
                  Please have your product model number and serial number ready when contacting support.
                </p>
              </div>
            </div>
          </Card>

          {/* Payment Policy */}
          <Card id="payment" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">Payment & Security</h2>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">Accepted Payment Methods</h3>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We accept all major credit and debit cards through our secure payment processor, Square:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Visa, Mastercard, American Express</li>
                  <li>Debit cards with Visa or Mastercard logo</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Payment Security</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Your payment information is encrypted and processed securely through Square, a PCI-DSS compliant payment 
                  processor. We never store your complete credit card information on our servers. All transactions are 
                  protected by industry-standard SSL encryption.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Pricing & Taxes</h3>
                <p className="text-muted-foreground leading-relaxed">
                  All prices are listed in USD. Sales tax will be calculated and added at checkout based on your shipping 
                  address. We reserve the right to correct pricing errors and will notify you before processing your order 
                  if a price discrepancy occurs.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Order Confirmation</h3>
                <p className="text-muted-foreground leading-relaxed">
                  You will receive an email confirmation immediately after placing your order. This email serves as your 
                  receipt and includes your order number, items purchased, and total amount charged. Please save this email 
                  for your records.
                </p>
              </div>
            </div>
          </Card>

          {/* International Shipping & Tariff Policy */}
          <Card id="tariffs" className="p-8 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6">
              <Package className="h-8 w-8 text-primary" />
              <h2 className="text-3xl font-bold">International Shipping & Tariff Policy</h2>
            </div>

            <div className="space-y-6">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-2 text-yellow-900">Important Notice for International Customers</h3>
                <p className="text-yellow-800 leading-relaxed">
                  Our prices do not include any applicable tariff fees, duties, taxes, or other customs charges 
                  associated with international shipping. These charges are billed directly by the shipping carrier 
                  (e.g., FedEx, UPS, DHL, USPS) and are the sole responsibility of the buyer. Payment of these fees 
                  will be required by the carrier prior to the release and final delivery of your package.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">When Do Tariff Fees Apply?</h3>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  Key scenarios that may require you to pay tariff fees include:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong>International Purchases:</strong> As the buyer, you become the "importer of record" and are legally responsible for ensuring goods comply with your country's import regulations and paying associated duties.</li>
                  <li><strong>DDU Shipping Terms:</strong> We ship under "Delivered Duty Unpaid" (DDU/DAP) terms, meaning the carrier will bill you directly for tariffs and taxes upon arrival.</li>
                  <li><strong>Value Exceeds Threshold:</strong> Many countries allow a certain value of goods to be imported duty-free. If your purchase exceeds this "de minimis" threshold, tariffs apply.</li>
                  <li><strong>Specific Product Categories:</strong> Certain products may have high tariffs regardless of shipment value to protect domestic industries.</li>
                  <li><strong>Countries Without Free Trade Agreements:</strong> Imports from countries without active FTAs with your country will face standard tariff rates.</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">What Should You Do?</h3>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We strongly recommend taking these steps before placing an international order:
                </p>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">1. Check with Your Local Customs Office</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Contact your national customs authority to learn about de minimis thresholds, specific tariff 
                      rates for your items, and how duties are collected. This is the most authoritative source for 
                      accurate information.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">2. Research Carrier Procedures</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Visit your shipping carrier's website to understand how they'll contact you for payment, what 
                      methods they accept, and timeframes for payment before package return.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">3. Track Your Shipment</h4>
                    <p className="text-muted-foreground leading-relaxed">
                      Monitor your shipment closely and watch for communication from the carrier regarding customs 
                      fees. Prompt payment ensures timely delivery.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Understanding Import Charges</h3>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  "Import charges" is an umbrella term that may include:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong>Tariffs/Import Duties:</strong> Taxes on imported goods to protect domestic industries or generate revenue</li>
                  <li><strong>VAT/GST:</strong> Value Added Tax or Goods and Services Tax applied to imports</li>
                  <li><strong>Excise Duties:</strong> Additional taxes on specific goods like alcohol or tobacco</li>
                  <li><strong>Processing Fees:</strong> Administrative fees charged by customs for processing paperwork</li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-2 text-blue-900">Need Help?</h3>
                <p className="text-blue-800 leading-relaxed">
                  If you have questions about international shipping or customs procedures, please contact us before 
                  placing your order. While we cannot provide binding advice on your country's laws, we're happy to 
                  share our shipping experience and help ensure your order is properly documented.
                </p>
              </div>
            </div>
          </Card>

          {/* Privacy & Data */}
          <Card className="p-8 bg-muted/50">
            <h2 className="text-2xl font-bold mb-4">Privacy & Data Protection</h2>
            <p className="text-muted-foreground leading-relaxed">
              We are committed to protecting your privacy and personal information. We collect only the information necessary 
              to process your order and provide customer service. Your data is never sold or shared with third parties for 
              marketing purposes. For complete details, please review our Privacy Policy.
            </p>
          </Card>

          {/* Contact CTA */}
          <Card className="p-8 bg-gradient-to-br from-blue-900 to-blue-700 text-white text-center">
            <h2 className="text-2xl font-bold mb-4">Have Questions?</h2>
            <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
              If you have any questions about our policies or need assistance with an order, 
              our customer service team is here to help.
            </p>
            <a 
              href="/contact" 
              className="inline-block bg-white text-blue-900 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
            >
              Contact Us
            </a>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
