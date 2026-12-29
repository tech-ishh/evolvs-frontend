import { useEffect, useRef, useState } from 'react';
import { Search, X, BookOpen, FileText, Layers, ArrowLeft } from 'lucide-react';
import { authService } from '../../services/authService.js';
import { userSearchService } from '../../services/userSearchService.js';
import { discoverService } from '../../services/discoverService.js';
import { homePostService } from '../../services/homePostService.js';
import { useConnections } from '../hooks/useConnections.js';
import { navigate } from '../../utils/navigate.js';
import SkillLoader from '../shared/SkillLoader.jsx';
import './GlobalSearch.css';

const TYPES = [
  { id: 'user', label: 'People' },
  { id: 'skill', label: 'Skills' },
  { id: 'post', label: 'Posts' },
  { id: 'series', label: 'Series' },
];
const ICONS = { skill: BookOpen, post: FileText, series: Layers };
const CONNECT_LABEL = { none: '+ Connect', pending: 'Requested', incoming: 'Accept', connected: 'Connected' };

const go = (path) => {
  navigate(path);
  window.dispatchEvent(new Event('navigated'));
};

function toViewerPost(raw) {
  const base = homePostService._normalisePost(raw);
  if (base.media?.src) return base;

  const m = Array.isArray(raw.media) ? raw.media[0] : raw.media;
  const src = m?.mediaUrl ?? m?.url ?? m?.src ?? raw.mediaUrl ?? raw.videoUrl
    ?? raw.imageUrl ?? raw.documentUrl ?? raw.fileUrl;
  if (!src) return base;

  const hint = `${m?.mediaType ?? m?.type ?? raw.mediaType ?? raw.postType ?? ''} ${src}`.toLowerCase();
  const type = /document|\.(pdf|docx?|pptx?|xlsx?|txt|csv)(\?|$)/.test(hint) ? 'document'
    : /video|\.(mp4|webm|mov)(\?|$)/.test(hint) ? 'video'
      : 'image';

  return { ...base, media: { ...base.media, type, src } };
}

// returns false when there is nothing to open
function openPost(post) {
  const { media, id } = post;
  if (!media?.src) return false;

  if (media.type === 'document') {
    window.open(media.src, '_blank', 'noopener');
    return true;
  }
  sessionStorage.setItem('evolv-list-posts', JSON.stringify([post]));
  sessionStorage.setItem('evolv-reel-start', String(id));
  sessionStorage.setItem('evolv-reel-back', window.location.pathname);
  sessionStorage.removeItem('evolv-reel-cursor');
  go('/shortVideo');
  return true;
}

function Avatar({ src, name }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <span className="gs-icon">{(name || 'U').slice(0, 2).toUpperCase()}</span>;
  }
  return <img className="gs-avatar" src={src} alt="" onError={() => setFailed(true)} />;
}

/**
 * <GlobalSearch />                          -> dropdown (Home, Discover)
 * <GlobalSearch inline showConnect autoFocus />  -> full page (/search)
 */
export default function GlobalSearch({ inline = false, showConnect = false, autoFocus = false }) {
  const user = authService.getCurrentUser();
  const me = user?.id ?? user?.userId ?? user?._id ?? null;

  const [type, setType] = useState('user');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState({ key: '', items: [], error: '' });
  const [skillView, setSkillView] = useState(null); // { skill, posts, loading, error }
  const [textView, setTextView] = useState(null);
  const boxRef = useRef(null);
  const skillReq = useRef(0);

  const { statusMap, statusReady, toggle } = useConnections(showConnect ? me : null);

  const q = query.trim();
  const active = q.length >= 2;
  const key = `${type}:${q}`;
  const loading = active && result.key !== key;
  const items = result.key === key ? result.items : [];
  const error = result.key === key ? result.error : '';
  const typeLabel = TYPES.find((t) => t.id === type).label.toLowerCase();

  const closeSkill = () => {
    skillReq.current += 1;
    setSkillView(null);
    setTextView(null);
  };

  const showPanel = inline || open;

  // Debounced search; juni request cancel thay
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const found = await userSearchService.search(q, type, { signal: controller.signal });
        const list = type === 'user' ? found.filter((u) => String(u.id) !== String(me)) : found;
        setResult({ key, items: list, error: '' });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setResult({ key, items: [], error: 'Could not search right now. Please try again.' });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, type, key, active, me]);

  useEffect(() => {
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const openSkill = async (skill) => {
    const req = ++skillReq.current;
    setSkillView({ skill, posts: [], loading: true, error: '' });
    try {
      const res = await discoverService.getSkillPosts({ skillId: skill.id, limit: 12 });
      if (req === skillReq.current) setSkillView({ skill, posts: res.posts, loading: false, error: '' });
    } catch {
      if (req === skillReq.current) {
        setSkillView({ skill, posts: [], loading: false, error: 'Could not load posts.' });
      }
    }
  };

  // Temporary: share-link thi full post (media sathe) lavo
  const getPostById = async (id, userId) => {
    const url = await homePostService.createShareLink(id);
    const token = url.split(/[?#]/)[0].split('/').filter(Boolean).pop();
    const data = await homePostService.getSharedPost(decodeURIComponent(token));
    const full = toViewerPost(data?.post ?? data);

    return {
      ...full,
      id,
      creator: { ...full.creator, id: full.creator?.id ?? userId },
    };
  };

  const openResult = async (post, title) => {
    if (openPost(post)) {
      setOpen(false);
      return;
    }

    const req = ++skillReq.current;
    setTextView({ title, loading: true });

    try {
      const full = await getPostById(post.id, post.creator?.id);
      if (req !== skillReq.current) return; // user e Back dabavyu

      if (full.media?.src && full.media.type !== 'document') {
        openPost(full);
        setOpen(false);
        return;
      }

      setTextView({
        title,
        docUrl: full.media?.type === 'document' ? full.media.src : '',
        message: full.media?.src ? '' : 'This post has no image or video.',
      });
    } catch (err) {
      console.error('[Search] could not open post:', err);
      if (req === skillReq.current) {
        setTextView({ title, message: err.message || 'Could not open this post.' });
      }
    }
  };

  const select = (item) => {
    if (type === 'skill') {
      openSkill(item);
      return;
    }
    if (type === 'post') {
      console.log('[Search] raw post:', item.raw);
      openResult(toViewerPost(item.raw), item.name);
      return;
    }
    setOpen(false);
    go(type === 'user' ? `/profile/${item.id}` : `/series/${item.id}`);
  };

  const row = (item, onClick, Icon) => (
    <button type="button" className="gs-row-main" onClick={onClick}>
      {Icon ? <span className="gs-icon"><Icon size={18} /></span> : <Avatar src={item.avatar} name={item.name} />}
      <span className="gs-info">
        <strong>{item.name}</strong>
        {item.username && <small>@{item.username}</small>}
      </span>
    </button>
  );

  // const showPanel = inline || (open && q.length > 0);

  return (
    <div className={`gs ${inline ? 'gs-inline' : ''}`} ref={boxRef}>
      <div className="gs-bar">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          placeholder="Search people, posts, skills, and series..."
          aria-label={`Search ${typeLabel}`}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); closeSkill(); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && items.length) select(items[0]);
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        {query && (
          <button type="button" className="gs-clear" aria-label="Clear search"
            onClick={() => { setQuery(''); closeSkill(); }}>
            <X size={14} />
          </button>
        )}
      </div>

      {showPanel && (
        <div className="gs-panel">
          <div className="gs-tabs" role="tablist">
            {TYPES.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={type === t.id}
                className={type === t.id ? 'active' : ''}
                onClick={() => { setType(t.id); closeSkill(); }}>
                {t.label}
              </button>
            ))}
          </div>

          {textView ? (
            <>
              <button type="button" className="gs-back" onClick={closeSkill}>
                <ArrowLeft size={14} /> Back
              </button>
              <p className="gs-note">{textView.title}</p>
              {textView.loading && <SkillLoader size="sm" label="Opening post..." />}
              {textView.message && <p className="gs-note">{textView.message}</p>}
              {textView.docUrl && (
                <a className="gs-back" href={textView.docUrl} target="_blank" rel="noopener noreferrer">
                  Open document
                </a>
              )}
            </>
          ) : skillView ? (
            <>
              <button type="button" className="gs-back" onClick={closeSkill}>
                <ArrowLeft size={14} /> Posts on {skillView.skill.name}
              </button>
              {skillView.loading && <SkillLoader size="sm" label="Loading posts..." />}
              {skillView.error && <p className="gs-note error">{skillView.error}</p>}
              {!skillView.loading && !skillView.error && skillView.posts.length === 0 && (
                <p className="gs-note">No posts for this skill yet.</p>
              )}
              {skillView.posts.map((p) => (
                <div key={p.id} className="gs-row">
                  {row({ name: p.caption || p.title || 'Post' }, () => openResult(p, p.caption || p.title || 'Post'), FileText)}
                </div>
              ))}
            </>
          ) : (
            <>
              {!active && <p className="gs-note">Type at least 2 letters.</p>}
              {loading && <SkillLoader size="sm" label={`Searching ${typeLabel}...`} />}
              {error && <p className="gs-note error">{error}</p>}
              {active && !loading && !error && items.length === 0 && (
                <p className="gs-note">No {typeLabel} found for “{q}”.</p>
              )}
              {items.map((item) => {
                const status = statusMap[String(item.id)]?.status ?? 'none';
                return (
                  <div key={item.id} className="gs-row">
                    {row(item, () => select(item), ICONS[type])}
                    {showConnect && type === 'user' && statusReady && (
                      <button type="button"
                        className={`gs-connect ${status === 'pending' || status === 'connected' ? 'on' : ''}`}
                        onClick={() => toggle(item)}>
                        {CONNECT_LABEL[status]}
                      </button>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
