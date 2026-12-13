import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { useLookup } from '../hooks/useCollection';
import { date } from '../format';

const STATUS = ['published', 'draft', 'archived'];

const fields = [
  { key: 'name', label: 'Brand name', required: true },
  { key: 'website', label: 'Website', type: 'url' },
  { key: 'logo', label: 'Logo URL', span: 2, placeholder: '/uploads/… or https://…' },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    default: 'published',
    options: STATUS.map((v) => ({ value: v, label: v })),
  },
  { key: 'contactName', label: 'Contact person' },
  { key: 'contactEmail', label: 'Contact email', type: 'email' },
  { key: 'description', label: 'Description', type: 'textarea', rows: 4, span: 2 },
];

export default function Brands() {
  // Product counts per brand come from the products collection, so the brand
  // record never stores a count that can drift out of date.
  const products = useLookup('products');

  const countFor = (brand) =>
    products.filter((p) => String(p.brand || '').toLowerCase() === String(brand.name || '').toLowerCase()).length;

  const columns = [
    {
      key: 'name',
      label: 'Brand',
      render: (r) => (
        <div className="ax-cell-media">
          {r.logo
            ? <img src={r.logo} alt="" loading="lazy" decoding="async" />
            : <span className="ax-cell-media__fallback" aria-hidden="true"><i className="fas fa-tag" /></span>}
          <div className="ax-cell-stack">
            <strong>{r.name || 'Untitled'}</strong>
            <span>{r.website || '—'}</span>
          </div>
        </div>
      ),
    },
    { key: 'contactName', label: 'Contact', render: (r) => r.contactName || '—' },
    {
      key: 'products',
      label: 'Products',
      width: '110px',
      render: (r) => <span className="ax-num">{countFor(r)}</span>,
    },
    { key: 'status', label: 'Status', width: '120px', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'createdAt', label: 'Added', width: '130px', render: (r) => date(r.createdAt) },
  ];

  return (
    <CollectionManager
      route="brands"
      title="Collaboration brands"
      subtitle="Brands NVC works with, and the products that belong to each."
      icon="fa-handshake"
      singular="brand"
      writePermission="brands:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search brand, contact or description…"
      emptyHint="Add a brand, then assign products to it under Products."
      filters={[{ key: 'status', label: 'Status', options: STATUS.map((v) => ({ value: v, label: v })) }]}
      detail={{
        title: (r) => r.name || 'Brand',
        rows: (r) => {
          const owned = products.filter(
            (p) => String(p.brand || '').toLowerCase() === String(r.name || '').toLowerCase()
          );
          return [
            { label: 'Logo', value: r.logo && <img className="ax-detail-img" src={r.logo} alt={r.name} /> },
            {
              label: 'Website',
              value: r.website && <a href={r.website} target="_blank" rel="noopener noreferrer">{r.website}</a>,
            },
            { label: 'Contact', value: r.contactName },
            {
              label: 'Contact email',
              value: r.contactEmail && <a href={`mailto:${r.contactEmail}`}>{r.contactEmail}</a>,
            },
            { label: 'Status', value: <StatusBadge status={r.status} /> },
            { label: 'Description', value: r.description && <p className="ax-longtext">{r.description}</p> },
            {
              label: `Products (${owned.length})`,
              value: owned.length
                ? <ul className="ax-inline-list">{owned.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
                : 'No products assigned to this brand yet.',
            },
            { label: 'Added', value: date(r.createdAt) },
          ];
        },
      }}
    />
  );
}
