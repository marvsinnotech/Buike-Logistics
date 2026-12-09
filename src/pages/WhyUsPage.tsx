import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import { WhyChooseUsSection } from '../components/WhyChooseUsSection';
import type { AppRoute } from '../types/navigation';

export interface WhyUsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function WhyUsPage({ onNavigate }: WhyUsPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="Operational Standards"
        title="Why Senders & Businesses Choose Us"
        description="Structured scheduling, careful chain-of-custody parcel handling, and clear dispatch communication across every booked pickup."
        currentLabel="Why Us"
        onNavigate={onNavigate}
      />
      <WhyChooseUsSection />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/services',
            eyebrow: 'Available Options',
            title: 'Explore Services',
            description:
              'Compare collection durations, descriptions, and rates across our active services.',
          },
          {
            route: '/about',
            eyebrow: 'Our Company',
            title: 'About Buike Logistics',
            description:
              'Learn how our dispatch desk supports everyday senders and business teams.',
          },
          {
            route: '/book',
            eyebrow: 'Reserve a Slot',
            title: 'Book a Delivery',
            description:
              'Lock in an available collection window tailored to active operating hours.',
          },
        ]}
      />
    </>
  );
}

export default WhyUsPage;
