/**
 * TrackingPackages Component
 * Displays tracking information for single or multiple packages
 * Used in customer order history, rental dashboard, and RMA status pages
 */

import { Package, ExternalLink, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TrackingPackage {
  id: number;
  packageNumber: number;
  trackingNumber: string | null;
  trackingCarrier: string | null;
  trackingUrl?: string | null;
  status: string;
  shippedAt?: Date | string | null;
  deliveredAt?: Date | string | null;
}

interface TrackingPackagesProps {
  // For single tracking (legacy support)
  trackingNumber?: string | null;
  trackingCarrier?: string | null;
  // For multiple packages
  packages?: TrackingPackage[];
  // Display options
  compact?: boolean; // Compact view for tables
  showStatus?: boolean;
}

// Generate tracking URL based on carrier
function getTrackingUrl(carrier: string, trackingNumber: string): string {
  const upperCarrier = carrier.toUpperCase();
  switch (upperCarrier) {
    case 'UPS':
      return `https://www.ups.com/track?tracknum=${trackingNumber}`;
    case 'USPS':
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`;
    case 'FEDEX':
      return `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`;
    case 'DHL':
      return `https://www.dhl.com/en/express/tracking.html?AWB=${trackingNumber}`;
    default:
      return '';
  }
}

// Get status badge color
function getStatusBadge(status: string) {
  switch (status) {
    case 'delivered':
      return <Badge className="bg-green-100 text-green-800">Delivered</Badge>;
    case 'in_transit':
      return <Badge className="bg-blue-100 text-blue-800">In Transit</Badge>;
    case 'shipped':
      return <Badge className="bg-cyan-100 text-cyan-800">Shipped</Badge>;
    case 'label_created':
      return <Badge className="bg-yellow-100 text-yellow-800">Label Created</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function TrackingPackages({
  trackingNumber,
  trackingCarrier,
  packages,
  compact = false,
  showStatus = true,
}: TrackingPackagesProps) {
  // If we have multiple packages, display them
  if (packages && packages.length > 0) {
    const shippedPackages = packages.filter(p => p.trackingNumber);
    
    if (shippedPackages.length === 0) {
      return (
        <div className="text-sm text-muted-foreground">
          No tracking information available yet
        </div>
      );
    }
    
    if (compact) {
      // Compact view for tables - show count and first tracking number
      return (
        <div className="space-y-1">
          {shippedPackages.length > 1 && (
            <Badge variant="outline" className="text-xs">
              {shippedPackages.length} packages
            </Badge>
          )}
          {shippedPackages.slice(0, 2).map((pkg) => (
            <div key={pkg.id} className="flex items-center gap-1">
              <span className="font-mono text-xs">{pkg.trackingNumber}</span>
              {pkg.trackingCarrier && pkg.trackingNumber && (
                <a
                  href={pkg.trackingUrl || getTrackingUrl(pkg.trackingCarrier, pkg.trackingNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
          {shippedPackages.length > 2 && (
            <span className="text-xs text-muted-foreground">
              +{shippedPackages.length - 2} more
            </span>
          )}
        </div>
      );
    }
    
    // Full view - show all packages with details
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Truck className="h-4 w-4" />
          <span>Shipment Tracking ({shippedPackages.length} package{shippedPackages.length > 1 ? 's' : ''})</span>
        </div>
        <div className="space-y-2">
          {shippedPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                  <Package className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{pkg.trackingNumber}</span>
                    {pkg.trackingCarrier && (
                      <Badge variant="outline" className="text-xs">
                        {pkg.trackingCarrier}
                      </Badge>
                    )}
                  </div>
                  {shippedPackages.length > 1 && (
                    <span className="text-xs text-muted-foreground">
                      Package {pkg.packageNumber}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {showStatus && getStatusBadge(pkg.status)}
                {pkg.trackingCarrier && pkg.trackingNumber && (
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                  >
                    <a
                      href={pkg.trackingUrl || getTrackingUrl(pkg.trackingCarrier, pkg.trackingNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Track
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  
  // Fallback to single tracking number (legacy support)
  if (trackingNumber) {
    const url = trackingCarrier ? getTrackingUrl(trackingCarrier, trackingNumber) : '';
    
    if (compact) {
      return (
        <div className="flex items-center gap-1">
          <span className="font-mono text-sm">{trackingNumber}</span>
          {trackingCarrier && (
            <span className="text-xs text-muted-foreground">({trackingCarrier})</span>
          )}
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      );
    }
    
    return (
      <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
            <Package className="h-4 w-4 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm">{trackingNumber}</span>
              {trackingCarrier && (
                <Badge variant="outline" className="text-xs">
                  {trackingCarrier}
                </Badge>
              )}
            </div>
          </div>
        </div>
        {url && (
          <Button variant="outline" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Track Package
              <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </Button>
        )}
      </div>
    );
  }
  
  return (
    <div className="text-sm text-muted-foreground">
      No tracking information available yet
    </div>
  );
}
