import React, { useState } from 'react';

/**
 * A team member card, shared by the homepage section and the /team page.
 *
 * Where a real photo is missing the card shows an initials avatar, not the
 * company logo. Three of the eight images on this site were byte-identical
 * copies of logo04.png standing in for people's faces; a logo where a face
 * should be reads as a broken image, while initials read as deliberate.
 */

/**
 * Files that are actually the logo rather than a photograph of anyone.
 * Matched without the extension, so converting the originals to WebP does not
 * silently turn the logo back into three people's faces.
 */
const LOGO_STAND_INS = new Set([
  'logo', 'logo04',
  'zainab ahmed', 'zainab ahmad', 'fatima ali', 'labiba noor',
]);

const initialsOf = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';

/** A stable hue per person, so the same name always gets the same colour. */
const hueOf = (name) => {
  let hash = 0;
  for (let i = 0; i < String(name).length; i += 1) {
    hash = (hash * 31 + String(name).charCodeAt(i)) % 360;
  }
  return hash;
};

const isRealPhoto = (image) => {
  if (!image || !image.trim()) return false;
  const file = decodeURIComponent(image.trim().split('/').pop()).toLowerCase();
  const base = file.replace(/\.(png|jpe?g|webp|avif)$/, '').replace(/@\d+$/, '').trim();
  return !LOGO_STAND_INS.has(base);
};

const normalisePath = (image) => {
  const clean = image.trim();
  if (/^(https?:|data:)/.test(clean)) return clean;
  return encodeURI(clean.startsWith('/') ? clean : `/${clean}`);
};

function Avatar({ name, image }) {
  const [failed, setFailed] = useState(false);
  const usePhoto = isRealPhoto(image) && !failed;

  if (usePhoto) {
    return (
      <img
        src={normalisePath(image)}
        alt={name}
        width="240"
        height="240"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }

  const hue = hueOf(name);
  return (
    <div
      className="team-initials"
      role="img"
      aria-label={`${name} — no photograph available`}
      style={{
        '--avatar-hue': hue,
        background: `linear-gradient(140deg,
          hsl(${hue} 42% 32%),
          hsl(${(hue + 40) % 360} 38% 22%))`,
      }}
    >
      <span aria-hidden="true">{initialsOf(name)}</span>
    </div>
  );
}

const getSpecializations = (role) => {
  const r = (role || '').toLowerCase();
  if (r.includes('founder') || r.includes('director') || r.includes('ceo')) {
    return ['Executive Strategy', 'Creative Direction', 'Brand Systems'];
  }
  if (r.includes('video') || r.includes('editor') || r.includes('vfx') || r.includes('animat')) {
    return ['DaVinci Resolve', '4K Post-Production', 'Color Grading'];
  }
  if (r.includes('graphic') || r.includes('design') || r.includes('brand')) {
    return ['Visual Identity', 'Typography', 'Figma Systems'];
  }
  if (r.includes('market') || r.includes('seo') || r.includes('social')) {
    return ['High-ROAS Funnels', 'Performance Ads', 'Algorithmic Scale'];
  }
  if (r.includes('developer') || r.includes('engineer') || r.includes('software')) {
    return ['Full-Stack BMS', 'React & Node', 'Cloud Database'];
  }
  return ['Creative Media', 'Industry Certified'];
};

export default function TeamCard({ member }) {
  const { name, role, bio, image, social = {} } = member;
  const tags = getSpecializations(role);

  const links = [
    ['facebook', 'fab fa-facebook-f', 'Facebook'],
    ['twitter', 'fab fa-twitter', 'Twitter'],
    ['linkedin', 'fab fa-linkedin-in', 'LinkedIn'],
    ['instagram', 'fab fa-instagram', 'Instagram'],
  ].filter(([key]) => social[key] && social[key] !== '#');

  return (
    <div className="team-card">
      <div className="team-avatar-wrap">
        <Avatar name={name} image={image} />
      </div>

      <div className="team-card-body">
        <h4>{name}</h4>
        <p className="team-role">{role}</p>

        <div className="team-spec-tags">
          {tags.map((tag, tIdx) => (
            <span key={tIdx} className="team-spec-pill">{tag}</span>
          ))}
        </div>

        <p className="team-bio">{bio}</p>

        {links.length > 0 && (
          <div className="team-social-links">
            {links.map(([key, icon, label]) => (
              <a
                key={key}
                href={social[key]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name} on ${label}`}
              >
                <i className={icon} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
