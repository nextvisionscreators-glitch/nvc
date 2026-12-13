import React, { useCallback, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Accessible dialog: focus moves in on open, is trapped while open, Escape
 * closes, the page behind is inert to scroll, and focus returns to whatever
 * opened it. Every admin overlay goes through this.
 */
export function Modal({ open, onClose, title, children, footer, size = 'md', labelledBy }) {
  const panel = useRef(null);
  const restoreTo = useRef(null);
  const headingId = useId();

  const onKeyDown = useCallback((e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    const focusable = panel.current?.querySelectorAll(
      'a[href], button:not([disabled]), textarea, input:not([type="hidden"]), select, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    restoreTo.current = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      const target = panel.current?.querySelector('[data-autofocus]')
        || panel.current?.querySelector('input, select, textarea, button');
      target?.focus();
    }, 30);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = overflow;
      restoreTo.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="ax-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panel}
        className={`ax-modal ax-modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || headingId}
        onKeyDown={onKeyDown}
      >
        <header className="ax-modal__head">
          <h2 id={headingId}>{title}</h2>
          <button type="button" className="ax-icon-btn" onClick={onClose} aria-label="Close dialog">
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <div className="ax-modal__body">{children}</div>
        {footer && <footer className="ax-modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
}

/** Yes/no confirmation. `tone="danger"` for destructive actions. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', tone = 'default', busy, onConfirm, onCancel }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="ax-btn ax-btn--ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`ax-btn ${tone === 'danger' ? 'ax-btn--danger' : 'ax-btn--primary'}`}
            onClick={onConfirm}
            disabled={busy}
            data-autofocus
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="ax-confirm-message">{message}</p>
    </Modal>
  );
}
