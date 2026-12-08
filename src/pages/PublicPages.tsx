import { AboutSection } from '../components/AboutSection';
import { BookingSection } from '../components/BookingSection';
import { ContactSection } from '../components/ContactSection';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import { ServicesSection } from '../components/ServicesSection';
import { WhyChooseUsSection } from '../components/WhyChooseUsSection';
import type {
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../types/database';
import type { AppRoute } from '../types/navigation';

interface ServicesPageProps {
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

interface WhyUsPageProps {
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

interface HowItWorksPageProps {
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

interface AboutPageProps {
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

interface BookingPageProps {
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

interface ContactPageProps {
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
