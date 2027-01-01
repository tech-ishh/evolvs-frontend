import React, { useEffect, useState } from 'react';
import {
  Bookmark, Heart, Sparkles, CheckCircle2, MessageCircle, Share2, Play, FileText,
} from 'lucide-react';
import { HomeSidebar, HomeHeader, RightSidebar } from '../home/HomePage.jsx';
import { authService } from '../../services/authService.js';
import getProfile from '../../services/getProfile.js';
import { navigate } from '../../utils/navigate.js';
import BookmarkEmpty from './BookmarkEmpty.jsx';
import './BookmarkPage.css';

// Sample data: replace with the bookmark API later
const SAMPLE_POSTS = [
  // {
  //   id: 1, name: 'vaishuuu', date: '12/11/2026', skill: 'Python', type: 'photo',
  //   caption: 'GDP chart I made while learning data visualisation.',
  //   appreciate: 12, helpful: 5, learned: 8, comments: 3,
  // },
  // {
  //   id: 2, name: 'kumkum_12', date: '14/12/2026', skill: 'Photography', type: 'video',
  //   caption: 'How to frame a shot using yellow tones.',
  //   appreciate: 7, helpful: 2, learned: 4, comments: 1,
  // },
  // {
  //   id: 3, name: 'evolvs_learner', date: '18/12/2026', skill: 'Physics', type: 'document',
  //   caption: "Short notes on Coulomb's law.", fileName: 'coulombs-law-notes.pdf',
  //   appreciate: 9, helpful: 11, learned: 6, comments: 0,
  // },
];

const FILTERS = [
  ['all', 'All'], ['photo', 'Photos'], ['video', 'Videos'], ['document', 'Documents'],
];

const REACTIONS = [
  ['appreciate', 'Appreciate', Heart],
  ['helpful', 'Helpful', Sparkles],
  ['learned', 'Learned', CheckCircle2],
];

function Attachment({ post }) {
  if (post.type === 'document') {
    return (
      <div className="bm-doc">
        <FileText size={32} aria-hidden="true" />
        <div>
          <strong>{post.fileName}</strong>
          <span>Document attachment</span>
        </div>
      </div>
    );
  }
  return (
    <div className={`bm-media bm-media--${post.type}`}>
      {post.type === 'video'
        ? <span className="bm-play"><Play size={24} fill="currentColor" /></span>
        : <span>Photo preview</span>}
    </div>
  );
}

function SavedPost({ post, onRemove }) {
  const [mine, setMine] = useState({});

  return (
    <article className="bm-card">
      <header className="bm-card-head">
        <span className="bm-avatar">{post.name[0].toUpperCase()}</span>
        <div className="bm-who">
          <strong>{post.name}</strong>
          <span>{post.date}</span>
        </div>
        <button type="button" className="bm-remove" onClick={() => onRemove(post.id)}
          aria-label="Remove bookmark" title="Remove bookmark">
          <Bookmark size={20} fill="currentColor" />
        </button>
      </header>

      <span className="bm-tag">{post.skill}</span>
      <p className="bm-caption">{post.caption}</p>
      <Attachment post={post} />

      <footer className="bm-actions">
        {REACTIONS.map(([key, label, Icon]) => (
          <button type="button" key={key}
            className={`bm-act ${mine[key] ? `on-${key}` : ''}`}
            onClick={() => setMine((m) => ({ ...m, [key]: !m[key] }))}
            aria-pressed={Boolean(mine[key])} aria-label={label} title={label}>
            <Icon size={20} />
            {post[key] + (mine[key] ? 1 : 0)}
          </button>
        ))}
        <button type="button" className="bm-act" aria-label="Comments">
          <MessageCircle size={20} />{post.comments}
        </button>
        <button type="button" className="bm-act" aria-label="Share">
          <Share2 size={20} />
        </button>
      </footer>
    </article>
  );
}

export default function BookmarkPage() {
  const user = authService.getCurrentUser();
  const [profile, setProfile] = useState(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [posts, setPosts] = useState(SAMPLE_POSTS);
  const [filter, setFilter] = useState('all');
  const [removed, setRemoved] = useState(null);

  useEffect(() => {
    getProfile.getProfile().then(setProfile).catch(() => { });
  }, []);

  const visible = posts.filter((p) => filter === 'all' || p.type === filter);

  const remove = (id) => {
    setRemoved(posts.find((p) => p.id === id));
    setPosts((list) => list.filter((p) => p.id !== id));
  };

  const undo = () => {
    setPosts((list) => [...list, removed].sort((a, b) => a.id - b.id));
    setRemoved(null);
  };
  const explore = () => {
    navigate('/home');
    window.dispatchEvent(new Event('navigated'));
  };

  if (!user) return null;

  return (
    <div className="hp-layout">
      <HomeSidebar user={user} activeNav="bookmark"
        isSidebarOpen={leftOpen} setIsSidebarOpen={setLeftOpen} />

      <div className="hp-feed-column">
        {/* <HomeHeader
          user={user}
          profileAvatar={profile?.avatarUrl}
          profileName={profile?.username}
          onOpenSidebar={() => setLeftOpen(true)}
          onOpenRightSidebar={() => setRightOpen(true)}
          onRefresh={() => { setPosts(SAMPLE_POSTS); setRemoved(null); }}
          refreshing={false}
        /> */}

        <main className="hp-feed">
          <div className="bm-wrap">
            {removed && (
              <div className="bm-undo" role="status">
                Bookmark removed
                <button type="button" onClick={undo}>Undo</button>
              </div>
            )}

            {posts.length === 0 ? (
              <BookmarkEmpty onExplore={explore} />
            ) : (
              <>
                <section className="bm-hero">
                  <Bookmark size={28} aria-hidden="true" />
                  <div>
                    <h1>Your Bookmarks</h1>
                    <p>Posts you save are kept here, so you can come back and learn anytime.</p>
                  </div>
                </section>

                <div className="bm-filters">
                  {FILTERS.map(([key, label]) => (
                    <button type="button" key={key}
                      className={filter === key ? 'active' : ''}
                      onClick={() => setFilter(key)}
                      aria-pressed={filter === key}>
                      {label} ({posts.filter((p) => key === 'all' || p.type === key).length})
                    </button>
                  ))}
                </div>

                {visible.length === 0 ? (
                  <div className="bm-empty"><p>Nothing saved in this category yet.</p></div>
                ) : (
                  visible.map((p) => <SavedPost key={p.id} post={p} onRemove={remove} />)
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <RightSidebar user={user} isOpen={rightOpen} onClose={() => setRightOpen(false)} />
    </div>
  );
}