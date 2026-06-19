import { useState, useEffect, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Loader2, Mail, Send, Eye, X, Users, Database, Clock, AlertTriangle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type CustomerSource = "website" | "imported";

export default function AdminMarketing() {
  // Load persisted state from localStorage
  const [subject, setSubject] = useState(() => {
    const saved = localStorage.getItem('marketing_email_subject');
    return saved || "";
  });
  const [message, setMessage] = useState(() => {
    const saved = localStorage.getItem('marketing_email_message');
    return saved || "";
  });
  const [promoCode, setPromoCode] = useState(() => {
    const saved = localStorage.getItem('marketing_email_promo');
    return saved || "";
  });
  const [selectedProducts, setSelectedProducts] = useState<number[]>(() => {
    const saved = localStorage.getItem('marketing_email_products');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedSubscribers, setSelectedSubscribers] = useState<number[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  // New state for customer source selector and frequency limit
  const [customerSource, setCustomerSource] = useState<CustomerSource>(() => {
    const saved = localStorage.getItem('marketing_email_source');
    return (saved as CustomerSource) || "website";
  });
  const [enforceFrequencyLimit, setEnforceFrequencyLimit] = useState(() => {
    const saved = localStorage.getItem('marketing_email_frequency_limit');
    return saved !== 'false'; // Default to true
  });

  // Queries
  const { data: subscriberCounts, isLoading: countsLoading } = trpc.marketing.getSubscriberCounts.useQuery();
  const { data: eligibleData, isLoading: eligibleLoading, refetch: refetchEligible } = trpc.marketing.getEligibleSubscribers.useQuery(
    { source: customerSource },
    { enabled: enforceFrequencyLimit }
  );
  const { data: websiteSubscribers, isLoading: websiteLoading } = trpc.marketing.getMarketingSubscribers.useQuery(
    undefined,
    { enabled: customerSource === "website" && !enforceFrequencyLimit }
  );
  const { data: importedSubscribers, isLoading: importedLoading } = trpc.marketing.getImportedSubscribers.useQuery(
    undefined,
    { enabled: customerSource === "imported" && !enforceFrequencyLimit }
  );
  const { data: products, isLoading: productsLoading } = trpc.marketing.getProductsForMarketing.useQuery();

  // Determine which subscribers to display
  const subscribers = useMemo(() => {
    if (enforceFrequencyLimit && eligibleData) {
      return eligibleData.subscribers.map(s => ({
        id: s.id,
        email: s.email,
        name: s.name || (s as any).companyName || 'Unknown',
        lastMarketingEmailSent: s.lastMarketingEmailSent,
      }));
    }
    
    if (customerSource === "website" && websiteSubscribers) {
      return websiteSubscribers.map(s => ({
        id: s.id,
        email: s.email,
        name: s.name,
        lastMarketingEmailSent: s.lastMarketingEmailSent,
      }));
    }
    
    if (customerSource === "imported" && importedSubscribers) {
      return importedSubscribers.map(s => ({
        id: s.id,
        email: s.email,
        name: s.name || s.companyName || 'Unknown',
        lastMarketingEmailSent: s.lastMarketingEmailSent,
      }));
    }
    
    return [];
  }, [customerSource, enforceFrequencyLimit, eligibleData, websiteSubscribers, importedSubscribers]);

  // Persist state to localStorage
  useEffect(() => {
    localStorage.setItem('marketing_email_subject', subject);
  }, [subject]);

  useEffect(() => {
    localStorage.setItem('marketing_email_message', message);
  }, [message]);

  useEffect(() => {
    localStorage.setItem('marketing_email_promo', promoCode);
  }, [promoCode]);

  useEffect(() => {
    localStorage.setItem('marketing_email_products', JSON.stringify(selectedProducts));
  }, [selectedProducts]);

  useEffect(() => {
    localStorage.setItem('marketing_email_source', customerSource);
  }, [customerSource]);

  useEffect(() => {
    localStorage.setItem('marketing_email_frequency_limit', String(enforceFrequencyLimit));
  }, [enforceFrequencyLimit]);

  // Reset subscriber selection when source changes
  useEffect(() => {
    setSelectedSubscribers([]);
  }, [customerSource, enforceFrequencyLimit]);

  // Auto-select all subscribers when data loads
  useEffect(() => {
    if (subscribers && subscribers.length > 0 && selectedSubscribers.length === 0) {
      setSelectedSubscribers(subscribers.map(s => s.id));
    }
  }, [subscribers]);

  const { data: preview } = trpc.marketing.previewMarketingEmail.useQuery(
    {
      subject,
      message,
      promoCode: promoCode || undefined,
      productIds: selectedProducts.length > 0 ? selectedProducts : undefined,
    },
    { enabled: showPreview && message.length > 0 }
  );

  const sendEmailMutation = trpc.marketing.sendMarketingEmail.useMutation();

  const handleProductToggle = (productId: number) => {
    setSelectedProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSubscriberToggle = (subscriberId: number) => {
    setSelectedSubscribers(prev =>
      prev.includes(subscriberId)
        ? prev.filter(id => id !== subscriberId)
        : [...prev, subscriberId]
    );
  };

  const handleSelectAllSubscribers = () => {
    if (subscribers) {
      setSelectedSubscribers(subscribers.map(s => s.id));
    }
  };

  const handleDeselectAllSubscribers = () => {
    setSelectedSubscribers([]);
  };

  const handleSendEmail = async () => {
    if (!subject || !message) {
      toast.error("Please fill in subject and message");
      return;
    }

    if (selectedSubscribers.length === 0) {
      toast.error("No subscribers selected");
      return;
    }

    const sourceLabel = customerSource === "website" ? "Website Customers" : "Imported Customers";
    const confirmed = window.confirm(
      `Send this email to ${selectedSubscribers.length} ${sourceLabel}?\n\n${enforceFrequencyLimit ? "2-week frequency limit is ENABLED - customers who received an email recently will be skipped.\n\n" : ""}This action cannot be undone.`
    );

    if (!confirmed) return;

    setIsSending(true);
    try {
      const result = await sendEmailMutation.mutateAsync({
        subject,
        message,
        promoCode: promoCode || undefined,
        productIds: selectedProducts.length > 0 ? selectedProducts : undefined,
        source: customerSource,
        subscriberIds: selectedSubscribers,
        enforceFrequencyLimit,
      });

      let successMessage = `Email sent successfully! ${result.successful} sent, ${result.failed} failed out of ${result.total} total.`;
      if (result.skippedDueToFrequency > 0) {
        successMessage += ` ${result.skippedDueToFrequency} skipped due to 2-week frequency limit.`;
      }
      toast.success(successMessage);

      // Reset form and clear localStorage
      setSubject("");
      setMessage("");
      setPromoCode("");
      setSelectedProducts([]);
      setSelectedSubscribers([]);
      localStorage.removeItem('marketing_email_subject');
      localStorage.removeItem('marketing_email_message');
      localStorage.removeItem('marketing_email_promo');
      localStorage.removeItem('marketing_email_products');
      
      // Refetch eligible subscribers
      refetchEligible();
    } catch (error: any) {
      toast.error(error.message || "Failed to send emails");
    } finally {
      setIsSending(false);
    }
  };

  const isLoading = countsLoading || productsLoading || 
    (customerSource === "website" && !enforceFrequencyLimit && websiteLoading) ||
    (customerSource === "imported" && !enforceFrequencyLimit && importedLoading) ||
    (enforceFrequencyLimit && eligibleLoading);

  const formatLastSent = (date: Date | null | undefined) => {
    if (!date) return "Never";
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 14) return `${diffDays} days ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1 container py-8">
        {/* Back to Admin Button */}
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Admin Dashboard
            </Link>
          </Button>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Marketing Emails</h1>
          <p className="text-muted-foreground">
            Send promotional emails to customers who opted in for marketing
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Email Composer */}
            <div className="lg:col-span-2 space-y-6">
              {/* Customer Source Selector */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Customer Source
                  </CardTitle>
                  <CardDescription>
                    Choose which customer database to send emails to
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setCustomerSource("website")}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        customerSource === "website"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="h-5 w-5" />
                        <span className="font-semibold">Website Customers</span>
                      </div>
                      <p className="text-sm text-muted-foreground text-left">
                        Customers who placed orders on the website
                      </p>
                      {subscriberCounts && (
                        <div className="mt-2 flex gap-2">
                          <Badge variant="secondary">
                            {subscriberCounts.website.total} total
                          </Badge>
                          <Badge variant="outline" className="text-green-600">
                            {subscriberCounts.website.eligible} eligible
                          </Badge>
                        </div>
                      )}
                    </button>
                    
                    <button
                      onClick={() => setCustomerSource("imported")}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        customerSource === "imported"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Database className="h-5 w-5" />
                        <span className="font-semibold">Imported Customers</span>
                      </div>
                      <p className="text-sm text-muted-foreground text-left">
                        Customers imported from Vendio/CSV files
                      </p>
                      {subscriberCounts && (
                        <div className="mt-2 flex gap-2">
                          <Badge variant="secondary">
                            {subscriberCounts.imported.total} total
                          </Badge>
                          <Badge variant="outline" className="text-green-600">
                            {subscriberCounts.imported.eligible} eligible
                          </Badge>
                        </div>
                      )}
                    </button>
                  </div>

                  {/* Frequency Limit Toggle */}
                  <div className="flex items-center justify-between p-4 bg-accent/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">2-Week Frequency Limit</p>
                        <p className="text-sm text-muted-foreground">
                          Only show customers who haven't received a marketing email in the last 2 weeks
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={enforceFrequencyLimit}
                      onCheckedChange={setEnforceFrequencyLimit}
                    />
                  </div>

                  {!enforceFrequencyLimit && (
                    <div className="flex items-center gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-yellow-600" />
                      <p className="text-sm text-yellow-700">
                        Frequency limit is disabled. Customers may receive multiple emails.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Compose Email</CardTitle>
                  <CardDescription>
                    Create your marketing email content
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="subject">Subject Line *</Label>
                    <Input
                      id="subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g., Special Offer on Speed Radar Guns!"
                    />
                  </div>

                  <div>
                    <Label htmlFor="message">Message *</Label>
                    <Textarea
                      id="message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your email message here..."
                      rows={10}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Each line will be a separate paragraph in the email
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="promoCode">Promo Code (Optional)</Label>
                    <Input
                      id="promoCode"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="e.g., SAVE20"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Will be displayed prominently in the email
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Product Selection */}
              <Card>
                <CardHeader>
                  <CardTitle>Featured Products (Optional)</CardTitle>
                  <CardDescription>
                    Select products to showcase in the email
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                    {products?.map((product) => (
                      <div
                        key={product.id}
                        className={`flex flex-col p-1.5 border rounded hover:bg-accent/50 cursor-pointer transition-colors ${
                          selectedProducts.includes(product.id) ? 'border-primary bg-primary/5' : ''
                        }`}
                        onClick={() => handleProductToggle(product.id)}
                      >
                        <div className="flex items-start gap-1">
                          <Checkbox
                            checked={selectedProducts.includes(product.id)}
                            onCheckedChange={() => handleProductToggle(product.id)}
                            className="h-3 w-3 mt-0.5"
                          />
                          <p className="font-medium text-[10px] leading-tight line-clamp-2">{product.name}</p>
                        </div>
                        {product.images && (() => {
                          const imagesArray = JSON.parse(product.images);
                          return imagesArray[0] && (
                            <img
                              src={imagesArray[0]}
                              alt={product.name}
                              className="w-8 h-8 object-contain rounded mx-auto mt-1"
                            />
                          );
                        })()}
                        <p className="text-[10px] text-muted-foreground text-center">
                          ${Number(product.price).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Button
                  onClick={() => setShowPreview(true)}
                  variant="outline"
                  disabled={!message}
                  className="flex-1"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview Email
                </Button>
                <Button
                  onClick={handleSendEmail}
                  disabled={!subject || !message || isSending || selectedSubscribers.length === 0}
                  className="flex-1"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Send to {selectedSubscribers.length} Selected
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Sidebar - Subscriber Info */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    {customerSource === "website" ? "Website" : "Imported"} Subscribers
                  </CardTitle>
                  <CardDescription>
                    {enforceFrequencyLimit 
                      ? "Customers eligible for marketing (2-week limit)"
                      : "All customers opted in for marketing"
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-2xl font-bold">{selectedSubscribers.length}</span>
                      <span className="text-muted-foreground text-sm"> / {subscribers?.length || 0} selected</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mb-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAllSubscribers}
                      className="flex-1 text-xs"
                    >
                      Select All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeselectAllSubscribers}
                      className="flex-1 text-xs"
                    >
                      Deselect All
                    </Button>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-1">
                    {subscribers?.map((sub) => (
                      <div
                        key={sub.id}
                        className={`p-2 rounded text-sm cursor-pointer flex items-center gap-2 transition-colors ${
                          selectedSubscribers.includes(sub.id)
                            ? 'bg-primary/10 border border-primary/30'
                            : 'bg-accent/30 hover:bg-accent/50'
                        }`}
                        onClick={() => handleSubscriberToggle(sub.id)}
                      >
                        <Checkbox
                          checked={selectedSubscribers.includes(sub.id)}
                          onCheckedChange={() => handleSubscriberToggle(sub.id)}
                          className="shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{sub.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{sub.email}</p>
                          {sub.lastMarketingEmailSent && (
                            <p className="text-xs text-yellow-600">
                              Last email: {formatLastSent(sub.lastMarketingEmailSent)}
                            </p>
                          )}
                        </div>
                        {selectedSubscribers.includes(sub.id) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSubscriberToggle(sub.id);
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {subscribers?.length === 0 && (
                      <div className="text-center py-4 text-muted-foreground">
                        {enforceFrequencyLimit 
                          ? "No eligible subscribers (all received emails within 2 weeks)"
                          : "No subscribers found"
                        }
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Email Tips</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p>✓ Keep subject lines under 50 characters</p>
                  <p>✓ Personalize your message</p>
                  <p>✓ Include a clear call-to-action</p>
                  <p>✓ Test with preview before sending</p>
                  <p>✓ Send during business hours for best results</p>
                  <p className="text-primary font-medium">✓ 2-week limit prevents over-emailing</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Email Preview</DialogTitle>
            <DialogDescription>
              This is how your email will look to recipients
            </DialogDescription>
          </DialogHeader>
          {preview && (
            <div
              className="border rounded-lg p-4 bg-white"
              dangerouslySetInnerHTML={{ __html: preview.html }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
