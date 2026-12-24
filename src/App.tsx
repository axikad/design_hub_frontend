/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ToastContainer } from './components/common/ToastContainer';
import { VerifiedKycRoute } from './components/studio/VerifiedKycRoute';

const page = <T extends Record<string, React.ComponentType>>(load: () => Promise<T>, name: keyof T) =>
  lazy(async () => ({ default: (await load())[name] }));

const HomePage = page(() => import('./pages/HomePage'), 'HomePage');
const ExplorePage = page(() => import('./pages/ExplorePage'), 'ExplorePage');
const DesignDetailsPage = page(() => import('./pages/DesignDetailsPage'), 'DesignDetailsPage');
const CollectionsPage = page(() => import('./pages/CollectionsPage'), 'CollectionsPage');
const CollectionDetailPage = page(() => import('./pages/CollectionDetailPage'), 'CollectionDetailPage');
const CatalogsPage = page(() => import('./pages/CatalogsPage'), 'CatalogsPage');
const CatalogDetailPage = page(() => import('./pages/CatalogDetailPage'), 'CatalogDetailPage');
const CheckoutPage = page(() => import('./pages/CheckoutPage'), 'CheckoutPage');
const AuthPage = page(() => import('./pages/AuthPage'), 'AuthPage');
const BuyerAccountPage = page(() => import('./pages/BuyerAccountPage'), 'BuyerAccountPage');
const PurchasesPage = page(() => import('./pages/PurchasesPage'), 'PurchasesPage');
const StudioDashboardPage = page(() => import('./pages/studio/StudioDashboardPage'), 'StudioDashboardPage');
const MyDesignsPage = page(() => import('./pages/studio/MyDesignsPage'), 'MyDesignsPage');
const AddEditDesignPage = page(() => import('./pages/studio/AddEditDesignPage'), 'AddEditDesignPage');
const MyCollectionsPage = page(() => import('./pages/studio/MyCollectionsPage'), 'MyCollectionsPage');
const MyCatalogsPage = page(() => import('./pages/studio/MyCatalogsPage'), 'MyCatalogsPage');
const SellerWalletPage = page(() => import('./pages/studio/SellerWalletPage'), 'SellerWalletPage');
const SellerKycPage = page(() => import('./pages/studio/SellerKycPage'), 'SellerKycPage');
const AboutPage = page(() => import('./pages/legal/LegalPages'), 'AboutPage');
const TermsPage = page(() => import('./pages/legal/LegalPages'), 'TermsPage');
const PrivacyPage = page(() => import('./pages/legal/LegalPages'), 'PrivacyPage');
const RefundPage = page(() => import('./pages/legal/LegalPages'), 'RefundPage');
const CancellationPage = page(() => import('./pages/legal/LegalPages'), 'CancellationPage');
const HelpCenterPage = page(() => import('./pages/legal/LegalPages'), 'HelpCenterPage');
const ContactPage = page(() => import('./pages/ContactPage'), 'ContactPage');
const NotFoundPage = page(() => import('./pages/legal/LegalPages'), 'NotFoundPage');

const routeTitles: Record<string, string> = {
  '/home': 'Home',
  '/explore': 'Explore designs',
  '/collections': 'Design folders',
  '/catalogs': 'Catalogs',
  '/auth': 'Sign in',
  '/register': 'Create account',
  '/account': 'My account',
  '/account/purchases': 'My purchases',
  '/studio': 'My studio',
  '/studio/designs': 'My designs',
  '/studio/collections': 'My folders',
  '/studio/catalogs': 'My catalogs',
  '/studio/wallet': 'Wallet & settlements',
  '/studio/kyc': 'Seller verification',
  '/about': 'About us',
  '/terms': 'Terms and conditions',
  '/privacy': 'Privacy policy',
  '/refund': 'Refund policy',
  '/cancellation': 'Cancellation policy',
  '/contact': 'Contact us',
};

const RouteEffects = () => {
  const { pathname } = useLocation();
  const { siteConfiguration } = useApp();
  const firstRender = useRef(true);
  useEffect(() => {
    window.scrollTo(0, 0);
    const exactTitle = routeTitles[pathname];
    const sectionTitle = pathname.startsWith('/design/') ? 'Design details' : pathname.startsWith('/collections/') ? 'Folder details' : pathname.startsWith('/catalogs/') ? 'Catalog details' : undefined;
    const { branding, seo } = siteConfiguration;
    const pageTitle = exactTitle || sectionTitle;
    document.title = pathname === '/' ? seo.title : `${pageTitle || branding.name} | ${branding.name}`;

    setMeta('name', 'description', seo.description);
    setMeta('name', 'keywords', seo.keywords);
    setMeta('name', 'application-name', branding.name);
    setMeta('property', 'og:title', document.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:site_name', branding.name);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', window.location.href);
    setMeta('name', 'twitter:card', branding.logoUrl ? 'summary_large_image' : 'summary');
    setMeta('name', 'twitter:title', document.title);
    setMeta('name', 'twitter:description', seo.description);
    if (branding.logoUrl) {
      setMeta('property', 'og:image', branding.logoUrl);
      setMeta('name', 'twitter:image', branding.logoUrl);
    } else {
      removeMeta('property', 'og:image');
      removeMeta('name', 'twitter:image');
    }
    const canonicalPath = pathname === '/explore' ? '/' : pathname;
    setLink('canonical', `${window.location.origin}${canonicalPath}`);
    if (branding.faviconUrl) setLink('icon', branding.faviconUrl);
    setStructuredData('website-structured-data', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      url: `${window.location.origin}/`,
      name: branding.name,
    });
    setStructuredData('organization-structured-data', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      url: `${window.location.origin}/`,
      name: branding.name,
      ...(branding.logoUrl ? { logo: branding.logoUrl } : {}),
    });

    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
  }, [pathname, siteConfiguration]);
  return null;
};

const setMeta = (attribute: 'name' | 'property', key: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
};

const removeMeta = (attribute: 'name' | 'property', key: string) => {
  document.head.querySelector(`meta[${attribute}="${key}"]`)?.remove();
};

const setLink = (rel: string, href: string) => {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.appendChild(element);
  }
  element.href = href;
};

const setStructuredData = (id: string, data: Record<string, unknown>) => {
  let element = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
  if (!element) {
    element = document.createElement('script');
    element.id = id;
    element.type = 'application/ld+json';
    document.head.appendChild(element);
  }
  element.textContent = JSON.stringify(data);
};

const PageLoading = () => (
  <div className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4" role="status" aria-live="polite">
    <div className="flex items-center gap-3 text-sm text-stone-500"><span className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-amber-800" />Loading page…</div>
  </div>
);

const RequireAccount: React.FC<{ children: React.ReactNode; seller?: boolean }> = ({ children, seller = false }) => {
  const { user, authReady } = useApp();
  const location = useLocation();
  if (!authReady) return <PageLoading />;
  if (!user.isLoggedIn) return <Navigate to="/auth" replace state={{ returnTo: `${location.pathname}${location.search}` }} />;
  if (seller && user.role !== 'seller') return <div className="mx-auto flex min-h-[55vh] max-w-xl items-center px-4 py-16"><div className="w-full rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">403 · Permission required</p><h1 className="mt-3 font-serif text-2xl font-semibold text-stone-950">Creator access is not enabled</h1><p className="mt-2 text-sm leading-6 text-stone-600">Your account is signed in, but it does not have permission to use seller tools.</p></div></div>;
  return <>{children}</>;
};

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <RouteEffects />
        <div className="flex flex-col min-h-screen text-stone-900 bg-[#FAF8F5]">
          <a href="#main-content" className="sr-only z-[100] rounded-lg bg-stone-950 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
            <Suspense fallback={<PageLoading />}>
            <Routes>
              {/* Public Discovery Routes */}
              <Route path="/" element={<ExplorePage />} />
              <Route path="/home" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/design/:id" element={<DesignDetailsPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/collections/:id" element={<CollectionDetailPage />} />
              <Route path="/catalogs" element={<CatalogsPage />} />
              <Route path="/catalogs/:id" element={<CatalogDetailPage />} />
              <Route path="/creator/:id" element={<Navigate to="/explore" replace />} />

              {/* Checkout & Commerce */}
              <Route path="/checkout/:type/:id" element={<RequireAccount><CheckoutPage /></RequireAccount>} />

              {/* Authentication */}
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />

              {/* Buyer Account */}
              <Route path="/account" element={<RequireAccount><BuyerAccountPage /></RequireAccount>} />
              <Route path="/account/purchases" element={<RequireAccount><PurchasesPage /></RequireAccount>} />

              {/* Seller Studio */}
              <Route path="/studio" element={<RequireAccount seller><StudioDashboardPage /></RequireAccount>} />
              <Route path="/studio/designs" element={<RequireAccount seller><MyDesignsPage /></RequireAccount>} />
              <Route path="/studio/designs/new" element={<RequireAccount seller><VerifiedKycRoute><AddEditDesignPage /></VerifiedKycRoute></RequireAccount>} />
              <Route path="/studio/designs/edit/:id" element={<RequireAccount seller><AddEditDesignPage /></RequireAccount>} />
              <Route path="/studio/collections" element={<RequireAccount seller><MyCollectionsPage /></RequireAccount>} />
              <Route path="/studio/catalogs" element={<RequireAccount seller><MyCatalogsPage /></RequireAccount>} />
              <Route path="/studio/wallet" element={<RequireAccount seller><SellerWalletPage /></RequireAccount>} />
              <Route path="/studio/kyc" element={<RequireAccount seller><SellerKycPage /></RequireAccount>} />

              {/* Settings, Legal & Support */}
              <Route path="/settings" element={<RequireAccount><Navigate to="/account?tab=security" replace /></RequireAccount>} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/refund" element={<RefundPage />} />
              <Route path="/cancellation" element={<CancellationPage />} />
              <Route path="/help" element={<HelpCenterPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* 404 Fallback */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
          </main>
          <Footer />
          <MobileBottomNav />
          <ToastContainer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
