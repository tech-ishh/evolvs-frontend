import React, { useEffect, useRef, useState } from 'react';
import { Play, BookOpen, FileText } from 'lucide-react';
import { homePostService } from '../../services/homePostService.js';
import { videoPoster, imageSrc } from '../../utils/media.js';
import { navigate } from '../../utils/navigate.js';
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
    <span className="rlc-thumb" aria-hidden="true">
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : <Icon size={20} />}
      {isVideo && <span className="rlc-play"><Play size={10} fill="currentColor" /></span>}
    </span>
  );
}

// Full post from the API, converted to the same shape the Home feed uses
async function loadPost(id) {
  const raw = await homePostService.getLearnedPost(id);
  return {
    ...homePostService._normalisePost(raw),
    learned: true,
    learnedCount: Number(raw.learningCount ?? 0),
  };
}

function goTo(path, startKey, postId) {
  sessionStorage.setItem(startKey, String(postId));
  sessionStorage.setItem('evolv-reel-back', window.location.pathname || '/home');
  navigate(path);
  window.dispatchEvent(new Event('navigated'));
}

export default function RecentlyLearned() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openError, setOpenError] = useState('');
  const [openingId, setOpeningId] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    homePostService.getRecentlyLearned()
      .then((list) => { if (mounted.current) setItems(list); })
      .catch(() => { if (mounted.current) setError('Could not load recently learned.'); })
      .finally(() => { if (mounted.current) setLoading(false); });
    return () => { mounted.current = false; };
  }, []);

  const openPost = async (item) => {
    if (openingId != null) return; // ignore double clicks
    if (item.type === 'DOCUMENT') {
      goTo('/document', 'evolv-doc-start', item.id);
      return;
    }
    setOpeningId(item.id);
    setOpenError('');
    try {
      // Load all shown posts so the user can swipe between them
      const shown = items.slice(0, 5).filter((i) => i.type !== 'DOCUMENT');
      const results = await Promise.allSettled(shown.map((i) => loadPost(i.id)));
      if (!mounted.current) return;

      let posts = results
        .filter((r) => r.status === 'fulfilled')
        .map((r) => r.value)
        .filter((p) => ['video', 'image'].includes(p.media?.type) && p.media.src);
      if (!posts.some((p) => String(p.id) === String(item.id))) {
        throw new Error('Post not available');
      }
      posts = await homePostService.resolveCreatorNames(posts);
      posts = await homePostService.attachCommentCounts(posts);
      if (!mounted.current) return;

      sessionStorage.setItem('evolv-list-posts', JSON.stringify(posts));
      sessionStorage.removeItem('evolv-reel-cursor'); // no feed pagination here
      sessionStorage.removeItem('evolv-image-start');
      goTo('/shortVideo', 'evolv-reel-start', item.id);
    } catch (err) {
      console.error('[RecentlyLearned] open failed:', err);
      if (mounted.current) setOpenError('Could not open this post. Please try again.');
    } finally {
      if (mounted.current) setOpeningId(null);
    }
  };

  return (
    <section className="hp-right-card rlc-card" aria-labelledby="rlc-heading">
      <div className="rlc-head">
        <h2 id="rlc-heading">Recently Learned</h2>
        {items.length > 0 && <span>{items.length} total</span>}
      </div>

      {openError && <p className="rlc-note rlc-error" role="alert">{openError}</p>}

      {loading ? <p className="rlc-note">Loading...</p>
        : error ? <p className="rlc-note" role="alert">{error}</p>
          : items.length === 0 ? <p className="rlc-note">Nothing yet. Tap Learned on a post to see it here.</p>
            : (
              <ul className="rlc-list">
                {items.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <button type="button" className="rlc-item" onClick={() => openPost(item)} disabled={openingId != null}>
                      <Thumb type={item.type} url={item.url} poster={item.poster} />
                      <span className="rlc-text">
                        <span className="rlc-title">{item.topic}</span>
                        <span className="rlc-meta">
                          {item.skill && <span className="rlc-chip">{item.skill}</span>}
                          {openingId === item.id ? 'Opening...' : timeAgo(item.learnedAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
    </section>
  );
}
