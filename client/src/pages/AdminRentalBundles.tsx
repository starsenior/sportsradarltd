import { useLocation } from 'wouter';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import RentalBundlesManager from '@/components/RentalBundlesManager';

export default function AdminRentalBundles() {
  const [, navigate] = useLocation();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Rental Bundles</h1>
            <p className="text-muted-foreground">
              Configure "Frequently Rented Together" accessories for rental products
            </p>
          </div>
        </div>

        {/* Use the shared RentalBundlesManager component */}
        <RentalBundlesManager showHeader={false} showPricingSettings={true} />
      </div>
    </DashboardLayout>
  );
}
