import React, { useEffect, useState, useRef } from 'react';

/**
 * CursorGlow — Subtle Canva-style cursor aura and star sparkle effect.
 * Follows the mouse pointer with smooth physics and emits gentle star twinkles
 * when hovering over interactive elements.
 * Deactivates on touch screens and prefers-reduced-motion.
 */
export default function CursorGlow() {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [sparkles, setSparkles] = useState([]);
  const lastSparkleTime = useRef(0);

  useEffect(() => {
    // Only enable for desktop mice that support hover and don't reduce motion
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!hasFinePointer || prefersReducedMotion) return;
    setEnabled(true);

    const onMouseMove = (e) => {
      const { clientX: x, clientY: y } = e;
      setPos({ x, y });

      // Check if target is interactive (button, a, input, card)
      const target = e.target;
      const isInteractive = target && (
        target.closest('button') ||
        target.closest('a') ||
        target.closest('.glass-card') ||
        target.closest('.short-card-3d') ||
        target.closest('.counter-box') ||
        target.closest('.service-card')
      );
      setIsHoveringInteractive(Boolean(isInteractive));

      // Emit subtle star sparkle on movement
      const now = Date.now();
      if (now - lastSparkleTime.current > 120) {
        lastSparkleTime.current = now;
        const newSparkle = {
          id: Math.random(),
          x: x + (Math.random() * 16 - 8),
          y: y + (Math.random() * 16 - 8),
          size: Math.random() * 7 + 4,
          rot: Math.random() * 90,
        };
        setSparkles((prev) => [...prev.slice(-6), newSparkle]);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // Clean up stale sparkles periodically
    const timer = setInterval(() => {
      setSparkles((prev) => prev.slice(1));
    }, 450);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      clearInterval(timer);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div className="nvc-cursor-canvas" aria-hidden="true">
      {/* Ambient glowing aura following cursor */}
      <div
        className={`nvc-cursor-glow ${isHoveringInteractive ? 'interactive' : ''}`}
        style={{
          transform: `translate3d(${pos.x - 45}px, ${pos.y - 45}px, 0)`,
        }}
      />

      {/* Canva-style star sparkle near arrow pointer */}
      <div
        className="nvc-cursor-star-tip"
        style={{
          transform: `translate3d(${pos.x + 14}px, ${pos.y + 12}px, 0)`,
          opacity: isHoveringInteractive ? 1 : 0.65,
        }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"
            fill="url(#starGlowGrad)"
          />
          <defs>
            <linearGradient id="starGlowGrad" x1="0" y1="0" x2="24" y2="24">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#f87171" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Trailing micro-sparkles */}
      {sparkles.map((sp) => (
        <span
          key={sp.id}
          className="nvc-cursor-sparkle"
          style={{
            left: `${sp.x}px`,
            top: `${sp.y}px`,
            width: `${sp.size}px`,
            height: `${sp.size}px`,
            transform: `rotate(${sp.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}
