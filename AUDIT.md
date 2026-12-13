# Next Vision Creators — Audit

Audit date: 2026-08-17. Scope: `Website - Copy/` is the implementation source; the sibling `Website/` static site and CMS-dashboard snapshot were inspected as reference only.

## Current stack

- React `19.2.8`, React DOM `19.2.8`, Vite `8.2.0`, and React Router DOM `6.30.4` (verified in `package.json`).
- Plain JSX/CSS; no TypeScript, backend, database, test runner, form-validation library, or server-side renderer.
- Oxc lint is configured; Bootstrap, Font Awesome, and GSAP are referenced in JSX/CSS but are not declared package dependencies. The HTML shell currently supplies those browser globals, making the React app fragile.

## Source inventory

| File | Purpose | Dependencies / notes |
| --- | --- | --- |
| `src/main.jsx` | React entry point. | Loads `index.css` and `App`; **does not mount `CmsProvider`**. |
| `src/App.jsx` | Router and public/admin route table. | Pages and `Navbar`; `/admin` is public. |
| `src/index.css` | Leftover Vite-like global tokens/layout. | Conflicts stylistically with `Home.css`; media-query nesting depends on modern CSS parsing. |
| `src/App.css` | Unused starter stylesheet. | No import; Vite starter residue. |
| `src/data/cmsData.js` | Seed content: site settings, sections, services, courses, pricing, portfolio, team, testimonials. | Remote image URLs and hard-coded Google Apps Script URL. |
| `src/data/CmsContext.jsx` | In-memory/localStorage CMS provider. | Reads/writes `nvc_cms_data`; no API/auth/error/loading state. |
| `src/styles/Home.css` | Main visual system for the current dark static site. | Assumes Bootstrap utility/grid classes and Font Awesome. |
| `src/styles/Admin.css` | Admin dashboard styling. | Admin-only classes. |
| `src/components/Navbar.jsx` | Responsive nav and public `/admin` link. | `useCms`, React Router, Bootstrap classes. |
| `src/components/Hero.jsx` | Homepage hero and animated stats. | `useCms`, `window.gsap`, `window.ScrollTrigger`. |
| `src/components/About.jsx` | About, mission, and vision. | `useCms`, GSAP, remote image. |
| `src/components/Services.jsx` | Service-card section. | `useCms`, GSAP. |
| `src/components/Courses.jsx` | Course-card section and contact scroll. | `useCms`, GSAP. |
| `src/components/Pricing.jsx` | Pricing cards and contact scroll. | `useCms`, GSAP. |
| `src/components/Counters.jsx` | Animated project/student counter band. | `useCms`, GSAP/ScrollTrigger. |
| `src/components/Portfolio.jsx` | Filterable portfolio grid/video launcher. | `useCms`, GSAP; no details route or accessible item button. |
| `src/components/Testimonials.jsx` | Testimonial grid. | `useCms`, GSAP. |
| `src/components/Team.jsx` | Team grid. | `useCms`, GSAP. |
| `src/components/Contact.jsx` | Contact form and map. | `useCms`; posts via no-CORS Google Script then optionally opens WhatsApp; uses unsafe HTML for hours. |
| `src/components/Footer.jsx` | Footer links and contact summary. | `useCms`; works only with Home's scroll callback. |
| `src/components/VideoModal.jsx` | YouTube iframe overlay. | Local state from Home; no dialog semantics/focus trap. |
| `src/pages/Home.jsx` | Composes all public sections. | All components, `Home.css`, `useCms`; some unused active-section state. |
| `src/pages/Services.jsx` | Full services page. | `useCms`, Footer; duplicates service rendering using extensive inline styles. |
| `src/pages/Courses.jsx` | Full courses page. | `useCms`, Footer; duplicates course rendering with inline styles. |
| `src/pages/Team.jsx` | Full team page. | `useCms`, Footer; duplicates team rendering with inline styles. |
| `src/pages/Blog.jsx` | Blog listing UI. | Static `blogPosts` array, `useCms`, Footer; no details/CMS/API. |
| `src/pages/AdminDashboard.jsx` | Local CMS editing dashboard. | `useCms`, `Admin.css`; synchronous array mutation/state only. |

## Real versus simulated platform behavior

`CmsContext.jsx` persists `initialCmsData` from `cmsData.js` in localStorage only. There is no backend, database, migration, authentication, role enforcement, validation, upload storage, email service, or notification system. `/admin` is simply a frontend route and is visible from the main navigation. The contact form's optional Google Apps Script submission is `no-cors`, so success cannot be verified and records are not available in the dashboard.

## Feature gap assessment

| Target feature | Status | Evidence / gap |
| --- | --- | --- |
| Professional public site and responsive sections | Partially exists | Components plus `Home.css`; depends on undeclared globals and page styling is inconsistent. |
| Design system and light/dark toggle | Missing | Only an unrelated `prefers-color-scheme` token set in `index.css`; main design is dark-only. |
| Services, courses, team, testimonials | Partially exists | Present but localStorage-backed, duplicate page implementations, no loading/error/empty states. |
| Portfolio case studies | Partial | Grid/filter/video modal exists; no detail content, routes, or CMS fields. |
| Blog CMS/list/detail/categories/tags | Partial | Static list exists; no detail route or persistence. |
| Lead intake | Missing | Contact form is not a structured project intake and no lead record is created. |
| Appointments | Missing | No availability, booking, confirmation, or administration. |
| Contact API/spam protection | Partial | UI exists; Google Script/WhatsApp flow only; no honeypot/server validation/notification. |
| Auth and admin/editor roles | Missing | `/admin` is completely public. |
| API/database/migrations/OpenAPI | Missing | No server directory. |
| Media uploads | Missing | URL fields only; images are remote links. |
| Notifications | Missing | No email or in-dashboard notifications. |
| SEO/sitemap/robots/consent analytics | Missing | Static `index.html` only; no route-level metadata/sitemap/consent. |
| Security/rate limit/CORS | Missing | Browser-side only; remote script URL is hard coded in seed data. |
| Deployment/env docs | Missing | No `.env.example` or deployment configuration. |

## Reference material worth preserving

- The legacy `Website/nvc2026.html` provides the agency voice, Kamoke contact details, six service/course areas, pricing framing, portfolio filter concept, and dark blue/purple creative-studio direction. Its hero copy, mission, and vision are already largely represented in `cmsData.js`.
- The legacy site also establishes useful content anchors: `nextvisioncreators@gmail.com`, the WhatsApp number, the Kamoke address, and the professional-training emphasis. These must be confirmed before production publishing rather than copied as immutable configuration.
- The static site and CMS snapshot are useful for dashboard density, grouped content editing, modal patterns, and the network/hexagonal visual language. They should not be copied wholesale: both contain third-party bundled markup/styles and the legacy site embeds external assets.

## Risks and required rework

1. The missing `CmsProvider` around `App` means current `useCms()` calls will throw at runtime unless an omitted wrapper exists outside this source tree.
2. Existing admin mutations assume synchronous local state. They must become async API calls with optimistic/confirmed updates, validation, query states, and authorization handling.
3. Page-specific inline styling duplicates visual rules and prevents a consistent light theme; migrate these in place to shared tokenized styles.
4. External image hosts, Google Apps Script, YouTube, Maps, Bootstrap, Font Awesome, and GSAP create availability, privacy, CSP, and dependency risks. Replace or explicitly configure them through approved dependencies/environment variables.
5. `dangerouslySetInnerHTML` for business hours becomes an XSS surface when content becomes CMS-managed.
6. Index-based list keys, interactive `div`s, missing focus management, and hover-only interactions need accessibility remediation.
7. The source is JavaScript-only. Introducing TypeScript and a server changes the project structure but is justified by the requested typed, authenticated platform; existing JSX will be migrated incrementally rather than discarded.
