import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Key public routes for SEO pre-rendering
 */
const PRERENDER_ROUTES = [
  {
    path: '/',
    title: 'Next Vision Creators | Digital Marketing & Business Software',
    description: 'Next Vision Creators is a digital marketing agency building business software, websites, brand identities, video content, and campaigns. Explore our services and client work.',
    heading: 'Next Vision Creators',
    content: 'Next Vision Creators provides digital marketing, social media campaigns, SEO, brand design, video production, business software, websites, and practical training.'
  },
  {
    path: '/services',
    title: 'Digital Marketing & Creative Services | Next Vision Creators',
    description: 'Explore digital marketing, social media, SEO, video production, brand design, business software, and branded merchandise from Next Vision Creators.',
    heading: 'Our Digital Media Services',
    content: 'Digital marketing, social media, SEO, video editing, brand design, websites, and business management systems from the Next Vision Creators team.'
  },
  {
    path: '/courses',
    title: 'Academy Courses & Bootcamps | Next Vision Creators',
    description: 'Practical training in video post-production, graphic design, and digital media. Explore the courses from Next Vision Creators.',
    heading: 'Creative Academy & Professional Training',
    content: 'Master video post-production, motion graphics, and graphic design with mentor-led practical bootcamps designed for global freelancing.'
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | Next Vision Creators',
    description: 'Learn how Next Vision Creators protects and handles your personal data in accordance with GDPR, CCPA, and global privacy standards.',
    heading: 'Privacy Policy — Next Vision Creators',
    content: 'Our comprehensive privacy policy outlines how Next Vision Creators collects, uses, and safeguards your personal data under GDPR and CCPA compliance.'
  },
  {
    path: '/terms',
    title: 'Terms of Service | Next Vision Creators',
    description: 'Terms and conditions governing the use of Next Vision Creators website, media services, and academy enrollment.',
    heading: 'Terms of Service — Next Vision Creators',
    content: 'Legal terms governing all client engagements, academy enrollments, payment milestones, intellectual property, and acceptable use.'
  },
  {
    path: '/refund-policy',
    title: 'Refund & Revision Policy | Next Vision Creators',
    description: 'Read our transparent refund, milestone revision, and satisfaction guarantee policy for creative services and courses.',
    heading: 'Refund & Revision Policy — Next Vision Creators',
    content: 'Transparent refund timelines, milestone-based revision policies, and our 14-day client satisfaction guarantee.'
  },
  {
    path: '/cookie-policy',
    title: 'Cookie Policy | Next Vision Creators',
    description: 'Detailed explanation of how Next Vision Creators uses essential, analytics, and functional cookies on our website.',
    heading: 'Cookie Policy — Next Vision Creators',
    content: 'Understand our usage of cookies, user consent management, and granular opt-out controls for analytics and third-party trackers.'
  }
];

/**
 * Pre-render plugin for SPA SEO
 * Automatically outputs pre-rendered HTML files for key routes in dist/
 */
function prerenderSeoPlugin() {
  let distDir;
  return {
    name: 'vite-plugin-prerender-seo',
    apply: 'build',
    configResolved(config) {
      distDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const templatePath = path.join(distDir, 'index.html');
      if (!fs.existsSync(templatePath)) return;

      const baseHtml = fs.readFileSync(templatePath, 'utf-8');

      for (const route of PRERENDER_ROUTES) {
        let routeHtml = baseHtml;

        // Inject page title
        routeHtml = routeHtml.replace(/<title>.*?<\/title>/i, `<title>${route.title}</title>`);

        // Inject meta description
        if (/<meta\s+name="description"/i.test(routeHtml)) {
          routeHtml = routeHtml.replace(
            /<meta\s+name="description"\s+content=".*?"\s*\/?>/i,
            `<meta name="description" content="${route.description}" />`
          );
        } else {
          routeHtml = routeHtml.replace(
            /<\/head>/i,
            `  <meta name="description" content="${route.description}" />\n</head>`
          );
        }

        // Replace existing canonical and Open Graph tags so crawlers see one value.
        const canonicalUrl = `https://nextvisioncreator.com${route.path === '/' ? '' : route.path}`;
        routeHtml = routeHtml.replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, `<link rel="canonical" href="${canonicalUrl}" />`);
        routeHtml = routeHtml.replace(/<meta property="og:title" content="[^"]*"\s*\/>/i, `<meta property="og:title" content="${route.title}" />`);
        routeHtml = routeHtml.replace(/<meta property="og:description" content="[^"]*"\s*\/>/i, `<meta property="og:description" content="${route.description}" />`);
        routeHtml = routeHtml.replace(/<meta property="og:url" content="[^"]*"\s*\/>/i, `<meta property="og:url" content="${canonicalUrl}" />`);
        routeHtml = routeHtml.replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/i, `<meta name="twitter:title" content="${route.title}" />`);
        routeHtml = routeHtml.replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/i, `<meta name="twitter:description" content="${route.description}" />`);
        routeHtml = routeHtml.replace(/<meta name="twitter:url" content="[^"]*"\s*\/>/i, `<meta name="twitter:url" content="${canonicalUrl}" />`);

        // Keep the semantic snapshot available to non-JavaScript crawlers while
        // showing visitors a centered, branded loading state during hydration.
        const loadingShell = `<script>document.documentElement.classList.add('nvc-js-loading')</script>
          <style>
            html.nvc-js-loading .prerendered-route-snapshot { display: none !important; }
            html.nvc-js-loading #root:has(> .prerendered-route-snapshot)::before {
              content: ''; display: block; min-height: 100vh;
              background: #f7f9fc url('/images/logo.webp') center center / 88px auto no-repeat;
            }
            html[data-theme="dark"].nvc-js-loading #root:has(> .prerendered-route-snapshot)::before { background-color: #09142b; }
          </style>`;
        routeHtml = routeHtml.replace(/<\/head>/i, `${loadingShell}</head>`);

        // Inject semantic snapshot inside #root for crawlers without JavaScript execution
        const semanticPrerender = `
          <div class="prerendered-route-snapshot" data-prerendered="${route.path}">
            <main>
              <h1>${route.heading}</h1>
              <p>${route.content}</p>
            </main>
          </div>
        `;
        routeHtml = routeHtml.replace(
          '<div id="root"></div>',
          `<div id="root">${semanticPrerender}</div>`
        );

        if (route.path === '/') {
          fs.writeFileSync(templatePath, routeHtml, 'utf-8');
        } else {
          const routeDir = path.join(distDir, route.path.replace(/^\//, ''));
          fs.mkdirSync(routeDir, { recursive: true });
          fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf-8');
        }
      }

      console.log(`[prerender] Successfully generated pre-rendered SEO pages for ${PRERENDER_ROUTES.length} routes.`);
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    prerenderSeoPlugin()
  ],
  server: {
    watch: {
      ignored: ['**/*.tmp', '**/*.~tmp', '**/*.crdownload', '**/Unconfirmed*']
    },
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/uploads': 'http://127.0.0.1:3001'
    }
  }
});
