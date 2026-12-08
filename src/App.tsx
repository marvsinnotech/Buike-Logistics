import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Preloader } from './components/Preloader';
import { UgNavbar } from './components/ug/UgNavbar';
import { usePublicLogisticsData } from './hooks/usePublicLogisticsData';
import { Admin } from './pages/Admin';
import { CustomerPortal } from './pages/CustomerPortal';
import { Home } from './pages/Home';
import {
  AboutPage,
  BookingPage,
  ContactPage,
  HowItWorksPage,
  ServicesPage,
  WhyUsPage,
} from './pages/PublicPages';
import type { Service } from './types/database';
import { resolveAppRoute, type AppRoute } from './types/navigation';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveAppRoute(window.location.pathname)
  );
  const [preloaderDone, setPreloaderDone] = useState(
    () => resolveAppRoute(window.location.pathname) === '/admin'
  );
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const {
    configured,
    services,
    businessHours,
    blockedDates,
    settings,
    loading,
    error,
    refetch,
  } = usePublicLogisticsData();

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveAppRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: AppRoute) => {
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectServiceAndBook = useCallback(
    (service: Service) => {
      setSelectedServiceId(service.id);
      navigate('/book');
    },
    [navigate]
  );

  const businessName = settings?.business_name || 'Buike Logistics';

  if (route === '/admin') {
    return (
      <Admin
        businessName={businessName}
        onNavigateHome={() => navigate('/')}
        onPublicDataMutated={refetch}
      />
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
          onNavigate={navigate}
        />

        <main className="flex-1">
          {route === '/' && (
            <Home
              configured={configured}
              services={services}
              settings={settings}
              loading={loading}
              error={error}
              selectedServiceId={selectedServiceId}
              onSelectServiceAndBook={handleSelectServiceAndBook}
              onNavigate={navigate}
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
              onNavigate={navigate}
            />
          )}

          {route === '/why-us' && <WhyUsPage onNavigate={navigate} />}

          {route === '/how-it-works' && (
            <HowItWorksPage onNavigate={navigate} />
          )}

          {route === '/about' && (
            <AboutPage businessName={businessName} onNavigate={navigate} />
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
              onNavigate={navigate}
            />
          )}

          {route === '/portal' && (
            <CustomerPortal businessName={businessName} onNavigate={navigate} />
          )}

          {route === '/contact' && (
            <ContactPage
              settings={settings}
              businessHours={businessHours}
              onNavigate={navigate}
            />
          )}
        </main>

        <Footer settings={settings} onNavigate={navigate} />
      </div>
    </>
  );
}
