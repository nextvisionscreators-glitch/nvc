import PublicImage from '../components/PublicImage';
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useCms } from '../data/CmsContext';
import { useSeo } from '../lib/useSeo';
import { api } from '../lib/api';
import Footer from '../components/Footer';
import MerchandiseArtwork from '../components/MerchandiseArtwork';
import '../styles/merchandise.css';

const CURRENCIES = [
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'PKR', symbol: 'Rs ', label: 'PKR (Rs)' },
];

const ARTWORK_DRAFT_KEY = 'nvc_merchandise_artwork';

function restoreArtwork() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ARTWORK_DRAFT_KEY));
    return typeof saved?.token === 'string' && typeof saved.originalName === 'string' ? saved : null;
  } catch {
    return null;
  }
}

export default function BrandedMerchandise() {
  const { data, source } = useCms();

  useSeo({
    title: 'Branded Merchandise & Corporate Gifts | Next Vision Creators',
    description:
      'Customized corporate merchandise, employee welcome kits, branded apparel, promotional products, and premium business gifts designed around your company identity.',
    siteName: 'Next Vision Creators',
  });

  const general = data?.general || {};
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  const page = data?.merchandisePage || {};
  const packages = useMemo(() => (data?.merchandisePackages || []).filter((p) => p.isAvailable !== false), [data]);
  const categories = useMemo(
    () => (data?.merchandiseCategories || []).filter((c) => c.active !== false).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)),
    [data]
  );
  const products = useMemo(
    () => (data?.merchandiseProducts || []).filter((p) => p.status === 'published').sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)),
    [data]
  );

  // Currency selection
  const [currency, setCurrency] = useState('EUR');
  // Dated reference values keep estimates usable if the rate service is offline.
  const [exchangeRates, setExchangeRates] = useState({ USD: 1.08, PKR: 299.67, date: '2026-12-13' });

  useEffect(() => {
    const controller = new AbortController();
    fetch('https://api.frankfurter.dev/v2/rates?base=eur&quotes=usd,pkr', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Exchange rate unavailable');
        return response.json();
      })
      .then((result) => {
        const usd = result.find?.((entry) => entry.quote === 'USD');
        const pkr = result.find?.((entry) => entry.quote === 'PKR');
        if (usd?.rate > 0 && pkr?.rate > 0 && /^\d{4}-\d{2}-\d{2}$/.test(usd.date)) {
          setExchangeRates({ USD: usd.rate, PKR: pkr.rate, date: usd.date });
        }
      })
      .catch(() => { /* The dated reference above remains available offline. */ });
    return () => controller.abort();
  }, []);

  const priceFor = useCallback((prices, selectedCurrency = currency) => {
    if (!prices || typeof prices !== 'object') return null;
    const base = prices.EUR ?? prices.GBP;
    if (base == null || !Number.isFinite(Number(base))) return null;
    if (selectedCurrency === 'EUR') return Number(base);
    const rate = exchangeRates[selectedCurrency];
    return rate ? Math.round(Number(base) * rate * (selectedCurrency === 'PKR' ? 1 : 100)) / (selectedCurrency === 'PKR' ? 1 : 100) : null;
  }, [currency, exchangeRates]);

  // Package builder state
  const [selectedTier, setSelectedTier] = useState('Standard');
  const [recipients, setRecipients] = useState(25);
  const [includePackaging, setIncludePackaging] = useState(true);
  const [builderItems, setBuilderItems] = useState([]);

  // Catalog state
  const [catalogCategory, setCatalogCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProductModal, setActiveProductModal] = useState(null);

  // Quote form state
  const [quoteForm, setQuoteForm] = useState({
    fullName: '',
    email: '',
    company: '',
    country: '',
    city: '',
    industry: '',
    deliveryDate: '',
    budgetRange: 'Not sure yet / Request a recommendation',
    packagingRequired: 'Custom Branded Packaging Box',
    shippingRequirements: 'Single HQ Bulk Delivery',
    brandingMethods: ['Screen Printing'],
    hasLogo: true,
    sizeBreakdown: '',
    preferredColors: '',
    notes: '',
    website: '', // honeypot
  });
  const [uploadedArtwork, setUploadedArtwork] = useState(restoreArtwork);
  const [artworkError, setArtworkError] = useState('');
  const uploadPending = useRef(false);
  const quotePending = useRef(false);

  const saveArtwork = (artwork) => {
    setUploadedArtwork(artwork);
    try {
      if (artwork) sessionStorage.setItem(ARTWORK_DRAFT_KEY, JSON.stringify(artwork));
      else sessionStorage.removeItem(ARTWORK_DRAFT_KEY);
    } catch { /* The current draft still works when storage is unavailable. */ }
  };
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [submissionSuccess, setSubmissionSuccess] = useState(null);

  // Accordion FAQ state
  const [openFaq, setOpenFaq] = useState(0);

  // Section refs for smooth scrolling
  const builderRef = useRef(null);
  const quoteRef = useRef(null);

  const scrollToBuilder = () => {
    builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToQuote = () => {
    quoteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Helper to format currency
  const formatMoney = (amount, cur = currency) => {
    if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
      return 'Request Quote';
    }
    const sym = CURRENCIES.find((c) => c.code === cur)?.symbol || `${cur} `;
    const num = Number(amount);
    return `${sym}${num.toLocaleString('en-US', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
  };

  // Sync package selection to builder items
  useEffect(() => {
    if (selectedTier === 'Custom') return;

    const currentPkg = packages.find((p) => p.tier.toLowerCase() === selectedTier.toLowerCase());
    if (currentPkg && currentPkg.includedProductSlugs && products.length > 0) {
      const items = currentPkg.includedProductSlugs
        .map((slug) => {
          const prod = products.find((p) => p.slug === slug);
          if (!prod) return null;
          return {
            productId: prod.id,
            slug: prod.slug,
            productName: prod.name,
            category: prod.category,
            image: prod.image,
            prices: prod.prices,
            unitPrice: priceFor(prod.prices),
            quantity: 1,
            selectedColor: prod.colors?.[0] || 'Default',
            selectedSize: prod.sizes?.[0] || '',
            availableSizes: prod.sizes || [],
            availableColors: prod.colors || [],
          };
        })
        .filter(Boolean);
      setBuilderItems(items);
    }
  }, [selectedTier, packages, products, priceFor]);

  useEffect(() => {
    if (selectedTier !== 'Custom') return;
    setBuilderItems((items) => items.map((item) => ({
      ...item,
      unitPrice: priceFor(item.prices),
    })));
  }, [selectedTier, priceFor]);

  // Handle tier click
  const handleSelectTier = (tierName) => {
    setSelectedTier(tierName);
    scrollToBuilder();
  };

  // Builder Item Quantity Update
  const handleUpdateItemQty = (index, delta) => {
    setBuilderItems((prev) => {
      const copy = [...prev];
      const newQty = Math.max(1, (copy[index].quantity || 1) + delta);
      copy[index] = { ...copy[index], quantity: newQty };
      return copy;
    });
  };

  // Builder Item Variation Update
  const handleUpdateItemVariation = (index, field, value) => {
    setBuilderItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Builder Item Remove
  const handleRemoveBuilderItem = (index) => {
    setBuilderItems((prev) => prev.filter((_, i) => i !== index));
    if (selectedTier !== 'Custom') setSelectedTier('Custom');
  };

  // Add product from catalog to package builder
  const handleAddToBuilder = (product) => {
    const existingIndex = builderItems.findIndex((it) => it.productId === product.id);
    if (existingIndex >= 0) {
      handleUpdateItemQty(existingIndex, 1);
    } else {
      setBuilderItems((prev) => [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          productName: product.name,
          category: product.category,
          image: product.image,
          prices: product.prices,
          unitPrice: priceFor(product.prices),
          quantity: 1,
          selectedColor: product.colors?.[0] || 'Default',
          selectedSize: product.sizes?.[0] || '',
          availableSizes: product.sizes || [],
          availableColors: product.colors || [],
        },
      ]);
    }
    if (selectedTier !== 'Custom') setSelectedTier('Custom');
    scrollToBuilder();
  };

  // Pricing Calculation
  const currentPkgData = packages.find((p) => p.tier.toLowerCase() === selectedTier.toLowerCase());

  const calculatedTotals = useMemo(() => {
    const count = Math.max(1, Number(recipients) || 1);
    let subtotal = 0;
    let packagingFee = 0;
    let isEstimate = true;

    if (selectedTier !== 'Custom' && priceFor(currentPkgData?.prices) !== null) {
      // Fixed tier per-person pricing model
      const basePerPerson = priceFor(currentPkgData.prices);
      subtotal = basePerPerson * count;
      if (includePackaging && priceFor(currentPkgData.packagingPrice)) {
        packagingFee = priceFor(currentPkgData.packagingPrice) * count;
      }
    } else {
      // Custom sum of items model
      const perRecipientSum = builderItems.reduce((acc, it) => acc + (it.unitPrice || 0) * (it.quantity || 1), 0);
      subtotal = perRecipientSum * count;
      if (includePackaging) {
        // Standard packaging estimate
        const pkgUnit = priceFor({ EUR: 4 });
        packagingFee = pkgUnit * count;
      }
    }

    const hasUnpricedItems = selectedTier === 'Custom' && builderItems.some((item) => item.unitPrice == null);
    const total = hasUnpricedItems ? null : subtotal + packagingFee;
    return {
      subtotal,
      packagingFee,
      total,
      hasValidPrice: subtotal > 0 && !hasUnpricedItems,
      hasUnpricedItems,
      isEstimate,
    };
  }, [selectedTier, currentPkgData, priceFor, recipients, includePackaging, builderItems]);

  // Filtered Products for Catalog Explorer
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      const matchCat = catalogCategory === 'all' || prod.categoryId === catalogCategory || prod.category?.toLowerCase() === catalogCategory.toLowerCase();
      const matchSearch =
        !searchQuery.trim() ||
        prod.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prod.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prod.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [products, catalogCategory, searchQuery]);

  // Artwork Upload Handler
  const handleArtworkUpload = async (e) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || uploadPending.current || quotePending.current) return;
    setArtworkError('');

    if (file.size > 10 * 1024 * 1024) {
      setArtworkError('Choose an artwork file up to 10 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('artwork', file);
    uploadPending.current = true;
    setIsUploading(true);
    try {
      const artwork = await api.upload('/api/v1/merchandise/upload-artwork', formData);
      if (!artwork?.token) throw new Error('The server could not attach this file. Please try again.');
      saveArtwork(artwork);
    } catch (err) {
      setArtworkError(err.message || 'Artwork upload failed. Please try again.');
    } finally {
      uploadPending.current = false;
      setIsUploading(false);
    }
  };

  // Quote Form Submission
  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    if (uploadPending.current || quotePending.current) return;

    // Client-side validations
    const errors = {};
    if (!quoteForm.fullName.trim() || quoteForm.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!quoteForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quoteForm.email.trim())) {
      errors.email = 'Please provide a valid business email address.';
    }
    if (!quoteForm.company.trim()) {
      errors.company = 'Please enter your company or organization name.';
    }
    if (!quoteForm.country.trim()) {
      errors.country = 'Please enter your delivery country.';
    }
    if (!quoteForm.city.trim()) {
      errors.city = 'Please enter your delivery city.';
    }
    const recCount = Number(recipients);
    if (!recCount || recCount < 1) {
      errors.recipients = 'Please specify at least 1 recipient / employee.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    quotePending.current = true;
    setIsSubmitting(true);

    const payload = {
      fullName: quoteForm.fullName,
      email: quoteForm.email,
      company: quoteForm.company,
      country: quoteForm.country,
      city: quoteForm.city,
      recipients: recCount,
      packageTier: selectedTier,
      currency,
      deliveryDate: quoteForm.deliveryDate,
      industry: quoteForm.industry,
      brandingMethods: quoteForm.brandingMethods,
      hasLogo: Boolean(quoteForm.hasLogo),
      artworkToken: uploadedArtwork?.token,
      budgetRange: quoteForm.budgetRange,
      packagingRequired: includePackaging ? quoteForm.packagingRequired : 'Standard Bulk Packaging',
      shippingRequirements: quoteForm.shippingRequirements,
      notes: [
        quoteForm.sizeBreakdown ? `Size Breakdown: ${quoteForm.sizeBreakdown}` : '',
        quoteForm.preferredColors ? `Preferred Colors: ${quoteForm.preferredColors}` : '',
        quoteForm.notes,
      ]
        .filter(Boolean)
        .join('\n\n'),
      items: builderItems.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        category: it.category,
        quantity: it.quantity,
        selectedColor: it.selectedColor,
        selectedSize: it.selectedSize,
        ...(it.unitPrice == null ? {} : { unitPrice: it.unitPrice }),
      })),
      estimatedSubtotal: calculatedTotals.hasUnpricedItems ? 0 : calculatedTotals.subtotal,
      estimatedTotal: calculatedTotals.total ?? 0,
      website: quoteForm.website, // honeypot
    };

    const quoteMessage = [
      '*New Merchandise Quote Request — NVC*',
      `Name: ${payload.fullName}`,
      `Email: ${payload.email}`,
      `Company: ${payload.company}`,
      `Location: ${payload.city}, ${payload.country}`,
      `Recipients: ${payload.recipients}`,
      `Package: ${payload.packageTier}`,
      calculatedTotals.hasUnpricedItems
        ? 'Estimated total: final quote required'
        : `Estimated total: ${payload.currency} ${payload.estimatedTotal}`,
      `Items: ${payload.items.map((item) => `${item.productName} x${item.quantity}`).join(', ') || 'Custom package'}`,
      payload.deliveryDate ? `Delivery date: ${payload.deliveryDate}` : '',
      payload.notes ? `Notes: ${payload.notes}` : '',
      uploadedArtwork ? `Artwork file to share separately: ${uploadedArtwork.originalName}` : '',
    ].filter(Boolean).join('\n');
    const manualQuote = {
      manual: true,
      message: 'Your quote details are ready. Open WhatsApp and tap Send to deliver them to our team.',
      whatsappUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(quoteMessage)}`,
    };

    if (source !== 'server') {
      setSubmissionSuccess(manualQuote);
      quotePending.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await api.post('/api/v1/merchandise/inquiries', payload);
      saveArtwork(null);
      setArtworkError('');
      setSubmissionSuccess(response);
    } catch (err) {
      if (err.code === 'ARTWORK_UNAVAILABLE' || err.code === 'ARTWORK_ALREADY_ATTACHED') {
        setArtworkError(err.message);
      } else {
        setSubmissionSuccess(manualQuote);
      }
    } finally {
      quotePending.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="merch-shell">
      {/* 1. Hero Section */}
      <section className="merch-hero">
        <div className="merch-hero-container">
          <div className="merch-badge">
            <i className="fas fa-certificate" aria-hidden="true" />
            <span>{page.badge || 'Corporate Gifting & Merchandise'}</span>
          </div>

          <h1 className="merch-hero-title">
            Make Your Brand Visible. <span className="highlight-red">Make Every</span>{' '}
            <span className="highlight-blue">Connection Count.</span>
          </h1>

          <p className="merch-hero-desc">
            {page.heroDescription ||
              "Discover customized corporate merchandise, employee welcome kits, branded apparel, promotional products, and premium business gifts designed around your company's identity."}
          </p>

          <div className="merch-hero-actions">
            <button type="button" className="merch-btn-primary" onClick={scrollToBuilder}>
              <i className="fas fa-boxes-stacked" aria-hidden="true" /> {page.primaryCta || 'Build Your Merchandise Package'}
            </button>
            <button type="button" className="merch-btn-secondary" onClick={scrollToQuote}>
              <i className="fas fa-file-invoice-dollar" aria-hidden="true" /> {page.secondaryCta || 'Request a Custom Quote'}
            </button>
          </div>

          <div className="merch-hero-stats">
            <div className="merch-stat-card">
              <div className="merch-stat-icon">
                <i className="fas fa-layer-group" aria-hidden="true" />
              </div>
              <div className="merch-stat-text">
                <strong>6 Core Categories</strong>
                <span>Apparel, Drinkware, Tech, Kits</span>
              </div>
            </div>
            <div className="merch-stat-card">
              <div className="merch-stat-icon">
                <i className="fas fa-shirt" aria-hidden="true" />
              </div>
              <div className="merch-stat-text">
                <strong>Full Sizing & Colors</strong>
                <span>XS to 3XL+ Pantone Match</span>
              </div>
            </div>
            <div className="merch-stat-card">
              <div className="merch-stat-icon">
                <i className="fas fa-truck-fast" aria-hidden="true" />
              </div>
              <div className="merch-stat-text">
                <strong>Worldwide Delivery</strong>
                <span>Bulk HQ & Individual Home Ship</span>
              </div>
            </div>
            <div className="merch-stat-card">
              <div className="merch-stat-icon">
                <i className="fas fa-check-double" aria-hidden="true" />
              </div>
              <div className="merch-stat-text">
                <strong>From 25 Units MOQ</strong>
                <span>Accessible for Any Team</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        {/* Currency Switcher */}
        <div className="merch-currency-nav">
          <div className="merch-currency-label">
            <i className="fas fa-globe" aria-hidden="true" />
            <span>Select Currency:</span>
          </div>
          <div className="merch-currency-pills">
            {CURRENCIES.map((cur) => (
              <button
                key={cur.code}
                type="button"
                className={`merch-currency-btn${currency === cur.code ? ' is-active' : ''}`}
                onClick={() => setCurrency(cur.code)}
              >
                {cur.label}
              </button>
            ))}
          </div>
        </div>
        <p className="merch-disclaimer">Euro is the base price. USD and PKR estimates use EUR reference rates (1 EUR = {exchangeRates.USD.toFixed(4)} USD / {exchangeRates.PKR.toFixed(2)} PKR, {exchangeRates.date}). Final quotes may vary.</p>

        <section className="merch-package-panel" aria-labelledby="merch-package-heading">
          <div className="merch-section-heading">
            <h2 id="merch-package-heading">Merchandise Packages</h2>
          </div>

          <div className="merch-package-list">
            {packages.map((pkg) => {
              const price = priceFor(pkg.prices);
              const hasPrice = price != null;
              const highlights = pkg.highlights?.length
                ? pkg.highlights
                : (pkg.includedProductSlugs || []).flatMap((slug) => {
                    const product = products.find((item) => item.slug === slug);
                    return product ? ['1 × ' + product.name] : [];
                  });

              return (
                <details key={pkg.id} className={pkg.featured ? 'is-featured' : undefined}>
                  <summary>
                    <span className="merch-pkg-title">{pkg.name}</span>
                    <span className="merch-pkg-price">
                      {hasPrice ? formatMoney(price, currency) : 'Request Quote'}
                      {hasPrice && <span className="merch-pkg-period"> / recipient</span>}
                    </span>
                    <i className="fas fa-chevron-down merch-pkg-chevron" aria-hidden="true" />
                  </summary>
                  <div className="merch-pkg-content">
                    <p className="merch-pkg-meta">{pkg.tier} Tier{pkg.badge && ' · ' + pkg.badge}</p>
                    {pkg.description && <p>{pkg.description}</p>}
                    <p className="merch-pkg-meta">{pkg.priceNotes || 'Starting estimate (subject to order specs)'}</p>
                    {highlights.length > 0 && (
                      <ul className="merch-pkg-features">
                        {highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                      </ul>
                    )}
                    <button
                      type="button"
                      className={pkg.featured ? 'merch-btn-primary' : 'merch-btn-secondary'}
                      onClick={() => handleSelectTier(pkg.tier)}
                    >
                      Customize in Package Builder
                    </button>
                  </div>
                </details>
              );
            })}
            <details>
              <summary>
                <span className="merch-pkg-title">Custom Kit</span>
                <span className="merch-pkg-price">Priced by selection</span>
                <i className="fas fa-chevron-down merch-pkg-chevron" aria-hidden="true" />
              </summary>
              <div className="merch-pkg-content">
                <p>Choose products and set quantities in the package builder for an itemized estimate.</p>
                <button type="button" className="merch-btn-secondary" onClick={() => handleSelectTier('Custom')}>
                  Build a Custom Kit
                </button>
              </div>
            </details>
          </div>
        </section>

        {/* 3. Interactive Package Builder */}
        <div className="merch-builder-section" ref={builderRef} id="package-builder">
          <div className="merch-section-heading">
            <h2>Interactive Merchandise Configurator</h2>
            <p>Select your tier, fine-tune products, choose colors & apparel sizes, and view preliminary order estimates.</p>
          </div>

          <div className="merch-builder-grid">
            <div className="merch-builder-controls">
              {/* Step 1: Tier Selection */}
              <div className="merch-step-box">
                <div className="merch-step-header">
                  <div className="merch-step-num">1</div>
                  <h3 className="merch-step-title">Choose Package Tier</h3>
                </div>
                <div className="merch-tier-selector">
                  {packages.map((p) => {
                    const isStandard = p.tier.toLowerCase() === 'standard';
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`merch-tier-btn${selectedTier === p.tier ? ' is-active' : ''}${isStandard ? ' is-popular' : ''}`}
                        onClick={() => handleSelectTier(p.tier)}
                      >
                        {isStandard && <span className="merch-tier-chip">Most Popular</span>}
                        <div className="merch-tier-icon">
                          <i className={p.tier === 'Basic' ? 'fas fa-shield-halved' : p.tier === 'Standard' ? 'fas fa-crown' : 'fas fa-gem'} />
                        </div>
                        <strong>{p.tier}</strong>
                        <span className="merch-tier-price">
                          {formatMoney(priceFor(p.prices), currency)} <small>/ person</small>
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={`merch-tier-btn${selectedTier === 'Custom' ? ' is-active' : ''}`}
                    onClick={() => setSelectedTier('Custom')}
                  >
                    <div className="merch-tier-icon">
                      <i className="fas fa-wand-magic-sparkles" />
                    </div>
                    <strong>Custom Kit</strong>
                    <span className="merch-tier-price" style={{ color: 'var(--brand-cyan)' }}>
                      Build item by item
                    </span>
                  </button>
                </div>
              </div>

              {/* Step 2: Recipients / Employee Count */}
              <div className="merch-step-box">
                <div className="merch-step-header">
                  <div className="merch-step-num">2</div>
                  <h3 className="merch-step-title">Recipient Count & Packaging</h3>
                </div>

                <div className="row g-4 align-items-center">
                  <div className="col-lg-6">
                    <label htmlFor="recipients-input" className="form-label d-block mb-2" style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                      Number of Employees / Recipients:
                    </label>

                    {/* Quick Presets */}
                    <div className="merch-recipient-presets">
                      <span className="merch-preset-label">Presets:</span>
                      {[25, 50, 100, 250, 500].map((num) => (
                        <button
                          key={num}
                          type="button"
                          className={`merch-preset-chip${recipients === num ? ' is-active' : ''}`}
                          onClick={() => setRecipients(num)}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    {/* Stepper + Slider */}
                    <div className="merch-recipient-stepper-wrap">
                      <div className="merch-stepper">
                        <button
                          type="button"
                          className="merch-stepper-btn"
                          onClick={() => setRecipients((r) => Math.max(5, r - 5))}
                          aria-label="Decrease recipient count"
                        >
                          <i className="fas fa-minus" />
                        </button>
                        <div className="merch-stepper-val">
                          <input
                            id="recipients-input"
                            type="number"
                            min="1"
                            max="10000"
                            className="merch-stepper-input"
                            value={recipients}
                            onChange={(e) => setRecipients(Math.max(1, Number(e.target.value) || 1))}
                          />
                          <span className="merch-stepper-unit">recipients</span>
                        </div>
                        <button
                          type="button"
                          className="merch-stepper-btn"
                          onClick={() => setRecipients((r) => r + 5)}
                          aria-label="Increase recipient count"
                        >
                          <i className="fas fa-plus" />
                        </button>
                      </div>

                      <input
                        type="range"
                        min="10"
                        max="500"
                        step="5"
                        value={Math.min(500, recipients)}
                        onChange={(e) => setRecipients(Number(e.target.value))}
                        className="merch-range-slider"
                        aria-label="Recipient count slider"
                      />
                    </div>

                    {/* Dynamic volume perk badge */}
                    <div className="merch-volume-perk">
                      <i className="fas fa-bolt" />
                      <span>
                        {recipients >= 250
                          ? 'VIP Tier: Dedicated Account Director & Free Sample Proofing'
                          : recipients >= 100
                          ? 'Volume Milestone: 10% Production Savings Applied'
                          : recipients >= 50
                          ? 'Team Batch: Free Vector Mockup Proofing Included'
                          : 'Standard Production Batch (MOQ 20)'}
                      </span>
                    </div>
                  </div>

                  <div className="col-lg-6">
                    <label className="form-label d-block mb-2" style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                      Gift Packaging Option:
                    </label>

                    <div
                      className={`merch-packaging-card${includePackaging ? ' is-selected' : ''}`}
                      onClick={() => setIncludePackaging(!includePackaging)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setIncludePackaging(!includePackaging)}
                    >
                      <div className="merch-packaging-top">
                        <div className="merch-packaging-icon" aria-hidden="true">
                          <i className="fas fa-gift" />
                        </div>
                        <div className="merch-packaging-checkbox">
                          <i className={`fas ${includePackaging ? 'fa-check-circle' : 'fa-circle'}`} />
                        </div>
                      </div>
                      <div className="merch-packaging-body">
                        <div className="merch-packaging-title-row">
                          <strong className="merch-packaging-title">Luxury Gift Box &amp; Satin Ribbon</strong>
                          <span className="merch-packaging-sep">&bull;</span>
                          <span className="merch-packaging-price">
                            +{formatMoney(priceFor({ EUR: 4 }), currency)}/person
                          </span>
                        </div>
                        <p className="merch-packaging-desc">
                          Magnetic closure presentation box with premium tissue wrap and custom branded satin ribbon.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Configure Included Products */}
              <div className="merch-step-box">
                <div className="merch-step-header">
                  <div className="merch-step-num">3</div>
                  <h3 className="merch-step-title">Configure Selected Products ({builderItems.length})</h3>
                </div>

                {builderItems.length === 0 ? (
                  <div className="p-3 text-center rounded" style={{ background: 'color-mix(in srgb, var(--surface) 40%, transparent)', border: '1px dashed var(--card-border)' }}>
                    <p className="text-muted mb-2" style={{ fontSize: '0.9rem' }}>
                      No items currently selected in this package. Browse our verified products below to add custom items.
                    </p>
                    <button
                      type="button"
                      className="merch-btn-secondary"
                      style={{ padding: '0.45rem 1.1rem', fontSize: '0.85rem' }}
                      onClick={() => document.getElementById('product-catalog')?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      <i className="fas fa-plus me-1" /> Browse Product Catalogue
                    </button>
                  </div>
                ) : (
                  <div className="merch-builder-items">
                    {builderItems.map((item, idx) => (
                      <div key={`${item.productId}-${idx}`} className="merch-item-row">
                        <PublicImage src={item.image} alt={item.productName} className="merch-item-thumb" />

                        <div className="merch-item-info">
                          <strong>{item.productName}</strong>
                          <span>{item.category}</span>
                        </div>

                        <div className="merch-item-controls">
                          {/* Color select */}
                          {item.availableColors && item.availableColors.length > 0 && (
                            <select
                              className="merch-select-sm"
                              value={item.selectedColor}
                              onChange={(e) => handleUpdateItemVariation(idx, 'selectedColor', e.target.value)}
                              aria-label="Select color"
                            >
                              {item.availableColors.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          )}

                          {/* Size select for apparel */}
                          {item.availableSizes && item.availableSizes.length > 0 && (
                            <select
                              className="merch-select-sm"
                              value={item.selectedSize}
                              onChange={(e) => handleUpdateItemVariation(idx, 'selectedSize', e.target.value)}
                              aria-label="Select size"
                            >
                              {item.availableSizes.map((s) => (
                                <option key={s} value={s}>
                                  Size: {s}
                                </option>
                              ))}
                            </select>
                          )}

                          {/* Quantity per recipient */}
                          <div className="d-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="merch-stepper-btn"
                              style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}
                              onClick={() => handleUpdateItemQty(idx, -1)}
                              aria-label="Decrease quantity"
                            >
                              <i className="fas fa-minus" />
                            </button>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, minWidth: '24px', textAlign: 'center', color: 'var(--text)' }}>
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              className="merch-stepper-btn"
                              style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}
                              onClick={() => handleUpdateItemQty(idx, 1)}
                              aria-label="Increase quantity"
                            >
                              <i className="fas fa-plus" />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="merch-btn-remove"
                            onClick={() => handleRemoveBuilderItem(idx)}
                            aria-label={`Remove ${item.productName}`}
                            title="Remove item"
                          >
                            <i className="fas fa-trash-can" aria-hidden="true" />
                          </button>
                          <div className="merch-item-price">
                            {item.unitPrice == null ? 'Request Quote' : formatMoney(item.unitPrice * (item.quantity || 1), currency)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Live Summary Sidebar */}
            <div className="merch-summary-card">
              <h3 className="merch-summary-title">
                <span>Order Summary</span>
                <span className="badge bg-primary" style={{ fontSize: '0.75rem' }}>
                  {selectedTier}
                </span>
              </h3>

              <div className="merch-summary-row">
                <span>Recipients:</span>
                <strong>{recipients} people</strong>
              </div>

              <div className="merch-summary-row">
                <span>Items in Package:</span>
                <strong>{builderItems.reduce((acc, it) => acc + (it.quantity || 1), 0)} units / person</strong>
              </div>

              <div className="merch-summary-row">
                <span>Merchandise Subtotal:</span>
                <strong>{calculatedTotals.hasUnpricedItems ? 'Request Quote' : formatMoney(calculatedTotals.subtotal, currency)}</strong>
              </div>

              {includePackaging && (
                <div className="merch-summary-row">
                  <span>Custom Gift Box & Packaging:</span>
                  <strong>{formatMoney(calculatedTotals.packagingFee, currency)}</strong>
                </div>
              )}

              <div className="merch-summary-row total-row">
                <span>Estimated Total:</span>
                <span style={{ color: 'var(--brand-cyan)' }}>{formatMoney(calculatedTotals.total, currency)}</span>
              </div>

              <p className="merch-disclaimer">
                * All prices shown are estimates based on standard branding and production runs. Final confirmed quotations are
                provided following artwork review, delivery destination verification, and supplier quotes.
              </p>

              <button
                type="button"
                className="merch-btn-primary w-100 justify-content-center"
                onClick={scrollToQuote}
              >
                <i className="fas fa-paper-plane" aria-hidden="true" /> Request Official Quotation
              </button>
            </div>
          </div>
        </div>

        {/* 4. Complete Catalog & Product Explorer */}
        <section className="merch-catalog-section" id="product-catalog">
          <div className="merch-section-heading">
            <h2>Explore Corporate Product Catalogue</h2>
            <p>Browse our verified products across apparel, high-performance drinkware, executive stationery, and tech bags.</p>
          </div>

          <div className="merch-catalog-header">
            {/* Category tabs */}
            <div className="merch-cat-tabs">
              <button
                type="button"
                className={`merch-cat-tab-btn${catalogCategory === 'all' ? ' is-active' : ''}`}
                onClick={() => setCatalogCategory('all')}
              >
                <i className="fas fa-th-large" aria-hidden="true" /> All Items ({products.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`merch-cat-tab-btn${catalogCategory === c.id ? ' is-active' : ''}`}
                  onClick={() => setCatalogCategory(c.id)}
                >
                  <i className={`fas ${c.icon || 'fa-box'}`} aria-hidden="true" /> {c.name}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="merch-search-bar">
              <i className="fas fa-search" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search products, materials..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products"
              />
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="merch-products-grid">
            {filteredProducts.map((prod) => {
              const price = priceFor(prod.prices);
              const hasPrice = price !== undefined && price !== null;

              return (
                <div key={prod.id} className="merch-prod-card">
                  <div className="merch-prod-media">
                    <PublicImage src={prod.image} alt={prod.name} loading="lazy" decoding="async" />
                  </div>

                  <div className="merch-prod-body">
                    <div className="merch-prod-meta">
                      <span className="merch-prod-cat">{prod.category}</span>
                      {prod.tags?.[0] && <span className="merch-prod-tag">{prod.tags[0]}</span>}
                    </div>
                    <h3 className="merch-prod-name">{prod.name}</h3>
                    <p className="merch-prod-desc">{prod.shortDescription}</p>

                    <div className="merch-prod-footer">
                      <div>
                        <div className="merch-prod-price">{hasPrice ? formatMoney(price, currency) : 'Quote Only'}</div>
                        <div className="merch-prod-moq">{prod.minQuantity ? `Min MOQ: ${prod.minQuantity} units` : 'Minimum order: Ask for quote'}</div>
                      </div>
                    </div>

                    <div className="merch-prod-actions">
                      <button
                        type="button"
                        className="merch-btn-detail"
                        onClick={() => setActiveProductModal(prod)}
                      >
                        <i className="fas fa-eye" /> Details
                      </button>
                      <button
                        type="button"
                        className="merch-btn-add"
                        onClick={() => handleAddToBuilder(prod)}
                      >
                        <i className="fas fa-plus" /> Add to Kit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Enterprise Benefits / Why Choose NVC */}
        <section className="mb-5">
          <div className="merch-section-heading">
            <h2>Why Leading Brands Partner with NVC</h2>
            <p>We take corporate merchandise beyond generic novelties into enduring executive statements.</p>
          </div>

          <div className="merch-features-grid">
            {(page.benefits || []).map((b, i) => (
              <div key={i} className="merch-feat-card">
                <div className="merch-feat-icon">
                  <i className={`fas ${b.icon}`} aria-hidden="true" />
                </div>
                <h3>{b.title}</h3>
                <p>{b.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Industry-Specific Solutions */}
        <section className="mb-5">
          <div className="merch-section-heading">
            <h2>Tailored by Industry</h2>
            <p>Whether onboarding remote software engineers or outfitting hotel staff, we match product durability to purpose.</p>
          </div>

          <div className="merch-industry-grid">
            {(page.industryHighlights || []).map((ind, i) => (
              <div key={i} className="merch-industry-card">
                <h3>
                  <i className={`fas ${ind.icon}`} aria-hidden="true" /> {ind.industry}
                </h3>
                <p>{ind.description}</p>
                <div className="merch-popular-picks">
                  <strong>Recommended Packages:</strong> {ind.popularPicks}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Comprehensive Quotation & Inquiry Form */}
        <section className="merch-quote-section" ref={quoteRef} id="quote-request">
          <div className="merch-section-heading mb-4">
            <h2>Request Your Custom Merchandise Quote</h2>
            <p>Share your project details. We’ll review quantities and production costs, then send a confirmed quote within 24 hours.</p>
          </div>

          <form onSubmit={handleQuoteSubmit}>
            {/* Honeypot field for anti-spam */}
            <div style={{ display: 'none' }} aria-hidden="true">
              <label htmlFor="merch-website">Leave blank</label>
              <input
                id="merch-website"
                type="text"
                tabIndex="-1"
                autoComplete="off"
                value={quoteForm.website}
                onChange={(e) => setQuoteForm({ ...quoteForm, website: e.target.value })}
              />
            </div>

            <div className="merch-form-grid">
              <div className="merch-field">
                <label htmlFor="quote-name">
                  Full Name <span className="req">*</span>
                </label>
                <input
                  id="quote-name"
                  type="text"
                  required
                  className={`merch-input${formErrors.fullName ? ' has-error' : ''}`}
                  placeholder="e.g. Sarah Jenkins"
                  value={quoteForm.fullName}
                  onChange={(e) => setQuoteForm({ ...quoteForm, fullName: e.target.value })}
                />
                {formErrors.fullName && <span className="merch-err-msg">{formErrors.fullName}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-email">
                  Business Email <span className="req">*</span>
                </label>
                <input
                  id="quote-email"
                  type="email"
                  required
                  className={`merch-input${formErrors.email ? ' has-error' : ''}`}
                  placeholder="sarah@company.com"
                  value={quoteForm.email}
                  onChange={(e) => setQuoteForm({ ...quoteForm, email: e.target.value })}
                />
                {formErrors.email && <span className="merch-err-msg">{formErrors.email}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-company">
                  Company Name <span className="req">*</span>
                </label>
                <input
                  id="quote-company"
                  type="text"
                  required
                  className={`merch-input${formErrors.company ? ' has-error' : ''}`}
                  placeholder="e.g. NextGen Dynamics"
                  value={quoteForm.company}
                  onChange={(e) => setQuoteForm({ ...quoteForm, company: e.target.value })}
                />
                {formErrors.company && <span className="merch-err-msg">{formErrors.company}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-industry">Industry / Business Type</label>
                <select
                  id="quote-industry"
                  className="merch-select"
                  value={quoteForm.industry}
                  onChange={(e) => setQuoteForm({ ...quoteForm, industry: e.target.value })}
                >
                  <option value="">Select industry (optional)</option>
                  <option value="IT & Software">IT & Software</option>
                  <option value="Finance & Banking">Finance & Banking</option>
                  <option value="Hospitality & Tourism">Hospitality & Tourism</option>
                  <option value="Education & Academy">Education & Academy</option>
                  <option value="Healthcare & Pharma">Healthcare & Pharma</option>
                  <option value="Creative & Media">Creative & Media</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="merch-field">
                <label htmlFor="quote-country">
                  Delivery Country <span className="req">*</span>
                </label>
                <input
                  id="quote-country"
                  type="text"
                  required
                  className={`merch-input${formErrors.country ? ' has-error' : ''}`}
                  placeholder="e.g. United Kingdom / Pakistan / UAE"
                  value={quoteForm.country}
                  onChange={(e) => setQuoteForm({ ...quoteForm, country: e.target.value })}
                />
                {formErrors.country && <span className="merch-err-msg">{formErrors.country}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-city">
                  Delivery City / Destination <span className="req">*</span>
                </label>
                <input
                  id="quote-city"
                  type="text"
                  required
                  className={`merch-input${formErrors.city ? ' has-error' : ''}`}
                  placeholder="e.g. London / Lahore / Dubai"
                  value={quoteForm.city}
                  onChange={(e) => setQuoteForm({ ...quoteForm, city: e.target.value })}
                />
                {formErrors.city && <span className="merch-err-msg">{formErrors.city}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-recipients">
                  Number of Recipients / Quantity <span className="req">*</span>
                </label>
                <input
                  id="quote-recipients"
                  type="number"
                  min="1"
                  required
                  className={`merch-input${formErrors.recipients ? ' has-error' : ''}`}
                  value={recipients}
                  onChange={(e) => setRecipients(Math.max(1, Number(e.target.value) || 1))}
                />
                {formErrors.recipients && <span className="merch-err-msg">{formErrors.recipients}</span>}
              </div>

              <div className="merch-field">
                <label htmlFor="quote-date">Target Delivery Date / Timeframe</label>
                <input
                  id="quote-date"
                  type="text"
                  className="merch-input"
                  placeholder="e.g. 3 weeks from now / End of month"
                  value={quoteForm.deliveryDate}
                  onChange={(e) => setQuoteForm({ ...quoteForm, deliveryDate: e.target.value })}
                />
              </div>

              <div className="merch-field">
                <label htmlFor="quote-budget">Budget Range</label>
                <select
                  id="quote-budget"
                  className="merch-select"
                  value={quoteForm.budgetRange}
                  onChange={(e) => setQuoteForm({ ...quoteForm, budgetRange: e.target.value })}
                >
                  <option value="Not sure yet / Request a recommendation">Not sure yet / Request a recommendation</option>
                  <option value="Under £1,000 / $1,200">Under £1,000 / $1,200</option>
                  <option value="£1,000 - £3,000">£1,000 - £3,000 ($1,200 - $3,800)</option>
                  <option value="£3,000 - £10,000">£3,000 - £10,000 ($3,800 - $12,500)</option>
                  <option value="£10,000+">£10,000+ ($12,500+)</option>
                </select>
              </div>

              <div className="merch-field">
                <label htmlFor="quote-shipping">Shipping Logistics</label>
                <select
                  id="quote-shipping"
                  className="merch-select"
                  value={quoteForm.shippingRequirements}
                  onChange={(e) => setQuoteForm({ ...quoteForm, shippingRequirements: e.target.value })}
                >
                  <option value="Single HQ Bulk Delivery">Single HQ Bulk Delivery</option>
                  <option value="Individual Doorstep Dropshipping to Employees">
                    Individual Doorstep Dropshipping to Employees
                  </option>
                  <option value="Multi-Office Regional Split">Multi-Office Regional Split</option>
                </select>
              </div>

              <div className="merch-field">
                <label htmlFor="quote-sizes">Apparel Size Breakdown (if ordering apparel)</label>
                <input
                  id="quote-sizes"
                  type="text"
                  className="merch-input"
                  placeholder="e.g. 5x S, 12x M, 8x L, 5x XL"
                  value={quoteForm.sizeBreakdown}
                  onChange={(e) => setQuoteForm({ ...quoteForm, sizeBreakdown: e.target.value })}
                />
              </div>

              <div className="merch-field">
                <label htmlFor="quote-colors">Preferred Color Palette / Pantone Codes</label>
                <input
                  id="quote-colors"
                  type="text"
                  className="merch-input"
                  placeholder="e.g. Black & Navy, or Pantone 286 C"
                  value={quoteForm.preferredColors}
                  onChange={(e) => setQuoteForm({ ...quoteForm, preferredColors: e.target.value })}
                />
              </div>

              {/* Artwork Upload */}
              <div className="merch-form-full">
                {source !== 'server' ? (
                  <p className="merch-field-help">Have a logo or artwork? Attach it in the WhatsApp chat after sending your quote request.</p>
                ) : (<>
                <p id="artwork-help" className="form-label">
                  Brand logo or artwork (optional, up to 10 MB)
                </p>
                <div className="merch-upload-box">
                  <input
                    type="file"
                    id="artwork-input"
                    className="visually-hidden"
                    accept=".png,.jpg,.jpeg,.webp,.gif,.svg,.pdf"
                    aria-describedby="artwork-help"
                    disabled={isUploading || isSubmitting}
                    onChange={handleArtworkUpload}
                  />
                  <label htmlFor="artwork-input">
                    <i className="fas fa-cloud-arrow-up me-2" aria-hidden="true" />
                    {uploadedArtwork ? 'Replace artwork' : 'Choose artwork'}
                  </label>
                  {isUploading && <p role="status" className="mb-0">Uploading artwork…</p>}
                </div>
                {artworkError && <p role="alert" className="merch-err-msg mt-2">{artworkError}</p>}
                {uploadedArtwork && (
                  <div className="mt-3 d-flex flex-wrap gap-3 align-items-start">
                    <MerchandiseArtwork
                      key={uploadedArtwork.token}
                      token={uploadedArtwork.token}
                      name={uploadedArtwork.originalName}
                    />
                    <button
                      type="button"
                      className="merch-btn-secondary"
                      disabled={isUploading || isSubmitting}
                      onClick={() => {
                        saveArtwork(null);
                        setArtworkError('');
                      }}
                    >
                      Remove artwork
                    </button>
                  </div>
                )}
                </>)}
              </div>

              <div className="merch-form-full merch-field">
                <label htmlFor="quote-notes">Project notes (optional)</label>
                <p id="quote-notes-help" className="merch-field-help">Include specific products, packing needs, event deadlines, or other customization requests.</p>
                <textarea
                  id="quote-notes"
                  rows="3"
                  className="merch-textarea"
                  aria-describedby="quote-notes-help"
                  value={quoteForm.notes}
                  onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="text-center mt-4">
              <button
                type="submit"
                disabled={isSubmitting || isUploading}
                className="merch-btn-primary px-5 py-3"
                style={{ fontSize: '1.05rem' }}
              >
                {isSubmitting ? (
                  <>
                    <i className="fas fa-spinner fa-spin me-2" aria-hidden="true" />
                    Generating Quotation Request...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check-circle me-2" aria-hidden="true" />
                    Submit Custom Merchandise Quote Request
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* 8. Frequently Asked Questions */}
        <section className="mb-5">
          <div className="merch-section-heading">
            <h2>Frequently Asked Questions</h2>
            <p>Everything you need to know about corporate merchandise production, MOQs, and delivery.</p>
          </div>

          <div className="merch-faq-list">
            {(page.faqs || []).map((faq, i) => (
              <div key={i} className={`merch-faq-item${openFaq === i ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="merch-faq-question"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  aria-expanded={openFaq === i}
                >
                  <span>{faq.q}</span>
                  <div className="merch-faq-icon">
                    <i className="fas fa-chevron-down" aria-hidden="true" />
                  </div>
                </button>
                {openFaq === i && <div className="merch-faq-answer">{faq.a}</div>}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Product Detail Modal */}
      {activeProductModal && (
        <div className="merch-modal-overlay" onClick={() => setActiveProductModal(null)}>
          <div className="merch-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="merch-modal-close"
              onClick={() => setActiveProductModal(null)}
              aria-label="Close dialog"
            >
              <i className="fas fa-times" aria-hidden="true" />
            </button>

            <PublicImage
              src={activeProductModal.image}
              alt={activeProductModal.name}
              style={{ width: '100%', height: '240px', objectFit: 'cover', borderRadius: '14px', marginBottom: '1.25rem' }}
            />

            <span className="merch-prod-cat">{activeProductModal.category}</span>
            <h3 style={{ color: 'var(--text)', fontWeight: 800, margin: '0.35rem 0 0.75rem' }}>
              {activeProductModal.name}
            </h3>

            <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', lineHeight: 1.6 }}>
              {activeProductModal.description}
            </p>

            <div className="row g-2 mt-2 mb-3" style={{ fontSize: '0.85rem', color: 'var(--text-soft)' }}>
              <div className="col-6">
                <strong>Base Price:</strong> {formatMoney(priceFor(activeProductModal.prices), currency)}
              </div>
              <div className="col-6">
                <strong>Min MOQ:</strong> {activeProductModal.minQuantity ? `${activeProductModal.minQuantity} units` : 'Ask for quote'}
              </div>
              <div className="col-6">
                <strong>Lead Time:</strong> {activeProductModal.productionTime || 'Confirm with team'}
              </div>
              <div className="col-6">
                <strong>Branding:</strong> {(activeProductModal.brandingMethods || []).join(', ')}
              </div>
              {activeProductModal.specs && (
                <div className="col-12 mt-2">
                  <strong>Specifications:</strong> {activeProductModal.specs}
                </div>
              )}
            </div>

            <div className="d-flex gap-2 mt-4">
              <button
                type="button"
                className="merch-btn-primary w-100 justify-content-center"
                onClick={() => {
                  handleAddToBuilder(activeProductModal);
                  setActiveProductModal(null);
                }}
              >
                <i className="fas fa-plus" aria-hidden="true" /> Add to Package Builder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submission Confirmation Modal */}
      {submissionSuccess && (
        <div className="merch-modal-overlay" onClick={() => setSubmissionSuccess(null)}>
          <div className="merch-modal-dialog text-center" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(52, 211, 153, 0.15)',
                color: 'var(--success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                margin: '0 auto 1.25rem',
              }}
            >
              <i className={submissionSuccess.manual ? 'fab fa-whatsapp' : 'fas fa-check'} aria-hidden="true" />
            </div>

            <h3 style={{ color: 'var(--text)', fontWeight: 800, marginBottom: '0.75rem' }}>
              {submissionSuccess.manual ? 'Your Quote Request Is Ready' : 'Quotation Request Received!'}
            </h3>

            <p style={{ color: 'var(--text-soft)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              {submissionSuccess.message}
            </p>

            {!submissionSuccess.manual && <div
              style={{
                background: 'var(--surface-soft)',
                padding: '1rem',
                borderRadius: '12px',
                margin: '1.5rem 0',
                border: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block' }}>Your Inquiry Reference:</span>
              <strong style={{ fontSize: '1.4rem', color: 'var(--brand-cyan)', letterSpacing: '0.05em' }}>
                {submissionSuccess.reference}
              </strong>
            </div>}

            {submissionSuccess.manual && (
              <a href={submissionSuccess.whatsappUrl} target="_blank" rel="noopener noreferrer" className="merch-btn-primary px-4 d-inline-flex align-items-center gap-2">
                <i className="fab fa-whatsapp" aria-hidden="true" /> Continue on WhatsApp
              </a>
            )}

            <button
              type="button"
              className="merch-btn-primary px-4"
              onClick={() => setSubmissionSuccess(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      <Footer onNavigate={() => {}} />

      {/* Floating WhatsApp Action */}
      <a
        href={`https://wa.me/${cleanPhone}?text=Hi%20Next%20Vision%20Creators,%20I'm%20interested%20in%20Branded%20Merchandise%20and%20Corporate%20Gifts!`}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        aria-label="Chat with our Merchandise Specialist on WhatsApp"
      >
        <i className="fab fa-whatsapp" aria-hidden="true" />
      </a>
    </div>
  );
}
