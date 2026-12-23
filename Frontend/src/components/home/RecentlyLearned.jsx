import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Play, BookOpen, FileText, CheckCircle2, Heart, Sparkles } from 'lucide-react';
import { homePostService } from '../../services/homePostService.js';
import { videoSrc, videoPoster, imageSrc } from '../../utils/media.js';
import './RecentlyLearned.css';

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime();
  if (!date || Number.isNaN(diff)) return '';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 30 ? `${days}d ago` : `${Math.floor(days / 30)}mo ago`;
}

function Thumb({ type, url, poster }) {
  const [failed, setFailed] = useState(false);
  const isVideo = type === 'VIDEO';
  const src = isVideo ? poster || (url && videoPoster(url)) : type === 'IMAGE' && url && imageSrc(url, 160);
  const Icon = type === 'DOCUMENT' ? FileText : BookOpen;

  return (
    <span className="rl-thumb" aria-hidden="true">
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : <Icon size={20} />}
      {isVideo && <span className="rl-play"><Play size={10} fill="currentColor" /></span>}
    </span>
  );
}

function PostModal({ state, onClose, onRetry }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const { post, error } = state;
  const media = [...(post?.media ?? [])].sort((a, b) => a.position - b.position);
  const name = post?.user?.name || 'User';

  // Portal: the sidebar has a transform, so a fixed popup inside it would be trapped
  return createPortal(
    <div className="rl-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rl-modal" role="dialog" aria-modal="true" aria-label="Learned post">
        <header className="rl-modal-head">
          {post && (
            <>
              <span className="rl-avatar">
                {post.user?.avatarUrl ? <img src={post.user.avatarUrl} alt="" /> : name[0].toUpperCase()}
              </span>
              <span className="rl-author">
                <strong>{name}</strong>
                <small>{timeAgo(post.publishedAt || post.createdAt)}</small>
              </span>
            </>
          )}
          <button ref={closeRef} type="button" className="rl-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        {!post && !error && <p className="rl-status">Opening post...</p>}
        {error && (
          <div className="rl-status" role="alert">
            <p>{error}</p>
            <button type="button" className="rl-btn" onClick={onRetry}>Try again</button>
          </div>
        )}

        {post && (
          <div className="rl-modal-body">
            {media.map((m) => {
              if (m.mediaType === 'VIDEO') {
                return (
                  <video key={m.id} className="rl-media" src={videoSrc(m.mediaUrl)}
                    poster={m.thumbnailUrl || videoPoster(m.mediaUrl)} controls autoPlay playsInline />
                );
              }
              if (m.mediaType === 'IMAGE') {
                return <img key={m.id} className="rl-media" src={imageSrc(m.mediaUrl)} alt={m.altText || 'Post'} />;
              }
              return (
                <a key={m.id} className="rl-doc" href={m.mediaUrl} target="_blank" rel="noreferrer">
                  <FileText size={20} /> Open document
                </a>
              );
            })}

            <div className="rl-info">
              {post.title && <h3>{post.title}</h3>}
              {(post.content || post.caption) && <p>{post.content || post.caption}</p>}
              <div className="rl-chips">
                {post.skills?.map((s) => <span key={s.skillId} className="rl-chip">{s.skillName}</span>)}
              </div>
              <div className="rl-stats">
                <span title="Appreciated"><Heart size={15} /> {post.reactionCounts?.APPRECIATE ?? 0}</span>
                <span title="Helpful"><Sparkles size={15} /> {post.reactionCounts?.HELPFUL ?? 0}</span>
                <span className="rl-learned"><CheckCircle2 size={15} /> {post.learningCount ?? 0} learned</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function RecentlyLearned() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null); // { id, post, error }
  const requestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    homePostService.getRecentlyLearned()
      .then((list) => { if (!cancelled) setItems(list); })
      .catch(() => { if (!cancelled) setError('Could not load recently learned.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const openPost = async (id) => {
    const request = ++requestRef.current; // ignore old responses
    setOpen({ id });
    try {
      const post = await homePostService.getLearnedPost(id);
      if (request === requestRef.current) setOpen({ id, post });
    } catch (err) {
      if (request === requestRef.current) setOpen({ id, error: err.message || 'Could not open this post.' });
    }
  };

  const closePost = React.useCallback(() => {
    requestRef.current += 1;
    setOpen(null);
  }, []);

  return (
    <section className="hp-right-card rl-card" aria-labelledby="rl-heading">
      <div className="rl-head">
        <h2 id="rl-heading">Recently Learned</h2>
        {items.length > 0 && <span>{items.length} total</span>}
      </div>

      {loading ? <p className="rl-note">Loading...</p>
        : error ? <p className="rl-note" role="alert">{error}</p>
          : items.length === 0 ? <p className="rl-note">Nothing yet. Tap Learned on a post to see it here.</p>
            : (
              <ul className="rl-list">
                {items.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <button type="button" className="rl-item" onClick={() => openPost(item.id)}>
                      <Thumb type={item.type} url={item.url} poster={item.poster} />
                      <span className="rl-text">
                        <span className="rl-title">{item.topic}</span>
                        <span className="rl-meta">
                          {item.skill && <span className="rl-chip">{item.skill}</span>}
                          {timeAgo(item.learnedAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

      {open && <PostModal state={open} onClose={closePost} onRetry={() => openPost(open.id)} />}
    </section>
  );
}
