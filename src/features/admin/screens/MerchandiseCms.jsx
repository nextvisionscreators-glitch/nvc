import React, { useState } from 'react';
import { useCms } from '../../../data/CmsContext';

export default function MerchandiseCms() {
  const { data, saveSection, saving } = useCms();

  const [activeTab, setActiveTab] = useState('page'); // 'page' | 'packages' | 'categories' | 'products'
  const [toast, setToast] = useState(null);

  const showToast = (kind, msg) => {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), 4000);
  };

  // 1. Page Content State
  const [pageData, setPageData] = useState(() => ({
    badge: data?.merchandisePage?.badge || 'Corporate Gifting & Merchandise',
    title: data?.merchandisePage?.title || 'Branded Merchandise & Corporate Gifts',
    heroHeading: data?.merchandisePage?.heroHeading || 'Make Your Brand Visible. Make Every Connection Count.',
    heroDescription:
      data?.merchandisePage?.heroDescription ||
      "Discover customized corporate merchandise, employee welcome kits, branded apparel, promotional products, and premium business gifts designed around your company's identity.",
    primaryCta: data?.merchandisePage?.primaryCta || 'Build Your Merchandise Package',
    secondaryCta: data?.merchandisePage?.secondaryCta || 'Request a Custom Quote',
    heroImage:
      data?.merchandisePage?.heroImage ||
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=80',
    published: data?.merchandisePage?.published ?? true,
    seoTitle: data?.merchandisePage?.seoTitle || 'Branded Merchandise & Corporate Gifts | Next Vision Creators',
    seoDescription:
      data?.merchandisePage?.seoDescription ||
      'Customized corporate merchandise, employee welcome kits, branded apparel, and premium business gifts tailored to your brand identity.',
  }));

  // 2. Package Tiers State
  const [packages, setPackages] = useState(() => JSON.parse(JSON.stringify(data?.merchandisePackages || [])));

  // 3. Categories State
  const [categories, setCategories] = useState(() => JSON.parse(JSON.stringify(data?.merchandiseCategories || [])));

  // 4. Products State
  const [products, setProducts] = useState(() => JSON.parse(JSON.stringify(data?.merchandiseProducts || [])));
  const [editingProduct, setEditingProduct] = useState(null);

  // Save Page Content
  const handleSavePageContent = async (e) => {
    e.preventDefault();
    try {
      await saveSection('merchandisePage', { ...data.merchandisePage, ...pageData });
      showToast('success', 'Page content and hero settings saved successfully.');
    } catch (err) {
      showToast('error', err.message || 'Failed to save page settings.');
    }
  };

  // Save Packages
  const handleSavePackages = async () => {
    try {
      await saveSection('merchandisePackages', packages);
      showToast('success', 'Merchandise package tiers saved successfully.');
    } catch (err) {
      showToast('error', err.message || 'Failed to save packages.');
    }
  };

  // Save Categories
  const handleSaveCategories = async () => {
    try {
      await saveSection('merchandiseCategories', categories);
      showToast('success', 'Categories updated successfully.');
    } catch (err) {
      showToast('error', err.message || 'Failed to save categories.');
    }
  };

  // Save Products
  const handleSaveProducts = async () => {
    try {
      await saveSection('merchandiseProducts', products);
      showToast('success', 'Product catalogue updated successfully.');
    } catch (err) {
      showToast('error', err.message || 'Failed to save products.');
    }
  };

  // Product modal save
  const handleSaveProductModal = () => {
    if (!editingProduct.name.trim()) {
      alert('Product name is required.');
      return;
    }

    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === editingProduct.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = editingProduct;
        return copy;
      }
      return [editingProduct, ...prev];
    });

    setEditingProduct(null);
  };

  return (
    <div className="ax-container">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`alert ${toast.kind === 'success' ? 'alert-success' : 'alert-danger'} mb-4`}
          role="alert"
          style={{ borderRadius: '12px', fontWeight: 600 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text)', margin: 0 }}>
            <i className="fas fa-shirt me-2" style={{ color: 'var(--brand-red-bright)' }} />
            Branded Merchandise CMS
          </h2>
          <p style={{ color: 'var(--muted)', margin: 0, fontSize: '0.9rem' }}>
            Manage hero copy, multi-currency packages, categories, and public catalogue items.
          </p>
        </div>
        <div className="d-flex gap-2">
          <a
            href="/services/branded-merchandise"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-info"
          >
            <i className="fas fa-eye me-1" /> View Live Page
          </a>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="d-flex gap-2 border-bottom pb-2 mb-4" style={{ borderColor: 'var(--line)' }}>
        {[
          { id: 'page', label: 'Page Content & Hero', icon: 'fa-file-lines' },
          { id: 'packages', label: 'Package Tiers (3)', icon: 'fa-boxes-stacked' },
          { id: 'categories', label: 'Categories', icon: 'fa-tags' },
          { id: 'products', label: 'Product Catalogue', icon: 'fa-box-open' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setActiveTab(t.id)}
            style={{ borderRadius: '20px', padding: '6px 16px', fontWeight: 600 }}
          >
            <i className={`fas ${t.icon} me-1`} /> {t.label}
          </button>
        ))}
      </div>

      {/* 1. Page Content Sub-Tab */}
      {activeTab === 'page' && (
        <form onSubmit={handleSavePageContent} className="glass-card p-4">
          <h4 style={{ color: 'var(--text)', fontWeight: 700, marginBottom: '1.25rem' }}>Hero & Main Page Settings</h4>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label text-muted">Eyebrow / Badge Text</label>
              <input
                type="text"
                className="form-control"
                value={pageData.badge}
                onChange={(e) => setPageData({ ...pageData, badge: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">Page Title</label>
              <input
                type="text"
                className="form-control"
                value={pageData.title}
                onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
              />
            </div>

            <div className="col-12">
              <label className="form-label text-muted">Hero Headline</label>
              <input
                type="text"
                className="form-control"
                value={pageData.heroHeading}
                onChange={(e) => setPageData({ ...pageData, heroHeading: e.target.value })}
              />
            </div>

            <div className="col-12">
              <label className="form-label text-muted">Hero Description</label>
              <textarea
                rows="3"
                className="form-control"
                value={pageData.heroDescription}
                onChange={(e) => setPageData({ ...pageData, heroDescription: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">Primary CTA Button Label</label>
              <input
                type="text"
                className="form-control"
                value={pageData.primaryCta}
                onChange={(e) => setPageData({ ...pageData, primaryCta: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">Secondary CTA Button Label</label>
              <input
                type="text"
                className="form-control"
                value={pageData.secondaryCta}
                onChange={(e) => setPageData({ ...pageData, secondaryCta: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">Hero Image URL</label>
              <input
                type="text"
                className="form-control"
                value={pageData.heroImage}
                onChange={(e) => setPageData({ ...pageData, heroImage: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">Page Status</label>
              <div className="form-check form-switch pt-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="pubSwitch"
                  checked={pageData.published}
                  onChange={(e) => setPageData({ ...pageData, published: e.target.checked })}
                />
                <label className="form-check-label text-muted" htmlFor="pubSwitch">
                  {pageData.published ? 'Published & Public' : 'Unpublished (Draft)'}
                </label>
              </div>
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">SEO Title</label>
              <input
                type="text"
                className="form-control"
                value={pageData.seoTitle}
                onChange={(e) => setPageData({ ...pageData, seoTitle: e.target.value })}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label text-muted">SEO Meta Description</label>
              <input
                type="text"
                className="form-control"
                value={pageData.seoDescription}
                onChange={(e) => setPageData({ ...pageData, seoDescription: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-4 text-end">
            <button type="submit" className="btn btn-primary px-4" disabled={saving}>
              <i className="fas fa-save me-1" /> {saving ? 'Saving...' : 'Save Page Settings'}
            </button>
          </div>
        </form>
      )}

      {/* 2. Package Tiers Sub-Tab */}
      {activeTab === 'packages' && (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 style={{ color: 'var(--text)', fontWeight: 700, margin: 0 }}>Editable Package Tiers</h4>
            <button type="button" className="btn btn-primary" onClick={handleSavePackages} disabled={saving}>
              <i className="fas fa-save me-1" /> {saving ? 'Saving...' : 'Save All Package Changes'}
            </button>
          </div>

          <div className="row g-4">
            {packages.map((pkg, idx) => (
              <div key={pkg.id} className="col-lg-4">
                <div className="glass-card p-4 h-100 d-flex flex-direction-column">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="badge bg-danger">{pkg.tier}</span>
                    <div className="form-check form-switch m-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={pkg.isAvailable !== false}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].isAvailable = e.target.checked;
                          setPackages(copy);
                        }}
                      />
                    </div>
                  </div>

                  <div className="mb-2">
                    <label className="form-label text-muted small">Package Name</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={pkg.name}
                      onChange={(e) => {
                        const copy = [...packages];
                        copy[idx].name = e.target.value;
                        setPackages(copy);
                      }}
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label text-muted small">Description</label>
                    <textarea
                      rows="2"
                      className="form-control form-control-sm"
                      value={pkg.description}
                      onChange={(e) => {
                        const copy = [...packages];
                        copy[idx].description = e.target.value;
                        setPackages(copy);
                      }}
                    />
                  </div>

                  {/* Independent Currencies Pricing */}
                  <div className="mb-3 p-2 rounded" style={{ background: 'var(--surface-soft)' }}>
                    <span className="small text-muted d-block fw-bold mb-1">Independent Regional Pricing</span>
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="small text-muted">GBP (£)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.prices?.GBP ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].prices = { ...copy[idx].prices, GBP: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                      <div className="col-4">
                        <label className="small text-muted">USD ($)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.prices?.USD ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].prices = { ...copy[idx].prices, USD: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                      <div className="col-4">
                        <label className="small text-muted">PKR (Rs)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.prices?.PKR ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].prices = { ...copy[idx].prices, PKR: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Packaging Fee */}
                  <div className="mb-3 p-2 rounded" style={{ background: 'var(--surface-soft)' }}>
                    <span className="small text-muted d-block fw-bold mb-1">Gift Packaging Charge</span>
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="small text-muted">GBP (£)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.packagingPrice?.GBP ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].packagingPrice = { ...copy[idx].packagingPrice, GBP: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                      <div className="col-4">
                        <label className="small text-muted">USD ($)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.packagingPrice?.USD ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].packagingPrice = { ...copy[idx].packagingPrice, USD: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                      <div className="col-4">
                        <label className="small text-muted">PKR (Rs)</label>
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          value={pkg.packagingPrice?.PKR ?? ''}
                          onChange={(e) => {
                            const copy = [...packages];
                            copy[idx].packagingPrice = { ...copy[idx].packagingPrice, PKR: Number(e.target.value) || 0 };
                            setPackages(copy);
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mb-2">
                    <label className="form-label text-muted small">Included Product Slugs (Comma-separated)</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={(pkg.includedProductSlugs || []).join(', ')}
                      onChange={(e) => {
                        const copy = [...packages];
                        copy[idx].includedProductSlugs = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                        setPackages(copy);
                      }}
                    />
                  </div>

                  <div>
                    <label className="form-label text-muted small">Highlights (One per line)</label>
                    <textarea
                      rows="4"
                      className="form-control form-control-sm"
                      value={(pkg.highlights || []).join('\n')}
                      onChange={(e) => {
                        const copy = [...packages];
                        copy[idx].highlights = e.target.value.split('\n').filter(Boolean);
                        setPackages(copy);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Categories Sub-Tab */}
      {activeTab === 'categories' && (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 style={{ color: 'var(--text)', fontWeight: 700, margin: 0 }}>Categories ({categories.length})</h4>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                onClick={() => {
                  const newCat = {
                    id: `cat-${Date.now().toString().slice(-4)}`,
                    slug: `category-${Date.now().toString().slice(-4)}`,
                    name: 'New Category',
                    icon: 'fa-box',
                    description: '',
                    displayOrder: categories.length + 1,
                    active: true,
                  };
                  setCategories([...categories, newCat]);
                }}
              >
                <i className="fas fa-plus me-1" /> Add Category
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveCategories} disabled={saving}>
                <i className="fas fa-save me-1" /> {saving ? 'Saving...' : 'Save Categories'}
              </button>
            </div>
          </div>

          <div className="table-responsive glass-card p-3">
            <table className="table table-dark table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>Order</th>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Icon Class</th>
                  <th>Description</th>
                  <th style={{ width: '90px' }}>Active</th>
                  <th style={{ width: '60px' }}></th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat, idx) => (
                  <tr key={cat.id}>
                    <td>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        value={cat.displayOrder || idx + 1}
                        onChange={(e) => {
                          const copy = [...categories];
                          copy[idx].displayOrder = Number(e.target.value) || 0;
                          setCategories(copy);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={cat.name}
                        onChange={(e) => {
                          const copy = [...categories];
                          copy[idx].name = e.target.value;
                          setCategories(copy);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={cat.slug}
                        onChange={(e) => {
                          const copy = [...categories];
                          copy[idx].slug = e.target.value;
                          setCategories(copy);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={cat.icon || 'fa-box'}
                        onChange={(e) => {
                          const copy = [...categories];
                          copy[idx].icon = e.target.value;
                          setCategories(copy);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={cat.description || ''}
                        onChange={(e) => {
                          const copy = [...categories];
                          copy[idx].description = e.target.value;
                          setCategories(copy);
                        }}
                      />
                    </td>
                    <td>
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          checked={cat.active !== false}
                          onChange={(e) => {
                            const copy = [...categories];
                            copy[idx].active = e.target.checked;
                            setCategories(copy);
                          }}
                        />
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setCategories(categories.filter((_, i) => i !== idx))}
                      >
                        <i className="fas fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Products Sub-Tab */}
      {activeTab === 'products' && (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 style={{ color: 'var(--text)', fontWeight: 700, margin: 0 }}>Catalogue Products ({products.length})</h4>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                onClick={() => {
                  setEditingProduct({
                    id: `prod-${Date.now().toString().slice(-6)}`,
                    slug: `product-${Date.now().toString().slice(-6)}`,
                    name: 'New Product',
                    categoryId: categories[0]?.id || 'cat-apparel',
                    category: categories[0]?.name || 'Apparel and Uniforms',
                    shortDescription: 'Product summary',
                    description: 'Detailed product description',
                    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
                    prices: { GBP: 10, USD: 12, PKR: 2800 },
                    colors: ['Black', 'Navy', 'White'],
                    sizes: ['S', 'M', 'L', 'XL'],
                    brandingMethods: ['Screen Printing', 'Embroidery'],
                    minQuantity: 20,
                    availability: 'in-stock',
                    isPackageEligible: true,
                    tags: ['Popular'],
                    status: 'published',
                  });
                }}
              >
                <i className="fas fa-plus me-1" /> Add Product
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveProducts} disabled={saving}>
                <i className="fas fa-save me-1" /> {saving ? 'Saving...' : 'Save Product Catalogue'}
              </button>
            </div>
          </div>

          <div className="table-responsive glass-card p-3">
            <table className="table table-dark table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Media</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Pricing (GBP/USD/PKR)</th>
                  <th>MOQ</th>
                  <th>Status</th>
                  <th style={{ width: '130px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod, idx) => (
                  <tr key={prod.id}>
                    <td>
                      <img
                        src={prod.image}
                        alt={prod.name}
                        style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px' }}
                      />
                    </td>
                    <td>
                      <strong>{prod.name}</strong>
                      <span className="d-block small text-muted">{prod.slug}</span>
                    </td>
                    <td>
                      <span className="badge bg-secondary">{prod.category}</span>
                    </td>
                    <td>
                      <span className="small">
                        £{prod.prices?.GBP ?? '—'} / ${prod.prices?.USD ?? '—'} / Rs {prod.prices?.PKR ?? '—'}
                      </span>
                    </td>
                    <td>{prod.minQuantity || 20}</td>
                    <td>
                      <span
                        className={`badge ${
                          prod.status === 'published' ? 'bg-success' : prod.status === 'draft' ? 'bg-warning' : 'bg-danger'
                        }`}
                      >
                        {prod.status}
                      </span>
                    </td>
                    <td>
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className="btn btn-outline-info"
                          onClick={() => setEditingProduct({ ...prod })}
                        >
                          <i className="fas fa-edit" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => {
                            const duplicate = {
                              ...prod,
                              id: `prod-${Date.now().toString().slice(-6)}`,
                              slug: `${prod.slug}-copy`,
                              name: `${prod.name} (Copy)`,
                            };
                            setProducts([duplicate, ...products]);
                          }}
                          title="Duplicate"
                        >
                          <i className="fas fa-clone" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          onClick={() => setProducts(products.filter((_, i) => i !== idx))}
                        >
                          <i className="fas fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Edit Modal */}
      {editingProduct && (
        <div className="merch-modal-overlay" onClick={() => setEditingProduct(null)}>
          <div className="merch-modal-dialog" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
            <h4 style={{ color: 'var(--text)', fontWeight: 800, marginBottom: '1.25rem' }}>
              Edit Product: {editingProduct.name}
            </h4>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label text-muted small">Product Name *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Slug *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editingProduct.slug}
                  onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Category</label>
                <select
                  className="form-select form-select-sm"
                  value={editingProduct.categoryId}
                  onChange={(e) => {
                    const selectedCat = categories.find((c) => c.id === e.target.value);
                    setEditingProduct({
                      ...editingProduct,
                      categoryId: e.target.value,
                      category: selectedCat?.name || editingProduct.category,
                    });
                  }}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Status</label>
                <select
                  className="form-select form-select-sm"
                  value={editingProduct.status}
                  onChange={(e) => setEditingProduct({ ...editingProduct, status: e.target.value })}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                  <option value="temporarily-unavailable">Temporarily Unavailable</option>
                </select>
              </div>

              <div className="col-12">
                <label className="form-label text-muted small">Image URL</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editingProduct.image}
                  onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                />
              </div>

              <div className="col-12">
                <label className="form-label text-muted small">Short Description</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={editingProduct.shortDescription || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, shortDescription: e.target.value })}
                />
              </div>

              <div className="col-12">
                <label className="form-label text-muted small">Full Description</label>
                <textarea
                  rows="3"
                  className="form-control form-control-sm"
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>

              {/* Regional Pricing */}
              <div className="col-4">
                <label className="form-label text-muted small">Price GBP (£)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control form-control-sm"
                  value={editingProduct.prices?.GBP ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      prices: { ...editingProduct.prices, GBP: Number(e.target.value) || 0 },
                    })
                  }
                />
              </div>

              <div className="col-4">
                <label className="form-label text-muted small">Price USD ($)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control form-control-sm"
                  value={editingProduct.prices?.USD ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      prices: { ...editingProduct.prices, USD: Number(e.target.value) || 0 },
                    })
                  }
                />
              </div>

              <div className="col-4">
                <label className="form-label text-muted small">Price PKR (Rs)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control form-control-sm"
                  value={editingProduct.prices?.PKR ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      prices: { ...editingProduct.prices, PKR: Number(e.target.value) || 0 },
                    })
                  }
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Available Colors (Comma-separated)</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={(editingProduct.colors || []).join(', ')}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      colors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Available Sizes (Comma-separated)</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={(editingProduct.sizes || []).join(', ')}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      sizes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Branding Methods (Comma-separated)</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={(editingProduct.brandingMethods || []).join(', ')}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      brandingMethods: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                />
              </div>

              <div className="col-md-6">
                <label className="form-label text-muted small">Minimum Order Quantity (MOQ)</label>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  value={editingProduct.minQuantity || 20}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      minQuantity: Number(e.target.value) || 20,
                    })
                  }
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingProduct(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveProductModal}>
                Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
