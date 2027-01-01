import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Play, Grid3x3, Film, FileText, GraduationCap, School, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { authService } from '../../services/authService.js';
import { profileService } from '../../services/profileService.js';
import { homePostService } from '../../services/homePostService.js';
import { userProfileService, formatGender } from '../../services/userProfileService.js';
import './Userprofilepage.css';
import { navigate as go } from '../../utils/navigate.js';
import { useConnections } from '../hooks/useConnections.js';
import SkillLoader from '../shared/SkillLoader.jsx';
import { imageSrc, videoPoster } from '../../utils/media.js';

function getUserIdFromPath() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[0] === 'profile' ? parts[1] : null;
}

function Avatar({ src, name, size = 90 }) {
  const [err, setErr] = useState(false);
  const initials = (name || 'U').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return err || !src ? (
    <div className="up-avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials}</div>
  ) : (
    <img className="up-avatar" src={src} alt={name} style={{ width: size, height: size }} onError={() => setErr(true)} />
  );
}

function PhotoViewer({ src, name, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="up-viewer" role="dialog" aria-modal="true" aria-label="Profile photo" onClick={onClose}>
      <button type="button" className="up-viewer-close" onClick={onClose} aria-label="Close" autoFocus>
        <X size={24} />
      </button>
      <img
        className="up-viewer-img"
        src={src}
        alt={name}
        onClick={(e) => e.stopPropagation()}
      />
    </div>,
    document.body
  );
}

const CONNECT_LABEL = { none: '+ Connect', pending: 'Requested', incoming: 'Accept', connected: 'Connected' };

function SkillGroup({ title, items }) {
  if (!items?.length) return null;
  return (
    <div className="up-skill-group">
      <h3 className="up-skill-title">{title}</h3>
      <div className="up-skills-row">
        {items.map((s) => <span key={s} className="up-skill">{s}</span>)}
      </div>
    </div>
  );
}
function Thumb({ src, eager }) {
  const [state, setState] = useState(src ? 'loading' : 'error');

  return (
    <span className={`up-thumb ${state === 'loading' ? 'is-loading' : ''}`}>
      {state === 'error' ? (
        <Film size={24} aria-hidden="true" />
      ) : (
        <img
          src={src}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('done')}
          onError={() => setState('error')}
        />
      )}
    </span>
  );
}

export default function UserProfilePage() {
  const authUser = authService.getCurrentUser();
  const me = authUser?.id ?? authUser?.userId ?? authUser?._id ?? null;

  const [userId, setUserId] = useState(getUserIdFromPath());
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('posts');
  const [orgs, setOrgs] = useState({});
  const [msgNotice, setMsgNotice] = useState('');
  const [showPhoto, setShowPhoto] = useState(false);

  const { statusMap, statusReady, toggle } = useConnections(me);
  const status = statusMap[String(userId)]?.status ?? 'none';


  // Re-read id if hash changes while this page is mounted
  useEffect(() => {
    const sync = () => setUserId(getUserIdFromPath());
    window.addEventListener('popstate', sync);
    window.addEventListener('navigated', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('navigated', sync);
    };
  }, []);

  // Viewing yourself -> go to your own profile page
  useEffect(() => {
    if (userId && me != null && String(userId) === String(me)) go('/profile');
  }, [userId, me]);
  useEffect(() => { setMsgNotice(''); }, [status, userId]);
  // Load profile + posts + connection status
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setProfile(null);
    setPosts([]);
    setPostsLoading(true);
    setOrgs({});
    setShowPhoto(false);

    (async () => {
      try {
        // Posts alag load thay, profile ene rokay nahi
        const postsPromise = userProfileService
          .getUserPosts(userId)
          .then((raw) =>
            raw
              .map((p) =>
                homePostService._normalisePost({
                  ...p,
                  userId: p.userId ?? userId,
                  user: p.user ? { ...p.user, id: p.user.id ?? p.userId ?? userId } : { id: userId },
                })
              )
              .map((p) => ({
                ...p,
                creator: { ...(p.creator || {}), id: p.creator?.id ?? userId },
              }))
          )
          .catch(() => []);

        postsPromise.then((list) => {
          if (cancelled) return;
          setPosts(list);
          setPostsLoading(false);
        });

        const [profRes, connCount, details, college, school] = await Promise.all([
          userProfileService.getUserProfile(userId).catch(() => null),
          userProfileService.getConnectionsCount(userId).catch(() => null),
          userProfileService.getProfileDetails(userId).catch(() => null),
          profileService.getUserCollege(userId).catch(() => null),
          profileService.getUserSchool(userId).catch(() => null),
        ]);
        if (cancelled) return;

        // Profile API fail thay to j posts ni raah jovi
        const c = profRes ? null : (await postsPromise)[0]?.creator;
        if (cancelled) return;
        const base =
          profRes ??
          (c
            ? {
              id: c.id,
              name: c.name || c.username || 'User',
              username: c.username || '',
              avatar: c.avatar || '',
              bio: '',
              field: c.field,
              connectionsCount: null,
              skills: null,
            }
            : null);

        if (!base) throw new Error('User profile not found');

        const allSkills = details
          ? [...new Set([...details.learning, ...details.expertise, ...details.curiosity, ...details.skills])]
          : base.skills ?? [];

        const prof = {
          ...base,
          college,
          school,
          field: details?.primaryRole ?? base.field,
          connectionsCount: connCount ?? base.connectionsCount ?? null,
          roles: details?.roles ?? [],
          learning: details?.learning ?? [],
          expertise: details?.expertise ?? [],
          curiosity: details?.curiosity ?? [],
          skills: allSkills,
        };
        setProfile(prof);

        // identity orgs (needs that user's userIdentityId)
        const uid = details?.userIdentityId ?? details?.primaryIdentityId; // ⚠️ see note below
        if (uid != null) {
          profileService
            .getPublicIdentityOrgs(uid)
            .then((list) => {
              if (cancelled) return;
              setOrgs(list.reduce((a, o) => ((a[o.category] ??= []).push(o.name), a), {}));
            })
            .catch(() => { });
        }
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not load profile');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [userId, me]);

  const handleMessage = () => {
    setMsgNotice('');

    if (status !== 'connected') {
      setMsgNotice(
        status === 'pending'
          ? 'Your connection request is pending. You can message once it is accepted.'
          : status === 'incoming'
            ? 'Accept their connection request first, then you can message.'
            : 'Connect with this person first, then you can message.'
      );
      return;
    }

    try {
      sessionStorage.setItem(
        'evolv-chat-with',
        JSON.stringify({
          userId,
          name: profile?.name || profile?.username || 'User',
          username: profile?.username || '',
          avatarUrl: profile?.avatar || '',
        })
      );
    } catch { /* ignore */ }

    go('/messages');
    window.dispatchEvent(new Event('navigated'));
  };

  const openPost = (post) => {
    const type = post.media?.type;

    if (type === 'document' && post.media?.src) {
      sessionStorage.setItem('evolv-doc-start', String(post.id));
      sessionStorage.setItem('evolv-doc-back', `/profile/${userId}`);
      sessionStorage.setItem('evolv-doc-owner', String(userId));
      go('/document');
      return;
    }

    const isVideo = type === 'video';
    if (!isVideo && type !== 'image') return;

    // Only the posts of the same kind, so swiping stays inside this profile
    const list = posts.filter(
      (p) =>
        (p.media?.type === 'video' || p.media?.type === 'image') &&
        String(p.creator?.id) === String(userId)
    );

    sessionStorage.setItem('evolv-list-posts', JSON.stringify(list));
    sessionStorage.setItem(isVideo ? 'evolv-reel-start' : 'evolv-image-start', String(post.id));
    sessionStorage.setItem(isVideo ? 'evolv-reel-back' : 'evolv-image-back', `/profile/${userId}`);
    go(isVideo ? '/shortVideo' : '/image');
  };

  const goBack = () => (window.history.length > 1 ? window.history.back() : go('/home'));

  const shownPosts =
    tab === 'reels' ? posts.filter((p) => p.media?.type === 'video') : posts;

  return (
    <div className="up-page">
      <header className="up-header">
        <button type="button" className="up-back" onClick={goBack} aria-label="Go back">
          <ArrowLeft size={22} />
        </button>
        <h1 className="up-header-title">
          {profile?.username ? `@${profile.username}` : profile?.name || 'Profile'}
        </h1>      </header>

      <main className="up-body">
        {loading && <SkillLoader label="Loading profile..." />}
        {!loading && error && <p className="up-note up-error">{error}</p>}

        {!loading && !error && profile && (
          <>
            {/* Top: avatar + stats */}
            <section className="up-top">
              <button
                type="button"
                className="up-avatar-btn"
                onClick={() => setShowPhoto(true)}
                disabled={!profile.avatar}
                aria-label="View profile photo"
              >
                <Avatar src={profile.avatar} name={profile.name} size={90} />
              </button>
              <div className="up-stats">
                <div><strong>{postsLoading ? '–' : posts.length}</strong><span>Posts</span></div>
                <div
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => go(`/connections/${userId}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter') go(`/connections/${userId}`); }}
                  aria-label="View connections"
                >
                  <strong>{profile.connectionsCount ?? '–'}</strong><span>Connections</span>
                </div>
                <div><strong>{profile.skills ? profile.skills.length : '0'}</strong><span>Skills</span></div>
              </div>
            </section>

            {/* Name / bio */}
            <section className="up-info">
              <h2 className="up-name">{profile.name}</h2>
              <p className="up-field">
                {profile.field}
                {formatGender(profile.gender) && ` · ${formatGender(profile.gender)}`}
              </p>
              {profile.roles?.length > 1 && (
                <div className="up-skills-row">
                  {profile.roles.map((r) => <span key={r} className="up-skill">{r}</span>)}
                </div>
              )}
              {profile.college?.name && (
                <p className="up-field" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <GraduationCap size={14} aria-hidden="true" />
                  {profile.college.name}
                </p>
              )}
              {profile.school?.name && (
                <p className="up-field" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <School size={14} aria-hidden="true" />
                  {profile.school.name}
                </p>
              )}
              {Object.entries(orgs).map(([category, names]) => (
                <div key={category} className="up-skill-group">
                  <h3 className="up-skill-title">{category}</h3>
                  <div className="up-skills-row">
                    {names.map((n) => <span key={n} className="up-skill">{n}</span>)}
                  </div>
                </div>
              ))}
              {profile.bio && <p className="up-bio">{profile.bio}</p>}
            </section>

            {/* Actions */}
            <section className="up-actions">
              <button
                type="button"
                className={`up-btn ${status === 'none' || status === 'incoming' ? 'primary' : ''}`}
                onClick={() => toggle({ id: userId, name: profile.name })}
                disabled={!statusReady}
              >
                {CONNECT_LABEL[status]}
              </button>
              <button type="button" className="up-btn" onClick={handleMessage}>
                Message
              </button>
            </section>

            {msgNotice && (
              <p role="alert" style={{ margin: '8px 0 0', fontSize: 13, color: '#aa45f5', fontWeight: 600 }}>
                {msgNotice}
              </p>
            )}
            {/* Skills */}
            {profile.skills?.length > 0 && (() => {
              const grouped = new Set([
                ...profile.learning,
                ...profile.expertise,
                ...profile.curiosity,
              ]);
              const other = profile.skills.filter((s) => !grouped.has(s));

              return (
                <section className="up-skills">
                  <SkillGroup title="Currently learning" items={profile.learning} />
                  <SkillGroup title="Areas of expertise" items={profile.expertise} />
                  <SkillGroup title="Curious about" items={profile.curiosity} />
                  <SkillGroup title="Other skills" items={other} />
                </section>
              );
            })()}

            {/* Tabs */}
            <nav className="up-tabs" role="tablist">
              <button role="tab" aria-selected={tab === 'posts'} className={tab === 'posts' ? 'active' : ''} onClick={() => setTab('posts')}>
                <Grid3x3 size={20} />
              </button>
              <button role="tab" aria-selected={tab === 'reels'} className={tab === 'reels' ? 'active' : ''} onClick={() => setTab('reels')}>
                <Film size={20} />
              </button>
            </nav>

            {/* Grid */}
            <div className="up-grid">
              {shownPosts.map((p, i) => {
                const type = p.media?.type;
                const src = p.media?.src;

                return (
                  <button key={p.id} type="button" className="up-tile" onClick={() => openPost(p)}>
                    {type === 'video' ? (
                      <>
                        {/* <video> nahi, fakt poster image */}
                        <Thumb
                          key={src}
                          src={p.media.poster || (src ? videoPoster(src, 400) : '')}
                          eager={i < 9}
                        />
                        <span className="up-tile-badge"><Play size={12} fill="currentColor" /></span>
                      </>
                    ) : type === 'image' && src ? (
                      <Thumb key={src} src={imageSrc(src, 400)} eager={i < 9} />
                    ) : type === 'document' ? (
                      <div className="up-tile-doc">
                        <FileText size={26} />
                        <span
                          className="up-tile-doc-view"
                          style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: '#aa45f5', color: '#fff' }}
                        >
                          View
                        </span>
                      </div>
                    ) : (
                      <div className="up-tile-text">
                        <FileText size={18} />
                        <span>{p.caption || 'Post'}</span>
                      </div>
                    )}
                  </button>
                );
              })}
              {postsLoading && <SkillLoader size="sm" label="Loading posts..." />}
              {!postsLoading && shownPosts.length === 0 && <p className="up-note">No posts yet.</p>}
            </div>
          </>
        )}
      </main>
      {showPhoto && profile?.avatar && (
        <PhotoViewer
          src={profile.avatar}
          name={profile.name}
          onClose={() => setShowPhoto(false)}
        />
      )}
    </div >
  );
}
