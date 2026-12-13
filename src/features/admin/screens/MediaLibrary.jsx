import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, hasPermission } from '../../../lib/api';
import { PageHeader, SearchBar, StatsSummary } from '../components/Controls';
import { LoadingState, EmptyState, ErrorState } from '../components/States';
import { ConfirmDialog } from '../components/Modal';
import { dateTime } from '../format';

const readableSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const IMAGE = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

export default function MediaLibrary() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(null);
  const input = useRef(null);

  const mayWrite = hasPermission('media:manage');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFiles(await api.get('/api/v1/admin/media'));
    } catch (err) {
      setError(err);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const upload = async (fileList) => {
    if (!fileList?.length) return;
    setUploading(true);
    setUploadError(null);
    try {
      // Sequential rather than parallel: the server rate-limits uploads, and a
      // burst of five would trip it and lose four of them.
      for (const file of Array.from(fileList)) {
        const body = new FormData();
        body.append('file', file);
        await api.upload('/api/v1/admin/media', body);
      }
      await load();
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.del(`/api/v1/admin/media/${encodeURIComponent(confirming.name)}`);
      setConfirming(null);
      await load();
    } catch (err) {
      setUploadError(err.message || 'Could not delete that file.');
      setConfirming(null);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (url) => {
    const absolute = `${window.location.origin}${url}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt('Copy this URL:', absolute);
    }
  };

  const visible = files.filter((f) => {
    if (q && !f.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (kind === 'images' && !IMAGE.test(f.name)) return false;
    if (kind === 'other' && IMAGE.test(f.name)) return false;
    return true;
  });

  const totalBytes = files.reduce((s, f) => s + (f.size || 0), 0);

  return (
    <section className="ax-screen">
      <PageHeader
        title="Media library"
        subtitle="Files uploaded for the site and for customer receipts."
        count={files.length}
      >
        {mayWrite && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => upload(e.target.files)}
            />
            <button
              type="button"
              className="ax-btn ax-btn--primary"
              onClick={() => input.current?.click()}
              disabled={uploading}
            >
              <i className="fas fa-upload" aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </>
        )}
      </PageHeader>

      <StatsSummary
        items={[
          { label: 'Files', value: files.length, icon: 'fa-photo-film' },
          { label: 'Total size', value: readableSize(totalBytes), icon: 'fa-hard-drive' },
          { label: 'Images', value: files.filter((f) => IMAGE.test(f.name)).length, icon: 'fa-image' },
        ]}
      />

      {uploadError && <div className="ax-form-error" role="alert">{uploadError}</div>}

      <div className="ax-toolbar">
        <SearchBar value={q} onChange={setQ} placeholder="Search file names…" />
        <div className="ax-filters">
          <label className="ax-filter">
            <span>Type</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All files</option>
              <option value="images">Images</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState error={error} onRetry={load} />}

      {!loading && !error && !visible.length && (
        <EmptyState
          icon="fa-photo-film"
          title={q ? 'No files match that search' : 'No files uploaded yet'}
          hint={q ? 'Try a different name.' : 'Upload images to use them across the site.'}
        />
      )}

      {!loading && !error && visible.length > 0 && (
        <ul className="ax-media-grid">
          {visible.map((f) => (
            <li className="ax-media" key={f.name}>
              <div className="ax-media__thumb">
                {IMAGE.test(f.name)
                  ? <img src={f.url} alt={f.name} loading="lazy" decoding="async" />
                  : <i className="fas fa-file" aria-hidden="true" />}
              </div>
              <div className="ax-media__meta">
                <span className="ax-media__name" title={f.name}>{f.name}</span>
                <span className="ax-media__sub">{readableSize(f.size)} · {dateTime(f.uploadedAt)}</span>
              </div>
              <div className="ax-media__actions">
                <button type="button" className="ax-icon-btn" onClick={() => copy(f.url)}
                        title="Copy URL" aria-label={`Copy URL for ${f.name}`}>
                  <i className={`fas ${copied === f.url ? 'fa-check' : 'fa-link'}`} aria-hidden="true" />
                </button>
                <a className="ax-icon-btn" href={f.url} target="_blank" rel="noopener noreferrer"
                   title="Open" aria-label={`Open ${f.name}`}>
                  <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
                </a>
                {mayWrite && (
                  <button type="button" className="ax-icon-btn ax-icon-btn--danger" onClick={() => setConfirming(f)}
                          title="Delete" aria-label={`Delete ${f.name}`}>
                    <i className="fas fa-trash" aria-hidden="true" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(confirming)}
        title="Delete this file?"
        message={`"${confirming?.name}" will be permanently deleted. Anything still pointing at it will show a broken image.`}
        confirmLabel="Delete file"
        tone="danger"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirming(null)}
      />
    </section>
  );
}
