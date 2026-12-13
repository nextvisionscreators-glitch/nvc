import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function MerchandiseArtwork({ inquiryId, token, name }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl;
    const controller = new AbortController();
    const request = inquiryId
      ? api.blob('/api/v1/admin/merchandise-inquiries/' + encodeURIComponent(inquiryId) + '/artwork', {
          signal: controller.signal,
        })
      : api.blob('/api/v1/merchandise/artwork-preview', {
          method: 'POST', body: { token }, token: null, signal: controller.signal,
        });

    request.then((blob) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setFile({ url: objectUrl, image: blob.type.startsWith('image/') });
    }).catch((err) => {
      if (active) setError(err.message || 'Artwork could not be opened.');
    });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [inquiryId, token]);

  return (
    <div className="d-grid gap-2">
      <strong>{name || 'Artwork file'}</strong>
      {error && <span role="status">{error}</span>}
      {!file && !error && <span role="status">Loading artwork…</span>}
      {file?.image && !previewFailed && (
        <img
          src={file.url}
          alt="Uploaded artwork preview"
          className="rounded"
          style={{ maxWidth: 'min(100%, 260px)', maxHeight: '180px', objectFit: 'contain' }}
          onError={() => setPreviewFailed(true)}
        />
      )}
      {file && <a href={file.url} download={name || 'artwork'}>Download artwork</a>}
    </div>
  );
}
