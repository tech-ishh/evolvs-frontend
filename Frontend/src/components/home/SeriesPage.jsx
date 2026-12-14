import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Layers, Menu, LayoutDashboard } from 'lucide-react';
import {
  HomeSidebar,
  RightSidebar,
  FeedPost,
  setHomeMediaList,
} from './HomePage.jsx';
import CommentPanel from '../shared/CommentPanel.jsx';
import { authService } from '../../services/authService.js';
import { seriesService } from '../../services/seriesService.js';
import { homePostService, postSkillCache } from '../../services/homePostService.js';
import { getProfile } from '../../services/getProfile.js';
import {
  getPostReactions,
  getPostLearned,
  normaliseReactions,
  getCachedFlags,
} from '../../services/reactionTotals.js';
import { navigate } from '../../utils/navigate.js';

const CSS = `
/* ===== Header ===== */
.sr-header {
  display: flex; align-items: center; gap: 12px;
  margin: 10px 0 0; padding: 0 16px;
  width: 100%; box-sizing: border-box;
}
.sr-back {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  padding: 8px 14px; border: 1px solid #e5e1eb; border-radius: 20px;
  background: #fff; color: #2d1b4e; font-size: 14px; font-weight: 600; cursor: pointer;
  transition: border-color .2s, color .2s, transform .15s;
}
.sr-back:hover { border-color: #7c3aed; color: #7c3aed; transform: translateX(-2px); }
.sr-header-title {
  flex: 1; min-width: 0; margin: 0; font-size: 17px; font-weight: 700; color: #2d1b4e;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ===== Feed column: full width + centered content ===== */
.sr-feed {
  display: flex; flex-direction: column; align-items: stretch;
  gap: 14px;
  overflow-y: auto;     
  padding: 16px 16px 40px;  
}
.sr-feed > * {
  width: 100%;
  max-width: 640px;
  margin-left: auto; margin-right: auto;
  box-sizing: border-box;
  flex-shrink: 0; 
}

/* ===== Hero ===== */
.sr-hero {
  position: relative; overflow: hidden;
  flex-shrink: 0;            
  min-height: max-content;
  background: linear-gradient(135deg, #f6f0ff 0%, #ece0ff 100%);
  border: 1px solid rgba(124, 58, 237, .18);
  border-radius: 18px; padding: 20px;
  box-shadow: 0 6px 20px rgba(124, 58, 237, .08);
}
.sr-hero::after {
  content: ''; position: absolute; right: -40px; top: -40px;
  width: 140px; height: 140px; border-radius: 50%;
  background: rgba(124, 58, 237, .08); pointer-events: none;
}
.sr-hero-top { display: flex; align-items: center; gap: 14px; position: relative; z-index: 1; }
.sr-hero-icon {
  width: 48px; height: 48px; border-radius: 14px; flex-shrink: 0;
  background: linear-gradient(135deg, #8b5cf6, #7c3aed); color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 14px rgba(124, 58, 237, .35);
}
.sr-hero-text { min-width: 0; }
.sr-hero-label { margin: 0 0 2px; font-size: 11px; font-weight: 700; letter-spacing: .08em;
  color: #7c3aed; text-transform: uppercase; }
.sr-hero-name { margin: 0; font-size: 20px; font-weight: 800; color: #2d1b4e; word-break: break-word; line-height: 1.25; }
.sr-hero-sub { margin: 4px 0 0; font-size: 13px; color: #8b7aa3; }

.sr-chips-label { margin: 16px 0 8px; font-size: 12px; font-weight: 600; color: #6b5b80; position: relative; z-index: 1; }
.sr-chips { display: flex; flex-wrap: wrap; gap: 8px; position: relative; z-index: 1; }
.sr-chip {
  min-width: 70px; padding: 7px 14px; border-radius: 20px;
  border: 1.5px solid #d8c7f5; background: #fff; color: #7c3aed;
  font-size: 13px; font-weight: 700; cursor: pointer;
  transition: all .2s ease;
}
.sr-chip:hover { background: #7c3aed; color: #fff; border-color: #7c3aed; transform: translateY(-1px); }

/* ===== Part wrapper ===== */
.sr-part-wrap { scroll-margin-top: 12px; flex-shrink: 0; }

/* ===== States ===== */
.sr-state { text-align: center; padding: 48px 16px; color: #8b7aa3; font-size: 14px; }
.sr-state.error { color: #dc2626; }
.sr-retry {
  margin-top: 12px; padding: 9px 18px; border: none; border-radius: 20px;
  background: #7c3aed; color: #fff; font-weight: 600; cursor: pointer;
}
.sr-end { text-align: center; font-size: 12px; color: #8b7aa3; padding: 8px 0 24px; }

/* ===== Mobile ===== */
@media (max-width: 767px) {
  .sr-header { padding: 0 4px; }
  .sr-hero { padding: 16px; border-radius: 16px; }
  .sr-hero-name { font-size: 18px; }
  .sr-feed > * { max-width: 100%; }
}
`;

const idFromUrl = () => {
  const m = window.location.pathname.match(/\/series\/(\d+)/);
  return m ? m[1] : null;
};

const goHome = () => {
  const back = sessionStorage.getItem('evolv-series-back') || '/home';
  sessionStorage.removeItem('evolv-series-back');
  navigate(back);
  window.dispatchEvent(new Event('navigated'));
};

export default function SeriesPage({ seriesId: seriesIdProp }) {
  const seriesId = seriesIdProp ?? idFromUrl();
  const user = authService.getCurrentUser();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

  const [series, setSeries] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [openCommentPostId, setOpenCommentPostId] = useState(null);

  const postsRef = useRef([]);
  useEffect(() => { postsRef.current = posts; }, [posts]);

  const pending = useRef(new Set());

  // Guard: login nathi to /login
  useEffect(() => {
    if (!user) navigate('/login');
  }, [user]);

  // ── Load series + posts ──
  useEffect(() => {
    if (!user || !seriesId) return undefined;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const myId = user?.id ?? user?.userId ?? user?._id ?? null;

        const [s, profile] = await Promise.all([
          seriesService.getSeriesById(seriesId),            // GET /api/series/:id
          getProfile.getProfile().catch(() => null),
        ]);
        if (cancelled) return;

        const mapped = (s.rawPosts || []).map((raw, i) => {
          const base = homePostService._normalisePost(raw);
          const isMine =
            myId != null && String(base.creator?.id) === String(myId);

          return {
            ...base,
            tags: base.tags.length ? base.tags : postSkillCache.get(base.id),
            connectionStatus: 'none',
            connectionId: null,
            creator:
              isMine && profile
                ? {
                  ...base.creator,
                  id: myId,
                  avatar: profile.avatarUrl ?? profile.avatar ?? base.creator.avatar,
                }
                : base.creator,
            series: { seriesId: s.id, seriesName: s.name, partNumber: i + 1 },
          };
        });

        // reactions + learned (same as home feed)
        const [reactionResults, learnedResults] = await Promise.all([
          Promise.allSettled(mapped.map((p) => getPostReactions(p.id))),
          Promise.allSettled(mapped.map((p) => getPostLearned(p.id))),
        ]);

        const withReactions = mapped.map((p, i) => {
          const cached = getCachedFlags(p.id);
          const reactions =
            reactionResults[i].status === 'fulfilled'
              ? normaliseReactions(reactionResults[i].value, p.id)
              : { appreciated: cached.appreciated, helpful: cached.helpful };
          const learned =
            learnedResults[i].status === 'fulfilled'
              ? learnedResults[i].value
              : { learned: cached.learned };
          return { ...p, ...reactions, ...learned };
        });

        const named = await homePostService.resolveCreatorNames(withReactions);
        const final = await homePostService.attachCommentCounts(named);
        if (cancelled) return;

        setSeries(s);
        setPosts(final);
      } catch (err) {
        if (cancelled) return;
        console.error('[SeriesPage] load failed:', err);
        setError(err?.message || 'Could not load this series.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [seriesId, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Image / video click par reels viewer ma aa j series ni posts khule
  useEffect(() => {
    setHomeMediaList(posts, null);
  }, [posts]);

  // ── helpers ──
  const patch = useCallback((postId, fn) => {
    setPosts((ps) => ps.map((p) => (String(p.id) === String(postId) ? fn(p) : p)));
  }, []);

  const syncReactions = useCallback(async (postId) => {
    try {
      const r = normaliseReactions(await getPostReactions(postId), postId);
      patch(postId, (p) => ({ ...p, ...r }));
    } catch (e) {
      console.warn('[SeriesPage] syncReactions failed:', e.message);
    }
  }, [patch]);

  const syncLearned = useCallback(async (postId) => {
    try {
      const l = await getPostLearned(postId);
      patch(postId, (p) => ({ ...p, ...l }));
    } catch (e) {
      console.warn('[SeriesPage] syncLearned failed:', e.message);
    }
  }, [patch]);

  const toggleReaction = useCallback(async (postId, flag, countKey, type) => {
    const key = `${type}-${postId}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);

    const snapshot = postsRef.current;
    const current = snapshot.find((p) => String(p.id) === String(postId));
    if (!current) { pending.current.delete(key); return; }

    const was = Boolean(current[flag]);
    patch(postId, (p) => ({
      ...p,
      [flag]: !was,
      [countKey]: Math.max(0, (p[countKey] ?? 0) + (was ? -1 : 1)),
    }));

    try {
      if (was) await homePostService.removeReaction(postId, type);
      else await homePostService.addReaction(postId, type);
      await syncReactions(postId);
    } catch (err) {
      console.error(`[SeriesPage] ${type} failed:`, err.message);
      setPosts(snapshot);
    } finally {
      pending.current.delete(key);
    }
  }, [patch, syncReactions]);

  const handleAppreciate = useCallback(
    (id) => toggleReaction(id, 'appreciated', 'appreciations', 'APPRECIATE'),
    [toggleReaction]
  );
  const handleHelpful = useCallback(
    (id) => toggleReaction(id, 'helpful', 'helpfulCount', 'HELPFUL'),
    [toggleReaction]
  );

  const handleLearned = useCallback(async (postId) => {
    const key = `LEARNED-${postId}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);

    const snapshot = postsRef.current;
    const current = snapshot.find((p) => String(p.id) === String(postId));
    if (!current) { pending.current.delete(key); return; }

    const was = Boolean(current.learned);
    patch(postId, (p) => ({
      ...p,
      learned: !was,
      learnedCount: Math.max(0, (p.learnedCount ?? 0) + (was ? -1 : 1)),
    }));

    try {
      if (was) await homePostService.unmarkLearned(postId);
      else await homePostService.markLearned(postId);
      await syncLearned(postId);
    } catch (err) {
      console.error('[SeriesPage] learned failed:', err.message);
      setPosts(snapshot);
    } finally {
      pending.current.delete(key);
    }
  }, [patch, syncLearned]);

  const handleDiscuss = useCallback((postId) => {
    setOpenCommentPostId(String(postId));
  }, []);

  const handleCommentCountChange = useCallback((postId, delta) => {
    patch(postId, (p) => ({ ...p, comments: Math.max(0, (p.comments ?? 0) + delta) }));
  }, [patch]);

  const handleCommentCountSync = useCallback((postId, count) => {
    patch(postId, (p) => ({ ...p, comments: count }));
  }, [patch]);

  const scrollToPart = (number) => {
    document
      .getElementById(`series-part-${number}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!user) return null;

  return (
    <div className="hp-layout" aria-label="Series page">
      <style>{CSS}</style>

      <HomeSidebar
        user={user}
        activeNav="home"
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <div className="hp-feed-column">
        <header className="sr-header">
          <button
            type="button"
            className="hp-mobile-menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={22} aria-hidden="true" />
          </button>

          <button type="button" className="sr-back" onClick={goHome}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>

          <h1 className="sr-header-title">{series?.name || 'Series'}</h1>

          <button
            type="button"
            className="hp-mobile-filter-btn"
            onClick={() => setIsRightSidebarOpen(true)}
            aria-label="Open learning dashboard"
          >
            <LayoutDashboard size={20} aria-hidden="true" />
          </button>
        </header>

        <main className="hp-feed sr-feed" aria-label="Series posts">
          {loading ? (
            <div className="sr-state" role="status">Loading series...</div>
          ) : error ? (
            <div className="sr-state error" role="alert">
              <p>{error}</p>
              <button type="button" className="sr-retry" onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </button>
            </div>
          ) : (
            <>
              {/* Series hero */}
              <section className="sr-hero">
                <div className="sr-hero-top">
                  <span className="sr-hero-icon"><Layers size={24} aria-hidden="true" /></span>
                  <div className="sr-hero-text">
                    <p className="sr-hero-label">Series</p>
                    <h2 className="sr-hero-name">{series?.name}</h2>
                    <p className="sr-hero-sub">
                      {posts.length} {posts.length === 1 ? 'part' : 'parts'}
                    </p>
                  </div>
                </div>

                {posts.length > 0 && (
                  <>
                    <p className="sr-chips-label">Jump to part</p>
                    <div className="sr-chips" role="navigation" aria-label="Jump to part">
                      {posts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="sr-chip"
                          onClick={() => scrollToPart(p.series.partNumber)}
                        >
                          Part {p.series.partNumber}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </section>

              {posts.length === 0 ? (
                <div className="sr-state" role="status">No posts in this series yet.</div>
              ) : (
                posts.map((post) => (
                  <div
                    key={post.id}
                    id={`series-part-${post.series.partNumber}`}
                    className="sr-part-wrap"
                  >
                    <FeedPost
                      post={post}
                      hideSeriesButton
                      isMostLearned={false}
                      onLike={() => { }}
                      onSave={() => { }}
                      onFollow={() => { }}
                      onAppreciate={handleAppreciate}
                      onHelpful={handleHelpful}
                      onLearned={handleLearned}
                      onDiscuss={handleDiscuss}
                    />
                  </div>
                ))
              )}

              {posts.length > 0 && (
                <p className="sr-end">You've reached the end of this series 🎉</p>
              )}
            </>
          )}
        </main>

        {openCommentPostId && (
          <CommentPanel
            postId={openCommentPostId}
            currentUser={user}
            onClose={() => setOpenCommentPostId(null)}
            onCountChange={handleCommentCountChange}
            onCountSync={handleCommentCountSync}
          />
        )}
      </div>

      <RightSidebar
        user={user}
        isOpen={isRightSidebarOpen}
        onClose={() => setIsRightSidebarOpen(false)}
      />
    </div>
  );
}