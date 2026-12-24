import { useState, useEffect, useCallback } from 'react';
import AdminLayout from './AdminLayout.jsx';
import AdminProtectedRoute from './AdminProtectedRoute.jsx';
import { adminService } from '../../services/adminService.js';
import { useAdminLive } from '../hooks/useAdminLive.js';

const styles = `
  .adm-um-root { color: #F0EBF8; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .adm-um-toolbar {
    display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; flex-wrap: wrap;
  }
  .adm-um-search {
    display: flex; align-items: center; gap: 0.5rem;
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.15); border-radius: 10px;
    padding: 0.55rem 0.9rem; flex: 1; min-width: 180px; max-width: 320px;
  }
  .adm-um-search:focus-within { border-color: rgba(170,69,245,0.4); }
  .adm-um-search input { background: none; border: none; outline: none; color: #F0EBF8; font-size: 0.85rem; width: 100%; font-family: inherit; }
  .adm-um-search input::placeholder { color: rgba(240,235,248,0.25); }
  .adm-um-search svg { color: rgba(240,235,248,0.3); flex-shrink: 0; }
  .adm-um-select {
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.15); border-radius: 10px;
    padding: 0.55rem 0.9rem; color: rgba(240,235,248,0.7); font-size: 0.83rem;
    font-family: inherit; outline: none; cursor: pointer;
  }
  .adm-um-select:focus { border-color: rgba(170,69,245,0.4); }
  .adm-um-table-wrap {
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.12); border-radius: 14px; overflow: hidden;
  }
  .adm-um-table { width: 100%; border-collapse: collapse; }
  .adm-um-table th {
    padding: 0.7rem 1rem; font-size: 0.7rem; font-weight: 600; color: rgba(240,235,248,0.35);
    text-transform: uppercase; letter-spacing: 0.08em; text-align: left;
    border-bottom: 1px solid rgba(170,69,245,0.07); background: rgba(255,255,255,0.01); white-space: nowrap;
  }
  .adm-um-table td {
    padding: 0.8rem 1rem; font-size: 0.82rem; color: rgba(240,235,248,0.75);
    border-bottom: 1px solid rgba(170,69,245,0.05); vertical-align: middle;
  }
  .adm-um-table tr:last-child td { border-bottom: none; }
  .adm-um-table tr:hover td { background: rgba(170,69,245,0.025); }
  .adm-um-avatar {
    width: 32px; height: 32px; border-radius: 50%;
    background: linear-gradient(135deg, #AA45F5, #8B2FD8);
    display: flex; align-items: center; justify-content: center;
    font-size: 0.72rem; font-weight: 700; color: #fff; flex-shrink: 0;
  }
  .adm-um-user-cell { display: flex; align-items: center; gap: 0.6rem; }
  .adm-um-user-info { display: flex; flex-direction: column; gap: 0.1rem; }
  .adm-um-user-name { font-weight: 600; color: rgba(240,235,248,0.9); font-size: 0.84rem; }
  .adm-um-user-username { font-size: 0.72rem; color: rgba(240,235,248,0.35); }
  .adm-um-tag {
    display: inline-flex; align-items: center; padding: 0.15rem 0.55rem;
    border-radius: 20px; font-size: 0.68rem; font-weight: 600;
  }
  .adm-um-tag-active { background: rgba(34,197,94,0.12); color: #4ADE80; }
  .adm-um-tag-suspended { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-um-tag-inactive { background: rgba(255,255,255,0.07); color: rgba(240,235,248,0.4); }
  .adm-um-actions { display: flex; align-items: center; gap: 0.4rem; }
  .adm-um-btn {
    padding: 0.3rem 0.65rem; border-radius: 7px; border: none; cursor: pointer;
    font-size: 0.72rem; font-weight: 600; font-family: inherit; transition: opacity 0.15s, background 0.15s;
    display: flex; align-items: center; gap: 0.3rem;
  }
  .adm-um-btn:hover { opacity: 0.85; }
  .adm-um-btn-view { background: rgba(170,69,245,0.15); color: #C084FC; }
  .adm-um-btn-suspend { background: rgba(245,158,11,0.12); color: #FCD34D; }
  .adm-um-btn-reactivate { background: rgba(34,197,94,0.12); color: #4ADE80; }
  .adm-um-btn-delete { background: rgba(239,68,68,0.12); color: #F87171; }
  .adm-um-empty { text-align: center; padding: 3rem; color: rgba(240,235,248,0.3); font-size: 0.85rem; }
  .adm-um-loading {
    text-align: center; padding: 3rem; color: rgba(240,235,248,0.3); font-size: 0.82rem;
    display: flex; align-items: center; justify-content: center; gap: 0.6rem;
  }
  .adm-um-spinner {
    width: 18px; height: 18px; border: 2px solid rgba(170,69,245,0.2);
    border-top-color: #AA45F5; border-radius: 50%; animation: adm-spin 0.7s linear infinite;
  }
  @keyframes adm-spin { to { transform: rotate(360deg); } }
  .adm-um-pagination {
    display: flex; align-items: center; justify-content: space-between; padding: 0.8rem 1rem;
    border-top: 1px solid rgba(170,69,245,0.08); font-size: 0.78rem; color: rgba(240,235,248,0.4);
  }
  .adm-um-page-btns { display: flex; gap: 0.35rem; }
  .adm-um-page-btn {
    padding: 0.3rem 0.7rem; border-radius: 7px; border: 1px solid rgba(170,69,245,0.15);
    background: rgba(255,255,255,0.03); color: rgba(240,235,248,0.6);
    cursor: pointer; font-size: 0.78rem; font-family: inherit; transition: all 0.15s;
  }
  .adm-um-page-btn:hover:not(:disabled) { border-color: rgba(170,69,245,0.35); color: #C084FC; }
  .adm-um-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .adm-um-page-btn-active { background: rgba(170,69,245,0.15); border-color: rgba(170,69,245,0.35); color: #C084FC; }
  /* Modal */
  .adm-um-modal-backdrop {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 400;
    display: flex; align-items: center; justify-content: center; padding: 1rem;
    backdrop-filter: blur(4px);
  }
  .adm-um-modal {
    background: #0D0A15; border: 1px solid rgba(170,69,245,0.2); border-radius: 16px;
    padding: 1.5rem; max-width: 480px; width: 100%; max-height: 85vh; overflow-y: auto;
    box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  }
  .adm-um-modal-title {
    font-size: 1rem; font-weight: 700; color: #F0EBF8; margin: 0 0 1rem;
    display: flex; align-items: center; justify-content: space-between;
  }
  .adm-um-modal-close {
    background: none; border: none; cursor: pointer; color: rgba(240,235,248,0.4);
    font-size: 1.2rem; padding: 0; transition: color 0.15s;
  }
  .adm-um-modal-close:hover { color: #F0EBF8; }
  .adm-um-modal-row {
    display: flex; justify-content: space-between; align-items: flex-start;
    padding: 0.5rem 0; border-bottom: 1px solid rgba(170,69,245,0.06);
    font-size: 0.83rem;
  }
  .adm-um-modal-row:last-of-type { border-bottom: none; }
  .adm-um-modal-key { color: rgba(240,235,248,0.4); font-weight: 500; }
  .adm-um-modal-val { color: rgba(240,235,248,0.85); text-align: right; max-width: 60%; word-break: break-word; }
  .adm-um-modal-actions { display: flex; gap: 0.5rem; margin-top: 1.2rem; flex-wrap: wrap; }
  .adm-um-modal-btn {
    flex: 1; min-width: 100px; padding: 0.55rem 1rem; border-radius: 9px; border: none;
    cursor: pointer; font-size: 0.82rem; font-weight: 600; font-family: inherit;
    transition: opacity 0.15s;
  }
  .adm-um-modal-btn:hover { opacity: 0.85; }
  .adm-um-modal-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .adm-um-confirm-msg { font-size: 0.85rem; color: rgba(240,235,248,0.7); margin: 0.5rem 0 1rem; line-height: 1.5; }
  .adm-um-confirm-textarea {
    width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(170,69,245,0.15);
    border-radius: 9px; padding: 0.6rem 0.8rem; color: #F0EBF8; font-size: 0.83rem;
    font-family: inherit; outline: none; resize: vertical; min-height: 70px; box-sizing: border-box;
    margin-bottom: 1rem;
  }
  .adm-um-confirm-textarea:focus { border-color: rgba(170,69,245,0.4); }
  .adm-um-error-toast {
    background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.25); border-radius: 9px;
    padding: 0.6rem 0.9rem; font-size: 0.8rem; color: #FCA5A5; margin-bottom: 0.75rem;
  }
      .adm-um-tag-identity { background: rgba(170,69,245,0.12); color: #C084FC; }
        .adm-um-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .adm-um-table { min-width: 820px; }
  .adm-um-nowrap { white-space: nowrap; }
  .adm-um-user-info { min-width: 0; }
  .adm-um-user-name { white-space: nowrap; max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
  .adm-um-table-wrap::-webkit-scrollbar { height: 6px; }
  .adm-um-table-wrap::-webkit-scrollbar-thumb { background: rgba(170,69,245,0.25); border-radius: 4px; }
  .adm-um-actions { flex-wrap: nowrap; }
  .adm-um-btn { white-space: nowrap; }

  @media (max-width: 640px) {
    .adm-um-search { max-width: 100%; flex: 1 1 100%; }
    .adm-um-table th, .adm-um-table td { padding: 0.65rem 0.75rem; }
    .adm-um-pagination { flex-direction: column; gap: 0.7rem; align-items: flex-start; }
    .adm-um-page-btns { flex-wrap: wrap; }
    .adm-um-modal { padding: 1.1rem; }
  }
      .adm-um-search input { color: #211B2B !important; }
  .adm-um-search input::placeholder { color: #9A92A6 !important; }
  .adm-um-select { background: #fff !important; color: #211B2B !important; border-color: #E8E3EF !important; }
`;

function formatDate(v) {
  if (!v) return '—';
  try { return new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch { return v; }
}

function StatusTag({ status }) {
  const s = (status ?? '').toLowerCase();
  if (s === 'active') return <span className="adm-um-tag adm-um-tag-active">Active</span>;
  if (s === 'suspended' || s === 'banned') return <span className="adm-um-tag adm-um-tag-suspended">{status}</span>;
  return <span className="adm-um-tag adm-um-tag-inactive">{status || 'Unknown'}</span>;
}

function extractUsers(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}


const getUserId = (u) => u?.userId ?? u?._id ?? u?.id;

const getDisplayName = (u) => u?.username || `User #${u?.userId ?? '?'}`;

const getInitials = (u) =>
  u?.username ? u.username.slice(0, 2).toUpperCase() : '?';

const countryName = (code) => {
  if (!code) return '—';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};

function Avatar({ user }) {
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={getDisplayName(user)}
        style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    );
  }
  return <div className="adm-um-avatar">{getInitials(user)}</div>;
}

function IdentityTags({ identity }) {
  if (!Array.isArray(identity) || identity.length === 0) return <span style={{ opacity: 0.4 }}>—</span>;
  const shown = identity.slice(0, 2);
  const extra = identity.length - shown.length;
  return (
    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'nowrap' }}>
      {shown.map((i) => (
        <span key={i} className="adm-um-tag adm-um-tag-identity">{i}</span>
      ))}
      {extra > 0 && (
        <span className="adm-um-tag adm-um-tag-inactive" title={identity.slice(2).join(', ')}>+{extra}</span>
      )}
    </div>
  );
}


function UserDetailModal({ user, onClose, onAction }) {
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const status = (user?.status ?? user?.accountStatus ?? 'active').toLowerCase();
  const isSuspended = status === 'suspended' || status === 'banned';

  const doAction = async (fn) => {
    setActionError('');
    setActionLoading(true);
    try { await fn(); onAction(); onClose(); }
    catch (ex) { setActionError(ex.message || 'Action failed.'); }
    finally { setActionLoading(false); }
  };

  return (
    <div className="adm-um-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-um-modal">
        <div className="adm-um-modal-title">
          User Details
          <button className="adm-um-modal-close" onClick={onClose}>✕</button>
        </div>
        {[
          ['Username', user?.username ?? '—'],
          ['User ID', user?.userId ?? '—'],
          ['Identity', (user?.identity ?? []).join(', ') || '—'],
          ['Country', countryName(user?.country)],
          ['Status', <StatusTag key="s" status={user?.status ?? 'active'} />],
          ['Joined', formatDate(user?.createdAt)],
        ].map(([k, v]) => (
          <div className="adm-um-modal-row" key={k}>
            <span className="adm-um-modal-key">{k}</span>
            <span className="adm-um-modal-val">{v}</span>
          </div>
        ))}
        {actionError && <div className="adm-um-error-toast" style={{ marginTop: '0.75rem' }}>{actionError}</div>}
        <div className="adm-um-modal-actions">
          {isSuspended ? (
            <button
              className="adm-um-modal-btn"
              style={{ background: 'rgba(34,197,94,0.15)', color: '#4ADE80' }}
              disabled={actionLoading}
              onClick={() => doAction(() => adminService.reactivateUser(getUserId(user)))}
            >
              {actionLoading ? '…' : 'Reactivate'}
            </button>
          ) : (
            <button
              className="adm-um-modal-btn"
              style={{ background: 'rgba(245,158,11,0.15)', color: '#FCD34D' }}
              disabled={actionLoading}
              onClick={() => doAction(() => adminService.suspendUser(getUserId(user)))}
            >
              {actionLoading ? '…' : 'Suspend'}
            </button>
          )}
          <button
            className="adm-um-modal-btn"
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

function ConfirmModal({ title, message, confirmLabel, confirmColor, onConfirm, onCancel, requireReason }) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setLoading(true);
    try { await onConfirm(reason); }
    catch (ex) { setError(ex.message || 'Action failed.'); setLoading(false); }
  };

  return (
    <div className="adm-um-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="adm-um-modal" style={{ maxWidth: '380px' }}>
        <div className="adm-um-modal-title">
          {title}
          <button className="adm-um-modal-close" onClick={onCancel}>✕</button>
        </div>
        <p className="adm-um-confirm-msg">{message}</p>
        {requireReason && (
          <textarea
            className="adm-um-confirm-textarea"
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
        {error && <div className="adm-um-error-toast">{error}</div>}
        <div className="adm-um-modal-actions">
          <button className="adm-um-modal-btn" style={{ background: confirmColor + '22', color: confirmColor }} disabled={loading} onClick={handleConfirm}>
            {loading ? '…' : confirmLabel}
          </button>
          <button className="adm-um-modal-btn" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(240,235,248,0.6)' }} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 15;

export default function UsersManagement() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [identityFilter, setIdentityFilter] = useState('');

const fetchUsers = useCallback(async (silent) => {  
  if (silent !== true) setLoading(true);    
    setError('');
    try {
      const res = await adminService.getUsers({ page: 1, limit: 100 });
      setAllUsers(extractUsers(res));
    } catch (ex) {
      setError(ex.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { fetchUsers(); }, [fetchUsers]); 
  useAdminLive(() => fetchUsers(true));

  // ---- client-side filter + pagination ----
  const q = search.trim().toLowerCase();

  const identityOptions = [...new Set(allUsers.flatMap((u) => u.identity ?? []))].sort();

  const filteredUsers = allUsers.filter((u) => {
    if (identityFilter && !(u.identity ?? []).includes(identityFilter)) return false;
    if (!q) return true;
    return [u.username, String(u.userId), u.country, countryName(u.country), ...(u.identity ?? [])]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const total = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const users = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSuspend = (user) => {
    setConfirmAction({
      title: 'Suspend User',
      message: `Suspend ${getDisplayName(user)}? They will lose access to the platform.`,
      confirmLabel: 'Suspend',
      confirmColor: '#F59E0B',
      requireReason: true,
      fn: async (reason) => { await adminService.suspendUser(getUserId(user), reason); fetchUsers(); },
    });
  };

  const handleReactivate = (user) => {
    setConfirmAction({
      title: 'Reactivate User',
      message: `Reactivate ${getDisplayName(user)}? They will regain access.`,
      confirmLabel: 'Reactivate',
      confirmColor: '#22C55E',
      requireReason: false,
      fn: async () => { await adminService.reactivateUser(getUserId(user)); fetchUsers(); },
    });
  };

  const handleDelete = (user) => {
    setConfirmAction({
      title: 'Delete User',
      message: `Permanently delete ${getDisplayName(user)}? This action cannot be undone.`,
      confirmLabel: 'Delete',
      confirmColor: '#EF4444',
      requireReason: false,
      fn: async () => { await adminService.deleteUser(getUserId(user)); fetchUsers(); },
    });
  };

  return (
    <AdminProtectedRoute>
      <style>{styles}</style>
      <AdminLayout pageTitle="Users Management">
        <div className="adm-um-root">
          <div className="adm-um-toolbar">
            <div className="adm-um-search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search username, ID, country…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select
              className="adm-um-select"
              value={identityFilter}
              onChange={(e) => { setIdentityFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Identities</option>
              {identityOptions.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </div>

          {error && <div className="adm-um-error-toast" style={{ marginBottom: '1rem' }}>{error}</div>}

          <div className="adm-um-table-wrap">
            <table className="adm-um-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Identity</th>
                  <th>Country</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6}><div className="adm-um-loading"><div className="adm-um-spinner" /> Loading users…</div></td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={6}><div className="adm-um-empty">No users found.</div></td></tr>
                ) : users.map((u) => {
                  const status = (u?.status ?? 'active').toLowerCase();
                  const isSuspended = status === 'suspended' || status === 'banned';
                  return (
                    <tr key={getUserId(u)}>
                      <td>
                        <div className="adm-um-user-cell">
                          <Avatar user={u} />
                          <div className="adm-um-user-info">
                            <span className="adm-um-user-name" title={getDisplayName(u)}>{getDisplayName(u)}</span>
                            <span className="adm-um-user-username">ID: {u.userId}</span>
                          </div>
                        </div>
                      </td>
                      <td className="adm-um-nowrap"><IdentityTags identity={u.identity} /></td>
                      <td className="adm-um-nowrap">{countryName(u.country)}</td>
                      <td className="adm-um-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="adm-um-nowrap"><StatusTag status={u.status ?? 'active'} /></td>
                      <td className="adm-um-nowrap">
                        <div className="adm-um-actions">
                          <button className="adm-um-btn adm-um-btn-view" onClick={() => setSelectedUser(u)}>View</button>
                          {isSuspended ? (
                            <button className="adm-um-btn adm-um-btn-reactivate" onClick={() => handleReactivate(u)}>Reactivate</button>
                          ) : (
                            <button className="adm-um-btn adm-um-btn-suspend" onClick={() => handleSuspend(u)}>Suspend</button>
                          )}
                          <button className="adm-um-btn adm-um-btn-delete" onClick={() => handleDelete(u)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="adm-um-pagination">
              <span>{users.length} of {total} users</span>
              <div className="adm-um-page-btns">
                <button className="adm-um-page-btn" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>← Prev</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg = Math.max(1, Math.min(safePage - 2, totalPages - 4)) + i;
                  if (pg > totalPages) return null;
                  return (
                    <button
                      key={pg}
                      className={`adm-um-page-btn${pg === safePage ? ' adm-um-page-btn-active' : ''}`}
                      onClick={() => setPage(pg)}
                    >
                      {pg}
                    </button>
                  );
                })}
                <button className="adm-um-page-btn" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>Next →</button>
              </div>
            </div>
          </div>
        </div>

        {selectedUser && (
          <UserDetailModal user={selectedUser} onClose={() => setSelectedUser(null)} onAction={fetchUsers} />
        )}

        {confirmAction && (
          <ConfirmModal
            title={confirmAction.title}
            message={confirmAction.message}
            confirmLabel={confirmAction.confirmLabel}
            confirmColor={confirmAction.confirmColor}
            requireReason={confirmAction.requireReason}
            onConfirm={async (reason) => { await confirmAction.fn(reason); setConfirmAction(null); }}
            onCancel={() => setConfirmAction(null)}
          />
        )}
      </AdminLayout>
    </AdminProtectedRoute>
  );
}

