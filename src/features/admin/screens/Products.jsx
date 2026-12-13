import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { useLookup } from '../hooks/useCollection';
import { money, date } from '../format';

const AVAILABILITY = ['in-stock', 'made-to-order', 'out-of-stock'];
const STATUS = ['published', 'draft', 'archived'];

const columns = [
  {
    key: 'name',
    label: 'Product',
    render: (r) => (
      <div className="ax-cell-media">
        {r.image
          ? <img src={r.image} alt="" loading="lazy" decoding="async" />
          : <span className="ax-cell-media__fallback" aria-hidden="true"><i className="fas fa-box" /></span>}
        <div className="ax-cell-stack">
          <strong>{r.name || 'Untitled'}</strong>
          <span>{r.category || '—'}</span>
        </div>
      </div>
    ),
  },
  { key: 'brand', label: 'Brand', width: '150px' },
  {
    key: 'price',
    label: 'Price',
    width: '150px',
    render: (r) => <span className="ax-num">{money(r.price, r.currency || 'PKR')}</span>,
  },
  {
    key: 'availability',
    label: 'Availability',
    width: '140px',
    render: (r) => <StatusBadge status={r.availability} />,
  },
  {
    key: 'flags',
    label: 'Flags',
    width: '130px',
    render: (r) => (
      <div className="ax-flags">
        {r.featured && <span className="ax-badge ax-badge--info">Featured</span>}
        {r.isNew && <span className="ax-badge ax-badge--ok">New</span>}
        {!r.featured && !r.isNew && '—'}
      </div>
    ),
  },
  { key: 'status', label: 'Status', width: '120px', render: (r) => <StatusBadge status={r.status} /> },
];

export default function Products() {
  const brands = useLookup('brands');

  const fields = [
    { key: 'name', label: 'Product name', required: true },
    {
      key: 'brand',
      label: 'Brand',
      type: brands.length ? 'select' : 'text',
      options: brands.map((b) => ({ value: b.name, label: b.name })),
      hint: brands.length ? undefined : 'Add brands under Collaboration Brands to pick from a list.',
    },
    { key: 'category', label: 'Category' },
    { key: 'price', label: 'Price', type: 'number', step: '0.01', min: '0' },
    {
      key: 'currency',
      label: 'Currency',
      type: 'select',
      default: 'PKR',
      options: [
        { value: 'PKR', label: 'PKR' },
        { value: 'USD', label: 'USD' },
        { value: 'AED', label: 'AED' },
      ],
    },
    {
      key: 'availability',
      label: 'Availability',
      type: 'select',
      default: 'in-stock',
      options: AVAILABILITY.map((v) => ({ value: v, label: v })),
    },
    { key: 'image', label: 'Image URL', span: 2, placeholder: '/uploads/… or https://…' },
    { key: 'url', label: 'Product / affiliate URL', span: 2, type: 'url' },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      default: 'published',
      options: STATUS.map((v) => ({ value: v, label: v })),
    },
    { key: 'featured', label: 'Featured on the site', type: 'checkbox' },
    { key: 'isNew', label: 'Show "New" badge', type: 'checkbox' },
    { key: 'description', label: 'Description', type: 'textarea', rows: 4, span: 2 },
  ];

  return (
    <CollectionManager
      route="products"
      title="Products"
      subtitle="Products shown on the site and available to put on an invoice."
      icon="fa-box"
      singular="product"
      writePermission="products:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search name, brand, category or description…"
      emptyHint="Create your first product to show it on the site."
      filters={[
        { key: 'status', label: 'Status', options: STATUS.map((v) => ({ value: v, label: v })) },
      ]}
      stats={(rows) => [
        { label: 'On this page', value: rows.length, icon: 'fa-box' },
        { label: 'Featured', value: rows.filter((r) => r.featured).length, icon: 'fa-star' },
        { label: 'Out of stock', value: rows.filter((r) => r.availability === 'out-of-stock').length, icon: 'fa-ban' },
      ]}
      detail={{
        title: (r) => r.name || 'Product',
        rows: (r) => [
          { label: 'Image', value: r.image && <img className="ax-detail-img" src={r.image} alt={r.name} /> },
          { label: 'Brand', value: r.brand },
          { label: 'Category', value: r.category },
          { label: 'Price', value: money(r.price, r.currency || 'PKR') },
          { label: 'Availability', value: <StatusBadge status={r.availability} /> },
          { label: 'Status', value: <StatusBadge status={r.status} /> },
          { label: 'Featured', value: r.featured ? 'Yes' : 'No' },
          { label: 'New', value: r.isNew ? 'Yes' : 'No' },
          {
            label: 'URL',
            value: r.url && <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>,
          },
          { label: 'Description', value: r.description && <p className="ax-longtext">{r.description}</p> },
          { label: 'Added', value: date(r.createdAt) },
        ],
      }}
    />
  );
}
