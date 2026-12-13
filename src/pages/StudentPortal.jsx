import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PortalAuthCard from '../components/PortalAuthCard';
import { api, ApiError } from '../lib/api';
import '../styles/Admin.css';
import '../styles/portal-ui.css';

export default function StudentPortal() {
  const [studentId, setStudentId] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [student, setStudent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const tokenRef = useRef(sessionStorage.getItem('nvc_student_token') || null);
  const authHeader = () => ({ token: tokenRef.current });

  const signOut = useCallback(() => {
    sessionStorage.removeItem('nvc_student_token');
    tokenRef.current = null;
    setStudent(null);
    setStudentId('');
    setAccessCode('');
    setNotice('');
  }, []);

  useEffect(() => {
    if (!tokenRef.current) return;
    let active = true;
    setLoading(true);
    api.get('/api/v1/student/me', authHeader())
      .then((data) => { if (active) setStudent(data); })
      .catch(() => { if (active) signOut(); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signOut]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const identifier = studentId.trim();
    const code = accessCode.trim();
    if (!identifier || !code) {
      setError('Enter your Student ID (or email) and the access code we sent you.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.post('/api/v1/student/login', { identifier, accessCode: code });
      tokenRef.current = data.token;
      sessionStorage.setItem('nvc_student_token', data.token);
      setStudent(data.record);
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
    if (!receiptFile || !student) return;
    setUploading(true);
    setNotice('');
    const formData = new FormData();
    formData.append('file', receiptFile);
    try {
      const updated = await api.upload('/api/v1/student/receipt', formData, authHeader());
      setStudent(updated);
      setReceiptFile(null);
      setNotice('Receipt submitted successfully. Our team will verify and update your fee status.');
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
  if (!student) {
    return (
      <PortalAuthCard
        logoSrc="/images/logo.webp"
        brandTitle="NEXT VISION"
        brandHighlight="ACADEMY"
        brandSubtitle="STUDENT LEARNING & TRAINING PORTAL"
        brandTagline="Empowering the next generation of creative artists with industry-standard editing and design mastery."
        badges={[
          { icon: 'fas fa-graduation-cap', label: 'Live Mentorship' },
          { icon: 'fas fa-laptop-code', label: 'Practical Skills' },
          { icon: 'fas fa-award', label: 'Verified Certificate' }
        ]}
        heading="Student"
        headingHighlight="Portal"
        subheading="Sign in to access your classes, coursework, and live schedule"
        submitText="Access Student Portal →"
        footerNote="© 2026 Next Vision Creators Academy. Enrolled student access only."
        onSubmit={handleLogin}
        loading={loading}
        error={error}
        portalSwitchLinks={
          <>
            <Link to="/portal/client">Client Tracker</Link>
            <span className="text-secondary">•</span>
            <Link to="/admin">Admin Portal</Link>
            <span className="text-secondary">•</span>
            <Link to="/">Home</Link>
          </>
        }
      >
        <div className="nvc-auth-field">
          <label className="nvc-auth-label" htmlFor="student-id">Student ID or Email Address</label>
          <div className="nvc-auth-input-wrapper">
            <i className="fas fa-id-card nvc-auth-input-icon" aria-hidden="true"></i>
            <input
              id="student-id"
              className="nvc-auth-input"
              type="text"
              placeholder="e.g. STU-101"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              required
              autoFocus
            />
          </div>
        </div>

        <div className="nvc-auth-field">
          <label className="nvc-auth-label" htmlFor="student-code">Access Code</label>
          <div className="nvc-auth-input-wrapper">
            <i className="fas fa-key nvc-auth-input-icon" aria-hidden="true"></i>
            <input
              id="student-code"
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
            Your access code was issued with your student record. Contact us on WhatsApp if you need it resent.
          </p>
        </div>
      </PortalAuthCard>
    );
  }

  // ── Dashboard ────────────────────────────────────────────────────────────
  const getNumeric = (val) => parseFloat(val?.toString().replace(/[^0-9.]/g, '')) || 0;
  const total   = getNumeric(student.totalFee);
  const paid    = getNumeric(student.amountPaid);
  const balance = Math.max(0, total - paid);
  const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const progress = Math.min(100, parseInt(student.progress, 10) || 0);
  const certUnlocked = progress >= 100 && student.certificateUrl;

  const statusColor = (s) => {
    if (!s) return 'secondary';
    const l = s.toLowerCase();
    if (l.includes('paid')) return 'success';
    if (l.includes('verif')) return 'warning';
    if (l.includes('overdue') || l.includes('cancel')) return 'danger';
    return 'primary';
  };

  const initials = (name = '') =>
    name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'ST';

  return (
    <main className="portal-section min-vh-100">
      <div className="container-xl px-3 px-lg-4">

        {/* ── TOP HEADER BAR ── */}
        <div className="pui-header mb-5">
          <div className="pui-header-left">
            <div className="pui-avatar pui-avatar-blue" aria-hidden="true">{initials(student.name)}</div>
            <div>
              <p className="pui-header-label">Academy Student</p>
              <h1 className="pui-header-name">{student.name}</h1>
              <div className="pui-header-meta">
                <span className="pui-id-pill"><i className="fas fa-id-card me-1" />ID: {student.id}</span>
                <span className="pui-id-pill pui-pill-blue">
                  <i className="fas fa-graduation-cap me-1" />{student.courseTitle || 'Enrolled'}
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

          {/* Course Progress Ring */}
          <div className="pui-stat-item">
            <div className="pui-stat-ring pui-ring-blue" style={{ '--pct': progress }}>
              <svg viewBox="0 0 44 44" className="pui-ring-svg">
                <circle className="pui-ring-bg" cx="22" cy="22" r="18" />
                <circle className="pui-ring-fill" cx="22" cy="22" r="18"
                  strokeDasharray={`${2 * Math.PI * 18}`}
                  strokeDashoffset={`${2 * Math.PI * 18 * (1 - progress / 100)}`}
                />
              </svg>
              <span className="pui-ring-label">{progress}%</span>
            </div>
            <div className="pui-stat-text">
              <strong>Course Progress</strong>
              <span>{progress < 100 ? `${100 - progress}% remaining` : 'Completed!'}</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          {/* Fee Ring */}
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
              <strong>Fees Cleared</strong>
              <span>{student.feeStatus || 'Pending'}</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          <div className="pui-stat-item pui-stat-plain">
            <i className="fas fa-calendar-check pui-stat-icon pui-icon-col-blue" />
            <div className="pui-stat-text">
              <strong>Session Period</strong>
              <span>{student.startDate} – {student.endDate || 'TBD'}</span>
            </div>
          </div>

          <div className="pui-stat-divider" />

          <div className="pui-stat-item pui-stat-plain">
            <i className={`fas fa-${certUnlocked ? 'award' : 'lock'} pui-stat-icon ${certUnlocked ? 'pui-icon-col-gold' : ''}`} />
            <div className="pui-stat-text">
              <strong>Certificate</strong>
              <span>{certUnlocked ? 'Unlocked — Ready' : `${100 - progress}% until unlock`}</span>
            </div>
          </div>

        </div>

        {/* ── MAIN GRID ── */}
        <div className="row g-4">

          {/* ── LEFT: Course & Schedule ── */}
          <div className="col-lg-8 d-flex flex-column gap-4">

            {/* Course Overview Card */}
            <div className="pui-card">
              <div className="pui-card-header">
                <div className="pui-card-icon pui-icon-blue"><i className="fas fa-graduation-cap" /></div>
                <div>
                  <h2 className="pui-card-title">Enrolled Course</h2>
                  <p className="pui-card-sub">{student.courseTitle || 'Your current programme'}</p>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="pui-progress-section">
                <div className="pui-prog-header">
                  <span className="pui-prog-label">Overall Completion</span>
                  <span className="pui-prog-pct" style={{ color: progress >= 100 ? '#10b981' : 'var(--brand-red-bright, #e2413c)' }}>
                    {progress}%
                  </span>
                </div>
                <div className="pui-prog-track">
                  <div
                    className="pui-prog-fill"
                    style={{ width: `${progress}%`, background: progress >= 100 ? 'linear-gradient(90deg,#059669,#10b981)' : 'linear-gradient(90deg,#2b6bf3,#38bdf8)' }}
                  />
                </div>
                <div className="pui-prog-marks">
                  {[25, 50, 75, 100].map(mark => (
                    <span key={mark} className={`pui-prog-mark ${progress >= mark ? 'pui-mark-done' : ''}`}>{mark}%</span>
                  ))}
                </div>
              </div>

              {/* Two action tiles */}
              <div className="row g-3 mt-1">
                {/* Live Class */}
                <div className="col-md-6">
                  <div className="pui-action-tile pui-tile-green">
                    <div className="pui-tile-icon"><i className="fas fa-video" /></div>
                    <h6 className="pui-tile-title">Next Live Class</h6>
                    <p className="pui-tile-desc">Join your instructor in a live Google Meet session.</p>
                    {student.classLink ? (
                      <a
                        href={student.classLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pui-tile-btn pui-tile-btn-green"
                      >
                        <i className="fas fa-external-link-alt me-2" />Join Live Class
                      </a>
                    ) : (
                      <span className="pui-tile-no-link">No class link posted yet</span>
                    )}
                  </div>
                </div>

                {/* Certificate */}
                <div className="col-md-6">
                  <div className={`pui-action-tile ${certUnlocked ? 'pui-tile-gold' : 'pui-tile-locked'}`}>
                    <div className="pui-tile-icon"><i className={`fas fa-${certUnlocked ? 'award' : 'lock'}`} /></div>
                    <h6 className="pui-tile-title">Digital Certificate</h6>
                    <p className="pui-tile-desc">
                      {certUnlocked ? 'Your certificate is ready to download.' : `Complete ${100 - progress}% more to unlock your certificate.`}
                    </p>
                    {certUnlocked ? (
                      <button
                        className="pui-tile-btn pui-tile-btn-gold"
                        onClick={() => window.open(student.certificateUrl, '_blank', 'noopener')}
                      >
                        <i className="fas fa-download me-2" />Download PDF
                      </button>
                    ) : (
                      <div className="pui-cert-lock-track">
                        <div className="pui-cert-lock-fill" style={{ width: `${progress}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Important Notes / Info (if note field exists) */}
            {student.notes && (
              <div className="pui-card pui-notes-card">
                <div className="pui-card-header">
                  <div className="pui-card-icon pui-icon-cyan"><i className="fas fa-sticky-note" /></div>
                  <div>
                    <h2 className="pui-card-title">Academy Notes</h2>
                    <p className="pui-card-sub">From your instructor</p>
                  </div>
                </div>
                <p className="pui-notes-body">{student.notes}</p>
              </div>
            )}
          </div>

          {/* ── RIGHT: Tuition + Upload ── */}
          <div className="col-lg-4 d-flex flex-column gap-4">

            {/* Tuition Invoice */}
            <div className="pui-card">
              <div className="pui-card-header">
                <div className="pui-card-icon pui-icon-blue"><i className="fas fa-receipt" /></div>
                <div>
                  <h2 className="pui-card-title">Tuition Invoice</h2>
                  <p className="pui-card-sub">Fee payment summary</p>
                </div>
              </div>

              <div className="pui-invoice-rows">
                <div className="pui-invoice-row">
                  <span className="pui-inv-label">Course Tuition Fee</span>
                  <span className="pui-inv-value">{student.totalFee || '—'}</span>
                </div>
                <div className="pui-invoice-row">
                  <span className="pui-inv-label">Fees Paid</span>
                  <span className="pui-inv-value pui-inv-green">{student.amountPaid || '—'}</span>
                </div>
                <div className="pui-invoice-row pui-invoice-total">
                  <span className="pui-inv-label">Pending Dues</span>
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
                  <span className="pui-pay-micro">Cleared: {paidPct}%</span>
                  <span className="pui-pay-micro">Due: {100 - paidPct}%</span>
                </div>
              </div>

              <div className={`pui-status-badge mt-3 pui-badge-${statusColor(student.feeStatus)}`}>
                <i className={`fas fa-${student.feeStatus === 'Paid' ? 'check-circle' : student.feeStatus?.toLowerCase().includes('verif') ? 'clock' : 'exclamation-circle'} me-2`} />
                Fee Status: {student.feeStatus || 'Pending'}
              </div>
            </div>

            {/* Receipt Upload */}
            {student.feeStatus !== 'Paid' && (
              <div className="pui-card">
                <div className="pui-card-header">
                  <div className="pui-card-icon pui-icon-cyan"><i className="fas fa-cloud-upload-alt" /></div>
                  <div>
                    <h2 className="pui-card-title">Upload Receipt</h2>
                    <p className="pui-card-sub">Easypaisa · JazzCash · Bank</p>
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
                    aria-label="Click or drag to upload tuition receipt"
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
                      ? <><i className="fas fa-spinner fa-spin me-2" />Submitting...</>
                      : <><i className="fas fa-paper-plane me-2" />Submit Tuition Receipt</>
                    }
                  </button>
                </form>

                <p className="pui-upload-note">
                  Upload a clear screenshot of your payment confirmation.
                </p>
              </div>
            )}

            {/* Fully paid */}
            {student.feeStatus === 'Paid' && (
              <div className="pui-card pui-paid-card">
                <div className="pui-paid-icon"><i className="fas fa-graduation-cap" /></div>
                <h3 className="pui-paid-title">Fees Fully Paid</h3>
                <p className="pui-paid-desc">Your tuition is completely cleared. Focus on your learning journey!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
