import { hasPermission } from '../../lib/api';

/**
 * The admin navigation.
 *
 * Each item names the permission it needs. Hiding an item is cosmetic only —
 * every route behind it is enforced server-side, and typing the tab name into
 * the URL still gets a 403 from the API. This map exists so a cashier is not
 * shown eight doors they cannot open, not as a security boundary.
 */
export const NAV_GROUPS = [
  {
    id: 'overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', permission: 'dashboard:view' },
    ],
  },
  {
    id: 'business',
    label: 'Business',
    items: [
      { id: 'bookings', label: 'Bookings', icon: 'fa-calendar-check', permission: 'bookings:manage' },
      { id: 'appointments', label: 'Appointments', icon: 'fa-calendar-day', permission: 'appointments:manage' },
      { id: 'leads', label: 'Estimate leads', icon: 'fa-bullseye', permission: 'leads:manage' },
      { id: 'merchandise-inquiries', label: 'Merchandise quotes', icon: 'fa-boxes-packing', permission: 'leads:manage' },
      { id: 'messages', label: 'Messages', icon: 'fa-envelope', permission: 'messages:manage' },
      { id: 'customers', label: 'Customers', icon: 'fa-user-group', permission: 'customers:view' },
      { id: 'products', label: 'Products', icon: 'fa-box', permission: 'products:view' },
      { id: 'brands', label: 'Brands', icon: 'fa-handshake', permission: 'products:view' },
      { id: 'invoices', label: 'Invoices', icon: 'fa-file-invoice-dollar', permission: 'invoices:view' },
      { id: 'expenses', label: 'Expenses', icon: 'fa-receipt', permission: 'expenses:manage' },
    ],
  },
  {
    id: 'portals',
    label: 'Portals',
    items: [
      { id: 'clients', label: 'Client tracker', icon: 'fa-folder-open', permission: 'customers:view' },
      { id: 'students', label: 'Student academy', icon: 'fa-user-graduate', permission: 'customers:view' },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    items: [
      { id: 'general', label: 'General & SEO', icon: 'fa-sliders', permission: 'cms:manage' },
      { id: 'hero-about', label: 'Hero & About', icon: 'fa-house', permission: 'cms:manage' },
      { id: 'merchandise', label: 'Branded Merchandise', icon: 'fa-shirt', permission: 'cms:manage' },
      { id: 'services', label: 'Services', icon: 'fa-bell-concierge', permission: 'cms:manage' },
      { id: 'courses', label: 'Courses', icon: 'fa-graduation-cap', permission: 'cms:manage' },
      { id: 'pricing', label: 'Pricing', icon: 'fa-tags', permission: 'cms:manage' },
      { id: 'portfolio', label: 'Portfolio', icon: 'fa-images', permission: 'cms:manage' },
      { id: 'testimonials', label: 'Testimonials', icon: 'fa-comment-dots', permission: 'cms:manage' },
      { id: 'team', label: 'Team', icon: 'fa-users', permission: 'cms:manage' },
      { id: 'blogs', label: 'Blog', icon: 'fa-newspaper', permission: 'cms:manage' },
      { id: 'case-studies', label: 'Case studies', icon: 'fa-chart-line', permission: 'cms:manage' },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'media', label: 'Media library', icon: 'fa-photo-film', permission: 'media:manage' },
      { id: 'admins', label: 'Users & access', icon: 'fa-user-shield', permission: 'users:manage' },
      { id: 'integrations', label: 'Integrations', icon: 'fa-network-wired', permission: 'settings:manage' },
    ],
  },
];

/** The groups this user can actually see, with empty groups dropped. */
export const visibleNav = () =>
  NAV_GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || hasPermission(i.permission)) }))
    .filter((g) => g.items.length > 0);

/** Flat lookup of tab id → item, for titles and permission checks. */
export const navIndex = () =>
  Object.fromEntries(NAV_GROUPS.flatMap((g) => g.items).map((i) => [i.id, i]));

/** The first tab this user may open — used when their landing tab is denied. */
export const firstAllowedTab = () => visibleNav()[0]?.items[0]?.id || 'dashboard';

export const mayOpen = (tabId) => {
  const item = navIndex()[tabId];
  if (!item) return false;
  return !item.permission || hasPermission(item.permission);
};
