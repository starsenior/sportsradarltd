import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import { Sale } from "./pages/Sale";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Account from "./pages/Account";
import Admin from "./pages/Admin";
import AdminKeywords from "./pages/AdminKeywords";
import AdminAbandonedCarts from "./pages/AdminAbandonedCarts";
import AdminPromoCodes from "./pages/AdminPromoCodes";
import AdminBundles from "./pages/AdminBundles";
import BundleManagement from "./pages/admin/BundleManagement";
import AdminPackageBundles from "./pages/AdminPackageBundles";
import Bundles from "./pages/Bundles";
import BundleDetail from "./pages/BundleDetail";
import AdminVeeqoSync from "./pages/AdminVeeqoSync";
import SEOManager from "./pages/SEOManager";
import VideoAnalytics from "./pages/VideoAnalytics";
import OrderConfirmation from "./pages/OrderConfirmation";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import Unsubscribe from "./pages/Unsubscribe";
import Policies from "./pages/Policies";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ForgotUserId from "./pages/ForgotUserId";
import { About } from "./pages/About";
import Documentation from "./pages/Documentation";
import ProductRegistration from "./pages/ProductRegistration";
import MyRegistrations from "./pages/MyRegistrations";
import AccountSettings from "./pages/AccountSettings";
import AdminSettings from "./pages/AdminSettings";
import AdminUserManagement from "./pages/AdminUserManagement";
import AdminActivityLog from "./pages/AdminActivityLog";
import Applications from "./pages/Applications";
import ApplicationDetail from "./pages/ApplicationDetail";
import AdminApplicationNotes from "./pages/AdminApplicationNotes";
import AdminApplicationNoteEditor from "./pages/AdminApplicationNoteEditor";
import AdminBackups from "./pages/AdminBackups";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminMarketing from "./pages/AdminMarketing";
import { CustomerImport } from "./pages/CustomerImport";
import AdminReviewRequests from "./pages/AdminReviewRequests";
import Reviews from "./pages/Reviews";
import SportProducts from "./pages/SportProducts";
import AdminSportDescriptions from "./pages/AdminSportDescriptions";
import AdminCaseStudies from "./pages/AdminCaseStudies";
import Rentals from "./pages/Rentals";
import Registration from "./pages/Registration";

import AdminRentalProducts from "./pages/AdminRentalProducts";
import AdminRentalOrders from "./pages/AdminRentalOrders";
import AdminRentalBundles from "./pages/AdminRentalBundles";
import AdminRentalPageEditor from "./pages/AdminRentalPageEditor";
import RentalCheckout from "./pages/RentalCheckout";
import RentalProductPage from "./pages/RentalProductPage";
import RentalAccessoriesPage from "./pages/RentalAccessoriesPage";
import RentalContractPage from "./pages/RentalContractPage";
import AdminRentalInquiries from "./pages/AdminRentalInquiries";
import RentalConfirmation from "./pages/RentalConfirmation";
import CustomerRentalDashboard from "./pages/CustomerRentalDashboard";
import AdminBlogPosts from "./pages/AdminBlogPosts";
import AdminSocialMedia from "./pages/AdminSocialMedia";
import AdminDocumentation from "./pages/AdminDocumentation";
import AdminProducts from "./pages/AdminProducts";
import AdminFrequentlyBoughtTogether from "./pages/AdminFrequentlyBoughtTogether";
import AdminRegistrableProducts from "./pages/AdminRegistrableProducts";
import AdminReviews from "./pages/AdminReviews";
import FAQManagement from "./pages/admin/FAQManagement";
import AdminEmailTemplates from "./pages/AdminEmailTemplates";
import AdminEmailQueue from "./pages/AdminEmailQueue";
import AdminCompanySettings from "./pages/AdminCompanySettings";
import AdminFlaggedPayments from "./pages/AdminFlaggedPayments";
import AdminAlertSettings from "./pages/AdminAlertSettings";
import AdminSquareWebhookEvents from "./pages/AdminSquareWebhookEvents";
import AdminApiStatus from "./pages/AdminApiStatus";
import AdminHealthDashboard from "./pages/AdminHealthDashboard";
import AdminStorageSettings from "./pages/AdminStorageSettings";
import Mockup from "./pages/Mockup";
import RMARequest from "./pages/RMARequest";
import RMAStatus from "./pages/RMAStatus";
import AdminRMA from "./pages/AdminRMA";
import AdminRMADetail from "./pages/AdminRMADetail";
import AdminRepairItems from "./pages/AdminRepairItems";
import AdminSeoVerification from "./pages/AdminSeoVerification";
import AdminBacklinks from "./pages/AdminBacklinks";
import AdminPolicies from "./pages/AdminPolicies";
import AdminHolidays from "./pages/AdminHolidays";
import { CartProvider } from "./contexts/CartContext";
import { initializeTracking } from "@/lib/tracking";

function Router() {
  const [location] = useLocation();
  
  // Initialize tracking on first load
  useEffect(() => {
    initializeTracking();
  }, []);
  
  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location]);
  
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/mockup" component={Mockup} />
      <Route path="/products" component={Products} />
      <Route path="/products/:category" component={Products} />
      <Route path="/sale" component={Sale} />
      <Route path="/reviews" component={Reviews} />
      <Route path="/product/:productId" component={ProductDetail} />
      <Route path="/cart" component={Cart} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/account" component={Account} />
      <Route path="/account/settings" component={AccountSettings} />
      <Route path="/login" component={Login} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/forgot-user-id" component={ForgotUserId} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin/settings" component={AdminSettings} />
      <Route path="/admin/company-settings" component={AdminCompanySettings} />
      <Route path="/admin/user-management" component={AdminUserManagement} />
      <Route path="/admin/activity-log" component={AdminActivityLog} />
      <Route path="/admin/keywords" component={AdminKeywords} />
      <Route path="/admin/abandoned-carts" component={AdminAbandonedCarts} />
      <Route path="/admin/promo-codes" component={AdminPromoCodes} />
      <Route path="/admin/bundles" component={AdminBundles} />
      <Route path="/admin/package-bundles" component={BundleManagement} />
      <Route path="/admin/complete-bundles" component={AdminPackageBundles} />
      <Route path="/bundles" component={Bundles} />
      <Route path="/bundles/:bundleId" component={BundleDetail} />
      <Route path="/admin/veeqo-sync" component={AdminVeeqoSync} />
      <Route path="/admin/seo-manager" component={SEOManager} />
      <Route path="/admin/video-analytics" component={VideoAnalytics} />
      <Route path="/order-confirmation" component={OrderConfirmation} />
      <Route path="/contact" component={Contact} />
      <Route path="/faq" component={FAQ} />
      <Route path="/about" component={About} />
      <Route path="/documentation" component={Documentation} />
      <Route path="/register-product" component={ProductRegistration} />
      <Route path="/registration" component={Registration} />
      <Route path="/my-registrations" component={MyRegistrations} />
      <Route path="/applications" component={Applications} />
      <Route path="/applications/:slug" component={ApplicationDetail} />
      <Route path="/sport/:sport" component={SportProducts} />
      <Route path="/rentals" component={Rentals} />
      <Route path="/admin/application-notes" component={AdminApplicationNotes} />
      <Route path="/admin/application-notes/:id" component={AdminApplicationNoteEditor} />
      <Route path="/admin/backups" component={AdminBackups} />
      <Route path="/admin/analytics" component={AdminAnalytics} />
      <Route path="/admin/marketing" component={AdminMarketing} />
      <Route path="/admin/customer-import" component={CustomerImport} />
      <Route path="/admin/review-requests" component={AdminReviewRequests} />
      <Route path="/admin/sport-descriptions" component={AdminSportDescriptions} />
      <Route path="/admin/case-studies" component={AdminCaseStudies} />

      <Route path="/rent/:productId" component={RentalProductPage} />
      <Route path="/rent/:productId/accessories" component={RentalAccessoriesPage} />
      <Route path="/rent/:productId/contract" component={RentalContractPage} />
      <Route path="/rent-legacy/:productId" component={RentalCheckout} />
      <Route path="/rental-confirmation/:orderNumber" component={RentalConfirmation} />
      <Route path="/my-rentals" component={CustomerRentalDashboard} />
      <Route path="/admin/rental-products" component={AdminRentalProducts} />
      <Route path="/admin/rental-page-editor/:id" component={AdminRentalPageEditor} />
      <Route path="/admin/rental-orders" component={AdminRentalOrders} />
      <Route path="/admin/flagged-payments" component={AdminFlaggedPayments} />
      <Route path="/admin/alert-settings" component={AdminAlertSettings} />
      <Route path="/admin/webhook-events" component={AdminSquareWebhookEvents} />
      <Route path="/admin/api-status" component={AdminApiStatus} />
      <Route path="/admin/health-dashboard" component={AdminHealthDashboard} />
      <Route path="/admin/storage-settings" component={AdminStorageSettings} />
      <Route path="/admin/rental-bundles" component={AdminRentalBundles} />
      <Route path="/admin/rental-inquiries" component={AdminRentalInquiries} />
      <Route path="/admin/blog" component={AdminBlogPosts} />
      <Route path="/admin/social-media" component={AdminSocialMedia} />
      <Route path="/admin/faq" component={FAQManagement} />
      <Route path="/admin/documentation" component={AdminDocumentation} />
      <Route path="/admin/products" component={AdminProducts} />
      <Route path="/admin/frequently-bought-together" component={AdminFrequentlyBoughtTogether} />
      <Route path="/admin/registrable-products" component={AdminRegistrableProducts} />
      <Route path="/admin/reviews" component={AdminReviews} />
      <Route path="/admin/email-templates" component={AdminEmailTemplates} />
      <Route path="/admin/email-queue" component={AdminEmailQueue} />
      <Route path="/unsubscribe" component={Unsubscribe} />
      <Route path="/policies" component={Policies} />
      <Route path="/support/rma" component={RMARequest} />
      <Route path="/support/rma-status" component={RMAStatus} />
      <Route path="/admin/rma" component={AdminRMA} />
      <Route path="/admin/rma/:id" component={AdminRMADetail} />
      <Route path="/admin/rma/repair-items" component={AdminRepairItems} />
      <Route path="/admin/seo-verification" component={AdminSeoVerification} />
      <Route path="/admin/backlinks" component={AdminBacklinks} />
      <Route path="/admin/policies" component={AdminPolicies} />
      <Route path="/admin/holidays" component={AdminHolidays} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <CartProvider>
            <Toaster />
            <Router />
          </CartProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
