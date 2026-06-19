import { useMemo } from "react";
import { Check, Clock, DollarSign, Zap, Truck, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ShippingRate {
  carrier: string;
  service: string;
  serviceName: string;
  cost: number;
  deliveryDays?: number;
  estimatedDays?: number;
  totalDeliveryDays?: number;
  handlingDays?: number;
  isGuaranteed?: boolean;
  guaranteed?: boolean;
  estimatedDeliveryDate?: string;
  insuranceCost?: number;
}

interface ShippingSpeedComparisonProps {
  rates: ShippingRate[];
  selectedRate: ShippingRate | null;
  onSelectRate: (rate: ShippingRate) => void;
  handlingDays?: number;
  showFreeShipping?: boolean; // Only show free shipping option if true
}

// Free shipping option constant
const FREE_SHIPPING_OPTION: ShippingRate = {
  carrier: "Standard",
  service: "free",
  serviceName: "Free Ground Shipping",
  cost: 0,
  deliveryDays: 10, // 7-10 business days, use max for comparison
  estimatedDays: 10,
  totalDeliveryDays: 12, // 2 handling + 10 transit
  handlingDays: 2,
  isGuaranteed: false,
  guaranteed: false,
};

export default function ShippingSpeedComparison({
  rates,
  selectedRate,
  onSelectRate,
  handlingDays = 2,
  showFreeShipping = false,
}: ShippingSpeedComparisonProps) {
  // Combine free shipping with API rates and sort by delivery time
  const allOptions = useMemo(() => {
    const freeOption = {
      ...FREE_SHIPPING_OPTION,
      handlingDays,
      totalDeliveryDays: handlingDays + 10,
    };
    
    // Only include free shipping option if showFreeShipping is true
    const combined = showFreeShipping ? [freeOption, ...rates] : rates;
    
    // Sort by total delivery days (fastest first)
    return combined.sort((a, b) => {
      const aDays = a.totalDeliveryDays || (a.estimatedDays || a.deliveryDays || 10) + (a.handlingDays || handlingDays);
      const bDays = b.totalDeliveryDays || (b.estimatedDays || b.deliveryDays || 10) + (b.handlingDays || handlingDays);
      return aDays - bDays;
    });
  }, [rates, handlingDays, showFreeShipping]);

  // Calculate max values for chart scaling
  const maxDays = useMemo(() => {
    return Math.max(...allOptions.map(r => 
      r.totalDeliveryDays || (r.estimatedDays || r.deliveryDays || 10) + (r.handlingDays || handlingDays)
    ));
  }, [allOptions, handlingDays]);

  const maxCost = useMemo(() => {
    return Math.max(...allOptions.map(r => r.cost), 1);
  }, [allOptions]);

  // Get color based on speed tier
  const getSpeedColor = (days: number) => {
    if (days <= 3) return "bg-green-500";
    if (days <= 5) return "bg-blue-500";
    if (days <= 7) return "bg-yellow-500";
    return "bg-gray-400";
  };

  // Get speed label based on delivery days
  // Note: This is a generic label based on transit time, not carrier-specific
  const getSpeedLabel = (days: number) => {
    if (days <= 2) return "Express";
    if (days <= 3) return "Fast";
    if (days <= 5) return "Standard";
    if (days <= 7) return "Ground";
    return "Ground";
  };

  const isSelected = (rate: ShippingRate) => {
    if (!selectedRate) return false;
    return selectedRate.serviceName === rate.serviceName && selectedRate.carrier === rate.carrier;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
        <span className="flex items-center gap-1">
          <Clock className="h-4 w-4" />
          Delivery Time
        </span>
        <span className="flex items-center gap-1">
          <DollarSign className="h-4 w-4" />
          Price
        </span>
      </div>

      {/* Comparison Chart */}
      <div className="space-y-2">
        {allOptions.map((rate, index) => {
          const totalDays = rate.totalDeliveryDays || 
            (rate.estimatedDays || rate.deliveryDays || 10) + (rate.handlingDays || handlingDays);
          const transitDays = rate.estimatedDays || rate.deliveryDays || 10;
          const handling = rate.handlingDays || handlingDays;
          const dayBarWidth = (totalDays / maxDays) * 100;
          const costBarWidth = maxCost > 0 ? (rate.cost / maxCost) * 100 : 0;
          const isGuaranteed = rate.isGuaranteed || rate.guaranteed;
          const isFreeShipping = rate.service === "free";
          const selected = isSelected(rate);

          return (
            <div
              key={`${rate.carrier}-${rate.serviceName}-${index}`}
              onClick={() => onSelectRate(rate)}
              className={`relative border rounded-lg p-3 cursor-pointer transition-all ${
                selected
                  ? "border-blue-600 bg-blue-50 ring-2 ring-blue-600 ring-offset-1"
                  : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {/* Selection indicator */}
              {selected && (
                <div className="absolute top-2 right-2">
                  <div className="bg-blue-600 text-white rounded-full p-0.5">
                    <Check className="h-3 w-3" />
                  </div>
                </div>
              )}

              {/* Service name and badges */}
              <div className="flex items-center gap-2 mb-2 pr-6">
                {isFreeShipping ? (
                  <Truck className="h-4 w-4 text-green-600 flex-shrink-0" />
                ) : (
                  <Package className="h-4 w-4 text-blue-600 flex-shrink-0" />
                )}
                <span className="font-medium text-sm truncate">{rate.serviceName}</span>
                {isGuaranteed && (
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200 flex-shrink-0">
                    <Check className="h-3 w-3 mr-0.5" />
                    Guaranteed
                  </Badge>
                )}
                {isFreeShipping && (
                  <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 flex-shrink-0">
                    FREE
                  </Badge>
                )}
              </div>

              {/* Visual comparison bars */}
              <div className="grid grid-cols-2 gap-4 mt-3">
                {/* Time bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {isFreeShipping ? "7-10" : totalDays} business days
                    </span>
                    <Badge variant="secondary" className={`text-xs text-white ${getSpeedColor(totalDays)}`}>
                      {getSpeedLabel(totalDays)}
                    </Badge>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${getSpeedColor(totalDays)}`}
                      style={{ width: `${dayBarWidth}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {handling} day handling + {isFreeShipping ? "7-10" : transitDays} day transit
                  </div>
                </div>

                {/* Cost bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Cost</span>
                    <span className={`font-semibold ${isFreeShipping ? "text-green-600" : ""}`}>
                      {isFreeShipping ? "FREE" : `$${rate.cost.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isFreeShipping ? "bg-green-500" : "bg-orange-400"
                      }`}
                      style={{ width: isFreeShipping ? "0%" : `${costBarWidth}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {rate.carrier !== "Standard" && `via ${rate.carrier === 'fedex' ? 'FedEx' : rate.carrier.toUpperCase()}`}
                  </div>
                </div>
              </div>

              {/* Best value indicator for free shipping */}
              {isFreeShipping && (
                <div className="mt-2 pt-2 border-t border-dashed border-green-200">
                  <p className="text-xs text-green-700 flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    Best value - No shipping cost!
                  </p>
                </div>
              )}

              {/* Guaranteed delivery date */}
              {isGuaranteed && rate.estimatedDeliveryDate && (
                <div className="mt-2 pt-2 border-t border-dashed border-gray-200">
                  <p className="text-xs text-gray-600">
                    Guaranteed by {rate.estimatedDeliveryDate}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-2 border-t">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span>Express (1-3 days)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span>Fast (4-5 days)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <span>Standard (6-7 days)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-gray-400" />
          <span>Ground (8+ days)</span>
        </div>
      </div>

      {/* Help text */}
      <p className="text-xs text-muted-foreground italic">
        Delivery times include handling and transit. Select an option based on your delivery needs and budget.
      </p>
      
      {/* Peak times disclaimer */}
      <p className="text-xs text-amber-600 mt-2">
        <strong>Note:</strong> During peak shipping periods (holidays, etc.), guaranteed delivery times may not apply.
      </p>
    </div>
  );
}
