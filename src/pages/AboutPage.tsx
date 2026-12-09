import { AboutSection } from '../components/AboutSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import type { AppRoute } from '../types/navigation';

export interface AboutPageProps {
  businessName: string;
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ businessName, onNavigate }: AboutPageProps) {
  return (
    <>
      <PageHeader
        eyebrow="About Us"
        title={`Built for Dependable Dispatch at ${businessName}`}
        description="Modern courier logistics combining structured time-window booking with attentive, accountable parcel handling."
        currentLabel="About"
        onNavigate={onNavigate}
      />
      <AboutSection
        businessName={businessName}
        onBookClick={() => onNavigate('/book')}
      />
      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/why-us',
            eyebrow: 'Core Pillars',
            title: 'Why Choose Us',
            description:
              'Discover the service principles behind every scheduled collection and handoff.',
          },
          {
            route: '/services',
            eyebrow: 'Courier Catalog',
            title: 'View Delivery Services',
            description:
              'Explore active services ready for same-day, document, or scheduled dispatch.',
          },
          {
            route: '/contact',
            eyebrow: 'Get in Touch',
            title: 'Contact Dispatch',
            description:
              'Reach our operations office by email or phone and review operating hours.',
          },
        ]}
      />
    </>
  );
}

export default AboutPage;
