import { ServicesSection } from '../components/ServicesSection';
import { WhyChooseUsSection } from '../components/WhyChooseUsSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { UgHero } from '../components/ug/UgHero';
import type { BusinessSettings, Service } from '../types/database';
import type { AppRoute } from '../types/navigation';

interface HomeProps {
  configured: boolean;
  services: Service[];
  settings: BusinessSettings | null;
  loading: boolean;
  error: string | null;
  selectedServiceId: string | null;
  onSelectServiceAndBook: (service: Service) => void;
  onNavigate: (route: AppRoute) => void;
}

export function Home({
  configured,
  services,
  settings,
  loading,
  error,
  selectedServiceId,
  onSelectServiceAndBook,
  onNavigate,
}: HomeProps) {
  const businessName = settings?.business_name || 'Buike Logistics';

  return (
    <>
      <UgHero
        brandName={businessName}
        onBookDelivery={() => onNavigate('/book')}
        onTrackOrder={() => onNavigate('/portal')}
        onExploreServices={() => onNavigate('/services')}
      />

      <ServicesSection
        services={services}
        loading={loading}
        error={error}
        selectedServiceId={selectedServiceId}
        isBackendConfigured={configured}
        onSelectService={onSelectServiceAndBook}
      />

      <WhyChooseUsSection />

      <PageCrossLinks
        heading="Explore Buike Logistics"
        onNavigate={onNavigate}
        links={[
          {
            route: '/how-it-works',
            eyebrow: 'Dispatch Workflow',
            title: 'How It Works',
            description:
              'Walk through our four-step scheduling process from service selection to confirmation.',
          },
          {
            route: '/about',
            eyebrow: 'Our Story & Standards',
            title: 'About Us',
            description:
              'Discover how we support everyday senders and businesses with accountable parcel care.',
          },
          {
            route: '/contact',
            eyebrow: 'Direct Dispatch Desk',
            title: 'Contact & Operating Hours',
            description:
              'View weekly collection hours or get in touch with our operations team directly.',
          },
        ]}
      />
    </>
  );
}

export default Home;
