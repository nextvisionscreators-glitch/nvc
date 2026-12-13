/**
 * Configuration for the simple CMS list editors.
 *
 * Each entry describes one collection to ContentListTab: where its rows come
 * from, what the modal type is called, and which fields supply the thumbnail,
 * title and subtitle. Adding a collection is a config entry, not another
 * hundred lines of JSX.
 *
 * `modal` must match the string the AdminDashboard modal switch expects —
 * that is the key openModal, deleteItem and reorderControls all address.
 */
export const CONTENT_TABS = {
  services: {
    heading: 'Services Manager',
    addLabel: 'Add Service',
    modal: 'service',
    thumb: { type: 'icon', field: 'icon' },
    title: 'title',
    subtitle: 'text',
    emptyIcon: 'fa-briefcase',
    emptyText: 'No services yet. Add the work you offer.',
  },

  courses: {
    heading: 'Courses & Training Manager',
    addLabel: 'Add Course',
    modal: 'course',
    thumb: { type: 'image', field: 'image' },
    title: 'title',
    subtitle: 'text',
    emptyIcon: 'fa-graduation-cap',
    emptyText: 'No courses yet. Add your first course.',
  },

  portfolio: {
    heading: 'Portfolio Showcase Manager',
    addLabel: 'Add Item',
    modal: 'portfolio',
    thumb: { type: 'image', field: 'image' },
    title: 'title',
    subtitle: (item) => `Category: ${item.category || 'uncategorised'}${item.industryCategory ? ` • ${item.industryCategory}` : ''}`,
    emptyIcon: 'fa-images',
    emptyText: 'No portfolio items yet. Add your first piece of work.',
  },

  shorts: {
    heading: 'Shorts & Reels Manager',
    addLabel: 'Add Short',
    modal: 'short',
    thumb: { type: 'image', field: 'thumbnail' },
    title: 'title',
    subtitle: (item) => (item.videoId ? `Video ID: ${item.videoId}` : 'No video ID set'),
    emptyIcon: 'fa-film',
    emptyText: 'No shorts yet. Add a YouTube Short or reel.',
  },

  testimonials: {
    heading: 'Testimonials Manager',
    addLabel: 'Add Review',
    modal: 'testimonial',
    thumb: { type: 'image', field: 'image', round: true },
    title: 'author',
    subtitle: (item) => (item.text ? `“${item.text}”` : ''),
    emptyIcon: 'fa-quote-left',
    emptyText: 'No testimonials yet. Add what your clients say.',
  },

  team: {
    heading: 'Team Members Manager',
    addLabel: 'Add Member',
    modal: 'team',
    thumb: { type: 'image', field: 'image', round: true },
    title: 'name',
    subtitle: (item) => [item.role, item.bio].filter(Boolean).join(' — '),
    emptyIcon: 'fa-users',
    emptyText: 'No team members yet. Add the people behind NVC.',
  },
};
