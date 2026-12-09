import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import { ServicesSection } from '../components/ServicesSection';
import type { Service } from '../types/database';
import type { AppRoute } from '../types/navigation';

export interface ServicesPageProps {
  services: Service[];
  loading: boolean;
  error: string | null;
  selectedServiceId: string | null;
  isBackendConfigured: boolean;
  onSelectService: (service: Service) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ServicesPage({
  services,
  loading,
  error,
  selectedServiceId,
  isBackendConfigured,
  onSelectService,
  onNavigate,
}: ServicesPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="Courier Catalog"
        title="Delivery Services & Transparent Rates"
        description="Explore active courier options and select any service to carry your choice straight into our live collection booking flow."
        currentLabel="Services"
        onNavigate={onNavigate}
      />
      <ServicesSection
        services={services}
        loading={loading}
        error={error}
        selectedServiceId={selectedServiceId}
        isBackendConfigured={isBackendConfigured}
        onSelectService={onSelectService}
      />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/book',
            eyebrow: 'Ready to Schedule',
            title: 'Book a Delivery',
            description:
              'Pick a collection date and available time window for your selected courier service.',
          },
          {
            route: '/how-it-works',
            eyebrow: 'Step-by-Step Guide',
            title: 'How It Works',
            description:
              'See how our four-step booking and collection handoff keeps every shipment clear.',
          },
          {
            route: '/why-us',
            eyebrow: 'Service Standards',
            title: 'Why Choose Us',
            description:
              'Review our operational commitments around parcel care, punctuality, and support.',
          },
        ]}
      />
    </>
  );
}

export default ServicesPage;
