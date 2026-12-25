import { useState, useEffect, useMemo, useRef } from 'react';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService } from '../../services/adminService.js';
import { useCallback } from 'react';
import { useApiLogsSocket } from '../hooks/useApiLogsSocket.js';

const PAGE_SIZE = 10;

/* The backend currently supports only ?page & ?limit.
   false → filters/sort work on the rows of the CURRENT page only (nothing extra is sent).
   true  → filters are sent to the backend (see buildServerParams) and searched across ALL logs.
   Switch to true once the backend supports those query params. */
const SERVER_FILTERS = false;

const DAY = 24 * 3600 * 1000;
const SORT_ORDER = ['newest', 'oldest', 'slowest'];
const SORTS = { newest: 'Newest First', oldest: 'Oldest First', slowest: 'Slowest First' };
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const STATUS_GROUPS = {
  success: 'Success (2xx)',
  redirect: 'Redirects (3xx)',
  client: 'Client errors (4xx)',
  server: 'Server errors (5xx)',
};
const STATUS_RANGES = { success: [200, 299], redirect: [300, 399], client: [400, 499], server: [500, 599] };

const statusGroup = (code) =>
  code >= 500 ? 'server' : code >= 400 ? 'client' : code >= 300 ? 'redirect' : code >= 200 ? 'success' : 'other';

const msClass = (ms) => (ms < 200 ? 'fast' : ms < 1000 ? 'mid' : 'slow');

const fmtDate = (iso) =>
  new Date(iso)
    .toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    })
    .replace(/\bam\b/, 'AM')
    .replace(/\bpm\b/, 'PM');

// Time window that matches the Performance page period filter
const periodStart = (period, from) => {
  if (period === 'today') { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  if (period === 'custom') return from ? new Date(`${from}T00:00:00`).getTime() : 0;
  return Date.now() - ({ week: 7, month: 30, year: 365 }[period] ?? 30) * DAY;
};
const periodEnd = (period, to) =>
  period === 'custom' && to ? new Date(`${to}T00:00:00`).getTime() + DAY : Infinity;

// Query params the backend needs to support when SERVER_FILTERS = true
const buildServerParams = ({ q, method, status, who, sort, period, from, to }) => {
  const p = { sort };
  if (q.trim()) p.search = q.trim();
  if (method !== 'all') p.method = method;
  if (status !== 'all') { [p.minStatus, p.maxStatus] = STATUS_RANGES[status]; }
  if (who === 'user') p.hasUser = 'true';
  if (who === 'anonymous') p.hasUser = 'false';
  const start = periodStart(period, from);
  if (start > 0) p.from = new Date(start).toISOString();
  const end = periodEnd(period, to);
  if (end !== Infinity) p.to = new Date(end).toISOString();
  return p;
};

// 1 … 4 5 6 … 98
const pageWindow = (page, pages) => {
  const out = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) out.push(n);
    else if (out[out.length - 1] !== '…') out.push('…');
  }
  return out;
};

const useDebounced = (value, ms = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
};

const styles = `
.alog-method { display: inline-block; min-width: 64px; text-align: center; padding: 0.25rem 0.55rem; border-radius: 8px; font-size: 0.75rem; font-weight: 700; }
.alog-method.GET { background: #E9F3FD; color: #1D5FA8; }
.alog-method.POST { background: #E8F8EF; color: #1E8A4C; }
.alog-method.PUT, .alog-method.PATCH { background: #FFF6E0; color: #B86B00; }
.alog-method.DELETE { background: #FDEBEE; color: #D1304A; }
.alog-endpoint { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.82rem; font-weight: 600; max-width: 460px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.alog-id { color: #9A92A6; font-size: 0.76rem; margin-top: 0.15rem; }
.alog-anon { color: #9A92A6; }
.perf-pill.success { background: #E8F8EF; color: #1E8A4C; border: 1px solid #C5ECD5; }
.perf-pill.redirect { background: #E9F3FD; color: #1D5FA8; border: 1px solid #C9E0F8; }
.perf-pill.client { background: #FFF6E0; color: #B86B00; border: 1px solid #FBE6A8; }
.perf-pill.server { background: #FDEBEE; color: #D1304A; border: 1px solid #F8C9D1; }
.perf-pill.other { background: #F3F1F6; color: #3B3346; border: 1px solid #E6E1EC; }
.alog-ms { font-weight: 700; white-space: nowrap; }
.alog-ms.fast { color: #1E8A4C; }
.alog-ms.mid { color: #B86B00; }
.alog-ms.slow { color: #D1304A; }
.alog-skeleton td div { height: 14px; border-radius: 6px; background: #F0ECF4; }
.alog-error { text-align: center; padding: 2.5rem 1rem; color: #D1304A; }
.alog-pager-gap { padding: 0 0.3rem; color: #9A92A6; }
.alog-note { font-size: 0.78rem; color: #B86B00; background: #FFF6E0; border-radius: 10px; padding: 0.5rem 0.8rem; margin: -0.4rem 0 1rem; }
.alog-user { display: flex; flex-direction: column; gap: 0.1rem; white-space: nowrap; }
.alog-user-name { font-weight: 600; }
.alog-user-id { color: #9A92A6; font-size: 0.76rem; }
`;

export default function ApiLogsSection({ period, from, to, exportRef, highlightId }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [q, setQ] = useState('');
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('all');
  const [who, setWho] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const debouncedQ = useDebounced(q);

  // Only used to refetch when filters change (server mode). Raw values, so it stays stable.
  const filterKey = SERVER_FILTERS
    ? JSON.stringify([debouncedQ, method, status, who, sort, period, from, to])
    : '';

  const handleNewLog = useCallback((log) => {
    setPagination((prev) => {
      const total = prev.total + 1;
      const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      return { ...prev, total, totalPages, hasNextPage: page < totalPages };
    });

    const paused = q || method !== 'all' || status !== 'all' || who !== 'all' || sort !== 'newest';
    if (page !== 1 || paused) return;
    if (new Date(log.createdAt).getTime() > periodEnd(period, to)) return;

    setRows((prev) =>
      prev.some((item) => String(item.id) === String(log.id))
        ? prev
        : [log, ...prev].slice(0, PAGE_SIZE)
    );
  }, [page, q, method, status, who, sort, period, to]);

  const socketStatus = useApiLogsSocket(handleNewLog);
  useEffect(() => {
    if (socketStatus === 'live' || page !== 1) return;
    let cancelled = false;

    const id = setInterval(async () => {
      if (document.hidden) return;
      const res = await adminService.getApiLogs({ page: 1, limit: PAGE_SIZE });
      if (cancelled || !res) return;

      const list = Array.isArray(res) ? res : res.data ?? [];
      const p = res.pagination ?? {};
      const total = p.total ?? res.total ?? list.length;
      const totalPages = p.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));

      setRows(list);
      setError('');
      setPagination({ total, totalPages, hasNextPage: totalPages > 1, hasPreviousPage: false });
    }, 5000);

    return () => { cancelled = true; clearInterval(id); };
  }, [socketStatus, page]);

  // Fetch one page from the API
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      const params = { page, limit: PAGE_SIZE };
      if (SERVER_FILTERS) {
        Object.assign(params, buildServerParams({ q: debouncedQ, method, status, who, sort, period, from, to }));
      }
      const res = await adminService.getApiLogs(params); // null on failure
      if (cancelled) return;

      if (!res) {
        setRows([]);
        setError('Could not load API logs. Check that the backend is running, then try again.');
      } else {
        const list = Array.isArray(res) ? res : res.data ?? [];
        const p = res.pagination ?? {};
        const total = p.total ?? res.total ?? list.length;
        const totalPages = p.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
        setRows(list);
        setPagination({
          total,
          totalPages,
          hasNextPage: p.hasNextPage ?? page < totalPages,
          hasPreviousPage: p.hasPreviousPage ?? page > 1,
        });
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, reloadKey, filterKey]);

  // Server mode: a new period/date range starts from page 1
  useEffect(() => { if (SERVER_FILTERS) setPage(1); }, [period, from, to]);

  // Rows shown in the table
  const visible = useMemo(() => {
    if (SERVER_FILTERS) return rows; // backend already filtered and sorted
    const start = periodStart(period, from);
    const end = periodEnd(period, to);
    const search = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      const t = new Date(r.createdAt).getTime();
      if (t < start || t > end) return false;
      if (method !== 'all' && r.method !== method) return false;
      if (status !== 'all' && statusGroup(r.statusCode) !== status) return false;
      if (who === 'user' && !r.userId) return false;
      if (who === 'anonymous' && r.userId) return false;
      if (search) {
        const hay = `${r.endpoint} ${r.method} ${r.statusCode} ${r.id} ${r.userId ?? 'anonymous'} ${r.userName ?? ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
    return list.sort((a, b) =>
      sort === 'slowest' ? b.executionTime - a.executionTime
        : sort === 'oldest' ? new Date(a.createdAt) - new Date(b.createdAt)
          : new Date(b.createdAt) - new Date(a.createdAt));
  }, [rows, q, method, status, who, sort, period, from, to]);

  const filtersActive = q || method !== 'all' || status !== 'all' || who !== 'all';
  const backToFirst = () => { if (SERVER_FILTERS) setPage(1); };
  const onFilter = (setter) => (e) => { setter(e.target.value); backToFirst(); };
  const resetFilters = () => { setQ(''); setMethod('all'); setStatus('all'); setWho('all'); backToFirst(); };

  // Lets the page header's "Export Report" button download the rows on screen
  useEffect(() => {
    if (!exportRef) return undefined;
    exportRef.current = () => {
      const header = ['ID', 'Method', 'Endpoint', 'User ID', 'User Name', 'Status', 'Response time (ms)', 'Date'];
      const body = visible.map((r) => [r.id, r.method, r.endpoint, r.userId ?? '', r.userName ?? '', r.statusCode, r.executionTime, r.createdAt]);
      const csv = [header, ...body].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = `api-logs-page-${page}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    };
    return () => { exportRef.current = null; };
  }, [visible, page, exportRef]);

  // Scroll to the log opened from the notification.
  // If it is not on this page, keep moving to the next page (max 20) until found.
  const foundRef = useRef(false);

  useEffect(() => {
    if (!highlightId || loading || foundRef.current) return;

    const el = document.getElementById(`log-row-${highlightId}`);
    if (el) {
      foundRef.current = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (pagination.hasNextPage && page < 20) setPage((p) => p + 1);
    else foundRef.current = true; // give up, log not found
  }, [highlightId, loading, visible, page, pagination.hasNextPage]);

  const { total, totalPages, hasNextPage, hasPreviousPage } = pagination;
  const firstRow = (page - 1) * PAGE_SIZE + 1;

  return (
    <div className="perf-card">
      <style>{styles}</style>

      <div className="perf-sec-head" style={{ marginBottom: 0 }}>
        <h2 className="perf-h2">
          API Request Logs

          <span className="perf-count">
            {total.toLocaleString()} records
          </span>

          <span style={{
            marginLeft: '12px',
            fontSize: '12px',
            fontWeight: 600,
            color: socketStatus === 'live' ? '#16A34A' : '#DC2626'
          }}>
            {socketStatus === 'live'
              ? '🟢 Live'
              : socketStatus === 'connecting'
                ? '🟡 Connecting...'
                : '🔴 Offline'}
          </span>
        </h2>
        <p className="perf-desc" style={{ margin: 0 }}>Every request handled by the backend, with status and response time.</p>
      </div>

      <div className="perf-toolbar">
        <div className="perf-search">
          <Search size={18} />
          <input value={q} onChange={onFilter(setQ)} placeholder="Search endpoint, user name, ID, or status…" aria-label="Search API logs" />
        </div>
        <select className="perf-select" value={method} onChange={onFilter(setMethod)} aria-label="Method">
          <option value="all">All Methods</option>
          {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="perf-select" value={status} onChange={onFilter(setStatus)} aria-label="Status">
          <option value="all">All Statuses</option>
          {Object.entries(STATUS_GROUPS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <select className="perf-select" value={who} onChange={onFilter(setWho)} aria-label="User type">
          <option value="all">All Requests</option>
          <option value="user">Logged-in users</option>
          <option value="anonymous">Anonymous</option>
        </select>
        <button
          className="perf-sort"
          onClick={() => { setSort((s) => SORT_ORDER[(SORT_ORDER.indexOf(s) + 1) % SORT_ORDER.length]); backToFirst(); }}
          title="Click to change sorting"
        >
          <ArrowUpDown size={16} /> {SORTS[sort]}
        </button>
      </div>

      {!SERVER_FILTERS && (filtersActive || sort !== 'newest') && (
        <div className="alog-note">Filters and sorting apply to the 10 rows on this page only. Use the page numbers to see more logs.</div>
      )}

      <div className="perf-table-wrap">
        <table className="perf-table">
          <thead>
            <tr>
              <th>Method</th><th>Endpoint</th><th>User</th><th>Status</th><th>Response time</th><th>Date &amp; time</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="alog-skeleton">
                  {Array.from({ length: 6 }, (__, j) => <td key={j}><div /></td>)}
                </tr>
              ))
            ) : error ? (
              <tr><td colSpan={6}>
                <div className="alog-error">
                  <b>{error}</b>
                  <div><button className="perf-reset" onClick={() => setReloadKey((k) => k + 1)}>Try again</button></div>
                </div>
              </td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={6}>
                <div className="perf-empty">
                  <b>No requests found</b>
                  Try a different search, filter, or page.
                  {filtersActive && <div><button className="perf-reset" onClick={resetFilters}>Clear filters</button></div>}
                </div>
              </td></tr>
            ) : visible.map((r) => (
              <tr
                key={r.id}
                id={`log-row-${r.id}`}
                style={String(r.id) === String(highlightId)
                  ? { background: 'rgba(239,68,68,0.12)', outline: '1px solid rgba(239,68,68,0.4)' }
                  : undefined}
              >
                <td><span className={`alog-method ${r.method}`}>{r.method}</span></td>
                <td>
                  <div className="alog-endpoint" title={r.endpoint}>{r.endpoint}</div>
                  <div className="alog-id">Log #{r.id}</div>
                </td>
                <td>
                  {r.userId ? (
                    <div className="alog-user">
                      <span className="alog-user-name">{r.userName || `User #${r.userId}`}</span>
                      <span className="alog-user-id">ID: {r.userId}</span>
                    </div>
                  ) : (
                    <span className="alog-anon">Anonymous</span>
                  )}
                </td>
                <td><span className={`perf-pill ${statusGroup(r.statusCode)}`}>{r.statusCode}</span></td>
                <td><span className={`alog-ms ${msClass(r.executionTime)}`}>{r.executionTime} ms</span></td>
                <td className="perf-date">{fmtDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="perf-foot">
        <span>
          {rows.length === 0
            ? 'Showing 0 requests'
            : `Showing ${firstRow.toLocaleString()} to ${(firstRow + rows.length - 1).toLocaleString()} of ${total.toLocaleString()} requests`}
        </span>
        <div className="perf-pager">
          <button disabled={!hasPreviousPage || loading} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /> Previous</button>
          {pageWindow(page, totalPages).map((n, i) =>
            n === '…'
              ? <span key={`gap-${i}`} className="alog-pager-gap">…</span>
              : <button key={n} className={n === page ? 'on' : ''} disabled={loading} onClick={() => setPage(n)}>{n}</button>)}
          <button disabled={!hasNextPage || loading} onClick={() => setPage((p) => p + 1)}>Next <ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}
