import { ContactSection } from '../components/ContactSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import type { BusinessHour, BusinessSettings } from '../types/database';
import type { AppRoute } from '../types/navigation';

export interface ContactPageProps {
  settings: BusinessSettings | null;
  businessHours: BusinessHour[];
  onNavigate: (route: AppRoute) => void;
}

export function ContactPage({
  settings,
  businessHours,
  onNavigate,
}: ContactPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="Operations Desk"
        title="Contact & Operating Hours"
        description="Connect directly with our dispatch team or review weekly collection and delivery hours."
        currentLabel="Contact"
        onNavigate={onNavigate}
      />
      <ContactSection settings={settings} businessHours={businessHours} />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/book',
            eyebrow: 'Ready When You Are',
            title: 'Book a Delivery',
            description:
              'Schedule an online collection window directly with real-time slot availability.',
          },
          {
            route: '/services',
            eyebrow: 'Courier Options',
            title: 'Explore Services',
            description:
              'Browse available courier and dispatch services tailored to your shipment.',
          },
          {
            route: '/about',
            eyebrow: 'Company Profile',
            title: 'About Us',
            description:
              'Learn more about our commitment to reliable parcel care and dispatch.',
          },
        ]}
      />
    </>
  );
}

export default ContactPage;
