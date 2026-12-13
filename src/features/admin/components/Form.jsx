import React, { useEffect, useId, useState } from 'react';
import { Modal } from './Modal';

/* ------------------------------------------------------------ one field */

export function FormField({ field, value, error, onChange }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : field.hint ? `${id}-hint` : undefined;

  const common = {
    id,
    name: field.key,
    value: value ?? '',
    onChange: (e) => onChange(field.key, e.target.value),
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
    required: field.required || undefined,
    placeholder: field.placeholder,
  };

  let control;
  if (field.type === 'select') {
    control = (
      <select {...common}>
        <option value="">{field.placeholder || 'Select…'}</option>
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  } else if (field.type === 'textarea') {
    control = <textarea {...common} rows={field.rows || 4} />;
  } else if (field.type === 'checkbox') {
    control = (
      <input
        id={id}
        name={field.key}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(field.key, e.target.checked)}
        aria-describedby={describedBy}
      />
    );
  } else {
    control = <input {...common} type={field.type || 'text'} step={field.step} min={field.min} />;
  }

  if (field.type === 'checkbox') {
    return (
      <div className={`ax-field ax-field--check ${field.span === 2 ? 'ax-field--wide' : ''}`}>
        {control}
        <label htmlFor={id}>{field.label}</label>
        {field.hint && <p className="ax-field__hint" id={`${id}-hint`}>{field.hint}</p>}
        {error && <p className="ax-field__error" id={`${id}-error`}>{error}</p>}
      </div>
    );
  }

  return (
    <div className={`ax-field ${field.span === 2 ? 'ax-field--wide' : ''}`}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="ax-field__req" aria-hidden="true"> *</span>}
      </label>
      {control}
      {field.hint && <p className="ax-field__hint" id={`${id}-hint`}>{field.hint}</p>}
      {error && <p className="ax-field__error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

/* ---------------------------------------------------------- create/edit */

const blankFrom = (fields) =>
  Object.fromEntries(fields.map((f) => [f.key, f.default ?? (f.type === 'checkbox' ? false : '')]));

/**
 * Schema-driven create/edit dialog. Validation is client-side courtesy only —
 * the server validates independently and is the authority.
 */
export function FormModal({ open, title, fields, initial, submitLabel = 'Save', onSubmit, onClose }) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setValues({ ...blankFrom(fields), ...(initial || {}) });
    setErrors({});
    setFormError(null);
  }, [open, initial, fields]);

  const set = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const validate = () => {
    const next = {};
    for (const f of fields) {
      const v = values[f.key];
      if (f.required && (v === '' || v === null || v === undefined)) {
        next[f.key] = `${f.label} is required.`;
      } else if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        next[f.key] = 'Enter a valid email address.';
      } else if (f.type === 'number' && v !== '' && Number.isNaN(Number(v))) {
        next[f.key] = 'Enter a number.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setFormError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      // The server may name the offending fields; show them inline if so.
      if (err?.fields) setErrors(err.fields);
      setFormError(err?.message || 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <>
          <button type="button" className="ax-btn ax-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="ax-form" className="ax-btn ax-btn--primary" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        </>
      }
    >
      <form id="ax-form" onSubmit={submit} noValidate>
        {formError && <div className="ax-form-error" role="alert">{formError}</div>}
        <div className="ax-form-grid">
          {fields.map((f, i) => (
            <FormField
              key={f.key}
              field={i === 0 ? { ...f } : f}
              value={values[f.key]}
              error={errors[f.key]}
              onChange={set}
            />
          ))}
        </div>
      </form>
    </Modal>
  );
}

/** Read-only key/value list for a "view details" dialog. */
export function DetailList({ items }) {
  return (
    <dl className="ax-detail">
      {items.filter((i) => i.value !== undefined && i.value !== null && i.value !== '').map((i) => (
        <div className="ax-detail__row" key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
