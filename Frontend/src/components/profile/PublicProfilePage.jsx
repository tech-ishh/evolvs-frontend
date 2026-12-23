import React, { useEffect, useState } from 'react';
import { navigate } from '../../utils/navigate.js';
import './PublicProfilePage.css';
import { profileService } from '../../services/profileService.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// "IN" -> { name: "India", flag: "🇮🇳" }
function getCountry(code) {
  if (!code || String(code).length !== 2) return null;
  const cc = String(code).toUpperCase();
  let name = cc;
  try {
    name = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc;
  } catch { /* keep code */ }
  const flag = String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0)));
  return { name, flag };
}

// Primary identity first, else the first one
function getRole(identities) {
  if (!Array.isArray(identities) || identities.length === 0) return '';
  const primary = identities.find((i) => i?.isPrimary) ?? identities[0];
  return primary?.name ?? '';
}

// Accepts several possible backend shapes
const getCollegeName = (data) => {
  const c = data?.college ?? data?.profile?.college ?? null;
  if (!c) return data?.profile?.collegeName ?? '';
  return typeof c === 'string' ? c : c.name ?? c.collegeName ?? '';
};

// Skill can be a string or an object like { name: "Python" }
const skillName = (s) => (typeof s === 'string' ? s : s?.name ?? s?.skillName ?? '');

function formatCount(n) {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(v);
}

function SkillChips({ title, items }) {
  const names = (items || []).map(skillName).filter(Boolean);
  if (names.length === 0) return null;
  return (
    <section className="pub-card">
      <h2 className="pub-title">{title}</h2>
      <div className="pub-chips">
        {names.map((n) => <span key={n} className="pub-chip">{n}</span>)}
      </div>
    </section>
  );
}

export default function PublicProfilePage({ username }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [identities, setIdentities] = useState([]);
  const [learning, setLearning] = useState([]);
  const [curious, setCurious] = useState([]);
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState('posts'); // 'posts' | 'reels'
  const [college, setCollege] = useState('');
  const [identityOrgs, setIdentityOrgs] = useState({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setProfile(null);
    setStats(null);
    setIdentities([]);
    setCollege('');
    setLearning([]);
    setCurious([]);
    setPosts([]);
    setIdentityOrgs({});

    fetch(`${API_BASE_URL}/api/profile/public/${encodeURIComponent(username)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data?.message || 'Profile not found');
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setProfile(data?.profile ?? null);
        setStats(data?.statistics ?? null);
        setIdentities(data?.identities ?? []);
        setCollege(getCollegeName(data));

        // ⚠️ Adjust these keys to match what your backend returns
        setLearning(data?.skills?.learning ?? data?.learning ?? data?.currentlyLearning ?? []);
        setCurious(data?.skills?.curious ?? data?.curious ?? data?.curiousAbout ?? []);
        setPosts(data?.posts ?? data?.recentPosts ?? []);
        // identity-orgs for the primary identity
        const list = data?.identities ?? [];
        const primary = list.find((i) => i?.isPrimary) ?? list[0];
        const userIdentityId = primary?.userIdentityId ?? primary?.id; // ⚠️ confirm key in Network tab
        if (userIdentityId != null) {
          profileService
            .getPublicIdentityOrgs(userIdentityId)
            .then((orgs) => {
              if (cancelled) return;
              setIdentityOrgs(
                orgs.reduce((acc, o) => ((acc[o.category] ??= []).push(o.name), acc), {})
              );
            })
            .catch(() => { /* none saved */ });
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [username]);

  useEffect(() => {
    if (profile) document.title = `${profile.fullName} (@${profile.username}) | EVOLV`;
  }, [profile]);

  if (loading) {
    return <div className="pub-page"><div className="pub-state">Loading profile…</div></div>;
  }
  if (error || !profile) {
    return (
      <div className="pub-page">
        <div className="pub-state">
          <p>{error || 'Profile not found'}</p>
          <button className="pub-btn primary" onClick={() => navigate('/')}>Go to EVOLV</button>
        </div>
      </div>
    );
  }

  const initials = (profile.fullName || 'U')
    .split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const country = getCountry(profile.countryCode);
  const role = getRole(identities);
  const totalPosts = Number(stats?.totalPosts) || 0;

  const mediaOf = (p) => (Array.isArray(p?.media) ? p.media[0] : p?.media);
  const isReel = (p) =>
    /video|reel/i.test(`${p?.type} ${p?.postType} ${p?.mediaType} ${mediaOf(p)?.mediaType}`);
  const visiblePosts = tab === 'reels' ? posts.filter(isReel) : posts;

  const goBack = () => {
    if (window.history.length > 1) window.history.back();
    else navigate('/');
  };

  return (
    <div className="pub-page">
      <header className="pub-topbar">
        <button className="pub-back" onClick={goBack} aria-label="Go back">←</button>
        <span className="pub-handle">@{profile.username}</span>
        <button className="pub-btn primary small" onClick={() => navigate('/signup')}>Sign up</button>
      </header>

      <main className="pub-layout">
        <aside className="pub-card pub-profile">
          <div className="pub-cover" />
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt={profile.fullName} className="pub-avatar" />
          ) : (
            <div className="pub-avatar pub-initials">{initials}</div>
          )}

          <h1 className="pub-name">{profile.fullName}</h1>
          <p className="pub-user">@{profile.username}</p>

          <div className="pub-meta">
            {role && <span>🎓 {role}</span>}
            {college && <span>🏫 {college}</span>}
            {country && <span>{country.flag} {country.name}</span>}
          </div>
          {profile.bio && <p className="pub-bio">{profile.bio}</p>}

          <div className="pub-stats">
            {[
              ['Posts', totalPosts],
              ['Connections', stats?.totalConnections],
              ['Skills', stats?.totalSkills],
            ].map(([label, value]) => (
              <div key={label}>
                <strong>{formatCount(value)}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="pub-actions">
            <button className="pub-btn primary" onClick={() => navigate('/signup')}>
              Join EVOLV to connect
            </button>
            <button className="pub-btn" onClick={() => navigate('/login')}>
              Log in to message
            </button>
          </div>
        </aside>

        <div className="pub-content">
          {Object.entries(identityOrgs).map(([category, names]) => (
            <SkillChips key={category} title={category} items={names} />
          ))}
          <SkillChips title="Currently learning" items={learning} />
          <SkillChips title="Curious about" items={curious} />

          <section className="pub-card">
            <div className="pub-tabs" role="tablist">
              {[['posts', 'All posts'], ['reels', 'Short videos']].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id}
                  className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>

            {visiblePosts.length > 0 ? (
              <div className="pub-grid">
                {visiblePosts.map((p, i) => {
                  const m = mediaOf(p);
                  const poster = p?.thumbnailUrl || m?.thumbnailUrl;
                  const src = poster || p?.mediaUrl || m?.mediaUrl || p?.imageUrl || p?.url;
                  return (
                    <button key={p?.id ?? i} className="pub-tile"
                      onClick={() => navigate('/signup')} aria-label="View post">
                      {src && (isReel(p) && !poster
                        ? <video src={src} muted preload="metadata" />
                        : <img src={src} alt="" loading="lazy" />)}
                      {isReel(p) && <span className="pub-play">▶</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="pub-empty">
                {totalPosts > 0 && posts.length === 0 ? (
                  <>
                    <h3>See what {profile.fullName} is sharing</h3>
                    <p>Join EVOLV to view their posts.</p>
                    <button className="pub-btn primary" onClick={() => navigate('/signup')}>
                      Join EVOLV
                    </button>
                  </>
                ) : (
                  <p>{tab === 'reels' ? 'No short videos yet.' : 'No posts yet.'}</p>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}