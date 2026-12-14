import PublicImage from '../components/PublicImage';
import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHero from '../components/PageHero';
import { useCms } from '../data/CmsContext';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';
import NotFound from './NotFound';

// Static blog posts data
const blogPosts = [
  {
    id: 1,
    title: 'How to Grow Your YouTube Channel from 0 to 10K Subscribers',
    category: 'YouTube',
    date: 'August 5, 2026',
    author: 'Talal Ahmad',
    image: '/images/blog/youtube-growth.svg',
    excerpt: 'Learn the proven strategies we use to grow YouTube channels fast — from niche selection, SEO optimization, to consistent content schedules that actually work.',
    readTime: '5 min read',
    tags: ['YouTube', 'Growth', 'SEO']
  },
  {
    id: 2,
    title: 'Top 5 Video Editing Techniques for Cinematic Results',
    category: 'Video Editing',
    date: 'July 28, 2026',
    author: 'Mohammed Tayyab',
    image: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&h=500&fit=crop',
    excerpt: 'Discover the professional editing techniques used in Hollywood-level productions — color grading, sound design, pacing, and transitions that transform raw footage.',
    readTime: '7 min read',
    tags: ['Video Editing', 'Premiere Pro', 'DaVinci']
  },
  {
    id: 3,
    title: 'Complete Guide to Digital Marketing for Pakistani Businesses',
    category: 'Digital Marketing',
    date: 'July 20, 2026',
    author: 'Talal Ahmad',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=500&fit=crop',
    excerpt: 'A step-by-step guide tailored for Pakistani SMEs looking to leverage Facebook Ads, Google Ads, and SEO to grow their customer base in 2026.',
    readTime: '8 min read',
    tags: ['Marketing', 'Pakistan', 'Ads']
  },
  {
    id: 4,
    title: 'Freelancing 101: How to Start Earning Online from Pakistan',
    category: 'Freelancing',
    date: 'July 15, 2026',
    author: 'Zainab Ahmad',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=500&fit=crop',
    excerpt: 'Everything you need to know to land your first freelance client on Fiverr or Upwork — from building your profile to pricing your services competitively.',
    readTime: '6 min read',
    tags: ['Freelancing', 'Fiverr', 'Upwork']
  },
  {
    id: 5,
    title: 'Graphic Design Trends to Follow in 2026',
    category: 'Graphic Design',
    date: 'July 8, 2026',
    author: 'Labiba Noor',
    image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=800&h=500&fit=crop',
    excerpt: 'Explore the hottest graphic design trends dominating brands and social media in 2026 — from glassmorphism and bold typography to AI-assisted design tools.',
    readTime: '4 min read',
    tags: ['Design', 'Trends', '2026']
  },
  {
    id: 6,
    title: 'Amazon Seller Guide: How to Optimize Your Listings for More Sales',
    category: 'E-Commerce',
    date: 'June 30, 2026',
    author: 'Asad Raza',
    image: '/images/blog/ecommerce-listings.svg',
    excerpt: 'Maximize your Amazon store revenue with these proven listing optimization strategies — keyword research, bullet points, A+ content, and PPC campaigns.',
    readTime: '9 min read',
    tags: ['Amazon', 'E-Commerce', 'Selling']
  }
];

const categoryColors = {
  'YouTube': '#ef4444',
  'Video Editing': '#8b5cf6',
  'Digital Marketing': '#3b82f6',
  'Freelancing': '#10b981',
  'Graphic Design': '#f59e0b',
  'E-Commerce': '#ec4899',
};

export default function BlogPage() {
  const { data } = useCms();

  useSeo({
    title: 'Blog',
    description: 'Tips, tutorials and insights on digital media, marketing and freelancing.',
    siteName: 'Next Vision Creators',
  });
  const general = data?.general || {};
  const posts = (data?.posts && Array.isArray(data.posts) && data.posts.length > 0) ? data.posts : blogPosts;
  
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', ...Array.from(new Set(posts.map(p => p.category).filter(Boolean)))];

  const filtered = posts.filter(post => {
    const matchesCategory = activeCategory === 'All' || post.category === activeCategory;
    const matchesSearch = !searchQuery.trim() || 
      post.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      post.excerpt?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.author?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  return (
    <div className="page-shell">

      <PageHero
        eyebrow="Knowledge Hub"
        title="NVC Blog"
        subtitle="Tips, tutorials, and insights on digital media, marketing & freelancing"
      />

      {/* Search + category filter. No band behind it — it floats like the rest. */}
      <section className="blog-toolbar">
        <div className="container">
          <div className="blog-search">
            <i className="fas fa-search" aria-hidden="true"></i>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles, authors or topics"
              aria-label="Search blog articles"
            />
            {searchQuery && (
              <button type="button" className="blog-search__clear" onClick={() => setSearchQuery('')} aria-label="Clear search">
                <i className="fas fa-times" aria-hidden="true"></i>
              </button>
            )}
          </div>
          <div className="blog-chips" role="tablist" aria-label="Filter by category">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                className={`blog-chip${activeCategory === cat ? ' is-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Posts Grid & Magazine Feature */}
      <section style={{ padding: '40px 0 80px', background: 'transparent' }}>
        <div className="container">
          {/* Featured Editorial Cover Story (shown when no search/filter) */}
          {!searchQuery.trim() && activeCategory === 'All' && filtered.length > 0 && (
            <div className="mb-5">
              <article
                style={{
                  background: 'var(--nvc-surface)',
                  border: '1px solid var(--nvc-line)',
                  borderRadius: '22px',
                  overflow: 'hidden',
                  boxShadow: 'var(--card-shadow)',
                  transition: 'transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
                }}
              >
                <div className="row g-0 align-items-center">
                  <div className="col-lg-7">
                    <div style={{ position: 'relative', height: '100%', minHeight: '340px', overflow: 'hidden' }}>
                      <PublicImage
                        src={filtered[0].image}
                        alt={filtered[0].title}
                        width="800"
                        height="500"
                        loading="lazy"
                        decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: '340px' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: '18px',
                          left: '18px',
                          background: categoryColors[filtered[0].category] || 'var(--nvc-primary)',
                          color: '#fff',
                          padding: '5px 14px',
                          borderRadius: '999px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                        }}
                      >
                        {filtered[0].category}
                      </span>
                    </div>
                  </div>
                  <div className="col-lg-5">
                    <div style={{ padding: 'clamp(1.75rem, 3.5vw, 2.75rem)' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--red-ink)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px' }}>
                        <i className="fas fa-star" aria-hidden="true" />
                        <span>Featured Cover Story</span>
                      </div>
                      <h2 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)', lineHeight: 1.3, marginBottom: '14px' }}>
                        {filtered[0].title}
                      </h2>
                      <p style={{ color: 'var(--nvc-muted)', fontSize: '0.94rem', lineHeight: 1.65, marginBottom: '22px' }}>
                        {filtered[0].excerpt}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.8rem', color: 'var(--nvc-muted)', marginBottom: '24px' }}>
                        <span><i className="fas fa-calendar-alt me-1 text-danger" />{filtered[0].date}</span>
                        <span><i className="fas fa-clock me-1 text-cyan" />{filtered[0].readTime}</span>
                        <span><i className="fas fa-user-circle me-1" />{filtered[0].author}</span>
                      </div>
                      <Link
                        to={`/blog/${filtered[0].slug || filtered[0].id}`}
                        className="btn-primary-custom"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', padding: '12px 26px', borderRadius: '50px', fontWeight: 700 }}
                      >
                        <span>Read Full Story</span>
                        <i className="fas fa-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* Grid of articles */}
          <div className="row g-4">
            {(searchQuery.trim() || activeCategory !== 'All' ? filtered : filtered.slice(1)).map((post, i) => (
              <div className={`${i % 4 === 0 || i % 4 === 3 ? 'col-lg-7' : 'col-lg-5'} col-md-6`} key={post.id}>
                <article className="blog-card glass-card">
                  {/* Image. The radius comes from cards.css so it follows the card. */}
                  <div className="blog-card__media" style={{ position: 'relative', height: '200px' }}>
                    <PublicImage src={post.image} alt={post.title} width="800" height="500" loading="lazy" decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
                      onMouseEnter={e => e.target.style.transform = 'scale(1.07)'}
                      onMouseLeave={e => e.target.style.transform = 'scale(1)'}
                    />
                    <span style={{
                      position: 'absolute', top: '14px', left: '14px',
                      background: categoryColors[post.category] || 'var(--nvc-primary)',
                      color: '#fff', padding: '4px 12px', borderRadius: '12px',
                      fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                    }}>
                      {post.category}
                    </span>
                  </div>

                  {/* Content */}
                  <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span className="editorial-card-kicker">From the journal / {String(i + 1).padStart(2, '0')}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' }}>
                      <span style={{ color: 'var(--nvc-muted)', fontSize: '0.8rem' }}>
                        <i className="fas fa-calendar-alt" style={{ marginRight: '5px' }} />{post.date}
                      </span>
                      <span style={{ color: 'var(--nvc-muted)', fontSize: '0.8rem' }}>
                        <i className="fas fa-clock" style={{ marginRight: '5px' }} />{post.readTime}
                      </span>
                    </div>
                    <h2 style={{ color: 'var(--nvc-text)', fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.5, marginBottom: '12px' }}>
                      {post.title}
                    </h2>
                    <p style={{ color: 'var(--nvc-muted)', fontSize: '0.9rem', lineHeight: 1.7, flex: 1, marginBottom: '20px' }}>
                      {post.excerpt}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--nvc-line)', paddingTop: '14px', gap: '10px' }}>
                      <span style={{ color: 'var(--nvc-muted)', fontSize: '0.82rem', fontWeight: 500, minWidth: 0, flex: 1, display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
                        <i className="fas fa-user-circle" style={{ marginRight: '6px', color: 'var(--nvc-primary)', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{post.author}</span>
                      </span>
                      <Link
                        to={`/blog/${post.slug || post.id}`}
                        className="blog-card__more"
                        style={{ flexShrink: 0, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        aria-label={`Read: ${post.title}`}
                      >
                        Read article <i className="fas fa-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Intelligence Briefing Box */}
      <section style={{ padding: '60px 0 90px', textAlign: 'center' }}>
        <div className="container">
          <div
            style={{
              background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-blue) 9%, var(--surface)), color-mix(in srgb, var(--brand-red) 8%, var(--surface)))',
              border: '1px solid var(--nvc-line)',
              borderRadius: '22px',
              padding: 'clamp(2rem, 4vw, 3rem)',
              maxWidth: '820px',
              margin: '0 auto',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--cyan-ink)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px' }}>
              <i className="fas fa-newspaper" aria-hidden="true" />
              <span>NVC Intelligence Briefing</span>
            </div>
            <h2 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', marginBottom: '14px' }}>
              Stay Ahead of Algorithmic &amp; Digital Trends
            </h2>
            <p style={{ color: 'var(--nvc-muted)', marginBottom: '28px', maxWidth: '580px', margin: '0 auto 28px', fontSize: '0.98rem', lineHeight: 1.65 }}>
              Receive direct notifications when new case studies, DaVinci Resolve color grading frameworks, YouTube algorithm updates, or BMS architecture insights are published.
            </p>
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent("Hello NVC Editorial Team, I would like to subscribe to your WhatsApp digital intelligence briefings.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-custom"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '10px',
                padding: '14px 36px', borderRadius: '50px',
                textDecoration: 'none', fontWeight: 700, fontSize: '0.96rem'
              }}
            >
              <i className="fab fa-whatsapp fs-5" aria-hidden="true" />
              <span>Subscribe via WhatsApp Direct</span>
            </a>
          </div>
        </div>
      </section>

      <Footer onNavigate={() => {}} />
      <a href={`https://wa.me/${cleanPhone}`} target="_blank" rel="noopener noreferrer"
        className="whatsapp-float" aria-label="Chat on WhatsApp"><i className="fab fa-whatsapp" /></a>
    </div>
  );
}

/**
 * A single article at /blog/:slug.
 *
 * Each post now has its own URL, so it can be shared, linked and indexed.
 * An unknown slug renders the 404 rather than an empty page.
 */
export function BlogPost() {
  const { slug } = useParams();
  const { data } = useCms();
  const navigate = useNavigate();
  const general = data.general || {};
  const posts = (data.posts && data.posts.length ? data.posts : blogPosts);
  const post = posts.find((p) => String(p.slug || p.id) === String(slug));

  useSeo(post
    ? {
        title: post.title,
        description: post.excerpt,
        siteName: 'Next Vision Creators',
        image: post.image,
        type: 'article',
        canonical: `/blog/${post.slug || post.id}`,
      }
    : { title: 'Article not found', description: 'That article does not exist.' });

  if (!post) return <NotFound />;

  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');
  return <BlogDetail post={post} onBack={() => navigate('/blog')} general={general} cleanPhone={cleanPhone} />;
}

function BlogDetail({ post, onBack, general, cleanPhone }) {
  const color = categoryColors[post.category] || 'var(--nvc-primary)';
  const phone = cleanPhone || (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');
  return (
    <div className="page-shell">

      <div className="container" style={{ maxWidth: '820px', padding: '50px 20px' }}>
        <button onClick={onBack}
          style={{
            background: 'var(--nvc-surface-soft)', border: '1px solid var(--nvc-line)',
            color: 'var(--nvc-text)', padding: '9px 20px', borderRadius: '50px',
            cursor: 'pointer', marginBottom: '36px', fontSize: '0.9rem',
            display: 'inline-flex', alignItems: 'center', gap: '8px'
          }}>
          ← Back to Blog
        </button>

        <span style={{
          background: color, color: '#fff', padding: '4px 14px', borderRadius: '12px',
          fontSize: '0.78rem', fontWeight: 700, display: 'inline-block', marginBottom: '20px'
        }}>{post.category}</span>

        <h1 style={{
          color: 'var(--nvc-text)', fontWeight: 800, fontSize: 'clamp(1.6rem, 4vw, 2.4rem)',
          lineHeight: 1.35, marginBottom: '18px'
        }}>{post.title}</h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '34px', flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--nvc-muted)', fontSize: '0.88rem' }}>
            <i className="fas fa-user-circle" style={{ marginRight: '6px', color }} />{post.author}
          </span>
          <span style={{ color: 'var(--nvc-muted)', fontSize: '0.88rem' }}>
            <i className="fas fa-calendar-alt" style={{ marginRight: '6px', color }} />{post.date}
          </span>
          <span style={{ color: 'var(--nvc-muted)', fontSize: '0.88rem' }}>
            <i className="fas fa-clock" style={{ marginRight: '6px', color }} />{post.readTime}
          </span>
        </div>

        <PublicImage src={post.image} alt={post.title}
          width="820" height="420" fetchPriority="high" decoding="async"
          style={{ width: '100%', borderRadius: '16px', marginBottom: '36px', maxHeight: '420px', objectFit: 'cover' }} 
        />

        <div style={{
          color: 'var(--nvc-text)', fontSize: '1.05rem', lineHeight: 1.9,
          borderTop: '1px solid var(--nvc-line)', paddingTop: '30px'
        }}>
          {post.content ? (
            post.content.split('\n\n').map((paragraph, idx) => (
              <p key={idx} style={{ marginBottom: '20px', whiteSpace: 'pre-line' }}>{paragraph}</p>
            ))
          ) : (
            <>
              <p>{post.excerpt}</p>
              <p style={{ marginTop: '22px', color: 'var(--nvc-muted)' }}>
                At NVC, we believe in sharing knowledge that helps our community grow. Whether you're a beginner trying to break into the digital space or an experienced professional looking to sharpen your skills, our blog is your go-to resource.
              </p>
            </>
          )}
        </div>

        <div style={{ marginTop: '40px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {(Array.isArray(post.tags) ? post.tags : (typeof post.tags === 'string' ? post.tags.split(',') : [])).map((tag, tIdx) => {
            const cleanTag = typeof tag === 'string' ? tag.trim().replace(/^#/, '') : String(tag);
            if (!cleanTag) return null;
            return (
              <span key={tIdx} style={{
                background: 'color-mix(in srgb, var(--nvc-primary) 12%, transparent)', 
                border: '1px solid color-mix(in srgb, var(--nvc-primary) 25%, transparent)',
                color: 'var(--nvc-primary)', padding: '5px 14px', borderRadius: '20px', fontSize: '0.82rem', fontWeight: 600
              }}>#{cleanTag}</span>
            );
          })}
        </div>

        <div style={{ marginTop: '50px', textAlign: 'center' }}>
          <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hi, I read your blog post "${post.title}" and would love to ask a question!`)}`}
            target="_blank" rel="noopener noreferrer"
            className="btn-primary-custom"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '10px',
              padding: '13px 32px', borderRadius: '50px',
              textDecoration: 'none', fontWeight: 600
            }}>
            <i className="fab fa-whatsapp fs-5" /> Discuss on WhatsApp
          </a>
        </div>
      </div>
      <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer"
        className="whatsapp-float" aria-label="Chat on WhatsApp"><i className="fab fa-whatsapp" /></a>
    </div>
  );
}

