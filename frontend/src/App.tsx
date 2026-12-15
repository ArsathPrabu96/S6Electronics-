import { lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { SparkLayer } from "@/components/fx/SparkLayer";
import { Layout, PageFallback } from "@/components/layout/Layout";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { AccountSync } from "@/context/AccountSync";
import { trackPageView } from "@/lib/analytics";
import HomePage from "@/pages/HomePage";

// Route-level code splitting: every page except Home loads on demand.
const ListingPage = lazy(() => import("@/pages/ListingPage"));
const CategoriesPage = lazy(() => import("@/pages/CategoriesPage"));
const ProductPage = lazy(() => import("@/pages/ProductPage"));
const CartPage = lazy(() => import("@/pages/CartPage"));
const WishlistPage = lazy(() => import("@/pages/WishlistPage"));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage"));
const OrderConfirmationPage = lazy(() => import("@/pages/OrderConfirmationPage"));
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));
const AccountPage = lazy(() => import("@/pages/account/AccountPage"));
const OrdersPage = lazy(() => import("@/pages/account/OrdersPage"));
const OrderDetailPage = lazy(() => import("@/pages/account/OrderDetailPage"));
const TrackOrderPage = lazy(() => import("@/pages/TrackOrderPage"));
const ContentPages = {
  About: lazy(() => import("@/pages/content/AboutPage")),
  Contact: lazy(() => import("@/pages/content/ContactPage")),
  Faq: lazy(() => import("@/pages/content/FaqPage")),
  Shipping: lazy(() => import("@/pages/content/PolicyPages").then((m) => ({ default: m.ShippingPolicy }))),
  Returns: lazy(() => import("@/pages/content/PolicyPages").then((m) => ({ default: m.ReturnsPolicy }))),
  Privacy: lazy(() => import("@/pages/content/PolicyPages").then((m) => ({ default: m.PrivacyPolicy }))),
  Terms: lazy(() => import("@/pages/content/PolicyPages").then((m) => ({ default: m.TermsPage }))),
  Credits: lazy(() => import("@/pages/content/CreditsPage")),
};
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const AdminApp = lazy(() => import("@/admin/AdminApp"));

function RequireAuth({ children, role }: { children: ReactNode; role?: "admin" }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageFallback />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  // UI guard only; the API enforces roles server-side on every admin endpoint.
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function PageViews() {
  const { pathname } = useLocation();
  useEffect(() => trackPageView(pathname), [pathname]);
  return null;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SparkLayer />
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <WishlistProvider>
              <CartProvider>
                <PageViews />
                <AccountSync />
                <Routes>
                  <Route
                    path="/admin/*"
                    element={
                      <RequireAuth role="admin">
                        <AdminApp />
                      </RequireAuth>
                    }
                  />
                  <Route element={<Layout />}>
                    <Route index element={<HomePage />} />
                    <Route path="shop" element={<ListingPage mode="shop" />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="category/:slug" element={<ListingPage mode="category" />} />
                    <Route path="product/:slug" element={<ProductPage />} />
                    <Route path="search" element={<ListingPage mode="search" />} />
                    <Route path="new-arrivals" element={<ListingPage mode="new" />} />
                    <Route path="staff-picks" element={<ListingPage mode="best" />} />
                    <Route path="best-sellers" element={<Navigate to="/staff-picks" replace />} />
                    <Route path="offers" element={<ListingPage mode="offers" />} />
                    <Route path="cart" element={<CartPage />} />
                    <Route path="wishlist" element={<WishlistPage />} />
                    <Route path="checkout" element={<CheckoutPage />} />
                    <Route path="order/:orderNumber/confirmation" element={<OrderConfirmationPage />} />
                    <Route path="login" element={<LoginPage />} />
                    <Route path="register" element={<RegisterPage />} />
                    <Route path="forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="reset-password" element={<ResetPasswordPage />} />
                    <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
                    <Route path="account/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
                    <Route path="account/orders/:orderNumber" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
                    <Route path="track-order" element={<TrackOrderPage />} />
                    <Route path="about" element={<ContentPages.About />} />
                    <Route path="contact" element={<ContentPages.Contact />} />
                    <Route path="faq" element={<ContentPages.Faq />} />
                    <Route path="shipping-policy" element={<ContentPages.Shipping />} />
                    <Route path="returns" element={<ContentPages.Returns />} />
                    <Route path="privacy" element={<ContentPages.Privacy />} />
                    <Route path="terms" element={<ContentPages.Terms />} />
                    <Route path="credits" element={<ContentPages.Credits />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </CartProvider>
            </WishlistProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
