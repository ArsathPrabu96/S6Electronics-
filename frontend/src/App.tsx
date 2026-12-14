import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { ProductCardSkeleton } from './components/product/ProductCard'
import Home from './pages/Home'
import { ShopProvider } from './store/ShopContext'

const Catalog = lazy(() => import('./pages/Catalog'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Categories = lazy(() => import('./pages/Categories'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Cart = lazy(() => import('./pages/Cart'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Credits = lazy(() => import('./pages/Credits'))

function PageFallback() {
  return (
    <div className="container-x grid grid-cols-2 gap-6 py-16 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  )
}

const later: [string, string, string, string][] = [
  ['/checkout', 'Checkout', 'Phase 3 · E-commerce', 'Secure checkout with Razorpay (UPI, cards, net banking) is built in Phase 3. Your cart is saved on this device until then.'],
  ['/account', 'My account', 'Phase 2 · Accounts', 'Sign-in, profile, addresses and order history arrive with the FastAPI backend.'],
  ['/login', 'Login', 'Phase 2 · Accounts', 'Secure sign-in arrives with the FastAPI backend.'],
  ['/register', 'Create account', 'Phase 2 · Accounts', 'Account registration arrives with the FastAPI backend.'],
  ['/track-order', 'Track your order', 'Phase 3 · E-commerce', 'Order tracking goes live with checkout and shipping.'],
  ['/about', 'About SYN6 Electronics', 'Content', 'Our story, team and mission — content to be provided by the business before launch.'],
  ['/contact', 'Contact us', 'Content', 'Contact form and business details will be added before launch.'],
  ['/faq', 'FAQ', 'Content', 'Frequently asked questions will be added before launch.'],
  ['/shipping-policy', 'Shipping policy', 'Policy', 'Policy text must be written and reviewed by the business before launch.'],
  ['/returns', 'Return & refund policy', 'Policy', 'Policy text must be written and reviewed by the business before launch.'],
  ['/privacy', 'Privacy policy', 'Policy', 'Policy text must be written and reviewed by the business before launch.'],
  ['/terms', 'Terms & conditions', 'Policy', 'Policy text must be written and reviewed by the business before launch.'],
]

export default function App() {
  return (
    <ShopProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="shop" element={<Catalog mode="shop" />} />
              <Route path="categories" element={<Categories />} />
              <Route path="category/:slug" element={<Catalog mode="category" />} />
              <Route path="search" element={<Catalog mode="search" />} />
              <Route path="new-arrivals" element={<Catalog mode="new" />} />
              <Route path="best-sellers" element={<Catalog mode="best" />} />
              <Route path="offers" element={<Catalog mode="offers" />} />
              <Route path="product/:slug" element={<ProductDetail />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="cart" element={<Cart />} />
              <Route path="credits" element={<Credits />} />
              {later.map(([path, title, phase, text]) => (
                <Route key={path} path={path.slice(1)} element={<InfoPage title={title} phase={phase} text={text} />} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ShopProvider>
  )
}
