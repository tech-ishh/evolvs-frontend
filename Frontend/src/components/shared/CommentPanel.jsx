/**
 * EVOLV — Shared CommentPanel component (with replies)
 *
 * Props:
 *   postId        {string|number}
 *   currentUser   {object}
 *   onClose       {() => void}
 *   onCountChange {(postId, delta) => void}   – fallback (delta based)
 *   onCountSync   {(postId, total) => void}   – preferred (exact total)
 */

import React, { useState, useEffect, useRef } from 'react';
import { X, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { homePostService } from '../../services/homePostService.js';
import { profileService } from '../../services/profileService.js';

const authorCache = new Map();

function authorFromComment(c) {
  const u = c.user ?? c.author ?? c.creator ?? c.profile ?? null;
  if (!u) return null;
  const name = u.username || u.fullName || u.name;
  const avatar = u.avatarUrl || u.avatar || u.profile?.avatarUrl || '';
  return name ? { name, avatar } : null;
}

// Backend may name the parent field differently
const getParentId = (c) =>
  c.parentId ?? c.parentCommentId ?? c.parent_id ?? c.parent?.id ?? null;

// Colour a leading @mention
function renderContent(text) {
  const m = /^(@\S+)(\s[\s\S]*)?$/.exec(text || '');
  if (!m) return text;
  return (
    <>
      <span style={{ color: '#7c3aed', fontWeight: 600 }}>{m[1]}</span>
      {m[2] || ''}
    </>
  );
}

// Backend nested replies moke to flat list banavi do 
function flattenComments(list) {
  const out = [];
  const seen = new Set();

  const walk = (c, rootId = null) => {
    if (!c || seen.has(String(c.id))) return;
    seen.add(String(c.id));

    const { replies, children, ...rest } = c;
    const pid = getParentId(c) ?? rootId;
    out.push({ ...rest, parentId: pid });

    const kids = replies || children || [];
    kids.forEach((r) => walk(r, pid ?? c.id)); // deeper replies pan root ni niche
  };

  list.forEach((c) => walk(c));
  return out;
}

export default function CommentPanel({ postId, currentUser, onClose, onCountChange, onCountSync }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitError, setSubmitError] = useState('');
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [menu, setMenu] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const commentsRef = useRef([]);
  const [authors, setAuthors] = useState({});
  const textareaRef = useRef(null);

  // comments badlo ane sathe j count update karo
  const updateComments = (change) => {
    const prev = commentsRef.current;
    const next = change(prev);
    commentsRef.current = next;
    setComments(next);
    if (onCountSync) onCountSync(postId, next.length);
    else onCountChange?.(postId, next.length - prev.length);
  };

  // ── Load comments ──
  useEffect(() => {
    if (!postId) return undefined;
    let cancelled = false;
    setLoading(true);

    homePostService.getComments(postId).then((data) => {
      if (cancelled) return;
      const list = flattenComments(Array.isArray(data) ? data : []);
      commentsRef.current = list;
      setComments(list);
      setLoading(false);
      onCountSync?.(postId, list.length);
    });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  // ── Load author names ──
  useEffect(() => {
    let cancelled = false;
    const ids = [...new Set(comments.map((c) => c.userId).filter((id) => id != null))];

    ids.forEach(async (id) => {
      const key = String(id);
      if (authorCache.has(key)) {
        setAuthors((a) => (a[key] ? a : { ...a, [key]: authorCache.get(key) }));
        return;
      }
      try {
        const p = await profileService.getPublicProfile(id);
        const info = {
          name: p?.username || p?.fullName || p?.name || '',
          avatar: p?.avatarUrl || p?.avatar || '',
        };
        if (!info.name) return;
        authorCache.set(key, info);
        if (!cancelled) setAuthors((a) => ({ ...a, [key]: info }));
      } catch {
        /* fallback label is used */
      }
    });

    return () => { cancelled = true; };
  }, [comments]);

  useEffect(() => {
    if (!loading && textareaRef.current) textareaRef.current.focus();
  }, [loading]);


  const authorOf = (comment) =>
    authorFromComment(comment) ||
    authors[String(comment.userId)] ||
    { name: `User ${comment.userId}`, avatar: '' };

  // ── Create (comment or reply) ──
  const handleSubmit = async () => {
    const text = newText.trim();
    if (!text || loading) return;

    const tempId = `temp-${Date.now()}-${Math.random()}`;
    const known = authors[String(currentUserId)];

    // 1) API pehla j UI ma batavo
    updateComments((list) => [...list, {
      id: tempId,
      userId: currentUserId,
      content: text,
      createdAt: new Date().toISOString(),
      parentId: null,
      pending: true,
      user: known ? { username: known.name, avatarUrl: known.avatar } : currentUser,
    }]);
    setNewText('');
    setSubmitError('');

    // 2) pachi API
    try {
      const result = await homePostService.createComment(postId, text);
      const created = result?.data ?? result;
      updateComments((list) => list.map((c) =>
        c.id === tempId
          ? { ...c, ...created, id: created?.id ?? tempId, pending: !created?.id }
          : c
      ));
    } catch (err) {
      console.error('[CommentPanel] createComment failed:', err.message);
      updateComments((list) => list.filter((c) => c.id !== tempId)); // rollback
      setNewText((current) => current || text);
      setSubmitError(err.message || 'Failed to post comment. Please try again.');
    }
  };

  // ── Edit ──
  const handleEdit = (comment) => {
    setMenu(null);
    setConfirmDeleteId(null);
    setEditingId(comment.id);
    setEditText(comment.content);
    setEditError('');
  };

  const handleEditSave = async (commentId) => {
    const text = editText.trim();
    if (!text || editSaving) return;
    setEditSaving(true);
    setEditError('');

    try {
      const result = await homePostService.updateComment(commentId, text);
      const updated = result?.data ?? result;
      updateComments((prev) =>
        prev.map((c) =>
          String(c.id) === String(commentId)
            ? { ...c, content: updated?.content ?? text }
            : c
        )
      );
      setEditingId(null);
      setEditText('');
    } catch (err) {
      console.error('[CommentPanel] updateComment failed:', err.message);
      setEditError(err.message || 'Failed to update. Try again.');
    } finally {
      setEditSaving(false);
    }
  };

  // ── Delete (parent delete also removes its replies) ──
  const handleDelete = async (commentId) => {
    setDeleteError('');
    setConfirmDeleteId(null);

    const isTarget = (c) =>
      String(c.id) === String(commentId) || String(getParentId(c)) === String(commentId);
    const removed = commentsRef.current.filter(isTarget);
    updateComments((list) => list.filter((c) => !isTarget(c)));

    try {
      await homePostService.deleteComment(commentId);
    } catch (err) {
      console.error('[CommentPanel] deleteComment failed:', err.message);
      updateComments((list) =>
        [...list, ...removed].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
      setDeleteError(err.message || 'Failed to delete. Try again.');
    }
  };

  // ── Three-dots menu ──
  const openMenu = (e, commentId) => {
    e.stopPropagation();
    if (menu?.id === commentId) { setMenu(null); return; }
    const r = e.currentTarget.getBoundingClientRect();
    const up = r.bottom + 100 > window.innerHeight;
    setMenu({
      id: commentId,
      top: up ? r.top - 4 : r.bottom + 4,
      right: Math.max(8, window.innerWidth - r.right),
      up,
    });
  };

  const currentUserId = currentUser?.id ?? currentUser?.userId ?? currentUser?._id;
  const menuComment = menu ? comments.find((c) => c.id === menu.id) : null;

  // ── One comment row (used for roots and replies) ──
  const renderComment = (comment) => {
    const isOwn = currentUserId != null && String(comment.userId) === String(currentUserId);
    const isEditing = editingId === comment.id;
    const isConfirming = confirmDeleteId === comment.id;
    const author = authorOf(comment);
    const avatarSize = 30;
    const indent = avatarSize + 8;

    return (
      <div
        key={comment.id}
        style={{
          padding: '10px 0',
          display: 'flex', flexDirection: 'column', gap: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            aria-hidden="true"
            style={{
              width: avatarSize, height: avatarSize, borderRadius: '50%', overflow: 'hidden',
              background: '#e8d5ff', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: '#7c3aed', flexShrink: 0,
            }}
          >
            {author.avatar ? (
              <img
                src={author.avatar}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              author.name.charAt(0).toUpperCase()
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#2d1b4e' }}>{author.name}</span>
            <span style={{ fontSize: 11, color: '#9688a5', marginLeft: 6 }}>
              {comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : ''}
            </span>
          </div>

          {isOwn && !isEditing && !comment.pending && (
            <button
              type="button"
              className={`cp-dots ${menu?.id === comment.id ? 'open' : ''}`}
              onClick={(e) => openMenu(e, comment.id)}
              aria-label="Comment options"
              aria-haspopup="menu"
              aria-expanded={menu?.id === comment.id}
            >
              <MoreVertical size={18} />
            </button>
          )}
        </div>

        {isEditing ? (
          <div style={{ marginLeft: indent }}>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={2}
              autoFocus
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '6px 10px', border: '1px solid #e5e1eb',
                borderRadius: 8, fontSize: 14, fontFamily: 'inherit', resize: 'vertical',
              }}
              aria-label="Edit comment text"
            />
            {editError && (
              <p role="alert" style={{ color: '#dc2626', fontSize: 12, margin: '4px 0 0' }}>{editError}</p>
            )}
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <button
                onClick={() => handleEditSave(comment.id)}
                disabled={editSaving || !editText.trim()}
                style={{
                  padding: '5px 14px', background: '#7c3aed', color: '#fff',
                  border: 'none', borderRadius: 20, fontSize: 12, cursor: 'pointer',
                  fontWeight: 600, opacity: editSaving ? 0.6 : 1,
                }}
              >
                {editSaving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => { setEditingId(null); setEditError(''); }}
                disabled={editSaving}
                style={{
                  padding: '5px 12px', background: 'none', color: '#8b7aa3',
                  border: '1px solid #e5e1eb', borderRadius: 20, fontSize: 12, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <p style={{ margin: `2px 0 0 ${indent}px`, fontSize: 14, color: '#2d1b4e', lineHeight: 1.5, wordBreak: 'break-word' }}>
              {renderContent(comment.content)}
            </p>
          </>
        )}

        {isConfirming && (
          <div className="cp-confirm" style={{ marginLeft: indent }} role="alertdialog" aria-label="Confirm delete">
            <p>Delete this comment?</p>
            <div className="cp-confirm-actions">
              <button type="button" className="cp-btn-cancel" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
              <button type="button" className="cp-btn-delete" onClick={() => handleDelete(comment.id)}>Delete</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <style>{`
        .cp-dots { background:none; border:none; cursor:pointer; color:#8b7aa3; padding:4px;
          border-radius:50%; display:inline-flex; align-items:center; justify-content:center;
          transition: background .15s, color .15s; }
        .cp-dots:hover, .cp-dots.open { background:#f3ecff; color:#7c3aed; }
        .cp-menu { position:fixed; z-index:903; min-width:140px; background:#fff;
          border:1px solid rgba(9,3,15,.1); border-radius:12px; padding:5px;
          box-shadow:0 8px 24px rgba(26,10,46,.16); }
        .cp-menu button { width:100%; display:flex; align-items:center; gap:10px; padding:9px 12px;
          border:none; background:transparent; border-radius:8px; font-size:13px; font-weight:600;
          cursor:pointer; color:#2d1b4e; text-align:left; }
        .cp-menu button:hover { background:#f6f0ff; }
        .cp-menu button.danger { color:#ef476f; }
        .cp-menu button.danger:hover { background:#fff1f4; }
        .cp-confirm { margin-top:8px; padding:10px 12px; background:#fff6f8;
          border:1px solid #ffd6df; border-radius:10px; }
        .cp-confirm p { margin:0 0 8px; font-size:13px; color:#7a1f35; font-weight:600; }
        .cp-confirm-actions { display:flex; gap:8px; }
        .cp-confirm-actions button { padding:6px 14px; border-radius:20px; font-size:12px;
          font-weight:700; cursor:pointer; border:1px solid transparent; }
        .cp-btn-cancel { background:#fff; color:#5b4d6e; border-color:#e5e1eb !important; }
        .cp-btn-delete { background:#ef476f; color:#fff; }

        .cp-toggle-replies { display:inline-flex; align-items:center; gap:6px; background:none; border:none;
          padding:4px 0; font-size:12px; font-weight:600; color:#7c3aed; cursor:pointer; }
        .cp-toggle-replies:hover { text-decoration:underline; }
        .cp-replies { margin:2px 0 6px 15px; padding-left:12px; border-left:2px solid #efe6ff; }
        .cp-replying { display:flex; align-items:center; justify-content:space-between; gap:8px;
          margin-bottom:8px; padding:7px 12px; background:#f6f0ff; border-radius:10px;
          font-size:12px; color:#5b3a99; }
        .cp-replying strong { font-weight:700; }
        .cp-replying button { background:none; border:none; cursor:pointer; color:#7c3aed;
          display:inline-flex; padding:2px; border-radius:50%; }
        .cp-replying button:hover { background:#e9dcff; }
      `}</style>

      {/* Backdrop */}
      <div
        className="hp-comment-backdrop"
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)',
          zIndex: 900, backdropFilter: 'blur(2px)',
        }}
      />

      {/* Panel */}
      <div
        className="hp-comment-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Comments"
        style={{
          position: 'fixed', right: 0, top: 0, bottom: 0,
          width: 'min(420px, 100vw)',
          background: '#fff',
          boxShadow: '-4px 0 32px rgba(0,0,0,0.14)',
          zIndex: 901,
          display: 'flex', flexDirection: 'column',
          borderRadius: '16px 0 0 16px',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid rgba(9,3,15,0.08)',
          flexShrink: 0,
        }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1a0a2e' }}>
            Comments
            {!loading && (
              <span style={{ fontSize: 13, fontWeight: 400, color: '#8b7aa3', marginLeft: 6 }}>
                ({comments.length})
              </span>
            )}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close comments"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#5b4d6e', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Comment list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px' }}>
          {loading ? (
            <p style={{ color: '#8b7aa3', fontSize: 14, textAlign: 'center', marginTop: 32 }}>
              Loading comments...
            </p>
          ) : comments.length === 0 ? (
            <p style={{ color: '#8b7aa3', fontSize: 14, textAlign: 'center', marginTop: 32 }}>
              No comments yet. Be the first!
            </p>
          ) : (
            comments.map((c) => (
              <div key={c.id} style={{ borderBottom: '1px solid rgba(9,3,15,0.06)' }}>
                {renderComment(c)}
              </div>
            ))
          )}
          {deleteError && (
            <p role="alert" style={{ color: '#dc2626', fontSize: 13, marginTop: 8 }}>{deleteError}</p>
          )}
        </div>

        {/* New comment / reply input */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(9,3,15,0.08)', flexShrink: 0 }}>

          <textarea
            ref={textareaRef}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={2}
            maxLength={1000}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '10px 14px', border: '1px solid #e5e1eb',
              borderRadius: 12, fontSize: 14, fontFamily: 'inherit',
              resize: 'none', outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
            }}

          />
          {submitError && (
            <p role="alert" style={{ color: '#dc2626', fontSize: 12, margin: '4px 0 6px' }}>{submitError}</p>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button
              onClick={handleSubmit}
              disabled={loading || !newText.trim()}
              style={{
                padding: '8px 20px', background: '#1a0a2e', color: '#fff',
                border: 'none', borderRadius: 20, fontSize: 13,
                fontWeight: 600, cursor: 'pointer',
                opacity: (loading || !newText.trim()) ? 0.55 : 1,
              }}
            >
              Post
            </button>
          </div>
        </div>
      </div>

      {/* Dots menu */}
      {menu && menuComment && (
        <>
          <div
            onClick={() => setMenu(null)}
            aria-hidden="true"
            style={{ position: 'fixed', inset: 0, zIndex: 902, background: 'transparent' }}
          />
          <div
            className="cp-menu"
            role="menu"
            style={{
              right: menu.right,
              ...(menu.up ? { bottom: window.innerHeight - menu.top } : { top: menu.top }),
            }}
          >
            <button type="button" role="menuitem" onClick={() => handleEdit(menuComment)}>
              <Pencil size={15} aria-hidden="true" /> Edit
            </button>
            <button
              type="button"
              role="menuitem"
              className="danger"
              onClick={() => { setMenu(null); setEditingId(null); setConfirmDeleteId(menuComment.id); }}
            >
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          </div>
        </>
      )}
    </>
  );
}