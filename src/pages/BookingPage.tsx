import { BookingSection } from '../components/BookingSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import type {
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../types/database';
import type { AppRoute } from '../types/navigation';

export interface BookingPageProps {
  services: Service[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
  selectedServiceId: string | null;
  onSelectServiceId: (id: string) => void;
  isBackendConfigured: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function BookingPage({
  services,
  businessHours,
  blockedDates,
  settings,
  selectedServiceId,
  onSelectServiceId,
  isBackendConfigured,
  onNavigate,
}: BookingPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="Online Booking"
        title="Schedule Your Delivery Collection"
        description="Select a service, choose an open collection window aligned with our operating schedule, and enter your contact details."
        currentLabel="Book a Delivery"
        onNavigate={onNavigate}
      />
      <BookingSection
        services={services}
        businessHours={businessHours}
        blockedDates={blockedDates}
        settings={settings}
        selectedServiceId={selectedServiceId}
        onSelectServiceId={onSelectServiceId}
        isBackendConfigured={isBackendConfigured}
        onTrackOrder={() => onNavigate('/portal')}
      />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/services',
            eyebrow: 'Compare Options',
            title: 'Review All Services',
            description:
              'View detailed visual previews and rates for each active delivery service.',
          },
          {
            route: '/how-it-works',
            eyebrow: 'Booking Guide',
            title: 'How It Works',
            description:
              'See what happens after your delivery request is submitted to dispatch.',
          },
          {
            route: '/contact',
            eyebrow: 'Need Assistance?',
            title: 'Contact Operations',
            description:
              'Questions about special parcel requirements or collection hours? Reach out.',
          },
        ]}
      />
    </>
  );
}

export default BookingPage;
