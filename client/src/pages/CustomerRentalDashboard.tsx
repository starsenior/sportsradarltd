import { useState } from 'react';
import { Link } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PhotoGallery from '@/components/PhotoGallery';
import ConditionPhotoUpload from '@/components/ConditionPhotoUpload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Package, 
  Calendar, 
  Download, 
  AlertCircle,
  Clock,
  CheckCircle,
  Truck,
  Camera,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  active: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
  returned: 'bg-gray-100 text-gray-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-4 w-4" />,
  confirmed: <CheckCircle className="h-4 w-4" />,
  shipped: <Truck className="h-4 w-4" />,
  active: <Package className="h-4 w-4" />,
  overdue: <AlertCircle className="h-4 w-4" />,
  returned: <CheckCircle className="h-4 w-4" />,
  completed: <CheckCircle className="h-4 w-4" />,
  cancelled: <AlertCircle className="h-4 w-4" />,
};

export default function CustomerRentalDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);

  const { data: rentals, isLoading, refetch } = trpc.rental.getCustomerOrders.useQuery(undefined, {
    enabled: !!user,
  });

  const downloadContract = trpc.rental.downloadContract.useMutation({
    onSuccess: (data) => {
      const byteCharacters = atob(data.pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `rental-contract-${data.orderNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Contract downloaded');
    },
    onError: () => {
      toast.error('Failed to download contract');
    },
  });

  const reportCondition = trpc.rental.reportReceivedCondition.useMutation({
    onSuccess: () => {
      toast.success('Condition report submitted');
      refetch();
    },
    onError: () => {
      toast.error('Failed to submit condition report');
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Skeleton className="h-96 w-full" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Card>
            <CardContent className="pt-6 text-center">
              <h2 className="text-xl font-semibold mb-4">Please Log In</h2>
              <p className="text-muted-foreground mb-4">
                You need to be logged in to view your rentals.
              </p>
              <Button asChild>
                <Link href="/login">Log In</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const activeRentals = rentals?.filter(r => ['pending', 'confirmed', 'shipped', 'active'].includes(r.status)) || [];
  const pastRentals = rentals?.filter(r => ['returned', 'completed', 'cancelled', 'overdue'].includes(r.status)) || [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Rentals</h1>
          <p className="text-muted-foreground">
            View and manage your equipment rentals
          </p>
        </div>

        <Tabs defaultValue="active">
          <TabsList className="mb-6">
            <TabsTrigger value="active">
              Active Rentals ({activeRentals.length})
            </TabsTrigger>
            <TabsTrigger value="past">
              Past Rentals ({pastRentals.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active">
            {activeRentals.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Active Rentals</h3>
                  <p className="text-muted-foreground mb-4">
                    You don't have any active equipment rentals.
                  </p>
                  <Button asChild>
                    <Link href="/products">Browse Products</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeRentals.map((rental) => (
                  <RentalCard
                    key={rental.id}
                    rental={rental}
                    isExpanded={selectedOrder === rental.id}
                    onToggle={() => setSelectedOrder(selectedOrder === rental.id ? null : rental.id)}
                    onDownloadContract={() => downloadContract.mutate({ orderId: rental.id })}
                    onReportCondition={async (photos, notes) => {
                      // In a real implementation, you'd upload photos to S3 first
                      await reportCondition.mutateAsync({
                        orderId: rental.id,
                        hasDamage: notes.toLowerCase().includes('damage') || photos.length > 0,
                        notes,
                        photoUrls: [], // Would be S3 URLs after upload
                      });
                    }}
                    isDownloading={downloadContract.isPending}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {pastRentals.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Past Rentals</h3>
                  <p className="text-muted-foreground">
                    Your completed rentals will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pastRentals.map((rental) => (
                  <RentalCard
                    key={rental.id}
                    rental={rental}
                    isExpanded={selectedOrder === rental.id}
                    onToggle={() => setSelectedOrder(selectedOrder === rental.id ? null : rental.id)}
                    onDownloadContract={() => downloadContract.mutate({ orderId: rental.id })}
                    isDownloading={downloadContract.isPending}
                    isPast
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}

interface RentalCardProps {
  rental: any;
  isExpanded: boolean;
  onToggle: () => void;
  onDownloadContract: () => void;
  onReportCondition?: (photos: File[], notes: string) => Promise<void>;
  isDownloading: boolean;
  isPast?: boolean;
}

function RentalCard({ 
  rental, 
  isExpanded, 
  onToggle, 
  onDownloadContract, 
  onReportCondition,
  isDownloading,
  isPast 
}: RentalCardProps) {
  const startDate = new Date(rental.startDate);
  const endDate = new Date(rental.endDate);
  const now = new Date();
  const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Parse condition photos if they exist
  const outboundPhotos = rental.outboundConditionPhotos 
    ? JSON.parse(rental.outboundConditionPhotos) 
    : [];
  const customerPhotos = rental.customerReceivedConditionPhotos 
    ? JSON.parse(rental.customerReceivedConditionPhotos) 
    : [];

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={onToggle}>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{rental.productName}</CardTitle>
            <CardDescription>Order #{rental.orderNumber}</CardDescription>
          </div>
          <Badge className={statusColors[rental.status]}>
            {statusIcons[rental.status]}
            <span className="ml-1 capitalize">{rental.status}</span>
          </Badge>
        </div>
        <div className="flex items-center gap-6 text-sm text-muted-foreground mt-2">
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {startDate.toLocaleDateString()} - {endDate.toLocaleDateString()}
          </span>
          {!isPast && rental.status === 'active' && (
            <span className={`flex items-center gap-1 ${daysRemaining <= 3 ? 'text-red-600 font-medium' : ''}`}>
              <Clock className="h-4 w-4" />
              {daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Due today'}
            </span>
          )}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="border-t pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Rental Details */}
            <div>
              <h4 className="font-semibold mb-3">Rental Details</h4>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Daily Rate</dt>
                  <dd>${Number(rental.dailyRate).toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Total Amount</dt>
                  <dd>${Number(rental.totalAmount).toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Deposit</dt>
                  <dd>${Number(rental.depositAmount).toFixed(2)}</dd>
                </div>
                {rental.trackingNumber && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Tracking</dt>
                    <dd className="font-mono">{rental.trackingNumber}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Shipping Address */}
            <div>
              <h4 className="font-semibold mb-3">Shipping Address</h4>
              <p className="text-sm">
                {rental.shippingAddress1}<br />
                {rental.shippingAddress2 && <>{rental.shippingAddress2}<br /></>}
                {rental.shippingCity}, {rental.shippingState} {rental.shippingZip}<br />
                {rental.shippingCountry}
              </p>
            </div>
          </div>

          {/* Delivery Tracking Section */}
          {(rental.requestedDeliveryDate || rental.shipByDate || rental.outboundTrackingNumber) && (
            <div className="mt-6 p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Truck className="h-4 w-4 text-blue-600" />
                Delivery Tracking
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                {rental.requestedDeliveryDate && (
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                    <p className="text-xs text-muted-foreground mb-1">Requested Delivery</p>
                    <p className="font-medium text-green-600">
                      {new Date(rental.requestedDeliveryDate).toLocaleDateString('en-US', { 
                        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' 
                      })}
                    </p>
                  </div>
                )}
                {rental.shipByDate && rental.status === 'pending' && (
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                    <p className="text-xs text-muted-foreground mb-1">Must Ship By</p>
                    <p className="font-medium text-orange-600">
                      {new Date(rental.shipByDate).toLocaleDateString('en-US', { 
                        weekday: 'short', month: 'short', day: 'numeric' 
                      })}
                    </p>
                    {rental.estimatedTransitDays && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Est. {rental.estimatedTransitDays} day{rental.estimatedTransitDays > 1 ? 's' : ''} transit
                      </p>
                    )}
                  </div>
                )}
                {rental.outboundTrackingNumber && (
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                    <p className="text-xs text-muted-foreground mb-1">Tracking Number</p>
                    <a 
                      href={rental.outboundCarrier?.toLowerCase() === 'ups' 
                        ? `https://www.ups.com/track?tracknum=${rental.outboundTrackingNumber}`
                        : rental.outboundCarrier?.toLowerCase() === 'usps'
                        ? `https://tools.usps.com/go/TrackConfirmAction?tLabels=${rental.outboundTrackingNumber}`
                        : rental.outboundCarrier?.toLowerCase() === 'fedex'
                        ? `https://www.fedex.com/fedextrack/?trknbr=${rental.outboundTrackingNumber}`
                        : '#'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-blue-600 hover:underline"
                    >
                      {rental.outboundTrackingNumber}
                    </a>
                    {rental.outboundCarrier && (
                      <p className="text-xs text-muted-foreground mt-1">
                        via {rental.outboundCarrier.toUpperCase()}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {rental.status === 'pending' && !rental.outboundTrackingNumber && (
                <p className="text-xs text-muted-foreground mt-3">
                  Your equipment is being prepared for shipment. You'll receive tracking information via email once shipped.
                </p>
              )}
              {rental.shippedAt && (
                <p className="text-xs text-green-600 mt-3">
                  ✓ Shipped on {new Date(rental.shippedAt).toLocaleDateString('en-US', { 
                    weekday: 'long', month: 'long', day: 'numeric' 
                  })}
                </p>
              )}
            </div>
          )}

          {/* Pre-existing Condition (if documented) */}
          {rental.outboundHasPreExistingDamage && (
            <div className="mt-6 p-4 border rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                Pre-Existing Condition Noted
              </h4>
              <p className="text-sm text-muted-foreground mb-3">
                {rental.outboundConditionNotes || 'Minor cosmetic wear documented before shipping.'}
              </p>
              {outboundPhotos.length > 0 && (
                <PhotoGallery 
                  photos={outboundPhotos} 
                  title="Pre-Existing Condition Photos"
                  thumbnailSize="sm"
                />
              )}
            </div>
          )}

          {/* Customer Condition Report */}
          {rental.status === 'active' && !rental.customerReportedDamageOnReceipt && onReportCondition && (
            <div className="mt-6">
              <div className="p-4 border-2 border-orange-300 rounded-lg bg-orange-50 dark:bg-orange-900/20 mb-4">
                <h4 className="font-semibold text-orange-800 dark:text-orange-200 flex items-center gap-2 mb-2">
                  <AlertCircle className="h-5 w-5" />
                  IMPORTANT: 12-Hour Damage Reporting Window
                </h4>
                <p className="text-sm text-orange-700 dark:text-orange-300">
                  Per your rental agreement, you must inspect the equipment and report any damage 
                  <strong> within 12 hours of delivery</strong>. Failure to report damage within this 
                  window means you accept the equipment in its current condition and will be held 
                  responsible for ALL damage found upon return.
                </p>
              </div>
              <ConditionPhotoUpload
                title="Report Equipment Condition"
                description="Upload photos of any damage you noticed when receiving the equipment. Include a written description of each issue. Photos must be uploaded within 12 hours of delivery to be considered."
                onUpload={onReportCondition}
                maxPhotos={5}
              />
            </div>
          )}

          {/* Customer's Reported Condition */}
          {rental.customerReportedDamageOnReceipt && (
            <div className="mt-6 p-4 border rounded-lg">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Camera className="h-4 w-4" />
                Your Condition Report
              </h4>
              <p className="text-sm text-muted-foreground mb-3">
                {rental.customerReceivedConditionNotes || 'Condition reported on receipt.'}
              </p>
              {customerPhotos.length > 0 && (
                <PhotoGallery 
                  photos={customerPhotos} 
                  title="Your Condition Photos"
                  thumbnailSize="sm"
                />
              )}
            </div>
          )}

          {/* Contract Section */}
          <div className="mt-6 p-4 border rounded-lg bg-muted/30">
            <h4 className="font-semibold mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Rental Contract
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              Your signed rental agreement is available for download. This contract includes all terms, 
              conditions, your electronic signature, and any documented equipment condition photos.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="default"
                size="sm"
                onClick={onDownloadContract}
                disabled={isDownloading}
              >
                <Download className="mr-2 h-4 w-4" />
                {isDownloading ? 'Downloading...' : 'Download Contract PDF'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Contract signed on {rental.signedAt ? new Date(rental.signedAt).toLocaleString() : 'N/A'}
              {rental.signatureIpAddress && ` • IP: ${rental.signatureIpAddress}`}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            {rental.returnLabelUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={rental.returnLabelUrl} target="_blank" rel="noopener noreferrer">
                  <Truck className="mr-2 h-4 w-4" />
                  Return Label
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
