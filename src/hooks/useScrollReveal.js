import { useEffect, useRef, useCallback } from 'react';

/**
 * useScrollReveal — IntersectionObserver-based scroll-reveal animation hook.
 *
 * Usage:
 *   const revealRef = useScrollReveal();
 *   <div ref={revealRef}>...</div>
 *
 * Or for a container with staggered children:
 *   const revealRef = useScrollReveal({ stagger: true });
 *   <div ref={revealRef}>
 *     <div className="reveal-child">...</div>
 *   </div>
 *
 * Add CSS classes to control animation type:
 *   .reveal-fade-up, .reveal-fade-left, .reveal-fade-right, .reveal-scale, .reveal-fade-down
 *
 * All elements start invisible and animate in when they enter the viewport.
 */
export function useScrollReveal(options = {}) {
  const {
    threshold = 0.15,
    rootMargin = '0px 0px -60px 0px',
    once = true,
    stagger = false,
    staggerDelay = 100,
  } = options;

  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Mark the element as "not yet revealed"
    el.classList.add('reveal-hidden');

    const children = stagger ? el.querySelectorAll('.reveal-child') : [];
    if (stagger && children.length) {
      children.forEach((child, i) => {
        child.classList.add('reveal-hidden');
        child.style.transitionDelay = `${i * staggerDelay}ms`;
      });
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('reveal-visible');
          el.classList.remove('reveal-hidden');

          if (stagger && children.length) {
            children.forEach((child) => {
              child.classList.add('reveal-visible');
              child.classList.remove('reveal-hidden');
            });
          }

          if (once) observer.disconnect();
        } else if (!once) {
          el.classList.remove('reveal-visible');
          el.classList.add('reveal-hidden');

          if (stagger && children.length) {
            children.forEach((child) => {
              child.classList.remove('reveal-visible');
              child.classList.add('reveal-hidden');
            });
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once, stagger, staggerDelay]);

  return ref;
}

/**
 * useMultiReveal — attach scroll reveal to multiple elements via a callback ref.
 *
 * Usage:
 *   const addRevealRef = useMultiReveal();
 *   {items.map((item, i) => <div ref={addRevealRef} key={i}>...</div>)}
 */
export function useMultiReveal(options = {}) {
  const {
    threshold = 0.15,
    rootMargin = '0px 0px -60px 0px',
    once = true,
    baseDelay = 0,
    staggerDelay = 120,
  } = options;

  const observerRef = useRef(null);
  const counterRef = useRef(0);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            entry.target.classList.remove('reveal-hidden');
            if (once) observerRef.current?.unobserve(entry.target);
          } else if (!once) {
            entry.target.classList.remove('reveal-visible');
            entry.target.classList.add('reveal-hidden');
          }
        });
      },
      { threshold, rootMargin }
    );

    return () => observerRef.current?.disconnect();
  }, [threshold, rootMargin, once]);

  const callbackRef = useCallback(
    (node) => {
      if (!node || !observerRef.current) return;
      node.classList.add('reveal-hidden');
      node.style.transitionDelay = `${baseDelay + counterRef.current * staggerDelay}ms`;
      counterRef.current += 1;
      observerRef.current.observe(node);
    },
    [baseDelay, staggerDelay]
  );

  return callbackRef;
}
