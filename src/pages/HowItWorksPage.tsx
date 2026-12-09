import { HowItWorksSection } from '../components/HowItWorksSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import type { AppRoute } from '../types/navigation';

export interface HowItWorksPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="Dispatch Process"
        title="How Delivery Scheduling Works"
        description="Arrange a scheduled pickup in four straightforward steps—from picking your service to receiving immediate booking confirmation."
        currentLabel="How It Works"
        onNavigate={onNavigate}
      />
      <HowItWorksSection />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/services',
            eyebrow: 'Step 01',
            title: 'Browse Delivery Services',
            description:
              'Start by reviewing active courier services and selecting the right match.',
          },
          {
            route: '/book',
            eyebrow: 'Start Booking',
            title: 'Schedule a Collection',
            description:
              'Choose an available date and time slot and submit your parcel instructions.',
          },
          {
            route: '/contact',
            eyebrow: 'Dispatch Hours',
            title: 'Contact & Hours',
            description:
              'Check our weekly operating hours or reach our operations desk directly.',
          },
        ]}
      />
    </>
  );
}

export default HowItWorksPage;
