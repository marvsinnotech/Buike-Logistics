export type AppRoute =
  | '/'
  | '/services'
  | '/why-us'
  | '/how-it-works'
  | '/about'
  | '/book'
  | '/portal'
  | '/contact'
  | '/admin';

export interface NavRouteItem {
  route: Exclude<AppRoute, '/admin' | '/book'>;
  label: string;
}

export const PUBLIC_NAV_ITEMS: NavRouteItem[] = [
  { route: '/', label: 'Home' },
  { route: '/services', label: 'Services' },
  { route: '/why-us', label: 'Why Us' },
  { route: '/how-it-works', label: 'How It Works' },
  { route: '/about', label: 'About' },
  { route: '/portal', label: 'Track Order' },
  { route: '/contact', label: 'Contact' },
];

export function resolveAppRoute(pathname: string): AppRoute {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  switch (normalized) {
    case '/services':
    case '/why-us':
    case '/how-it-works':
    case '/about':
    case '/book':
    case '/portal':
    case '/contact':
    case '/admin':
      return normalized;
    case '/track':
      return '/portal';
    default:
      if (normalized.startsWith('/admin')) return '/admin';
      return '/';
  }
}

export function getPageTitle(
  route: AppRoute,
  businessName: string = 'Buike Logistics'
): string {
  switch (route) {
    case '/services':
      return `Delivery Services — ${businessName}`;
    case '/why-us':
      return `Why Choose Us — ${businessName}`;
    case '/how-it-works':
      return `How It Works — ${businessName}`;
    case '/about':
      return `About Us — ${businessName}`;
    case '/book':
      return `Book a Delivery — ${businessName}`;
    case '/portal':
      return `Track Shipment — ${businessName}`;
    case '/contact':
      return `Contact & Hours — ${businessName}`;
    case '/admin':
      return `Admin Console — ${businessName}`;
    case '/':
    default:
      return `${businessName} — Delivering More Than Packages, Delivering Peace of Mind`;
  }
}

export function readServiceIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('service');
  return value && value.trim().length > 0 ? value.trim() : null;
}
