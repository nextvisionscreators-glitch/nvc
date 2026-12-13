import React from 'react';

/**
 * Aurora — Dynamic backdrop with drifting liquid mesh blobs,
 * ambient glowing particle stars, and subtle motion waves.
 * Non-interactive, GPU-accelerated, hidden from assistive technology.
 */
export default function Aurora() {
  return (
    <div className="nvc-aurora" aria-hidden="true">
      {/* Liquid Mesh Gradients */}
      <span className="nvc-blob nvc-blob-1" />
      <span className="nvc-blob nvc-blob-2" />
      <span className="nvc-blob nvc-blob-3" />

      {/* Dynamic Activity: Floating luminous particles */}
      <span className="nvc-particle p-1" />
      <span className="nvc-particle p-2" />
      <span className="nvc-particle p-3" />
      <span className="nvc-particle p-4" />
      <span className="nvc-particle p-5" />
      <span className="nvc-particle p-6" />

      {/* Ambient glowing wave ray */}
      <span className="nvc-beam-wave" />
    </div>
  );
}
