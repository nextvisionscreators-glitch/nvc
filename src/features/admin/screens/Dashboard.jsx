import React, { useCallback, useEffect, useState } from 'react';
import { api, getUser, hasPermission } from '../../../lib/api';
import { PageHeader, StatusBadge } from '../components/Controls';
import { LoadingState, ErrorState, EmptyState } from '../components/States';
import { money, date, relative } from '../format';

const ACTIVITY = {
  lead: { title: 'Lead received', tab: 'leads' },
  booking: { title: 'Booking requested', tab: 'bookings' },
  cms: { title: 'Website content updated' },
};

/**
 * The dashboard shows what actually needs attention today.
 *
 * Everything here is a real figure from /admin/dashboard and /finance/summary.
 * The server already strips money from the payload for roles without
 * finance:view, so a cashier physically cannot receive the profit number —
 * the checks below only decide what to render, never what to trust.
 */

function Metric({ icon, label, value, tone = 'default', hint, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      className={`ax-metric ax-metric--${tone}${onClick ? ' is-clickable' : ''}`}
      onClick={onClick}
      type={onClick ? 'button' : undefined}
    >
      <span className="ax-metric__icon"><i className={`fas ${icon}`} aria-hidden="true" /></span>
      <span className="ax-metric__body">
        <span className="ax-metric__value">{value}</span>
        <span className="ax-metric__label">{label}</span>
        {hint && <span className="ax-metric__hint">{hint}</span>}
      </span>
    </Tag>
  );
}

function RecentList({ title, icon, items, empty, renderItem, onSeeAll }) {
  return (
    <section className="ax-panel">
      <header className="ax-panel__head">
        <h2><i className={`fas ${icon}`} aria-hidden="true" /> {title}</h2>
        {onSeeAll && (
          <button type="button" className="ax-link-btn" onClick={onSeeAll}>
            See all <i className="fas fa-chevron-right" aria-hidden="true" />
          </button>
        )}
      </header>
      {items.length === 0
        ? <p className="ax-panel__empty">{empty}</p>
        : <ul className="ax-recent">{items.map(renderItem)}</ul>}
    </section>
  );
}

export default function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [finance, setFinance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const user = getUser();
  const seeFinance = hasPermission('finance:view');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await api.get('/api/v1/admin/dashboard');
      setData(payload);
      if (seeFinance) {
        // A finance failure must not blank the whole dashboard.
        setFinance(await api.get('/api/v1/admin/finance/summary').catch(() => null));
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [seeFinance]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="ax-screen"><LoadingState rows={6} /></div>;
  if (error) return <div className="ax-screen"><ErrorState error={error} onRetry={load} /></div>;

  const bookings = data.bookings || [];
  const leads = data.leads || [];
  const messages = data.contactMessages || [];
  const appointments = data.appointments || [];
  const invoices = data.invoices || [];
  const expenses = data.expenses || [];
  const canSeeActivity = ['leads:manage', 'bookings:manage', 'cms:manage'].some(hasPermission);

  const pendingBookings = bookings.filter((b) => b.status === 'requested');
  const newLeads = leads.filter((l) => l.status === 'new');
  const unread = messages.filter((m) => m.status === 'new');
  const upcoming = appointments.filter(
    (a) => new Date(a.startsAt).getTime() > Date.now() && a.status !== 'cancelled'
  );
  const outstandingInvoices = invoices.filter((i) => i.paymentStatus !== 'paid');

  const byDate = (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''));

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="ax-screen">
      <PageHeader
        title={`${greeting}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
        subtitle={new Date().toLocaleDateString('en-GB', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        })}
      >
        <button type="button" className="ax-btn ax-btn--ghost" onClick={load}>
          <i className="fas fa-rotate-right" aria-hidden="true" /> Refresh
        </button>
      </PageHeader>

      {/* Things waiting on a person. Anything at zero is quietly fine. */}
      <div className="ax-metrics">
        {hasPermission('bookings:manage') && (
          <Metric
            icon="fa-calendar-check"
            label="Bookings to confirm"
            value={pendingBookings.length}
            tone={pendingBookings.length ? 'warn' : 'default'}
            hint={`${bookings.length} total`}
            onClick={() => onNavigate('bookings')}
          />
        )}
        {hasPermission('messages:manage') && (
          <Metric
            icon="fa-envelope"
            label="Unread messages"
            value={unread.length}
            tone={unread.length ? 'info' : 'default'}
            hint={`${messages.length} total`}
            onClick={() => onNavigate('messages')}
          />
        )}
        {hasPermission('leads:manage') && (
          <Metric
            icon="fa-bullseye"
            label="New leads"
            value={newLeads.length}
            tone={newLeads.length ? 'info' : 'default'}
            hint={`${leads.length} total`}
            onClick={() => onNavigate('leads')}
          />
        )}
        {hasPermission('appointments:manage') && (
          <Metric
            icon="fa-calendar-day"
            label="Upcoming appointments"
            value={upcoming.length}
            onClick={() => onNavigate('appointments')}
          />
        )}
        {hasPermission('customers:view') && (
          <Metric
            icon="fa-user-group"
            label="Clients & students"
            value={(data.clients?.length || 0) + (data.students?.length || 0)}
            onClick={() => onNavigate('clients')}
          />
        )}
        {hasPermission('invoices:view') && (
          <Metric
            icon="fa-file-invoice"
            label="Unpaid invoices"
            value={outstandingInvoices.length}
            tone={outstandingInvoices.length ? 'warn' : 'default'}
            hint={`${invoices.length} total`}
            onClick={() => onNavigate('invoices')}
          />
        )}
      </div>

      {seeFinance && finance && (
        <section className="ax-panel ax-panel--finance">
          <header className="ax-panel__head">
            <h2><i className="fas fa-chart-line" aria-hidden="true" /> Finance</h2>
            <button type="button" className="ax-link-btn" onClick={() => onNavigate('finance')}>
              Full report <i className="fas fa-chevron-right" aria-hidden="true" />
            </button>
          </header>
          <div className="ax-finance-grid">
            <div className="ax-finance"><span>Revenue collected</span><strong>{money(finance.revenue)}</strong></div>
            <div className="ax-finance"><span>Invoiced</span><strong>{money(finance.invoiced)}</strong></div>
            <div className="ax-finance ax-finance--warn"><span>Outstanding</span><strong>{money(finance.outstanding)}</strong></div>
            <div className="ax-finance"><span>Expenses</span><strong>{money(finance.expenses)}</strong></div>
            <div className={`ax-finance ${finance.profit >= 0 ? 'ax-finance--ok' : 'ax-finance--bad'}`}>
              <span>Profit</span><strong>{money(finance.profit)}</strong>
            </div>
          </div>
          {finance.expenses === 0 && expenses.length === 0 && (
            <p className="ax-panel__note">
              <i className="fas fa-circle-info" aria-hidden="true" /> No expenses recorded yet, so profit currently
              equals revenue. Add them under <button type="button" className="ax-link-btn" onClick={() => onNavigate('expenses')}>Expenses</button>.
            </p>
          )}
        </section>
      )}

      {canSeeActivity && (
        <RecentList
          title="Recent activity"
          icon="fa-clock-rotate-left"
          items={data.recentActivity || []}
          empty="No activity yet."
          renderItem={({ id, kind, label, createdAt }) => {
            const { title, tab } = ACTIVITY[kind];
            return (
              <li key={kind + ':' + id}>
                <div className="ax-recent__main">
                  {tab
                    ? <button type="button" className="ax-link-btn" onClick={() => onNavigate(tab)}>{title}</button>
                    : <strong>{title}</strong>}
                  <span>{kind === 'cms' ? label.replace(/([a-z])([A-Z])/g, '$1 $2') : label}</span>
                </div>
                <time dateTime={createdAt} title={date(createdAt)}>{relative(createdAt)}</time>
              </li>
            );
          }}
        />
      )}

      <div className="ax-panel-grid">
        {hasPermission('bookings:manage') && (
          <RecentList
            title="Recent bookings"
            icon="fa-calendar-check"
            items={[...bookings].sort(byDate).slice(0, 6)}
            empty="No bookings yet."
            onSeeAll={() => onNavigate('bookings')}
            renderItem={(b) => (
              <li key={b.id}>
                <div className="ax-recent__main">
                  <strong>{b.name}</strong>
                  <span>{b.service} · {date(b.date)}</span>
                </div>
                <StatusBadge status={b.status} />
              </li>
            )}
          />
        )}

        {hasPermission('leads:manage') && (
          <RecentList
            title="Recent leads"
            icon="fa-bullseye"
            items={[...leads].sort(byDate).slice(0, 6)}
            empty="No leads yet."
            onSeeAll={() => onNavigate('leads')}
            renderItem={(l) => (
              <li key={l.id}>
                <div className="ax-recent__main">
                  <strong>{l.name}</strong>
                  <span>{l.projectType || 'Project'} · {l.budgetRange || 'budget not given'}</span>
                </div>
                <StatusBadge status={l.status} />
              </li>
            )}
          />
        )}

        {hasPermission('messages:manage') && (
          <RecentList
            title="Recent messages"
            icon="fa-envelope"
            items={[...messages].sort(byDate).slice(0, 6)}
            empty="No messages yet."
            onSeeAll={() => onNavigate('messages')}
            renderItem={(m) => (
              <li key={m.id}>
                <div className="ax-recent__main">
                  <strong>{m.name}</strong>
                  <span>{relative(m.createdAt)}</span>
                </div>
                <StatusBadge status={m.status} />
              </li>
            )}
          />
        )}

        {hasPermission('invoices:view') && (
          <RecentList
            title="Recent invoices"
            icon="fa-file-invoice"
            items={[...invoices].sort(byDate).slice(0, 6)}
            empty="No invoices yet."
            onSeeAll={() => onNavigate('invoices')}
            renderItem={(i) => (
              <li key={i.id}>
                <div className="ax-recent__main">
                  <strong>{i.number || i.id}</strong>
                  <span>{i.customerName} · {money(i.total, i.currency)}</span>
                </div>
                <StatusBadge status={i.paymentStatus} />
              </li>
            )}
          />
        )}

        {hasPermission('appointments:manage') && (
          <RecentList
            title="Next appointments"
            icon="fa-calendar-day"
            items={upcoming
              .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))
              .slice(0, 6)}
            empty="Nothing scheduled."
            onSeeAll={() => onNavigate('appointments')}
            renderItem={(a) => (
              <li key={a.id}>
                <div className="ax-recent__main">
                  <strong>{a.name}</strong>
                  <span>{date(a.startsAt)} · {a.purpose || 'Consultation'}</span>
                </div>
                <StatusBadge status={a.status} />
              </li>
            )}
          />
        )}

        {seeFinance && (
          <RecentList
            title="Recent expenses"
            icon="fa-receipt"
            items={[...expenses]
              .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
              .slice(0, 6)}
            empty="No expenses recorded."
            onSeeAll={() => onNavigate('expenses')}
            renderItem={(e) => (
              <li key={e.id}>
                <div className="ax-recent__main">
                  <strong>{e.category || 'Expense'}</strong>
                  <span>{date(e.date)}{e.vendor ? ` · ${e.vendor}` : ''}</span>
                </div>
                <span className="ax-num">{money(e.amount, e.currency)}</span>
              </li>
            )}
          />
        )}
      </div>

      {!bookings.length && !leads.length && !messages.length && (
        <EmptyState
          icon="fa-seedling"
          title="Nothing has come in yet"
          hint="Bookings, leads and messages from the public site will appear here as they arrive."
        />
      )}
    </div>
  );
}
