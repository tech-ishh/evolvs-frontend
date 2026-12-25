
import AdminLayout from './AdminLayout.jsx';
import AdminProtectedRoute from './AdminProtectedRoute.jsx';
import { adminService } from '../../services/adminService.js';
import { navigate } from '../../utils/navigate.js';
import DashboardCharts from './DashboardCharts.jsx';
import { Heart, Sparkles, CircleCheck, UserCheck, UserPlus } from 'lucide-react';
import { useAdminLive } from '../hooks/useAdminLive.js';
import { useState, useCallback, useEffect, useRef } from 'react';

const styles = `
/* ===== DASHBOARD LIGHT THEME TEXT FIX ===== */

  .adm-dash-grid.adm-dash-grid-two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 640px) {
    .adm-dash-grid.adm-dash-grid-two { grid-template-columns: 1fr; }
  }
.adm-dash-card,
.adm-dash-section {
background: #FFFFFF !important;
border: 1px solid #E8E3EF !important;
}

/* Stat card labels */
.adm-dash-card-label {
color: #71677E !important;
}

/* Stat numbers */
.adm-dash-card-value {
color: #963BE0;
}

/* Stat descriptions */
.adm-dash-card-sub {
color: #81788D !important;
}

/* Section headings */
.adm-dash-section-title {
color: #211B2B !important;
}

/* Table headings */
.adm-dash-table th {
color: #71677E !important;
background: #F8F6FB !important;
border-bottom: 1px solid #E8E3EF !important;
}

/* Table content */
.adm-dash-table td {
color: #51485D !important;
border-bottom: 1px solid #F0ECF4 !important;
}

/* User name inline color override */
.adm-dash-table td[style] {
color: #211B2B !important;
}

/* Empty messages */
.adm-dash-empty {
color: #81788D !important;
background: #FFFFFF;
}

/* Loading message */
.adm-dash-loading {
color: #81788D !important;
}

/* Chart labels and values */
.adm-dash-chart-svg text {
fill: #71677E !important;
}

/* Table empty row */
.adm-dash-table tbody td {
background: #FFFFFF;
}

/* Hover */
.adm-dash-table tr:hover td {
background: #F8F3FC !important;
}

/* Default status tag */
.adm-dash-tag:not(.adm-dash-tag-active):not(.adm-dash-tag-suspended):not(.adm-dash-tag-pending):not(.adm-dash-tag-removed) {
background: #F0ECF4 !important;
color: #62576F !important;
}
    .adm-dash-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
  }
  .adm-dash-card {
    background: #0D0A15;
    border: 1px solid rgba(170,69,245,0.12);
    border-radius: 14px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .adm-dash-card:hover {
    border-color: rgba(170,69,245,0.25);
    box-shadow: 0 4px 20px rgba(170,69,245,0.07);
  }
  .adm-dash-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .adm-dash-card-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: rgba(240,235,248,0.45);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .adm-dash-card-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .adm-dash-card-value {
    font-size: 2rem;
    font-weight: 800;
    color: #F0EBF8;
    line-height: 1;
  }
  .adm-dash-card-sub {
    font-size: 0.75rem;
    color: rgba(240,235,248,0.35);
  }
  .adm-dash-section {
    background: #0D0A15;
    border: 1px solid rgba(170,69,245,0.12);
    border-radius: 14px;
    overflow: hidden;
    margin-bottom: 1.25rem;
  }
  .adm-dash-section-header {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid rgba(170,69,245,0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .adm-dash-section-title {
    font-size: 0.88rem;
    font-weight: 700;
    color: rgba(240,235,248,0.9);
  }
  .adm-dash-section-link {
    font-size: 0.75rem;
    color: #AA45F5;
    cursor: pointer;
    background: none;
    border: none;
    font-family: inherit;
    font-weight: 500;
    padding: 0;
    transition: color 0.15s;
  }
  .adm-dash-section-link:hover { color: #C084FC; }
  .adm-dash-table {
    width: 100%;
    border-collapse: collapse;
  }
  .adm-dash-table th {
    padding: 0.6rem 1.25rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: rgba(240,235,248,0.35);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    text-align: left;
    border-bottom: 1px solid rgba(170,69,245,0.07);
    background: rgba(255,255,255,0.01);
  }
  .adm-dash-table td {
    padding: 0.75rem 1.25rem;
    font-size: 0.82rem;
    color: rgba(240,235,248,0.75);
    border-bottom: 1px solid rgba(170,69,245,0.05);
  }
  .adm-dash-table tr:last-child td { border-bottom: none; }
  .adm-dash-table tr:hover td { background: rgba(170,69,245,0.03); }
  .adm-dash-tag {
    display: inline-flex;
    align-items: center;
    padding: 0.15rem 0.55rem;
    border-radius: 20px;
    font-size: 0.68rem;
    font-weight: 600;
  }
  .adm-dash-tag-active { background: rgba(34,197,94,0.12); color: #4ADE80; }
  .adm-dash-tag-suspended { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-dash-tag-pending { background: rgba(245,158,11,0.12); color: #FCD34D; }
  .adm-dash-tag-removed { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-dash-empty {
    text-align: center;
    padding: 2rem;
    color: rgba(240,235,248,0.3);
    font-size: 0.85rem;
  }
  .adm-dash-loading {
    text-align: center;
    padding: 2rem;
    color: rgba(240,235,248,0.3);
    font-size: 0.82rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
  }
  .adm-dash-spinner {
    width: 16px;
    height: 16px;
    border: 2px solid rgba(170,69,245,0.2);
    border-top-color: #AA45F5;
    border-radius: 50%;
    animation: adm-spin 0.7s linear infinite;
  }
  @keyframes adm-spin { to { transform: rotate(360deg); } }
  .adm-dash-chart-wrap {
    padding: 1.25rem;
    overflow-x: auto;
  }
  .adm-dash-chart-svg {
    width: 100%;
    min-width: 280px;
  }
  .adm-dash-chart-bar:hover { opacity: 0.85; }
    .adm-dash-card-pop { position: relative; cursor: pointer; }
  .adm-dash-pop-box {
    position: absolute; top: calc(100% + 8px); left: 0; right: 0; z-index: 30;
    background: #FFFFFF; border: 1px solid #E8E3EF; border-radius: 12px;
    padding: 0.7rem 0.9rem; box-shadow: 0 12px 32px rgba(33,27,43,0.14);
    display: flex; flex-direction: column; gap: 0.5rem;
  }
  .adm-dash-pop-row {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 0.82rem; color: #51485D;
  }
  .adm-dash-pop-row span { display: inline-flex; align-items: center; gap: 0.45rem; }
  .adm-dash-pop-row b { color: #211B2B; font-weight: 700; }
    .adm-dash-post-cell { display: flex; align-items: center; gap: 0.7rem; max-width: 300px; min-width: 0; }
  .adm-dash-thumb {
    width: 40px; height: 40px; border-radius: 8px; object-fit: cover;
    flex-shrink: 0; background: #F0ECF4; display: block;
  }
  .adm-dash-thumb-fallback {
    display: flex; align-items: center; justify-content: center; font-size: 1.05rem;
  }
      
    .adm-dash-row-click { cursor: pointer; }
  .adm-dash-modal-backdrop {
    position: fixed; inset: 0; z-index: 400; background: rgba(33,27,43,0.55);
    display: flex; align-items: center; justify-content: center; padding: 1rem;
    backdrop-filter: blur(3px);
  }
  .adm-dash-modal {
    background: #FFFFFF; border-radius: 18px; width: 100%; max-width: 480px;
    max-height: 90vh; overflow-y: auto; padding: 0;
    box-shadow: 0 24px 64px rgba(33,27,43,0.3);
  }
  .adm-dash-modal-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 1rem 1.25rem; border-bottom: 1px solid #F0ECF4;
  }
  .adm-dash-modal-title { font-size: 1rem; font-weight: 700; color: #211B2B; }
  .adm-dash-modal-close {
    width: 30px; height: 30px; border-radius: 8px; border: none; background: #F5F2F9;
    color: #62576F; cursor: pointer; font-size: 0.9rem; display: flex; align-items: center; justify-content: center;
  }
  .adm-dash-modal-close:hover { background: #EBE4F3; color: #211B2B; }
  .adm-dash-modal-body { padding: 1.25rem; }
  .adm-dash-modal-media {
    width: 100%; max-height: 300px; object-fit: contain; border-radius: 12px;
    background: #0D0A15; margin-bottom: 1rem; display: block;
  }
  .adm-dash-modal-doc {
    display: block; padding: 0.7rem 0.9rem; border: 1px solid #E8E3EF; border-radius: 10px;
    margin-bottom: 1rem; color: #963BE0; font-size: 0.85rem; text-decoration: none;
  }
  .adm-dash-modal-caption { font-size: 1.05rem; font-weight: 700; color: #211B2B; margin: 0 0 0.9rem; line-height: 1.35; }
  .adm-dash-modal-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem 1rem;
    background: #FAF8FD; border: 1px solid #F0ECF4; border-radius: 12px; padding: 0.9rem 1rem;
  }
  .adm-dash-modal-field { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
  .adm-dash-modal-field.full { grid-column: 1 / -1; }
  .adm-dash-modal-key { font-size: 0.68rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #81788D; }
  .adm-dash-modal-val { font-size: 0.86rem; color: #211B2B; font-weight: 500; word-break: break-word; }
  .adm-dash-modal-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .adm-dash-modal-chip { background: #F3E8FD; color: #963BE0; padding: 0.15rem 0.6rem; border-radius: 20px; font-size: 0.72rem; font-weight: 600; }
  .adm-dash-modal-reacts { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .adm-dash-modal-react {
    display: inline-flex; align-items: center; gap: 0.35rem; background: #FFFFFF;
    border: 1px solid #E8E3EF; border-radius: 20px; padding: 0.2rem 0.65rem;
    font-size: 0.8rem; font-weight: 600; color: #211B2B;
  }
  .adm-dash-modal-actions { display: flex; gap: 0.6rem; padding: 0 1.25rem 1.25rem; }
  .adm-dash-modal-btn {
    flex: 1; padding: 0.65rem 1rem; border-radius: 10px; border: none; cursor: pointer;
    font-size: 0.85rem; font-weight: 600; font-family: inherit;
  }
  .adm-dash-modal-btn-primary { background: linear-gradient(135deg, #AA45F5, #8B2FD8); color: #fff; }
  .adm-dash-modal-btn-primary:hover { opacity: 0.92; }
  .adm-dash-modal-btn-close { background: #F0ECF4; color: #62576F; }
  .adm-dash-modal-btn-close:hover { background: #E8E3EF; }
    .adm-dash-dates { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem; }
  .adm-dash-dates label { display: flex; flex-direction: column; gap: 0.2rem; }
  .adm-dash-dates input {
    padding: 0.35rem 0.5rem; border: 1px solid #E8E3EF; border-radius: 8px;
    background: #FFFFFF; color: #211B2B; font: inherit; color-scheme: light;
  }
    .adm-dash-post-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
`;
function StatCard({ label, value, sub, color, icon, tooltip }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // close when tapping outside (touch devices)
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div
      ref={ref}
      className={`adm-dash-card${tooltip ? ' adm-dash-card-pop' : ''}`}
      onMouseEnter={() => tooltip && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={() => tooltip && setOpen(true)}
    >
      <div className="adm-dash-card-header">
        <span className="adm-dash-card-label">{label}</span>
        <div className="adm-dash-card-icon" style={{ background: `${color}18` }}>
          {icon}
        </div>
      </div>
      <div className="adm-dash-card-value" style={{ color }}>
        {value ?? '—'}
      </div>
      {sub && <div className="adm-dash-card-sub">{sub}</div>}
      {tooltip && open && <div className="adm-dash-pop-box">{tooltip}</div>}
    </div>
  );
}

function ConnectionRequestCard({ refreshKey }) {
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const [startDate, setStartDate] = useState(`${today.slice(0, 8)}01`);
  const [endDate, setEndDate] = useState(today);
  const [result, setResult] = useState(null);

  const rangeKey = `${startDate}_${endDate}`;
  const valid = Boolean(startDate && endDate && startDate <= endDate);

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    adminService.getConnectionRequestCounts(startDate, endDate).then((r) => {
      if (cancelled) return;
      setResult((prev) => ({
        key: rangeKey,
        data: r?.data ?? (prev?.key === rangeKey ? prev.data : null),
      }));
    });
    return () => { cancelled = true; };
  }, [startDate, endDate, rangeKey, valid, refreshKey]);

  const loading = valid && result?.key !== rangeKey;
  const data = valid && !loading ? result?.data : null;

  return (
    <StatCard
      label="Connection Requests"
      value={loading ? '…' : data?.count}
      color="#EC4899"
      icon={<UserPlus size={16} color="#EC4899" />}
      sub={
        <>
          <div className="adm-dash-dates">
            <label>
              Start date
              <input type="date" value={startDate} max={endDate || today}
                onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label>
              End date
              <input type="date" value={endDate} min={startDate} max={today}
                onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
          {valid ? `${data?.totalRequests ?? '—'} total requests` : 'Select a valid date range'}
        </>
      }
    />
  );
}

function SimpleBarChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="adm-dash-empty">No analytics data available</div>;
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  const w = 600;
  const h = 160;
  const barW = Math.floor((w / data.length) * 0.55);
  const gap = Math.floor(w / data.length);
  const padBottom = 30;
  const padTop = 10;
  const chartH = h - padBottom - padTop;

  return (
    <div className="adm-dash-chart-wrap">
      <svg className="adm-dash-chart-svg" viewBox={`0 0 ${w} ${h}`} xmlns="http://www.w3.org/2000/svg">
        {data.map((d, i) => {
          const barH = Math.max(4, (d.value / max) * chartH);
          const x = i * gap + (gap - barW) / 2;
          const y = padTop + chartH - barH;
          return (
            <g key={i}>
              <rect
                className="adm-dash-chart-bar"
                x={x} y={y} width={barW} height={barH}
                rx="4"
                fill="url(#admBarGrad)"
              />
              <text
                x={x + barW / 2} y={h - 8}
                textAnchor="middle"
                fill="#71677E"
                fontSize="10"
              >
                {d.label}
              </text>
              <text
                x={x + barW / 2} y={y - 4}
                textAnchor="middle"
                fill="#71677E"
                fontSize="9"
              >
                {d.value}
              </text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="admBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#AA45F5" />
            <stop offset="100%" stopColor="#8B2FD8" stopOpacity="0.7" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function LoadingRow({ cols }) {
  return (
    <tr>
      <td colSpan={cols}>
        <div className="adm-dash-loading">
          <div className="adm-dash-spinner" />
          Loading…
        </div>
      </td>
    </tr>
  );
}

function EmptyRow({ cols, msg = 'No data available' }) {
  return (
    <tr>
      <td colSpan={cols}>
        <div className="adm-dash-empty">{msg}</div>
      </td>
    </tr>
  );
}

function formatDate(val) {
  if (!val) return '—';
  try {
    return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return val;
  }
}

function StatusTag({ status }) {
  const s = (status ?? '').toLowerCase();
  if (s === 'active') return <span className="adm-dash-tag adm-dash-tag-active">Active</span>;
  if (s === 'suspended' || s === 'banned') return <span className="adm-dash-tag adm-dash-tag-suspended">{status}</span>;
  if (s === 'pending') return <span className="adm-dash-tag adm-dash-tag-pending">Pending</span>;
  if (s === 'removed' || s === 'deleted') return <span className="adm-dash-tag adm-dash-tag-removed">{status}</span>;
  return (
    <span
      className="adm-dash-tag"
      style={{ background: '#F0ECF4', color: '#62576F' }}
    >
      {status || '—'}
    </span>
  );
}

function PostStatusTag({ status }) {
  const s = (status ?? '').toUpperCase();
  if (s === 'APPROVED') return <span className="adm-dash-tag adm-dash-tag-active">Approved</span>;
  if (s === 'REVIEW') return <span className="adm-dash-tag adm-dash-tag-pending">In Review</span>;
  if (s === 'REJECTED') return <span className="adm-dash-tag adm-dash-tag-removed">Rejected</span>;
  return <span className="adm-dash-tag" style={{ background: '#F0ECF4', color: '#62576F' }}>{status || '—'}</span>;
}

function PostThumb({ post }) {
  const media = post?.media?.[0];
  const url = media?.mediaUrl;
  const type = media?.mediaType ?? post?.postType;

  if (type === 'IMAGE' && url) {
    return <img className="adm-dash-thumb" src={url} alt="" loading="lazy" />;
  }
  if (type === 'VIDEO' && url) {
    return <video className="adm-dash-thumb" src={`${url}#t=0.1`} muted preload="metadata" playsInline />;
  }
  const icon = type === 'VIDEO' ? '🎬' : type === 'DOCUMENT' || type === 'TEXT' ? '📄' : '🖼️';
  return <div className="adm-dash-thumb adm-dash-thumb-fallback">{icon}</div>;
}


function PostPreviewModal({ post, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminService.deletePost(post.id ?? post.postId ?? post._id);
      onDeleted();
    } catch (ex) {
      setDeleteError(ex.message || 'Failed to delete post.');
      setDeleting(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const mediaList = Array.isArray(post?.media) ? post.media : [];
  const author = post?.user?.name ?? post?.userName ?? post?.author?.name ?? '—';
  const reactions = post?.reactionCounts ?? {};

  return (
    <div className="adm-dash-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-dash-modal">

        <div className="adm-dash-modal-head">
          <span className="adm-dash-modal-title">Post Details</span>
          <button className="adm-dash-modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="adm-dash-modal-body">
          {mediaList.map((m, i) => {
            if (m.mediaType === 'IMAGE') return <img key={m.id ?? i} className="adm-dash-modal-media" src={m.mediaUrl} alt="" />;
            if (m.mediaType === 'VIDEO') return <video key={m.id ?? i} className="adm-dash-modal-media" src={m.mediaUrl} controls />;
            return (
              <a key={m.id ?? i} className="adm-dash-modal-doc" href={m.mediaUrl} target="_blank" rel="noreferrer">
                📄 {m.altText ?? 'Open file'}
              </a>
            );
          })}

          <h3 className="adm-dash-modal-caption">{post?.caption ?? post?.content ?? '(no caption)'}</h3>

          <div className="adm-dash-modal-grid">
            <div className="adm-dash-modal-field">
              <span className="adm-dash-modal-key">Author</span>
              <span className="adm-dash-modal-val">{author}</span>
            </div>
            <div className="adm-dash-modal-field">
              <span className="adm-dash-modal-key">Type</span>
              <span className="adm-dash-modal-val">{post?.postType ?? '—'}</span>
            </div>
            <div className="adm-dash-modal-field">
              <span className="adm-dash-modal-key">Status</span>
              <span className="adm-dash-modal-val"><PostStatusTag status={post?.moderation_status ?? post?.moderationStatus} /></span>
            </div>
            <div className="adm-dash-modal-field">
              <span className="adm-dash-modal-key">Created</span>
              <span className="adm-dash-modal-val">{formatDate(post?.createdAt)}</span>
            </div>
            <div className="adm-dash-modal-field full">
              <span className="adm-dash-modal-key">Skills</span>
              <span className="adm-dash-modal-val">
                {Array.isArray(post?.skills) && post.skills.length > 0 ? (
                  <span className="adm-dash-modal-chips">
                    {post.skills.map((s) => <span key={s.skillId} className="adm-dash-modal-chip">{s.skillName}</span>)}
                  </span>
                ) : '—'}
              </span>
            </div>

            <div className="adm-dash-modal-field full">
              <span className="adm-dash-modal-key">Reactions</span>
              <span className="adm-dash-modal-reacts">
                <span className="adm-dash-modal-react" title="Appreciate"><Heart size={14} color="#EF4444" /> {reactions.APPRECIATE ?? 0}</span>
                <span className="adm-dash-modal-react" title="Helpful"><Sparkles size={14} color="#F59E0B" /> {reactions.HELPFUL ?? 0}</span>
                <span className="adm-dash-modal-react" title="Learned"><CircleCheck size={14} color="#22C55E" /> {post?.learningCount ?? 0}</span>
              </span>
            </div>
          </div>
        </div>
        {deleteError && <p style={{ color: '#D1304A', padding: '0 1.25rem' }}>{deleteError}</p>}
        <div className="adm-dash-modal-actions">
          <button className="adm-dash-modal-btn adm-dash-modal-btn-primary" onClick={() => navigate('/admin/posts')}>Manage in Posts</button>
          <button className="adm-dash-modal-btn adm-dash-modal-btn-close" onClick={onClose}>Close</button>
          <button className="adm-dash-modal-btn" style={{ background: '#FDEBEE', color: '#D1304A' }}
            disabled={deleting} onClick={handleDelete}>
            {deleting ? 'Deleting…' : 'Delete Post'}
          </button>
        </div>

      </div>
    </div>
  );
}

function extractArray(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.users)) return payload.users;
  if (Array.isArray(payload.posts)) return payload.posts;
  if (Array.isArray(payload.reports)) return payload.reports;
  if (Array.isArray(payload.items)) return payload.items;
  return [];
}

function extractStats(payload) {
  if (!payload) return {};
  return payload.data ?? payload;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState(null);
  const [posts, setPosts] = useState(null);
  const [reports, setReports] = useState(null);
  const [skillPosts, setSkillPosts] = useState(null);
  const [identityUsers, setIdentityUsers] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);
  const [reactionSummary, setReactionSummary] = useState(null);
  const [activeUsers, setActiveUsers] = useState(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboard = useCallback(() => {
    const apply = (setter, done) => (r) => { if (r) setter(r); done?.(false); };

    adminService.getDashboardStats().then(apply(setStats, setLoadingStats));
    adminService.getAnalytics('weekly').then(apply(setAnalytics));
    adminService.getReports({ limit: 5 }).then(apply(setReports, setLoadingReports))
      .catch(() => setLoadingReports(false));
    adminService.getPostsBySkill().then(apply(setSkillPosts));
    adminService.getReactionSummary().then(apply(setReactionSummary));
    adminService.getUsersByIdentity().then(apply(setIdentityUsers));
    adminService.getLatestUsers().then(apply(setUsers, setLoadingUsers));
    adminService.getLatestPosts().then(apply(setPosts, setLoadingPosts));
    adminService.getActiveUsersCount()
      .then((r) => setActiveUsers((prev) => r ?? prev ?? null));
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useAdminLive(loadDashboard);

  const s = extractStats(stats);
  const rs = reactionSummary?.data ?? reactionSummary ?? {};
  const au = activeUsers?.data ?? {};
  const recentUsers = extractArray(users).slice(0, 5);
  const recentPosts = extractArray(posts).slice(0, 5);
  const recentReports = extractArray(reports).slice(0, 5);

  // Build chart data from analytics
  let chartData = null;
  if (analytics) {
    const raw = analytics?.data ?? analytics;
    if (Array.isArray(raw?.daily)) {
      chartData = raw.daily.slice(-7).map((d) => ({ label: d.date?.slice(5) ?? d.day ?? '?', value: d.count ?? d.users ?? d.value ?? 0 }));
    } else if (Array.isArray(raw?.weekly)) {
      chartData = raw.weekly.slice(-7).map((d) => ({ label: d.week ?? d.label ?? '?', value: d.count ?? d.value ?? 0 }));
    } else if (typeof raw === 'object') {
      // Try generic key-value
      const entries = Object.entries(raw).filter(([, v]) => typeof v === 'number');
      if (entries.length > 0) {
        chartData = entries.slice(0, 7).map(([k, v]) => ({ label: k, value: v }));
      }
    }
  }

  return (
    <AdminProtectedRoute>
      <style>{styles}</style>
      <AdminLayout pageTitle="Dashboard">
        {/* Stat Cards */}
        <div className="adm-dash-grid">
          <StatCard
            label="Total Users"
            value={loadingStats ? '…' : (s.totalUsers ?? '—')}
            sub="Registered accounts"
            color="#AA45F5"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#AA45F5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>}
          />
          <StatCard
            label="Total Posts"
            value={loadingStats ? '…' : (s.totalPosts ?? '—')}
            sub="Published content"
            color="#22C55E"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></svg>}
          />
          <StatCard
            label="Total Reactions"
            value={loadingStats ? '…' : (s.totalReactions ?? '—')}
            sub="Hover or tap for breakdown"
            color="#F59E0B"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>}
            tooltip={
              <>
                <div className="adm-dash-pop-row">
                  <span><Heart size={14} color="#EF4444" /> Appreciate</span>
                  <b>{rs.totalAppreciate ?? 0}</b>
                </div>
                <div className="adm-dash-pop-row">
                  <span><Sparkles size={14} color="#F59E0B" /> Helpful</span>
                  <b>{rs.totalHelpful ?? 0}</b>
                </div>
                <div className="adm-dash-pop-row">
                  <span><CircleCheck size={14} color="#22C55E" /> Learned</span>
                  <b>{rs.totalLearned ?? 0}</b>
                </div>
              </>
            }
          />
        </div>
        <div className="adm-dash-grid adm-dash-grid-two">
          <StatCard
            label="Active Users"
            value={activeUsers === undefined ? '…' : au.activeUsers}
            sub={au.totalUsers != null ? `Out of ${au.totalUsers} users` : 'Currently active'}
            color="#0EA5E9"
            icon={<UserCheck size={16} color="#0EA5E9" />}
          />
          <ConnectionRequestCard refreshKey={refreshKey} />
        </div>
        <DashboardCharts skillPosts={skillPosts} identityUsers={identityUsers} />

        {/* Recent Users */}
        <div className="adm-dash-section">
          <div className="adm-dash-section-header">
            <span className="adm-dash-section-title">Recent Users</span>
            <button className="adm-dash-section-link" onClick={() => navigate('/admin/users')}>View All →</button>
          </div>
          <table className="adm-dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers ? <LoadingRow cols={4} /> : recentUsers.length === 0 ? <EmptyRow cols={4} /> :
                recentUsers.map((u, i) => (
                  <tr key={u.userId ?? u._id ?? u.id ?? i}>
                    <td style={{ fontWeight: 500 }}>{u.name ?? u.username ?? '—'}</td>
                    <td>{u.email ?? '—'}</td>
                    <td>{formatDate(u.createdAt ?? u.joinedAt)}</td>
                    <td><StatusTag status={u.status ?? u.accountStatus ?? 'active'} /></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Recent Posts */}
        <div className="adm-dash-section" style={{ marginTop: '1.25rem' }}>
          <div className="adm-dash-section-header">
            <span className="adm-dash-section-title">Recent Posts</span>
            <button className="adm-dash-section-link" onClick={() => navigate('/admin/posts')}>View All →</button>
          </div>
          <table className="adm-dash-table">
            <thead>
              <tr>
                <th>Content</th>
                <th>Author</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loadingPosts ? <LoadingRow cols={4} /> : recentPosts.length === 0 ? <EmptyRow cols={4} /> :
                recentPosts.map((p, i) => (
                  <tr key={p.id ?? p._id ?? i} className="adm-dash-row-click" onClick={() => setSelectedPost(p)}>
                    <td>
                      <div className="adm-dash-post-cell">
                        <PostThumb post={p} />
                        <span className="adm-dash-post-text" title={p.caption ?? p.content ?? ''}>
                          {p.caption ?? p.content ?? p.text ?? '(no caption)'}
                        </span>
                      </div>
                    </td>
                    <td>{p.user?.name ?? p.userName ?? p.author?.name ?? '—'}</td>
                    <td>{formatDate(p.createdAt)}</td>
                    <td><PostStatusTag status={p.moderation_status ?? p.moderationStatus} /></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {/* Recent Reports */}
        <div className="adm-dash-section" style={{ marginTop: '1.25rem' }}>
          <div className="adm-dash-section-header">
            <span className="adm-dash-section-title">Recent Reports</span>
            <button className="adm-dash-section-link" onClick={() => navigate('/admin/reports')}>View All →</button>
          </div>
          <table className="adm-dash-table">
            <thead>
              <tr>
                <th>Reason</th>
                <th>Reported By</th>
                <th>Target</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loadingReports ? <LoadingRow cols={5} /> : recentReports.length === 0 ? <EmptyRow cols={5} /> :
                recentReports.map((r, i) => (
                  <tr key={r._id ?? r.id ?? i}>
                    <td>{r.reason ?? r.type ?? '—'}</td>
                    <td>{r.reporter?.name ?? r.reportedBy ?? '—'}</td>
                    <td>{r.targetType ?? r.contentType ?? '—'}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td><StatusTag status={r.status ?? 'pending'} /></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
        {selectedPost && (
          <PostPreviewModal
            post={selectedPost}
            onClose={() => setSelectedPost(null)}
            onDeleted={() => { setSelectedPost(null); loadDashboard(); }}
          />
        )}
      </AdminLayout>

    </AdminProtectedRoute>
  );
}

