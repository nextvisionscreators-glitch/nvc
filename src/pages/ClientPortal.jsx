import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PortalAuthCard from '../components/PortalAuthCard';
import { api, ApiError } from '../lib/api';
import '../styles/Admin.css';
import '../styles/portal-ui.css';

export default function ClientPortal() {
  const [clientId, setClientId] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [client, setClient] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const tokenRef = useRef(sessionStorage.getItem('nvc_client_token') || null);
  const authHeader = () => ({ token: tokenRef.current });

  const signOut = useCallback(() => {
    sessionStorage.removeItem('nvc_client_token');
    tokenRef.current = null;
    setClient(null);
    setClientId('');
    setAccessCode('');
    setNotice('');
  }, []);

  useEffect(() => {
    if (!tokenRef.current) return;
    let active = true;
    setLoading(true);
    api.get('/api/v1/client/me', authHeader())
      .then((data) => { if (active) setClient(data); })
      .catch(() => { if (active) signOut(); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signOut]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const identifier = clientId.trim();
    const code = accessCode.trim();
    if (!identifier || !code) {
      setError('Enter your Client ID (or email) and the access code we sent you.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.post('/api/v1/client/login', { identifier, accessCode: code });
      tokenRef.current = data.token;
      sessionStorage.setItem('nvc_client_token', data.token);
      setClient(data.record);
    } catch (err) {
      setError(
        err instanceof ApiError && err.isOffline
          ? 'Cannot reach the server right now. Please try again shortly.'
          : (err?.message || 'That ID and access code do not match a record.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReceiptUpload = async (e) => {
    e.preventDefault();
    if (!receiptFile || !client) return;
    setUploading(true);
    setNotice('');
    const formData = new FormData();
    formData.append('file', receiptFile);
    try {
      const updated = await api.upload('/api/v1/client/receipt', formData, authHeader());
      setClient(updated);
      setReceiptFile(null);
      setNotice('Receipt uploaded successfully. Our team will verify and update your payment status.');
    } catch (err) {
      setNotice('');
      setError(err?.message || 'Could not upload that receipt. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) setReceiptFile(file);
  };

  // ── Login Screen ────────────────────────────────────────────────────────
  if (!client) {
    return (
      <PortalAuthCard
        logoSrc="/images/logo.webp"
        brandTitle="NEXT VISION"
        brandHighlight="CREATORS"
        brandSubtitle="CLIENT PROJECT & TRACKING PORTAL"
        brandTagline="Real-time transparency, milestone deliverables, and streamlined project tracking for our valued partners."
        badges={[
          { icon: 'fas fa-tasks', label: 'Live Milestones' },
          { icon: 'fas fa-file-invoice-dollar', label: 'Billing Invoices' },
          { icon: 'fas fa-shield-alt', label: 'Secure Delivery' }
        ]}
        heading="Client"
        headingHighlight="Tracker"
        subheading="Sign in to view your live project deliverables, timelines & invoices"
        submitText="Access Client Portal →"
        footerNote="© 2026 Next Vision Creators. Registered client access only."
        onSubmit={handleLogin}
        loading={loading}
        error={error}
        portalSwitchLinks={
          <>
            <Link to="/portal/student">Student Academy</Link>
            <span className="text-secondary">•</span>
            <Link to="/admin">Admin Portal</Link>
            <span className="text-secondary">•</span>
            <Link to="/">Home</Link>
          </>
        }
      >
        <div className="nvc-auth-field">
          <label className="nvc-auth-label" htmlFor="client-id">Client ID or Email Address</label>
          <div className="nvc-auth-input-wrapper">
            <i className="fas fa-briefcase nvc-auth-input-icon" aria-hidden="true"></i>
            <input
              id="client-id"
              className="nvc-auth-input"
              type="text"
              placeholder="e.g. CLI-815"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              required
              autoFocus
            />
          </div>
        </div>

        <div className="nvc-auth-field">
          <label className="nvc-auth-label" htmlFor="client-code">Access Code</label>
          <div className="nvc-auth-input-wrapper">
            <i className="fas fa-key nvc-auth-input-icon" aria-hidden="true"></i>
            <input
              id="client-code"
              className="nvc-auth-input"
              type="text"
              placeholder="10-character code"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              required
              autoComplete="one-time-code"
              spellCheck="false"
            />
          </div>
          <p className="nvc-auth-footer-note mt-2" style={{ textAlign: 'left' }}>
            Your access code was issued with your client record. Contact us on WhatsApp if you need it resent.
          </p>
        </div>
      </PortalAuthCard>
    );
  }

  // ── Dashboard ────────────────────────────────────────────────────────────
  const getNumeric = (val) => parseFloat(val?.toString().replace(/[^0-9.]/g, '')) || 0;
  const total = getNumeric(client.totalFee);
  const paid  = getNumeric(client.amountPaid);
  const balance = Math.max(0, total - paid);
  const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const doneMilestones = (client.milestones || []).filter(m => m.status === 'Done').length;
  const totalMilestones = (client.milestones || []).length;
  const projectPct = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

  const statusColor = (s) => {
    if (!s) return 'secondary';
    const l = s.toLowerCase();
    if (l.includes('complet') || l.includes('paid')) return 'success';
    if (l.includes('progress') || l.includes('verif')) return 'warning';
    if (l.includes('cancel') || l.includes('overdue')) return 'danger';
    return 'primary';
  };

  const initials = (name = '') =>
    name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'CL';

  return (
    <main className="portal-section min-vh-100">
      <div className="container-xl px-3 px-lg-4">

        {/* ── TOP HEADER BAR ── */}
        <div className="pui-header mb-5">
          <div className="pui-header-left">
            <div className="pui-avatar" aria-hidden="true">{initials(client.name)}</div>
            <div>
              <p className="pui-header-label">Welcome back</p>
              <h1 className="pui-header-name">{client.name}</h1>
              <div className="pui-header-meta">
                <span className="pui-id-pill"><i className="fas fa-fingerprint me-1" />ID: {client.id}</span>
                <span className={`pui-status-pill pui-status-${statusColor(client.status)}`}>
                  {client.status || 'Active'}
                </span>
              </div>
            </div>
          </div>
          <button className="pui-exit-btn" onClick={signOut} title="Exit portal">
            <i className="fas fa-sign-out-alt" />
            <span>Exit Portal</span>
          </button>
        </div>

        {/* ── STAT STRIP ── */}
        <div className="pui-stat-strip mb-5">
          <div className="pui-stat-item">
            <div className="pui-stat-ring" style={{ '--pct': projectPct }}>
              <svg viewBox="0 0 44 44" className="pui-ring-svg">
                <circle className="pui-ring-bg" cx="22" cy="22" r="18" />
                <circle className="pui-ring-fill" cx="22" cy="22" r="18"
                  strokeDasharray={`${2 * Math.PI * 18}`}
                  strokeDashoffset={`${2 * Math.PI * 18 * (1 - projectPct / 100)}`}
                />
              </svg>
              <span className="pui-ring-label">{projectPct}%</span>
            </div>
            <div className="pui-stat-text">
              <strong>Project Progress</strong>
              <span>{doneMilestones} of {totalMilestones} milestones</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          <div className="pui-stat-item">
            <div className="pui-stat-ring pui-ring-green" style={{ '--pct': paidPct }}>
              <svg viewBox="0 0 44 44" className="pui-ring-svg">
                <circle className="pui-ring-bg" cx="22" cy="22" r="18" />
                <circle className="pui-ring-fill" cx="22" cy="22" r="18"
                  strokeDasharray={`${2 * Math.PI * 18}`}
                  strokeDashoffset={`${2 * Math.PI * 18 * (1 - paidPct / 100)}`}
                />
              </svg>
              <span className="pui-ring-label">{paidPct}%</span>
            </div>
            <div className="pui-stat-text">
              <strong>Payment Cleared</strong>
              <span>{client.paymentStatus || 'Pending'}</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          <div className="pui-stat-item pui-stat-plain">
            <i className="fas fa-calendar-alt pui-stat-icon" />
            <div className="pui-stat-text">
              <strong>Delivery Target</strong>
              <span>{client.deadline || 'TBD'}</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          <div className="pui-stat-item pui-stat-plain">
            <i className="fas fa-folder-open pui-stat-icon" />
            <div className="pui-stat-text">
              <strong>Project</strong>
              <span className="pui-stat-project-name">{client.projectTitle || 'Your Project'}</span>
            </div>
          </div>
        </div>

        {/* ── MAIN GRID ── */}
        <div className="row g-4">

          {/* ── LEFT: Milestone Timeline ── */}
          <div className="col-lg-8">
            <div className="pui-card h-100">
              <div className="pui-card-header">
                <div className="pui-card-icon pui-icon-red"><i className="fas fa-tasks" /></div>
                <div>
                  <h2 className="pui-card-title">Project Milestones</h2>
                  <p className="pui-card-sub">{doneMilestones} completed · {totalMilestones - doneMilestones} remaining</p>
                </div>
              </div>

              {totalMilestones === 0 ? (
                <div className="pui-empty-state">
                  <i className="fas fa-clipboard-list pui-empty-icon" />
                  <p>No milestones have been added yet. Check back soon.</p>
                </div>
              ) : (
                <div className="pui-timeline">
                  {(client.milestones || []).map((m, idx) => {
                    const done = m.status === 'Done';
                    const inProgress = m.status === 'In Progress';
                    return (
                      <div
                        className={`pui-timeline-item ${done ? 'pui-tl-done' : inProgress ? 'pui-tl-active' : 'pui-tl-pending'}`}
                        key={idx}
                      >
                        <div className="pui-tl-bullet">
                          {done && <i className="fas fa-check" />}
                          {inProgress && <i className="fas fa-spinner fa-spin" />}
                          {!done && !inProgress && <span className="pui-tl-num">{idx + 1}</span>}
                        </div>
                        <div className="pui-tl-connector" />
                        <div className="pui-tl-body">
                          <div className="pui-tl-top">
                            <h6 className="pui-tl-name">{m.name}</h6>
                            <span className={`pui-tl-badge pui-badge-${done ? 'done' : inProgress ? 'active' : 'pending'}`}>
                              {done ? '✓ Completed' : inProgress ? '⟳ In Progress' : 'Upcoming'}
                            </span>
                          </div>
                          <p className="pui-tl-meta">Phase {idx + 1}{m.note ? ` · ${m.note}` : ''}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Invoice + Upload ── */}
          <div className="col-lg-4 d-flex flex-column gap-4">

            {/* Invoice Card */}
            <div className="pui-card">
              <div className="pui-card-header">
                <div className="pui-card-icon pui-icon-blue"><i className="fas fa-file-invoice-dollar" /></div>
                <div>
                  <h2 className="pui-card-title">Invoice Summary</h2>
                  <p className="pui-card-sub">Project billing overview</p>
                </div>
              </div>

              <div className="pui-invoice-rows">
                <div className="pui-invoice-row">
                  <span className="pui-inv-label">Total Project Fee</span>
                  <span className="pui-inv-value">{client.totalFee || '—'}</span>
                </div>
                <div className="pui-invoice-row">
                  <span className="pui-inv-label">Amount Paid</span>
                  <span className="pui-inv-value pui-inv-green">{client.amountPaid || '—'}</span>
                </div>
                <div className="pui-invoice-row pui-invoice-total">
                  <span className="pui-inv-label">Balance Due</span>
                  <span className={`pui-inv-value ${balance > 0 ? 'pui-inv-red' : 'pui-inv-green'}`}>
                    {balance > 0 ? `PKR ${balance.toLocaleString()}` : 'Fully Paid ✓'}
                  </span>
                </div>
              </div>

              <div className="pui-pay-status-bar mt-3">
                <div className="pui-pay-track">
                  <div className="pui-pay-fill" style={{ width: `${paidPct}%` }} />
                </div>
                <div className="d-flex justify-content-between mt-1">
                  <span className="pui-pay-micro">Paid: {paidPct}%</span>
                  <span className="pui-pay-micro">Remaining: {100 - paidPct}%</span>
                </div>
              </div>

              <div className={`pui-status-badge mt-3 pui-badge-${statusColor(client.paymentStatus)}`}>
                <i className={`fas fa-${client.paymentStatus === 'Paid' ? 'check-circle' : client.paymentStatus?.toLowerCase().includes('verif') ? 'clock' : 'exclamation-circle'} me-2`} />
                Payment: {client.paymentStatus || 'Pending'}
              </div>
            </div>

            {/* Receipt Upload */}
            {client.paymentStatus !== 'Paid' && (
              <div className="pui-card">
                <div className="pui-card-header">
                  <div className="pui-card-icon pui-icon-cyan"><i className="fas fa-cloud-upload-alt" /></div>
                  <div>
                    <h2 className="pui-card-title">Upload Receipt</h2>
                    <p className="pui-card-sub">Proof of payment screenshot</p>
                  </div>
                </div>

                {notice && (
                  <div className="pui-notice pui-notice-success mb-3" role="status">
                    <i className="fas fa-check-circle me-2" />{notice}
                  </div>
                )}
                {error && !notice && (
                  <div className="pui-notice pui-notice-error mb-3" role="alert">
                    <i className="fas fa-exclamation-circle me-2" />{error}
                  </div>
                )}

                <form onSubmit={handleReceiptUpload}>
                  <div
                    className={`pui-dropzone ${dragOver ? 'pui-dropzone-active' : ''} ${receiptFile ? 'pui-dropzone-filled' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                    aria-label="Click or drag to upload payment receipt"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => setReceiptFile(e.target.files[0])}
                    />
                    {receiptFile ? (
                      <>
                        <i className="fas fa-file-image pui-drop-icon pui-drop-ready" />
                        <p className="pui-drop-name">{receiptFile.name}</p>
                        <p className="pui-drop-hint">Click to change file</p>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-cloud-upload-alt pui-drop-icon" />
                        <p className="pui-drop-name">Drop image here</p>
                        <p className="pui-drop-hint">or click to browse — JPG, PNG, WEBP</p>
                      </>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="pui-submit-btn mt-3 w-100"
                    disabled={uploading || !receiptFile}
                  >
                    {uploading
                      ? <><i className="fas fa-spinner fa-spin me-2" />Uploading...</>
                      : <><i className="fas fa-paper-plane me-2" />Submit Receipt</>
                    }
                  </button>
                </form>

                <p className="pui-upload-note">
                  Accepts bank transfer, Easypaisa, JazzCash, or mobile wallet screenshots.
                </p>
              </div>
            )}

            {/* Fully paid confirmation */}
            {client.paymentStatus === 'Paid' && (
              <div className="pui-card pui-paid-card">
                <div className="pui-paid-icon"><i className="fas fa-shield-check" /></div>
                <h3 className="pui-paid-title">All Payments Cleared</h3>
                <p className="pui-paid-desc">Your account is fully settled. Thank you for your trust in NVC!</p>
              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  );
}
