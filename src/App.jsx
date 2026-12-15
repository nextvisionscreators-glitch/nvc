import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { trackPageView, updateTrackingConfig } from './utils/analytics';
import { useCms } from './data/CmsContext';
import Home from './pages/Home';
import Services from './pages/Services';
import Courses from './pages/Courses';
import AboutPage from './pages/AboutPage';
const Blog = lazy(() => import('./pages/Blog'));
// Same chunk as the list — a reader arriving on an article usually browses on.
const BlogPost = lazy(() => import('./pages/Blog').then((m) => ({ default: m.BlogPost })));
const CaseStudies = lazy(() => import('./pages/CaseStudies'));
const CaseStudyDetail = lazy(() => import('./pages/CaseStudyDetail'));
const BrandedMerchandise = lazy(() => import('./pages/BrandedMerchandise'));
const BusinessManagementSystems = lazy(() => import('./pages/BusinessManagementSystems'));
const EstimatePage = lazy(() => import('./pages/Estimate'));
const Booking = lazy(() => import('./pages/Booking'));
const InvoicePrint = lazy(() => import('./pages/InvoicePrint'));
const ClientPortal = lazy(() => import('./pages/ClientPortal'));
const StudentPortal = lazy(() => import('./pages/StudentPortal'));
const StaffBms = lazy(() => import('./pages/StaffBms'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));

// Legal & Compliance Pages
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'));
const LegalAttributions = lazy(() => import('./pages/LegalAttributions'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));

import NotFound from './pages/NotFound';
import Navbar from './components/Navbar';
import CookieConsent from './components/CookieConsent';
import ProtectedRoute from './components/ProtectedRoute';
import './styles/tokens.css';
import './styles/DesignSystem.css';
import './styles/surfaces.css';
import './styles/refine.css';
import './styles/cards.css';
import './styles/theme-overrides.css';
import './styles/legal.css';
import './styles/accessibility.css'; // WCAG 2.1 AA — always last

function AppLayout() {
  const location = useLocation();
  const { data, source } = useCms();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isPrintRoute = /^\/invoice\/[^/]+\/print$/.test(location.pathname);

  useEffect(() => {
    if (source === 'server') {
      updateTrackingConfig(data.tracking);
    }
  }, [data.tracking, source]);

  useEffect(() => {
    trackPageView();
  }, [location]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <>
      {/* Keyboard Accessibility: Skip to Main Content */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {!isAdminRoute && !isPrintRoute && <Navbar />}

      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={
          <div className="container py-5 text-center" style={{ paddingTop: '160px', color: 'var(--muted)' }} aria-live="polite">
            <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading content...</span></div>
          </div>
        }>
          <Routes key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/branded-merchandise" element={<BrandedMerchandise />} />
            <Route path="/branded-merchandise" element={<BrandedMerchandise />} />
            <Route path="/services/business-management-systems" element={<BusinessManagementSystems />} />
            <Route path="/services/bms" element={<BusinessManagementSystems />} />
            <Route path="/bms" element={<BusinessManagementSystems />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/case-studies" element={<CaseStudies />} />
            <Route path="/case-studies/:slug" element={<CaseStudyDetail />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/team" element={<Navigate to="/about#team" replace />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/estimate" element={<EstimatePage />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/book" element={<Booking />} />
            <Route path="/request-estimate" element={<EstimatePage />} />
            <Route path="/portal/client" element={<ClientPortal />} />
            <Route path="/portal/student" element={<StudentPortal />} />
            <Route path="/portal/staff" element={<StaffBms />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route
              path="/invoice/:id/print"
              element={<ProtectedRoute permission="invoices:print"><InvoicePrint /></ProtectedRoute>}
            />

            {/* Compliance & Legal Routes */}
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/refunds" element={<RefundPolicy />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/licenses" element={<LegalAttributions />} />
            <Route path="/attributions" element={<LegalAttributions />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!isAdminRoute && !isPrintRoute && <CookieConsent />}
    </>
  );
}

function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  );
}

export default App;
