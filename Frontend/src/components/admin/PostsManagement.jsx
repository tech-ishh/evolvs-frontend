import { useState, useEffect, useCallback } from 'react';
import AdminLayout from './AdminLayout.jsx';
import AdminProtectedRoute from './AdminProtectedRoute.jsx';
import { adminService } from '../../services/adminService.js';
import { Heart, Sparkles, CircleCheck } from 'lucide-react';
import { useAdminLive } from '../hooks/useAdminLive.js';

const baseStyles = `
  .adm-pm-root { color: #F0EBF8; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .adm-pm-toolbar { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; flex-wrap: wrap; }
  .adm-pm-search {
    display: flex; align-items: center; gap: 0.5rem;
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.15); border-radius: 10px;
    padding: 0.55rem 0.9rem; flex: 1; min-width: 180px; max-width: 320px;
  }
  .adm-pm-search:focus-within { border-color: rgba(170,69,245,0.4); }
  .adm-pm-search input { background: none; border: none; outline: none; color: #F0EBF8; font-size: 0.85rem; width: 100%; font-family: inherit; }
  .adm-pm-search input::placeholder { color: rgba(240,235,248,0.25); }
  .adm-pm-search svg { color: rgba(240,235,248,0.3); flex-shrink: 0; }
  .adm-pm-select {
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.15); border-radius: 10px;
    padding: 0.55rem 0.9rem; color: rgba(240,235,248,0.7); font-size: 0.83rem;
    font-family: inherit; outline: none; cursor: pointer;
  }
  .adm-pm-table-wrap { background: #0D0A15; border: 1px solid rgba(170,69,245,0.12); border-radius: 14px; overflow: hidden; }
  .adm-pm-table { width: 100%; border-collapse: collapse; }
  .adm-pm-table th {
    padding: 0.7rem 1rem; font-size: 0.7rem; font-weight: 600; color: rgba(240,235,248,0.35);
    text-transform: uppercase; letter-spacing: 0.08em; text-align: left;
    border-bottom: 1px solid rgba(170,69,245,0.07); background: rgba(255,255,255,0.01); white-space: nowrap;
  }
  .adm-pm-table td {
    padding: 0.8rem 1rem; font-size: 0.82rem; color: rgba(240,235,248,0.75);
    border-bottom: 1px solid rgba(170,69,245,0.05); vertical-align: middle;
  }
  .adm-pm-table tr:last-child td { border-bottom: none; }
  .adm-pm-table tr:hover td { background: rgba(170,69,245,0.025); }
  .adm-pm-content-cell { max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .adm-pm-tag { display: inline-flex; align-items: center; padding: 0.15rem 0.55rem; border-radius: 20px; font-size: 0.68rem; font-weight: 600; }
  .adm-pm-tag-active { background: rgba(34,197,94,0.12); color: #4ADE80; }
  .adm-pm-tag-removed { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-pm-tag-pending { background: rgba(245,158,11,0.12); color: #FCD34D; }
  .adm-pm-actions { display: flex; align-items: center; gap: 0.4rem; }
  .adm-pm-btn { padding: 0.3rem 0.65rem; border-radius: 7px; border: none; cursor: pointer; font-size: 0.72rem; font-weight: 600; font-family: inherit; transition: opacity 0.15s; }
  .adm-pm-btn:hover { opacity: 0.85; }
  .adm-pm-btn-view { background: rgba(170,69,245,0.15); color: #C084FC; }
  .adm-pm-btn-remove { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-pm-btn-restore { background: rgba(34,197,94,0.12); color: #4ADE80; }
  .adm-pm-empty { text-align: center; padding: 3rem; color: rgba(240,235,248,0.3); font-size: 0.85rem; }
  .adm-pm-loading { text-align: center; padding: 3rem; display: flex; align-items: center; justify-content: center; gap: 0.6rem; color: rgba(240,235,248,0.3); font-size: 0.82rem; }
  .adm-pm-spinner { width: 18px; height: 18px; border: 2px solid rgba(170,69,245,0.2); border-top-color: #AA45F5; border-radius: 50%; animation: adm-spin2 0.7s linear infinite; }
  @keyframes adm-spin2 { to { transform: rotate(360deg); } }
  .adm-pm-pagination { display: flex; align-items: center; justify-content: space-between; padding: 0.8rem 1rem; border-top: 1px solid rgba(170,69,245,0.08); font-size: 0.78rem; color: rgba(240,235,248,0.4); }
  .adm-pm-page-btns { display: flex; gap: 0.35rem; }
  .adm-pm-page-btn { padding: 0.3rem 0.7rem; border-radius: 7px; border: 1px solid rgba(170,69,245,0.15); background: rgba(255,255,255,0.03); color: rgba(240,235,248,0.6); cursor: pointer; font-size: 0.78rem; font-family: inherit; transition: all 0.15s; }
  .adm-pm-page-btn:hover:not(:disabled) { border-color: rgba(170,69,245,0.35); color: #C084FC; }
  .adm-pm-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .adm-pm-page-btn-active { background: rgba(170,69,245,0.15); border-color: rgba(170,69,245,0.35); color: #C084FC; }
  .adm-pm-modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 400; display: flex; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px); }
  .adm-pm-modal { background: #0D0A15; border: 1px solid rgba(170,69,245,0.2); border-radius: 16px; padding: 1.5rem; max-width: 480px; width: 100%; max-height: 85vh; overflow-y: auto; box-shadow: 0 24px 64px rgba(0,0,0,0.6); }
  .adm-pm-modal-title { font-size: 1rem; font-weight: 700; color: #F0EBF8; margin: 0 0 1rem; display: flex; align-items: center; justify-content: space-between; }
  .adm-pm-modal-close { background: none; border: none; cursor: pointer; color: rgba(240,235,248,0.4); font-size: 1.2rem; padding: 0; transition: color 0.15s; }
  .adm-pm-modal-close:hover { color: #F0EBF8; }
  .adm-pm-modal-row { display: flex; justify-content: space-between; align-items: flex-start; padding: 0.5rem 0; border-bottom: 1px solid rgba(170,69,245,0.06); font-size: 0.83rem; }
  .adm-pm-modal-key { color: rgba(240,235,248,0.4); font-weight: 500; }
  .adm-pm-modal-val { color: rgba(240,235,248,0.85); text-align: right; max-width: 60%; word-break: break-word; }
  .adm-pm-modal-actions { display: flex; gap: 0.5rem; margin-top: 1.2rem; flex-wrap: wrap; }
  .adm-pm-modal-btn { flex: 1; min-width: 100px; padding: 0.55rem 1rem; border-radius: 9px; border: none; cursor: pointer; font-size: 0.82rem; font-weight: 600; font-family: inherit; transition: opacity 0.15s; }
  .adm-pm-modal-btn:hover { opacity: 0.85; }
  .adm-pm-error { background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.25); border-radius: 9px; padding: 0.6rem 0.9rem; font-size: 0.8rem; color: #FCA5A5; margin-bottom: 0.75rem; }
    .adm-pm-author { display: flex; align-items: center; gap: 0.5rem; white-space: nowrap; }
  .adm-pm-avatar { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
  .adm-pm-avatar-fallback { background: linear-gradient(135deg, #AA45F5, #8B2FD8); color: #fff; font-size: 0.7rem; font-weight: 700; display: flex; align-items: center; justify-content: center; }
  .adm-pm-chip { background: rgba(170,69,245,0.12); color: #C084FC; padding: 0.12rem 0.5rem; border-radius: 20px; font-size: 0.68rem; font-weight: 600; white-space: nowrap; }
  .adm-pm-type { background: rgba(255,255,255,0.06); padding: 0.15rem 0.55rem; border-radius: 6px; font-size: 0.7rem; font-weight: 600; }
  .adm-pm-thumb { width: 38px; height: 38px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
  .adm-pm-thumb-fallback { background: rgba(170,69,245,0.1); display: flex; align-items: center; justify-content: center; font-size: 1rem; }
  .adm-pm-content-flex { display: flex; align-items: center; gap: 0.65rem; max-width: 280px; }
  .adm-pm-content-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .adm-pm-media { width: 100%; max-height: 220px; object-fit: contain; border-radius: 10px; margin-bottom: 0.75rem; background: #000; }
    .adm-pm-table-wrap { overflow-x: auto; }
  .adm-pm-table { min-width: 1200px; }
  .adm-pm-nowrap { white-space: nowrap; }
  .adm-pm-content-flex { max-width: 260px; min-width: 0; }
  .adm-pm-content-text { min-width: 0; }
  .adm-pm-skills { display: flex; gap: 0.3rem; flex-wrap: nowrap; align-items: center; }
  .adm-pm-chip-more { background: rgba(255,255,255,0.08); color: rgba(240,235,248,0.6); }
  .adm-pm-table-wrap::-webkit-scrollbar { height: 6px; }
  .adm-pm-table-wrap::-webkit-scrollbar-thumb { background: rgba(170,69,245,0.25); border-radius: 4px; }
    .adm-pm-search input { color: #211B2B !important; }
  .adm-pm-search input::placeholder { color: #9A92A6 !important; }
  .adm-pm-select { background: #fff !important; color: #211B2B !important; border-color: #E8E3EF !important; }
  .adm-pm-reactions { display: flex; align-items: center; gap: 0.35rem; white-space: nowrap; }
  .adm-pm-react {
    display: inline-flex; align-items: center; gap: 0.3rem;
    padding: 0.2rem 0.55rem; border-radius: 20px; font-size: 0.72rem; font-weight: 600;
    color: #211B2B;
  }
  .adm-pm-react svg { flex-shrink: 0; }
  .adm-pm-react-appreciate { background: rgba(239,68,68,0.10); }
  .adm-pm-react-appreciate svg { color: #EF4444; }
  .adm-pm-react-helpful { background: rgba(245,158,11,0.12); }
  .adm-pm-react-helpful svg { color: #F59E0B; }
  .adm-pm-react-learned { background: rgba(34,197,94,0.12); }
  .adm-pm-react-learned svg { color: #22C55E; }
`;

function formatDate(v) {
  if (!v) return '—';
  try { return new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch { return v; }
}

function extractPosts(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}


const getPostId = (p) => p?.id ?? p?._id;
const isRemoved = (p) => !!p?.deletedAt;
const getAuthorName = (p) => p?.user?.name || `User #${p?.userId ?? '?'}`;
const getReactionStats = (p) => ({
  appreciate: p?.reactionCounts?.APPRECIATE ?? 0,
  helpful: p?.reactionCounts?.HELPFUL ?? 0,
  learned: p?.learningCount ?? 0,
});
// removed (soft-deleted) wins over moderation status
const getStatusKey = (p) =>
  isRemoved(p) ? 'removed' : (p?.moderation_status ?? p?.status ?? 'unknown').toLowerCase();

function StatusTag({ post }) {
  const key = getStatusKey(post);
  if (key === 'removed') return <span className="adm-pm-tag adm-pm-tag-removed">Removed</span>;
  if (key === 'approved') return <span className="adm-pm-tag adm-pm-tag-active">Approved</span>;
  if (key === 'review') return <span className="adm-pm-tag adm-pm-tag-pending">In Review</span>;
  if (key === 'rejected') return <span className="adm-pm-tag adm-pm-tag-removed">Rejected</span>;
  return <span className="adm-pm-tag adm-pm-tag-pending">{key}</span>;
}

function AuthorCell({ post }) {
  const name = getAuthorName(post);
  const avatar = post?.user?.avatarUrl;
  return (
    <div className="adm-pm-author">
      {avatar ? (
        <img className="adm-pm-avatar" src={avatar} alt={name} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      ) : (
        <div className="adm-pm-avatar adm-pm-avatar-fallback">{name.slice(0, 1).toUpperCase()}</div>
      )}
      <span>{name}</span>
    </div>
  );
}

function SkillChips({ skills, max = 2 }) {
  if (!Array.isArray(skills) || skills.length === 0) return <span style={{ opacity: 0.4 }}>—</span>;
  const shown = skills.slice(0, max);
  const extra = skills.length - shown.length;
  return (
    <div className="adm-pm-skills" style={max > 2 ? { flexWrap: 'wrap' } : undefined}>
      {shown.map((s) => (
        <span key={s.skillId} className="adm-pm-chip">{s.skillName}</span>
      ))}
      {extra > 0 && (
        <span className="adm-pm-chip adm-pm-chip-more" title={skills.slice(max).map((s) => s.skillName).join(', ')}>
          +{extra}
        </span>
      )}
    </div>
  );
}

function ReactionCell({ post }) {
  const { appreciate, helpful, learned } = getReactionStats(post);
  return (
    <div className="adm-pm-reactions">
      <span className="adm-pm-react adm-pm-react-appreciate" title="Appreciate">
        <Heart size={13} /> {appreciate}
      </span>
      <span className="adm-pm-react adm-pm-react-helpful" title="Helpful">
        <Sparkles size={13} /> {helpful}
      </span>
      <span className="adm-pm-react adm-pm-react-learned" title="Learned">
        <CircleCheck size={13} /> {learned}
      </span>
    </div>
  );
}

function PostThumb({ post }) {
  const img = post?.media?.find((m) => m.mediaType === 'IMAGE');
  if (img) return <img className="adm-pm-thumb" src={img.mediaUrl} alt="" />;
  const icon = post?.postType === 'VIDEO' ? '🎬' : post?.postType === 'TEXT' ? '📄' : '🖼️';
  return <div className="adm-pm-thumb adm-pm-thumb-fallback">{icon}</div>;
}

function PostDetailModal({ post, onClose, onRemove, onRestore }) {
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const removed = isRemoved(post);
  const firstMedia = post?.media?.[0];

  const doAction = async (fn) => {
    setError('');
    setActionLoading(true);
    try { await fn(); onClose(); }
    catch (ex) { setError(ex.message || 'Action failed.'); setActionLoading(false); }
  };

  return (
    <div className="adm-pm-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-pm-modal">
        <div className="adm-pm-modal-title">
          Post Details
          <button className="adm-pm-modal-close" onClick={onClose}>✕</button>
        </div>

        {firstMedia?.mediaType === 'IMAGE' && <img className="adm-pm-media" src={firstMedia.mediaUrl} alt="" />}
        {firstMedia?.mediaType === 'VIDEO' && <video className="adm-pm-media" src={firstMedia.mediaUrl} controls />}

        {[
          ['Post ID', getPostId(post)],
          ['Author', getAuthorName(post)],
          ['Caption', post?.caption || '—'],
          ['Type', post?.postType ?? '—'],
          ['Visibility', post?.visibility ?? '—'],
          ['Skills', <SkillChips key="sk" skills={post?.skills} max={99} />],
          ['Reactions', <ReactionCell key="rc" post={post} />],
          ['Status', <StatusTag key="s" post={post} />],
          ['Created', formatDate(post?.createdAt)],
          ...(removed ? [['Removed on', formatDate(post?.deletedAt)]] : []),
          ...(firstMedia?.mediaType === 'DOCUMENT'
            ? [['Document', <a key="d" href={firstMedia.mediaUrl} target="_blank" rel="noreferrer" style={{ color: '#C084FC' }}>Open file</a>]]
            : []),
        ].map(([k, v]) => (
          <div className="adm-pm-modal-row" key={k}>
            <span className="adm-pm-modal-key">{k}</span>
            <span className="adm-pm-modal-val">{v}</span>
          </div>
        ))}

        {error && <div className="adm-pm-error" style={{ marginTop: '0.75rem' }}>{error}</div>}
        <div className="adm-pm-modal-actions">
          {removed ? (
            <button
              className="adm-pm-modal-btn"
              style={{ background: 'rgba(34,197,94,0.15)', color: '#4ADE80' }}
              disabled={actionLoading}
              onClick={() => doAction(() => onRestore(getPostId(post)))}
            >
              {actionLoading ? '…' : 'Restore Post'}
            </button>
          ) : (
            <button
              className="adm-pm-modal-btn"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#F87171' }}
              disabled={actionLoading}
              onClick={() => doAction(() => onRemove(getPostId(post)))}
            >
              {actionLoading ? '…' : 'Remove Post'}
            </button>
          )}
          <button
            className="adm-pm-modal-btn"
            style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(240,235,248,0.6)' }}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 15;

export default function PostsManagement() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedPost, setSelectedPost] = useState(null);
  const [allPosts, setAllPosts] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');

const fetchPosts = useCallback(async (silent) => {  
    if (silent !== true) setLoading(true);          
    setError('');
    try {
      // the API pages at 100, so loop until there are no more pages
      const all = [];
      let pg = 1;
      let more = true;
      while (more && pg <= 20) {
        const res = await adminService.getPosts({ page: pg, limit: 100 });
        all.push(...extractPosts(res));
        more = !!res?.pagination?.hasNextPage;
        pg += 1;
      }
      setAllPosts(all);
    } catch (ex) {
      setError(ex.message || 'Failed to load posts.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { fetchPosts(); }, [fetchPosts]);
  useAdminLive(() => fetchPosts(true));

  const handleRemove = async (id) => {
    await adminService.deletePost(id);
    fetchPosts();
  };

  const handleRestore = async (id) => {
    await adminService.restorePost(id);
    fetchPosts();
  };

  // ---- client-side filter + pagination ----
  const q = search.trim().toLowerCase();

  const filteredPosts = allPosts.filter((p) => {
    if (statusFilter && getStatusKey(p) !== statusFilter) return false;
    if (typeFilter && p.postType !== typeFilter) return false;
    if (!q) return true;
    return [
      p.caption,
      p.user?.name,
      p.postType,
      String(getPostId(p)),
      ...(p.skills ?? []).map((s) => s.skillName),
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const total = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visiblePosts = filteredPosts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <AdminProtectedRoute>
      <style>{baseStyles}</style>
      <AdminLayout pageTitle="Posts Management">
        <div className="adm-pm-root">
          <div className="adm-pm-toolbar">
            <div className="adm-pm-search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search caption, author, skill…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select
              className="adm-pm-select"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Status</option>
              <option value="approved">Approved</option>
              <option value="review">In Review</option>
              <option value="rejected">Rejected</option>
              <option value="removed">Removed</option>
            </select>
            <select
              className="adm-pm-select"
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Types</option>
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video</option>
              <option value="TEXT">Text / Document</option>
            </select>
          </div>

          {error && <div className="adm-pm-error" style={{ marginBottom: '1rem' }}>{error}</div>}

          <div className="adm-pm-table-wrap">
            <table className="adm-pm-table">
              <thead>
                <tr>
                  <th>Content</th>
                  <th>Author</th>
                  <th>Type</th>
                  <th>Skills</th>
                  <th>Reactions</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8}><div className="adm-pm-loading"><div className="adm-pm-spinner" /> Loading posts…</div></td></tr>
                ) : visiblePosts.length === 0 ? (
                  <tr><td colSpan={8}><div className="adm-pm-empty">No posts found.</div></td></tr>
                ) : visiblePosts.map((p) => {
                  const removed = isRemoved(p);
                  return (
                    <tr key={getPostId(p)}>
                      <td>
                        <div className="adm-pm-content-flex">
                          <PostThumb post={p} />
                          <span className="adm-pm-content-text" title={p.caption || ''}>{p.caption || '(no caption)'}</span>
                        </div>
                      </td>
                      <td className="adm-pm-nowrap"><AuthorCell post={p} /></td>
                      <td className="adm-pm-nowrap"><span className="adm-pm-type">{p.postType ?? '—'}</span></td>
                      <td><SkillChips skills={p.skills} /></td>
                      <td className="adm-pm-nowrap"><ReactionCell post={p} /></td>
                      <td className="adm-pm-nowrap">{formatDate(p.createdAt)}</td>
                      <td className="adm-pm-nowrap"><StatusTag post={p} /></td>
                      <td className="adm-pm-nowrap">
                        <div className="adm-pm-actions">
                          <button className="adm-pm-btn adm-pm-btn-view" onClick={() => setSelectedPost(p)}>View</button>
                          {removed ? (
                            <button className="adm-pm-btn adm-pm-btn-restore" onClick={() => handleRestore(getPostId(p))}>Restore</button>
                          ) : (
                            <button
                              className="adm-pm-btn adm-pm-btn-remove"
                              onClick={() => { if (window.confirm('Remove this post?')) handleRemove(getPostId(p)); }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="adm-pm-pagination">
              <span>Showing {visiblePosts.length} of {total} posts</span>
              <div className="adm-pm-page-btns">
                <button className="adm-pm-page-btn" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>← Prev</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg = Math.max(1, Math.min(safePage - 2, totalPages - 4)) + i;
                  if (pg > totalPages) return null;
                  return (
                    <button key={pg} className={`adm-pm-page-btn${pg === safePage ? ' adm-pm-page-btn-active' : ''}`} onClick={() => setPage(pg)}>{pg}</button>
                  );
                })}
                <button className="adm-pm-page-btn" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>Next →</button>
              </div>
            </div>
          </div>
        </div>

        {selectedPost && (
          <PostDetailModal
            post={selectedPost}
            onClose={() => { setSelectedPost(null); fetchPosts(); }}
            onRemove={handleRemove}
            onRestore={handleRestore}
          />
        )}
      </AdminLayout>
    </AdminProtectedRoute>
  );
}

