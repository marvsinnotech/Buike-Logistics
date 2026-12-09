import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Footer } from './components/Footer';
import { Preloader } from './components/Preloader';
import { UgNavbar } from './components/ug/UgNavbar';
import { usePublicLogisticsData } from './hooks/usePublicLogisticsData';
import type { Service } from './types/database';
import {
  getPageTitle,
  readServiceIdFromLocation,
  resolveAppRoute,
  type AppRoute,
} from './types/navigation';

const Home = lazy(() => import('./pages/Home'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const WhyUsPage = lazy(() => import('./pages/WhyUsPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const CustomerPortal = lazy(() => import('./pages/CustomerPortal'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const Admin = lazy(() => import('./pages/Admin'));

function PageRouteFallback({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center bg-[#F6F8FB] ${
        fullScreen ? 'min-h-screen' : 'min-h-[55vh] pt-16'
      }`}
    >
      <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs text-xs sm:text-sm font-medium text-slate-600">
        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
        <span>Loading page...</span>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveAppRoute(window.location.pathname)
  );
  const [preloaderDone, setPreloaderDone] = useState(
    () => resolveAppRoute(window.location.pathname) === '/admin'
  );
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(() =>
    readServiceIdFromLocation()
  );

  const {
    configured,
    services,
    businessHours,
    blockedDates,
    settings,
    loading,
    error,
    refetch,
  } = usePublicLogisticsData({ enabled: route !== '/admin' });

  const businessName = settings?.business_name || 'Buike Logistics';

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveAppRoute(window.location.pathname));
      setSelectedServiceId(readServiceIdFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = getPageTitle(route, businessName);
  }, [route, businessName]);

  const navigate = useCallback((target: AppRoute, serviceId?: string | null) => {
    const nextUrl =
      target === '/book' && serviceId
        ? `/book?service=${encodeURIComponent(serviceId)}`
        : target;

    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectServiceAndBook = useCallback(
    (service: Service) => {
      setSelectedServiceId(service.id);
      navigate('/book', service.id);
    },
    [navigate]
  );

  if (route === '/admin') {
    return (
      <Suspense fallback={<PageRouteFallback fullScreen />}>
        <Admin
          businessName={businessName}
          onNavigateHome={() => navigate('/')}
          onPublicDataMutated={refetch}
        />
      </Suspense>
    );
  }

  return (
    <>
      {!preloaderDone && (
        <Preloader
          brandName={businessName}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      <div className="min-h-screen flex flex-col bg-[#F6F8FB]">
        <UgNavbar
          brandName={businessName}
          phoneNumber={settings?.business_phone}
          currentRoute={route}
          onNavigate={(target) => navigate(target)}
        />

        <main className="flex-1">
          <Suspense fallback={<PageRouteFallback />}>
            {route === '/' && (
              <Home
                configured={configured}
                services={services}
                settings={settings}
                loading={loading}
                error={error}
                selectedServiceId={selectedServiceId}
                onSelectServiceAndBook={handleSelectServiceAndBook}
                onNavigate={(target) => navigate(target)}
              />
            )}

            {route === '/services' && (
              <ServicesPage
                services={services}
                loading={loading}
                error={error}
                selectedServiceId={selectedServiceId}
                isBackendConfigured={configured}
                onSelectService={handleSelectServiceAndBook}
                onNavigate={(target) => navigate(target)}
              />
            )}

            {route === '/why-us' && (
              <WhyUsPage onNavigate={(target) => navigate(target)} />
            )}

            {route === '/how-it-works' && (
              <HowItWorksPage onNavigate={(target) => navigate(target)} />
            )}

            {route === '/about' && (
              <AboutPage
                businessName={businessName}
                onNavigate={(target) => navigate(target)}
              />
            )}

            {route === '/book' && (
              <BookingPage
                services={services}
                businessHours={businessHours}
                blockedDates={blockedDates}
                settings={settings}
                selectedServiceId={selectedServiceId}
                onSelectServiceId={setSelectedServiceId}
                isBackendConfigured={configured}
                onNavigate={(target) => navigate(target)}
              />
            )}

            {route === '/portal' && (
              <CustomerPortal
                businessName={businessName}
                onNavigate={(target) => navigate(target)}
              />
            )}

            {route === '/contact' && (
              <ContactPage
                settings={settings}
                businessHours={businessHours}
                onNavigate={(target) => navigate(target)}
              />
            )}
          </Suspense>
        </main>

        <Footer settings={settings} onNavigate={(target) => navigate(target)} />
      </div>
    </>
  );
}
