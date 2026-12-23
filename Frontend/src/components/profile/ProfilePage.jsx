/**
 * EVOLV — My Profile Page
 *
 * Data sources:
 *   authService.getCurrentUser()           → base user (id, name, email)
 *   getProfile.getProfile()                → GET /api/profile
 *   profileService.getUserSkills()         → GET /api/skills/user-skills
 *   profileService.getUserCuriosity()      → GET /api/skills/curiosity
 *   profileService.getUserIdentities()     → GET /api/user-identities
 *   homePostService.getPosts()             → GET /api/posts (returns [] when not yet implemented)
 *
 * Routing: hash-based (#/profile), consistent with App.jsx
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Home,
  Compass,
  BookOpen,
  Bookmark,
  MessageCircle,
  LogOut,
  Settings,
  Share2,
  Edit3,
  MapPin,
  Briefcase,
  Grid3X3,
  Image as ImageIcon,
  Video,
  FileText,
  Play,
  Heart,
  Menu,
  X,
  Sparkles,
  Target,
  CheckCircle,
  User,
  Check,
  AlertCircle,
  Loader,
  ChevronLeft,
  ChevronRight,
  Info,
  HelpCircle,
  Shield,
  Trash2,
  Download,
  BarChart3,
  Palette,
  Sun,
  Moon,
  Monitor,
  TrendingUp,
  GraduationCap,
  School
} from 'lucide-react';

import { getProfile } from "../../services/getProfile.js";
import { authService } from '../../services/authService.js';
import { profileService } from '../../services/profileService.js';
import { homePostService } from '../../services/homePostService.js';
import { connectionService } from '../../services/connectionService.js';
import socketService from '../../services/socketService.js';
import CommentPanel from '../shared/CommentPanel.jsx';
import { CURIOSITY_DOMAINS } from '../onboarding/onboardingData.js';
import { sumReactionTotals } from '../../services/reactionTotals.js';
import useTheme from '../hooks/useTheme.js';
import './ProfilePage.css';
import { navigate } from '../../utils/navigate.js';
import { learnedService } from '../../services/learnedService.js';
import { buildProfileShareUrl } from '../../utils/shareLink.js';
import { formatGender } from '../../services/userProfileService.js';
import InfoTip from '../info/InfoTip.jsx';
import { usePostReactions } from '../hooks/usePostReactions.js';
import { imageSrc, videoPoster, mergeById } from '../../utils/media.js';

function openMyPost(postId, tab) {
  const filterMap = { images: 'image', reels: 'video', all: 'all', };
  sessionStorage.setItem('evolv-myposts-start', String(postId));
  sessionStorage.setItem('evolv-myposts-filter', filterMap[tab] || 'all');
  sessionStorage.setItem('evolv-myposts-back', '/profile');
  navigate('/my-posts');
}
// ─── Sidebar nav items ───────────────────────────────────────────────────────
const MAIN_NAV = [
  { id: 'home', label: 'Home', icon: Home, href: '/home' },
  { id: 'discover', label: 'Discover', icon: Compass, href: '/discover' },
  { id: 'mylearning', label: 'My Learning', icon: BookOpen, href: '/learning' },
  // { id: 'saved', label: 'Saved', icon: Bookmark, href: '/saved' },
];

const COMMUNITY_NAV = [
  { id: 'messages', label: 'Messages', icon: MessageCircle, href: '/messages' },
];

// ─── Avatar component ─────────────────────────────────────────────────────────
function Avatar({ src, name, size = 40, className = '', style = {} }) {
  const [err, setErr] = useState(false);
  const initials = (name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (err || !src) {
    return (
      <div
        className={`pp-avatar-fallback ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.38, ...style }}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name || 'User avatar'}
      className={`pp-avatar-img ${className}`}
      style={{ width: size, height: size, ...style }}
      onError={() => setErr(true)}
    />
  );
}

// ─── Profile Sidebar ─────────────────────────────────────────────────────────
function ProfileSidebar({ user, profile, isSidebarOpen, setIsSidebarOpen }) {
  const handleNavClick = (href) => {
    navigate(href);
    setIsSidebarOpen(false);
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isSidebarOpen]);

  const avatarSrc = profile?.avatarUrl || user?.avatar || '';
  const displayName = profile?.fullName || user?.name || 'You';
  const handle = profile?.username || (user?.email || '').split('@')[0];

  return (
    <>
      <div
        className={`pp-sidebar-overlay ${isSidebarOpen ? 'visible' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`pp-sidebar ${isSidebarOpen ? 'open' : ''}`}
        aria-label="Main navigation"
        aria-modal={isSidebarOpen}
      >
        <div className="pp-sidebar-logo">
          <button
            type="button"
            className="pp-logo-btn"
            aria-label="Go to EVOLV home"
            onClick={() => handleNavClick('/home')}
          >
            <img src="/logo-remove.png" alt="EVOLV" className="pp-logo-img" />
          </button>
          <button
            type="button"
            className="pp-sidebar-close"
            onClick={(e) => { e.stopPropagation(); setIsSidebarOpen(false); }}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation">
          <ul className="pp-nav-list">
            {MAIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    className="pp-nav-item"
                    onClick={() => handleNavClick(item.href)}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav aria-label="Community navigation">
          <p className="pp-nav-section-label">COMMUNITY</p>
          <ul className="pp-nav-list">
            {COMMUNITY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    className="pp-nav-item"
                    onClick={() => handleNavClick(item.href)}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav aria-label="Profile navigation">
          <p className="pp-nav-section-label">ACCOUNT</p>
          <ul className="pp-nav-list">
            <li>
              <button
                className="pp-nav-item active"
                onClick={() => handleNavClick('/profile')}
                aria-current="page"
              >
                <User size={20} aria-hidden="true" />
                <span>My Profile</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="pp-sidebar-spacer" />

        <div className="pp-sidebar-footer">
          {user && (
            <div className="pp-sidebar-user">
              {/* Avatar is clickable → profile */}
              <button
                type="button"
                className="pp-sidebar-avatar-btn"
                onClick={() => handleNavClick('/profile')}
                aria-label="View my profile"
                title="View my profile"
              >
                <Avatar src={user.profilePhoto} name={user.name} size={36} />
              </button>
              <div className="pp-sidebar-user-info">
                <span className="pp-sidebar-user-name">{displayName}</span>
                <span className="pp-sidebar-user-handle">@{handle}</span>
              </div>
              <button
                className="pp-logout-btn"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

// ─── Right panel ──────────────────────────────────────────────────────────────
function ProfileRightPanel({
  profile,
  skills = { canDo: [], learning: [], wantToImprove: [], curiosity: [] },
  identities = [],
  postCount = 0,
  totals = { appreciation: 0, helpful: 0, learned: 0 },
  dailyStats = null,
  posts = [],
  isOpen = false,
  onClose = () => { },
}) {
  const totalAppreciation = totals.appreciation;
  const totalLearned = totals.learned;
  const totalHelpful = totals.helpful;

  const daily = (key) => (dailyStats ? dailyStats[key] : '–');

  const GOAL = 10;
  const toPct = (n) => Math.min(Math.round((n / GOAL) * 100), 100);

  const GROWTH_ITEMS = [
    { label: 'Appreciation', value: totalAppreciation, pct: toPct(totalAppreciation), colorClass: '' },
    { label: 'Learned', value: totalLearned, pct: toPct(totalLearned), colorClass: 'green' },
    { label: 'Helpful', value: totalHelpful, pct: toPct(totalHelpful), colorClass: 'yellow' },
  ];

  return (
    <>
      {/* Backdrop for the overview drawer on smaller screens */}
      <div
        className={`pp-right-overlay ${isOpen ? 'visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`pp-right ${isOpen ? 'open' : ''}`}
        aria-label="Profile details panel"
        aria-modal={isOpen ? true : undefined}
      >
        <button
          type="button"
          className="pp-right-close-btn"
          onClick={onClose}
          aria-label="Close profile overview"
        >
          <X size={20} />
        </button>
        {/* Quick stats — real data from post reactions & post counts */}
        <div className="pp-right-card">
          <p className="pp-right-card-title infotip-title">
            Daily Reaction Count
            <InfoTip
              label="About Daily Reaction Count"
              text="Reactions your posts received today."
            />
          </p>
          <div className="pp-quick-stats">
            <div className="pp-quick-stat">
              <span className="pp-quick-stat-value">{daily('todayPostCount')}</span>
              <span className="pp-quick-stat-label">Posts today</span>
            </div>
            <div className="pp-quick-stat">
              <span className="pp-quick-stat-value">{daily('appreciateCount')}</span>
              <span className="pp-quick-stat-label">Appreciation</span>
            </div>
            <div className="pp-quick-stat">
              <span className="pp-quick-stat-value">{daily('learnedCount')}</span>
              <span className="pp-quick-stat-label">Learning</span>
            </div>
            <div className="pp-quick-stat">
              <span className="pp-quick-stat-value">{daily('helpfulCount')}</span>
              <span className="pp-quick-stat-label">Helpful</span>
            </div>
          </div>
        </div>

        {/* Your Growth — topics from real skills; helpful % from real reactions */}
        <div className="pp-right-card">
          <p className="pp-right-card-title infotip-title">
            Your Daily Growth
            <InfoTip
              label="About Your Growth"
              text="See your overall progress on EVOLVS."
            />
          </p>
          <div className="pp-growth-section">
            {GROWTH_ITEMS.length > 0 ? (
              GROWTH_ITEMS.map(({ label, value, pct, colorClass }) => (
                <div key={label} className="pp-progress-item">
                  <div className="pp-progress-label">
                    <span>{label}</span>
                    <span className="pp-progress-pct">{value} · {pct}%</span>
                  </div>
                  <div className="pp-progress-track">
                    <div
                      className={`pp-progress-fill${colorClass ? ' ' + colorClass : ''}`}
                      style={{ width: `${pct}%` }}
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${label}: ${value}`}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="pp-growth-note" style={{ marginTop: 0 }}>
                Track your total Helpful, Appreciation, and Learned counts to see the impact of your content.
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Content Grid Item ────────────────────────────────────────────────────────

function GridItem({ post }) {
  const isVideo =
    post.media?.type === 'video' || post.type === 'reel';

  const isDocument = post.media?.type === 'document';

  const mediaSrc = post.media?.src || '';
  const hasSrc = Boolean(mediaSrc);

  const fileName =
    post.media?.fileName &&
      post.media.fileName !== 'Document'
      ? post.media.fileName
      : post.caption || 'Document';

  return (
    <article
      className={`pp-grid-item${isDocument ? ' pp-grid-document-item' : ''}`}
      tabIndex={0}
      aria-label={`${isDocument ? 'Document' : isVideo ? 'Short Video' : 'Post'
        }: ${post.caption || 'Untitled'}`}
    >
      {isDocument ? (
        <div className="pp-grid-document-card">
          <div className="pp-grid-document-icon">
            <FileText size={42} aria-hidden="true" />
          </div>
          <h3 className="pp-grid-document-title">
            {post.caption || fileName}
          </h3>
          <p className="pp-grid-document-subtitle">
            Document attachment
          </p>
        </div>
      ) : hasSrc ? (
        <img
          src={isVideo
            ? post.media.poster || videoPoster(mediaSrc, 400)
            : imageSrc(mediaSrc, 400)}
          alt={post.caption || 'Post'}
          loading="lazy"
          decoding="async"
          style={{ background: '#eee9f7' }}
        />
      ) : (
        <div className="pp-grid-placeholder">
          <span className="pp-grid-placeholder-icon">
            {isVideo ? '🎬' : '📝'}
          </span>
          <span style={{ lineHeight: 1.4 }}>
            {post.caption
              ? post.caption.slice(0, 40) +
              (post.caption.length > 40 ? '…' : '')
              : 'No content'}
          </span>
        </div>
      )}

      {isVideo && (
        <>
          <div className="pp-reel-badge" aria-label="Short Video">
            <Play size={8} aria-hidden="true" fill="currentColor" />
            Short Video
          </div>

          {hasSrc && (
            <div className="pp-play-overlay">
              <div className="pp-play-circle">
                <Play size={16} fill="currentColor" aria-hidden="true" />
              </div>
            </div>
          )}
        </>
      )}

      {!isDocument && (
        <div className="pp-grid-item-overlay" aria-hidden="true">
          <p className="pp-grid-item-caption">
            {post.caption || ''}
          </p>
        </div>
      )}
    </article>
  );
}

function PostDetailModal({ post, onClose, onDiscuss, onDelete }) {
  const [showCaption, setShowCaption] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mediaType = post.media?.type;
  const mediaSrc = post.media?.src || '';

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleDeleteClick = () => {
    setDeleteError('');
    setConfirmDelete(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(post.id);
      onClose();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete post. Please try again.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const stats = [
    {
      label: 'Appreciation',
      value: post.appreciations ?? post.likes ?? 0,
      icon: Heart,
    },
    {
      label: 'Learned',
      value: post.learnedCount ?? 0,
      icon: BookOpen,
    },
    {
      label: 'Helpful',
      value: post.helpfulCount ?? 0,
      icon: CheckCircle,
    },
    {
      label: 'Discuss',
      value: post.comments ?? 0,
      icon: MessageCircle,
    },
  ];

  return (
    <div
      className="pp-post-modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <section
        className="pp-post-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Post details"
      >
        <button
          type="button"
          className="pp-post-modal-close"
          onClick={onClose}
          aria-label="Close post"
        >
          <X size={22} />
        </button>

        <div className="pp-post-modal-media">
          {mediaType === 'video' ? (
            mediaSrc ? (
              <video src={mediaSrc} controls autoPlay />
            ) : (
              <p>Video unavailable</p>
            )
          ) : mediaType === 'document' ? (
            <div className="pp-post-modal-document">
              <FileText size={64} />
              <h3>{post.caption || 'Document'}</h3>
              {mediaSrc && (
                <a
                  href={mediaSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pp-post-modal-download"
                >
                  <Download size={17} />
                  Download Document
                </a>
              )}
            </div>
          ) : mediaSrc ? (
            <img
              src={mediaSrc}
              alt={post.caption || 'Post'}
            />
          ) : (
            <div className="pp-post-modal-text">
              {post.caption || 'No post content available.'}
            </div>
          )}
        </div>

        <div className="pp-post-modal-details">
          <div className="pp-post-modal-heading">
            <h2>Post details</h2>
            <span>EVOLV Community</span>
          </div>

          <div className="pp-post-modal-caption">
            <p>{post.caption || 'No caption added.'}</p>
          </div>

          <div className="pp-post-modal-stats">
            {stats.map(({ label, value, icon: Icon }) => (
              <div
                className="pp-post-modal-stat"
                key={label}
                style={label === 'Discuss' ? { cursor: 'pointer' } : undefined}
                onClick={label === 'Discuss' ? () => { onClose(); onDiscuss?.(post.id); } : undefined}
                role={label === 'Discuss' ? 'button' : undefined}
                tabIndex={label === 'Discuss' ? 0 : undefined}
                onKeyDown={label === 'Discuss'
                  ? (e) => { if (e.key === 'Enter' || e.key === ' ') { onClose(); onDiscuss?.(post.id); } }
                  : undefined}
                aria-label={label === 'Discuss' ? `View ${value} comments` : undefined}
              >
                <Icon size={20} aria-hidden="true" />
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="pp-post-modal-caption-toggle"
            onClick={() => setShowCaption((value) => !value)}
          >
            {showCaption ? 'Hide caption' : 'Show caption'}
          </button>

          {showCaption && (
            <div className="pp-post-modal-caption-expanded">
              {post.caption || 'No caption added.'}
            </div>
          )}

          {/* Delete post — only shown when onDelete is provided (own posts) */}
          {onDelete && (
            <div className="pp-post-modal-delete-zone">
              {deleteError && (
                <p className="pp-post-modal-delete-error" role="alert">{deleteError}</p>
              )}
              {!confirmDelete ? (
                <button
                  type="button"
                  className="pp-post-modal-delete-btn"
                  onClick={handleDeleteClick}
                  disabled={deleting}
                  aria-label="Delete this post"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete Post
                </button>
              ) : (
                <div className="pp-post-modal-delete-confirm">
                  <p className="pp-post-modal-delete-confirm-msg">
                    Are you sure you want to permanently delete this post?
                  </p>
                  <div className="pp-post-modal-delete-confirm-actions">
                    <button
                      type="button"
                      className="pp-post-modal-delete-cancel-btn"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="pp-post-modal-delete-confirm-btn"
                      onClick={handleDeleteConfirm}
                      disabled={deleting}
                      aria-busy={deleting}
                    >
                      {deleting ? 'Deleting…' : 'Yes, Delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="pp-post-modal-note">
            Opened from your profile posts.
          </p>
        </div>
      </section>
    </div>
  );
}

// ─── Content Section ──────────────────────────────────────────────────────────
function ContentSection({ posts, authUserId, onDiscuss, onDelete }) {
  const [activeTab, setActiveTab] = useState('all');
  const [selectedPost, setSelectedPost] = useState(null);

  // "Reels" renamed to "Short Video" per requirement
  const tabs = [
    { id: 'all', label: 'All Posts', icon: Grid3X3 },
    { id: 'images', label: 'Images', icon: ImageIcon },
    { id: 'reels', label: 'Short Video', icon: Video },
    // { id: 'articles', label: 'Articles', icon: FileText },
  ];

  const getFiltered = () => {
    switch (activeTab) {
      case 'images': return posts.filter((p) => p.media?.type === 'image');
      case 'reels': return posts.filter((p) => p.media?.type === 'video' || p.type === 'reel');
      // case 'articles': return posts.filter((p) => !p.media?.src && p.type !== 'reel');
      default: return posts;
    }
  };

  const getCount = (tabId) => {
    switch (tabId) {
      case 'images': return posts.filter((p) => p.media?.type === 'image').length;
      case 'reels': return posts.filter((p) => p.media?.type === 'video' || p.type === 'reel').length;
      // case 'articles': return posts.filter((p) => !p.media?.src && p.type !== 'reel').length;
      default: return posts.length;
    }
  };

  const openPost = (post) => {
    const type = post.media?.type;
    const isVideo = type === 'video' || post.type === 'reel';

    if (type === 'document' && post.media?.src) {
      sessionStorage.setItem('evolv-doc-start', String(post.id));
      sessionStorage.setItem('evolv-doc-back', '/profile');
      sessionStorage.setItem('evolv-doc-owner', String(authUserId));
      navigate('/document');
      return;
    }

    const viewable = isVideo || type === 'image';
    if (viewable && post.media?.src) openMyPost(post.id, activeTab);
    else setSelectedPost(post);
  };

  const filtered = getFiltered();

  return (
    <section className="pp-content-card" aria-label="My content">
      <div className="pp-tabs-bar" role="tablist" aria-label="Content filter tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const count = getCount(tab.id);
          return (
            <button
              key={tab.id}
              id={`pp-tab-${tab.id}`}
              role="tab"
              className={`pp-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`pp-tabpanel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={14} aria-hidden="true" />
              {tab.label}
              {count > 0 && (
                <span className="pp-tab-count" aria-label={`${count} ${tab.label}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        id={`pp-tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`pp-tab-${activeTab}`}
      >
        {filtered.length === 0 ? (
          <div className="pp-empty-state" role="status">
            <span className="pp-empty-icon" aria-hidden="true">
              {activeTab === 'reels'
                ? '🎬'
                : activeTab === 'images'
                  ? '🖼️'
                  : activeTab === 'articles'
                    ? '📰'
                    : '📭'}
            </span>
            <p className="pp-empty-title">
              {posts.length === 0
                ? "You haven't posted anything yet"
                : `No ${activeTab === 'all'
                  ? 'content'
                  : activeTab === 'reels'
                    ? 'short videos'
                    : activeTab
                } yet`}
            </p>
            <p className="pp-empty-sub">
              {posts.length === 0
                ? 'Share your first post, short video, or article from the Home feed to see it here.'
                : 'Switch to another tab to see your other content.'}
            </p>
          </div>
        ) : (
          <div className="pp-grid">
            {filtered.map((post) => (
              <div
                key={post.id}
                className="pp-grid-clickable"
                onClick={() => openPost(post)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') openPost(post); }}
                aria-label={`Open post: ${post.caption || 'Untitled'}`}
              >
                <GridItem post={post} />

              </div>
            ))}
          </div>
        )}
      </div>
      {/* Instagram-style post detail modal */}
      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onDiscuss={onDiscuss}
          onDelete={onDelete}
        />
      )}
    </section>
  );
}

// ─── Toast hook ───────────────────────────────────────────────────────────────
function useToast() {
  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  const showToast = useCallback((message, isError = false) => {
    setToast({ visible: true, message, isError });
    setTimeout(() => setToast((prev) => ({ ...prev, visible: false })), 2800);
  }, []);

  return { toast, showToast };
}

// ─── Profile Hero ─────────────────────────────────────────────────────────────
function ProfileHero({ profile, user, identities, showToast, onOpenSettings, postCounts, connectionsCount, skills, college, school, identityOrgs = {} }) {
  const displayName = profile?.fullName || user?.name || 'Your Name';
  const username =
    profile?.username || (user?.email || '').split('@')[0] || 'username';
  const bio = profile?.bio || '';
  const avatarSrc = profile?.avatarUrl || '';
  const countryCode = profile?.countryCode || '';

  const countryName = countryCode
    ? new Intl.DisplayNames(['en'], { type: 'region' }).of(
      countryCode.toUpperCase()
    ) || countryCode
    : '';

  const genderLabel = formatGender(profile?.gender);

  const primaryIdentity = identities.find((i) => i.isPrimary) || identities[0];
  const roleName =
    primaryIdentity?.identityType?.name || primaryIdentity?.name || '';
  const myId = user?.id ?? user?.userId ?? user?._id ?? null;
  // Posts: from GET /api/posts/my-posts/counts (null while loading)
  const postsTotal = postCounts ? postCounts.totalPosts : null;

  // Skills: unique skills across all 4 lists (can do, learning, improve, interest)
  const skillsTotal = new Set([
    ...(skills?.canDo ?? []),
    ...(skills?.learning ?? []),
    ...(skills?.wantToImprove ?? []),
    ...(skills?.curiosity ?? []),
  ]).size;
  const handleShare = async () => {
    if (!username) {
      showToast('Set a username first to share your profile.');
      return;
    }

    const url = buildProfileShareUrl(username);

    const legacyCopy = () => {
      const input = document.createElement('input');
      input.value = url;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      input.setSelectionRange(0, url.length); // needed on iOS
      const ok = document.execCommand('copy');
      document.body.removeChild(input);
      return ok;
    };

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${displayName} on EVOLV`,
          text: `Check out ${displayName}'s profile on EVOLV`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('Profile link copied!');
    } catch (err) {
      if (err?.name === 'AbortError') return; // user closed the share sheet
      showToast(legacyCopy() ? 'Profile link copied!' : 'Could not copy the link.');
    }
  };

  return (
    <div className="pp-hero-card">

      <div className="pp-hero-body">
        <div className="pp-hero-avatar-row">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={displayName}
              className="pp-hero-avatar"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="pp-hero-avatar-fallback" aria-label={displayName}>
              {displayName
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}

          <div className="pp-hero-action-row">
            <button
              className="pp-icon-btn"
              onClick={handleShare}
              aria-label="Share profile"
              title="Share profile"
            >
              <Share2 size={16} aria-hidden="true" />
            </button>
            <button
              className="pp-icon-btn"
              onClick={onOpenSettings}
              aria-label="Profile settings"
              title="Settings"
            >
              <Settings size={16} aria-hidden="true" />
            </button>
            <button
              className="pp-edit-btn"
              onClick={() => {
                sessionStorage.setItem('evolv-edit-profile', '1');
                navigate('/onboarding');
              }}
              aria-label="Edit profile"
            >
              <Edit3 size={14} aria-hidden="true" />
              Edit Profile
            </button>
          </div>
        </div>

        <h1 className="pp-hero-name">{displayName}</h1>
        <p className="pp-hero-username">@{username}</p>

        {(roleName || countryName || genderLabel || college?.name || school?.name) && (
          <div className="pp-hero-role-row">
            {roleName && (
              <span className="pp-hero-role-badge">
                <Briefcase size={11} aria-hidden="true" />
                {roleName}
              </span>
            )}
            {countryName && (
              <span className="pp-hero-country">
                <MapPin size={12} aria-hidden="true" />
                {countryName}
              </span>
            )}
            {genderLabel && (
              <span className="pp-hero-country">
                <User size={12} aria-hidden="true" />
                {genderLabel}
              </span>
            )}
            {college?.name && (
              <span className="pp-hero-country">
                <GraduationCap size={12} aria-hidden="true" />
                {college.name}
              </span>
            )}
            {school?.name && (
              <span className="pp-hero-country">
                <School size={12} aria-hidden="true" />
                {school.name}
              </span>
            )}
          </div>
        )}

        {bio && <p className="pp-hero-bio">{bio}</p>}
        {Object.keys(identityOrgs).length > 0 && (
          <div className="pp-org-groups">
            {Object.entries(identityOrgs).map(([category, names]) => (
              <div key={category} className="pp-org-group">
                <p className="pp-org-title">{category}</p>
                <div className="pp-skill-tags">
                  {names.map((n) => (
                    <span key={n} className="pp-skill-tag">{n}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Stats row → "Connections" */}
        <div className="pp-stats-row" role="list" aria-label="Profile statistics">
          <div className="pp-stat" role="listitem">
            <span className="pp-stat-value" aria-live="polite" aria-atomic="true">
              {postsTotal !== null ? postsTotal : '–'}
            </span>
            <span className="pp-stat-label">Posts</span>
          </div>

          <div
            className="pp-stat"
            role="listitem"
            style={{ cursor: myId != null ? 'pointer' : 'default' }}
            onClick={() => myId != null && navigate(`/connections/${myId}`)}
          >
            <span className="pp-stat-value" aria-live="polite" aria-atomic="true">
              {connectionsCount !== null ? connectionsCount : '–'}
            </span>
            <span className="pp-stat-label">Connections</span>
          </div>

          <div className="pp-stat" role="listitem">
            <span className="pp-stat-value">{skillsTotal}</span>
            <span className="pp-stat-label">Skills</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsModal({ onClose }) {
  const [view, setView] = useState('main');

  const overlayRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const { theme, setTheme } = useTheme();

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const resetDeleteState = () => {
    setConfirmText('');
    setDeleteError('');
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };
  const handleDeleteAccount = async () => {
    if (deleting) return;
    if (confirmText.trim().toUpperCase() !== 'DELETE') return;

    setDeleting(true);
    setDeleteError('');

    try {
      await profileService.deleteAccount();

      // Account is gone: clear the session locally.
      try { await authService.logout(); } catch { /* ignore */ }
      localStorage.removeItem('evolv_auth_token');
      sessionStorage.removeItem('evolv_auth_token');

      onClose();
      navigate('/login');
    } catch (err) {
      console.error('[SettingsModal] Delete account failed:', err);
      setDeleteError(err.message || 'Could not delete your account. Please try again.');
      setDeleting(false);
    }
  };

  // ── Shared back arrow ──────────────────────────────────────────────────────
  const BackBtn = ({ onClick }) => (
    <button
      type="button"
      className="pp-settings-back-btn"
      onClick={onClick}
      aria-label="Back to settings menu"
    >
      <ChevronLeft size={16} aria-hidden="true" />
      Back
    </button>
  );

  // ── Sub-views ──────────────────────────────────────────────────────────────
  const AboutUsView = () => (
    <>
      <BackBtn onClick={() => setView('main')} />
      <h3 className="pp-settings-sub-title">About Us</h3>
      <div className="pp-settings-menu">
        <button
          type="button"
          className="pp-settings-item"
          onClick={() => { onClose(); navigate('/terms'); }}
        >
          <span className="pp-settings-item-icon">
            <FileText size={18} aria-hidden="true" />
          </span>
          <span className="pp-settings-item-label">Terms of Use</span>
          <ChevronRight size={14} className="pp-settings-item-arrow" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="pp-settings-item"
          onClick={() => { onClose(); navigate('/privacy'); }}
        >
          <span className="pp-settings-item-icon">
            <Shield size={18} aria-hidden="true" />
          </span>
          <span className="pp-settings-item-label">Privacy Policy</span>
          <ChevronRight size={14} className="pp-settings-item-arrow" aria-hidden="true" />
        </button>
      </div>
    </>
  );

  const PlaceholderView = ({ title, icon, message, onBack }) => (
    <>
      <BackBtn onClick={onBack} />
      <div className="pp-settings-placeholder">
        <span className="pp-settings-placeholder-icon">{icon}</span>
        <p className="pp-settings-placeholder-title">{title}</p>
        <p className="pp-settings-placeholder-msg">{message}</p>
      </div>
    </>
  );

  const renderDeleteConfirm = () => (
    <>
      <BackBtn
        onClick={() => {
          if (deleting) return;
          resetDeleteState();
          setView('main');
        }}
      />
      <div className="pp-settings-delete-confirm">
        <span className="pp-settings-delete-icon">⚠️</span>
        <p className="pp-settings-delete-title">Delete Account</p>
        <p className="pp-settings-delete-msg">
          Account deletion is a <strong>permanent and irreversible</strong> action.
          All your posts, skills, and progress will be lost.
        </p>

        <label className="pp-settings-delete-label" htmlFor="pp-delete-confirm-input">
          Type <strong>DELETE</strong> to confirm
        </label>
        <input
          id="pp-delete-confirm-input"
          type="text"
          className="pp-settings-delete-input"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          autoComplete="off"
          disabled={deleting}
        />

        {deleteError && (
          <div className="pp-settings-delete-notice" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{deleteError}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
          <button
            type="button"
            className="pp-settings-delete-dismiss-btn"
            onClick={() => { resetDeleteState(); setView('main'); }}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="pp-settings-delete-confirm-btn"
            onClick={handleDeleteAccount}
            disabled={deleting || confirmText.trim().toUpperCase() !== 'DELETE'}
            aria-busy={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete my account'}
          </button>
        </div>
      </div>
    </>
  );

  const THEME_OPTIONS = [
    { id: 'light', label: 'Light', desc: 'Bright background', icon: Sun },
    { id: 'dark', label: 'Dark', desc: 'Easy on the eyes', icon: Moon },
    { id: 'system', label: 'System', desc: 'Match your device setting', icon: Monitor },
  ];

  const renderThemeView = () => (
    <>
      <BackBtn onClick={() => setView('main')} />
      <h3 className="pp-settings-sub-title">Theme</h3>
      <div className="pp-settings-menu" role="radiogroup" aria-label="Choose theme">
        {THEME_OPTIONS.map(({ id, label, desc, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={theme === id}
            className={`pp-settings-item pp-theme-option ${theme === id ? 'selected' : ''}`}
            onClick={() => setTheme(id)}
          >
            <span className="pp-settings-item-icon"><Icon size={18} aria-hidden="true" /></span>
            <span className="pp-theme-text">
              <span className="pp-settings-item-label">{label}</span>
              <span className="pp-theme-desc">{desc}</span>
            </span>
            {theme === id && <Check size={16} className="pp-theme-check" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </>
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  const renderView = () => {
    switch (view) {
      case 'about': return <AboutUsView />;
      case 'help': return (
        <PlaceholderView
          title="Help &amp; Support"
          icon="🛟"
          message="Help documentation is coming soon. For urgent issues, email support@evolv.app."
          onBack={() => setView('main')}
        />
      );
      case 'deleteConfirm': return renderDeleteConfirm();
      case 'theme': return renderThemeView();
      default: return null;
    }
  };

  const isMain = view === 'main';

  return (
    <div
      className="pp-modal-overlay"
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="pp-modal pp-settings-modal">
        {/* Header */}
        <div className="pp-modal-header">
          <div>
            <h2 className="pp-modal-title">Settings</h2>
          </div>
          <button
            className="pp-modal-close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="pp-settings-body">
          {isMain ? (
            <nav className="pp-settings-menu" aria-label="Settings options">
              {/* About Us */}
              <button
                type="button"
                className="pp-settings-item"
                onClick={() => setView('about')}
              >
                <span className="pp-settings-item-icon">
                  <Info size={18} aria-hidden="true" />
                </span>
                <span className="pp-settings-item-label">About Us</span>
                <ChevronRight size={14} className="pp-settings-item-arrow" aria-hidden="true" />
              </button>
              {/* theme  */}
              {/* <button type="button" className="pp-settings-item" onClick={() => setView('theme')}>
                <span className="pp-settings-item-icon"><Palette size={18} aria-hidden="true" /></span>
                <span className="pp-settings-item-label">Theme</span>
                <ChevronRight size={14} className="pp-settings-item-arrow" aria-hidden="true" />
              </button> */}
              {/* Help */}
              <button
                type="button"
                className="pp-settings-item"
                onClick={() => setView('help')}
              >
                <span className="pp-settings-item-icon">
                  <HelpCircle size={18} aria-hidden="true" />
                </span>
                <span className="pp-settings-item-label">Help</span>
                <ChevronRight size={14} className="pp-settings-item-arrow" aria-hidden="true" />
              </button>

              <div className="pp-settings-divider" role="separator" />

              {/* Log Out */}
              <button
                type="button"
                className="pp-settings-item"
                onClick={handleLogout}
              >
                <span className="pp-settings-item-icon pp-settings-item-icon--danger">
                  <LogOut size={18} aria-hidden="true" />
                </span>
                <span className="pp-settings-item-label pp-settings-item-label--danger">Log Out</span>
              </button>

              {/* Delete Account */}
              <button
                type="button"
                className="pp-settings-item"
                onClick={() => setView('deleteConfirm')}
              >
                <span className="pp-settings-item-icon pp-settings-item-icon--danger">
                  <Trash2 size={18} aria-hidden="true" />
                </span>
                <span className="pp-settings-item-label pp-settings-item-label--danger">Delete Account</span>
              </button>
            </nav>
          ) : (
            renderView()
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Edit Skills Modal ────────────────────────────────────────────────────────
/**
 * Shows all CURIOSITY_DOMAINS from onboardingData.js.
 * Pre-selects the user's existing skills.
 * Saves via POST /api/skills/user-skills with actual backend IDs.
 */
const SKILL_BUCKETS = [
  { id: 'CAN_DO', key: 'canDo', label: 'I can do', badge: 'Can do' },
  { id: 'LEARNING', key: 'learning', label: "I'm learning", badge: 'Learning' },
  { id: 'WANT_TO_IMPROVE', key: 'wantToImprove', label: 'I want to get better at', badge: 'Improve' },
  { id: 'CURIOSITY', key: 'curiosity', label: 'Curiosities', badge: 'Curiosities' },
];

function EditSkillsModal({ skills, onClose, onSaved }) {
  // Which list the next tapped skill goes into
  const [activeBucket, setActiveBucket] = useState('CAN_DO');

  // picked[bucketId] = Set of skill names
  const [picked, setPicked] = useState(() =>
    Object.fromEntries(
      SKILL_BUCKETS.map((b) => [b.id, new Set(skills[b.key] ?? [])])
    )
  );

  const [expandedDomains, setExpandedDomains] = useState(
    () => new Set(['technology', 'design'])
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const overlayRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const toggleDomain = (domainId) => {
    setExpandedDomains((prev) => {
      const next = new Set(prev);
      next.has(domainId) ? next.delete(domainId) : next.add(domainId);
      return next;
    });
  };

  // Add / remove the skill from the ACTIVE list only
  const toggleSkill = (skillName) => {
    setError('');
    setPicked((prev) => {
      const set = new Set(prev[activeBucket]);
      set.has(skillName) ? set.delete(skillName) : set.add(skillName);
      return { ...prev, [activeBucket]: set };
    });
  };

  const isPickedAnywhere = (name) =>
    SKILL_BUCKETS.some((b) => picked[b.id].has(name));

  const uniqueSelected = new Set(
    SKILL_BUCKETS.flatMap((b) => [...picked[b.id]])
  ).size;

  const handleSave = async () => {
    if (picked.CURIOSITY.size === 0) {
      setError('Keep at least one skill under "Interest".');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess(false);

    try {
      await profileService.saveSkillBuckets({
        CAN_DO: [...picked.CAN_DO],
        LEARNING: [...picked.LEARNING],
        WANT_TO_IMPROVE: [...picked.WANT_TO_IMPROVE],
        CURIOSITY: [...picked.CURIOSITY],
      });
      setSuccess(true);
      await onSaved();
      setTimeout(() => onClose(), 800);
    } catch (err) {
      console.error('[EditSkillsModal] Save failed:', err);
      setError(err.message || "We couldn't save every change. Please try again.");
      await onSaved({ silent: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="pp-modal-overlay"
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Edit your skills"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="pp-modal">
        {/* Header */}
        <div className="pp-modal-header">
          <div>
            <h2 className="pp-modal-title">Edit Skills &amp; Curiosities</h2>
            <p className="pp-modal-subtitle">
              {uniqueSelected} skill{uniqueSelected !== 1 ? 's' : ''} selected
            </p>
          </div>
          <button
            className="pp-modal-close-btn"
            onClick={onClose}
            aria-label="Close skills editor"
            disabled={saving}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="pp-modal-body">
          {/* Choose where the next skills will be saved */}
          <div className="pp-bucket-bar" role="radiogroup" aria-label="Save selected skills as">
            <p className="pp-bucket-bar-label">Tap skills to add them to:</p>
            <div className="pp-bucket-options">
              {SKILL_BUCKETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={activeBucket === b.id}
                  className={`pp-bucket-btn ${activeBucket === b.id ? 'active' : ''}`}
                  onClick={() => setActiveBucket(b.id)}
                >
                  {b.label}
                  <span className="pp-bucket-count">{picked[b.id].size}</span>
                </button>
              ))}
            </div>
          </div>

          {CURIOSITY_DOMAINS.map((domain) => {
            const isExpanded = expandedDomains.has(domain.id);
            const uniqueSkills = [...new Set(domain.skills)];
            const selectedInDomain = uniqueSkills.filter(isPickedAnywhere).length;

            return (
              <div key={domain.id} className="pp-modal-domain">
                <button
                  type="button"
                  className="pp-modal-domain-header"
                  onClick={() => toggleDomain(domain.id)}
                  aria-expanded={isExpanded}
                >
                  <span className="pp-modal-domain-label">{domain.label}</span>
                  {selectedInDomain > 0 && (
                    <span className="pp-modal-domain-count">{selectedInDomain}</span>
                  )}
                  <span className={`pp-modal-chevron ${isExpanded ? 'open' : ''}`}>▾</span>
                </button>

                {isExpanded && (
                  <div className="pp-modal-skills-grid">
                    {uniqueSkills.map((skillName) => {
                      const inActive = picked[activeBucket].has(skillName);
                      const others = SKILL_BUCKETS.filter(
                        (b) => b.id !== activeBucket && picked[b.id].has(skillName)
                      );
                      return (
                        <button
                          key={skillName}
                          type="button"
                          className={`pp-modal-skill-chip ${inActive ? 'selected' : ''} ${!inActive && others.length ? 'in-other' : ''}`}
                          onClick={() => toggleSkill(skillName)}
                          aria-pressed={inActive}
                        >
                          {inActive && <Check size={11} aria-hidden="true" />}
                          {skillName}
                          {others.map((b) => (
                            <span key={b.id} className="pp-chip-badge">{b.badge}</span>
                          ))}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pp-modal-footer">
          {error && (
            <div className="pp-modal-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="pp-modal-success" role="status">
              <Check size={14} aria-hidden="true" />
              <span>Skills saved successfully!</span>
            </div>
          )}
          <div className="pp-modal-footer-actions">
            <button
              type="button"
              className="pp-modal-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="pp-modal-save-btn"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader size={14} className="pp-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                'Save Skills'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Skills Card ──────────────────────────────────────────────────────────────
function SkillsCard({ skills, onEditSkills }) {
  const groups = [
    { key: 'canDo', label: 'Skills I Can Do', Icon: CheckCircle, tagClass: 'can-do' },
    { key: 'learning', label: "Currently Learning", Icon: Sparkles, tagClass: 'learning' },
    { key: 'wantToImprove', label: 'Want to Get Better At', Icon: TrendingUp, tagClass: 'want-improve' },
    { key: 'curiosity', label: 'Areas of Curiosity', Icon: Target, tagClass: 'curiosity' },
  ];

  const hasAnything = groups.some(({ key }) => (skills[key] ?? []).length > 0);

  return (
    <section className="pp-skills-card" aria-label="My skills and interests">
      <div className="pp-card-header">
        <h2 className="pp-card-title">Skills &amp; Curiosities</h2>
        <button
          className="pp-card-edit-btn"
          onClick={onEditSkills}
          aria-label="Edit skills and interests"
        >
          Edit
        </button>
      </div>

      {!hasAnything ? (
        <p className="pp-skill-empty" role="status">
          No skills added yet.{' '}
          <button
            style={{
              background: 'none',
              border: 'none',
              color: '#AA45F5',
              cursor: 'pointer',
              fontWeight: 600,
              padding: 0,
              fontSize: 'inherit',
            }}
            onClick={onEditSkills}
          >
            Add your skills →
          </button>
        </p>
      ) : (
        groups.map(({ key, label, Icon, tagClass }) => {
          const list = [...new Set(skills[key] ?? [])];
          if (list.length === 0) return null;
          return (
            <div className="pp-skill-group" key={key}>
              <p className="pp-skill-group-label">
                <Icon size={11} style={{ display: 'inline', marginRight: 4 }} aria-hidden="true" />
                {label}
              </p>
              <div className="pp-skill-tags">
                {list.map((s) => (
                  <span key={s} className={`pp-skill-tag ${tagClass}`}>{s}</span>
                ))}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}

// ─── ROOT: ProfilePage ────────────────────────────────────────────────────────
export default function ProfilePage() {
  const authUser = useMemo(() => authService.getCurrentUser(), []);
  const authUserId =
    authUser?.id ??
    authUser?.userId ??
    authUser?._id ??
    null;

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [skills, setSkills] = useState({ canDo: [], learning: [], wantToImprove: [], curiosity: [] });
  const [identities, setIdentities] = useState([]);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [college, setCollege] = useState(null);
  const [school, setSchool] = useState(null);
  const [identityOrgs, setIdentityOrgs] = useState({});
  usePostReactions(posts, setPosts);

  // Comment panel state
  const [openCommentPostId, setOpenCommentPostId] = useState(null);
  /**
   * postCounts — live data from GET /api/posts/my-posts/counts.
   * null = request in flight; object = resolved (totalPosts, imageCount, videoCount, documentCount).
   */
  const [postCounts, setPostCounts] = useState(null);
  /**
   * connectionsCount — real accepted-connection count from GET /api/connections.
   * null = loading, number = resolved.
   */
  const CONN_KEY = `evolv-conn-count-${authUserId}`;
  const [connectionsCount, setConnectionsCount] = useState(() => {
    const cached = sessionStorage.getItem(CONN_KEY);
    return cached !== null ? Number(cached) : null;
  });
  /** Guard: postIds currently being deleted (prevents duplicate requests). */
  const pendingDelete = useRef(new Set());
  // Recomputed whenever posts change (API load, socket updates, delete)
  const [engagement, setEngagement] = useState(null);
  const [learnedTotal, setLearnedTotal] = useState(null);
  const [dailyStats, setDailyStats] = useState(null);

  const loadDailyStats = useCallback(() => {
    return homePostService
      .getDailyStats()
      .then(setDailyStats)
      .catch((err) => console.warn('[ProfilePage] daily stats failed:', err.message));
  }, []);

  useEffect(() => {
    if (authUser) loadDailyStats();
  }, [loadDailyStats]);

  const loadLearnedTotal = useCallback(() => {
    return learnedService
      .getMyLearnedCount()
      .then(setLearnedTotal)
      .catch((err) => console.warn('[ProfilePage] learned count failed:', err.message));
  }, []);

  useEffect(() => {
    if (authUser) loadLearnedTotal();
  }, [loadLearnedTotal]);

  const loadEngagement = useCallback(() => {
    return profileService
      .getMyEngagementCounts()
      .then(setEngagement)
      .catch((err) => {
        console.warn('[ProfilePage] engagement counts failed:', err.message);
        // keep previous value / null so sumReactionTotals(posts) is used as fallback
      });
  }, []);

  useEffect(() => {
    if (authUser) loadEngagement();
  }, [loadEngagement]);

  const reactionTotals = useMemo(() => {
    const base = engagement ?? sumReactionTotals(posts);
    return {
      ...base,
      learned: learnedTotal ?? base.learned,
    };
  }, [engagement, posts, learnedTotal]);
  const { toast, showToast } = useToast();

  // ── Auth guard ────────────────────────────────────────────────────────────
  // ── Load profile (GET /api/profile) ──
  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        setProfileLoading(true);

        const p = await getProfile.getProfile();

        if (cancelled) return;

        setProfileData({
          username: p?.username ?? '',
          fullName: p?.fullName ?? p?.name ?? authUser?.name ?? '',
          avatarUrl: p?.avatarUrl ?? p?.avatar ?? '',
          bio: p?.bio ?? p?.bioText ?? '',
          countryCode: p?.countryCode ?? p?.country ?? '',
          ageRange: p?.ageRange ?? '',
          gender: p?.gender ?? '',
        });
      } catch (err) {
        if (cancelled) return;

        console.error('[ProfilePage] Failed to load profile:', err);

        setProfileData({
          username: (authUser?.email || '').split('@')[0],
          fullName: authUser?.name || '',
          avatarUrl: '',
          bio: '',
          countryCode: '',
          ageRange: '',
          gender: '',
        });
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    };

    if (authUser) {
      loadProfile();
    } else {
      setProfileLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Load skills ────────────────────────────────────────────────────────────
  const loadSkills = useCallback(async () => {
    try {
      const [userSkillsRes, curiosityRes] = await Promise.allSettled([
        profileService.getUserSkills(),
        profileService.getUserCuriosity(),
      ]);

      let idToName = await profileService.fetchSkillIdToNameMap();

      // If any saved skillId is unknown, rebuild the map once and retry
      const savedIds = [userSkillsRes, curiosityRes].flatMap((r) => {
        if (r.status !== 'fulfilled') return [];
        const p = r.value;
        const rows = Array.isArray(p) ? p : p?.data ?? p?.skills ?? [];
        return rows.map((x) => Number(x.skillId)).filter((n) => !Number.isNaN(n));
      });
      if (savedIds.some((id) => !idToName[id])) {
        profileService.invalidateSkillMap();
        idToName = await profileService.fetchSkillIdToNameMap();
      }
      const resolveSkillNames = (record) => {
        if (!record) return [];

        if (typeof record === 'string') {
          const trimmed = record.trim();
          if (!trimmed) return [];
          if (!isNaN(Number(trimmed)) && idToName[Number(trimmed)]) {
            return [idToName[Number(trimmed)]];
          }
          return [trimmed];
        }

        const rawList =
          record.skills ??
          record.skill ??
          record.skillId ??
          record.skillIds ??
          record.userSkills ??
          (record.name ? [record.name] : []);

        const items = Array.isArray(rawList) ? rawList : (rawList != null ? [rawList] : []);
        const names = [];

        for (const item of items) {
          if (item == null) continue;

          if (typeof item === 'string') {
            const trimmed = item.trim();
            if (!trimmed) continue;
            if (!isNaN(Number(trimmed)) && idToName[Number(trimmed)]) {
              names.push(idToName[Number(trimmed)]);
            } else {
              names.push(trimmed);
            }
          } else if (typeof item === 'number') {
            if (idToName[item]) {
              names.push(idToName[item]);
            }
          } else if (typeof item === 'object') {
            const directName = item.name ?? item.skill?.name ?? item.title ?? null;
            if (directName && typeof directName === 'string') {
              names.push(directName.trim());
            } else {
              const id = item.id ?? item.skillId ?? item.skill?.id ?? null;
              if (id != null && idToName[Number(id)]) {
                names.push(idToName[Number(id)]);
              }
            }
          }
        }
        return names;
      };

      const canDo = [];
      const learning = [];
      const wantToImprove = [];

      if (userSkillsRes.status === 'fulfilled') {
        const payload = userSkillsRes.value;
        const records = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.skills)
              ? payload.skills
              : Array.isArray(payload?.userSkills)
                ? payload.userSkills
                : [];

        for (const rec of records) {
          const names = resolveSkillNames(rec);
          const rel = String(rec.relationshipType || rec.type || '').toUpperCase();
          if (rel === 'CAN_DO' || rel === 'CANDO') {
            canDo.push(...names);
          } else if (rel === 'LEARNING') {
            learning.push(...names);
          } else if (rel === 'WANT_TO_IMPROVE' || rel === 'WANTTOIMPROVE') {
            wantToImprove.push(...names);
          } else {
            canDo.push(...names);
          }
        }
      }

      const curiosity = [];
      if (curiosityRes.status === 'fulfilled') {
        const payload = curiosityRes.value;
        const records = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.skills)
              ? payload.skills
              : [];

        for (const rec of records) {
          const names = resolveSkillNames(rec);
          curiosity.push(...names);
        }
      }

      setSkills({
        canDo: [...new Set(canDo)],
        learning: [...new Set(learning)],
        wantToImprove: [...new Set(wantToImprove)],
        curiosity: [...new Set(curiosity)],
      });
    } catch (err) {
      console.warn('[ProfilePage] Could not load skills:', err.message);
    }
  }, []);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  // ── Load identities ────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    profileService
      .getUserIdentities()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setIdentities(list);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('[ProfilePage] Could not load identities:', err.message);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    profileService
      .getMyCollege()
      .then((c) => { if (!cancelled) setCollege(c); })
      .catch((err) => console.warn('[ProfilePage] Could not load college:', err.message));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    let cancelled = false;
    profileService
      .getMySchool()
      .then((s) => { if (!cancelled) setSchool(s); })
      .catch((err) => console.warn('[ProfilePage] Could not load school:', err.message));
    return () => { cancelled = true; };
  }, []);
  // ── Load identity orgs (Level 2 category + Level 3 platforms) ──
  useEffect(() => {
    if (!identities.length) return;
    const primary = identities.find((i) => i.isPrimary) ?? identities[0];
    if (primary?.id == null) return;

    let cancelled = false;
    profileService
      .getIdentityOrgs(primary.id)
      .then((res) => {
        if (cancelled) return;
        const orgs = profileService.normaliseOrgRows(res);
        const grouped = orgs.reduce(
          (acc, o) => ((acc[o.category] ??= []).push(o.name), acc),
          {}
        );
        setIdentityOrgs(grouped);
      })
      .catch((err) => {
        if (err.status !== 404) {
          console.warn('[ProfilePage] Could not load identity orgs:', err.message);
        }
      });
    return () => { cancelled = true; };
  }, [identities]);

  // ── Load posts ─────────────────────────────────────────────────────────────
  // getMyPosts uses GET /api/posts/feed + client-side filter by userId.
  // The old getPosts() was GET /api/posts which always returned [] (not implemented).

  const loadPosts = useCallback(async () => {
    setPostsLoading(true);

    try {
      const myPosts = await homePostService.getMyPosts(authUserId);
      setPosts(myPosts);
      setPostsLoading(false); // posts turant dekhase

      // Fetch live reaction counts for the user's posts in parallel to get verified backend counts
      const enrichedPosts = await Promise.all(
        myPosts.map(async (post) => {
          if (!post.id) return post;
          try {
            const reactionData = await homePostService.getReactions(post.id);
            const counts = reactionData?.counts ?? reactionData?.data?.counts ?? {};
            return {
              ...post,
              appreciations:
                typeof counts.APPRECIATE === 'number'
                  ? counts.APPRECIATE
                  : post.appreciations,
              helpfulCount:
                typeof counts.HELPFUL === 'number'
                  ? counts.HELPFUL
                  : post.helpfulCount,
              learnedCount:
                typeof counts.LEARNED === 'number'
                  ? counts.LEARNED
                  : post.learnedCount,
              appreciated:
                reactionData?.myReaction === 'APPRECIATE' || post.appreciated,
              helpful:
                reactionData?.myReaction === 'HELPFUL' || post.helpful,
            };
          } catch {
            return post;
          }
        })
      );

      setPosts((prev) => mergeById(prev, enrichedPosts));
    } catch (err) {
      console.error("[ProfilePage] Failed to load posts:", err);
      setPosts([]);
    } finally {
      setPostsLoading(false);
    }
  }, [authUserId]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  // (only one effect needed — loadPosts is stable via useCallback)

  // ── Load post counts (GET /api/posts/my-posts/counts) ─────────────────────
  // Runs once on mount. On error the component stays usable with a 0 fallback.
  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;

    profileService
      .getMyPostCounts()
      .then((counts) => {
        if (cancelled) return;
        setPostCounts(counts);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('[ProfilePage] Could not load post counts:', err.message);
        // Fall back to zeros so the UI never crashes
        setPostCounts({ totalPosts: 0, imageCount: 0, videoCount: 0, documentCount: 0 });
      });

    return () => { cancelled = true; };
  }, []);

  // ── Load connections count (GET /api/connections) ──────────────────────────
  // Runs once on mount. Shows real accepted-connection count in the stats row.
  useEffect(() => {
    if (authUserId == null) return;
    let cancelled = false;

    connectionService
      .getMyConnections()
      .then((list) => {
        if (cancelled) return;
        const n = Array.isArray(list) ? list.length : 0;
        setConnectionsCount(n);
        sessionStorage.setItem(CONN_KEY, String(n));
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('[ProfilePage] Could not load connections count:', err.message);
        setConnectionsCount((prev) => prev ?? 0);
      });

    return () => { cancelled = true; };
  }, [authUserId, CONN_KEY]);

  // ── Socket.IO for profile page ─────────────────────────────────────────────
  useEffect(() => {
    socketService.connect();

    // Listen for new posts (in case the user just created one on the home feed)
    const offPosts = socketService.onPostsBatch((batch) => {
      if (!Array.isArray(batch) || batch.length === 0) return;
      const userId = authUser?.id ?? authUser?.userId ?? authUser?._id;
      if (!userId) return;

      const incoming = batch
        .map(item => homePostService._normalisePost(item?.post ?? item))
        .filter(p => {
          const cid = p.creator?.id ?? p.creator?.userId ?? p.userId;
          return cid != null && String(cid) === String(userId) &&
            p.id && !String(p.id).startsWith('local-');
        });

      if (incoming.length === 0) return;

      setPosts(prev => {
        const existingIds = new Set(prev.map(p => String(p.id)));
        const fresh = incoming.filter(p => !existingIds.has(String(p.id)));
        if (fresh.length === 0) return prev;
        // Refresh post counts after new post arrives
        profileService.getMyPostCounts().then(setPostCounts).catch(() => { });
        loadDailyStats();
        return [...fresh, ...prev];
      });
    });

    // Listen for reaction / learned updates on the user's own posts
    const offUpdates = socketService.onPostUpdatesBatch((batch) => {
      if (batch.some((u) => ['learned', 'LEARNING_UPDATED'].includes(u.type))) {
        learnedService.getMyLearnedCount().then(setLearnedTotal).catch(() => { });
      }
      if (!Array.isArray(batch) || batch.length === 0) return;
      loadDailyStats();
      setPosts(prev => {
        let changed = false;
        const next = prev.map(post => {
          const updates = batch.filter(u => String(u.postId) === String(post.id));
          if (updates.length === 0) return post;
          let updated = { ...post };
          updates.forEach(u => {
            if (u.type === 'reaction' && u.counts) {
              if (typeof u.counts.APPRECIATE === 'number') updated.appreciations = u.counts.APPRECIATE;
              if (typeof u.counts.HELPFUL === 'number') updated.helpfulCount = u.counts.HELPFUL;
            } else if (u.type === 'learned' && typeof u.counts?.LEARNED === 'number') {
              updated.learnedCount = u.counts.LEARNED;
            }
          });
          changed = true;
          return updated;
        });
        return changed ? next : prev;
      });
    });

    // Listen for comment count updates on the user's own posts
    const offComments = socketService.onCommentUpdatesBatch((batch) => {
      if (!Array.isArray(batch) || batch.length === 0) return;
      setPosts(prev => {
        let changed = false;
        const next = prev.map(post => {
          const updates = batch.filter(u => String(u.postId) === String(post.id));
          if (updates.length === 0) return post;
          let updatedPost = { ...post };
          updates.forEach(u => {
            if (typeof u.count === 'number') {
              updatedPost.comments = u.count;
            } else if (u.action === 'created') {
              updatedPost.comments = Math.max(0, (updatedPost.comments ?? 0) + 1);
            } else if (u.action === 'deleted') {
              updatedPost.comments = Math.max(0, (updatedPost.comments ?? 0) - 1);
            }
          });
          changed = true;
          return updatedPost;
        });
        return changed ? next : prev;
      });
    });

    return () => {
      offPosts();
      offUpdates();
      offComments();
      socketService.disconnect();
    };
  }, [authUser, loadDailyStats]);

  // ── Skills modal ────────────────────────────────────────────────────────────
  const handleOpenSkillsModal = useCallback(() => setShowSkillsModal(true), []);
  const handleCloseSkillsModal = useCallback(() => setShowSkillsModal(false), []);

  const handleSkillsSaved = useCallback(
    async ({ silent = false } = {}) => {
      await loadSkills();
      if (!silent) showToast('Skills updated!');
    },
    [loadSkills, showToast]
  );

  // ── Comment panel handlers ──────────────────────────────────────────────────
  const handleDiscuss = useCallback((postId) => {
    setOpenCommentPostId(String(postId));
  }, []);

  // ── Delete Post ────────────────────────────────────────────────────────────
  /**
   * Delete a post owned by the authenticated user.
   * Ownership is verified by matching authUserId with the post's creator id.
   * The backend also enforces ownership and rejects unauthorised requests.
   * The post is removed from local state ONLY after the backend confirms success.
   */
  const handleDeletePost = useCallback(async (postId) => {
    if (pendingDelete.current.has(String(postId))) return;

    // Ownership check before calling the API
    const targetPost = posts.find((p) => String(p.id) === String(postId));
    if (!targetPost) throw new Error('Post not found.');

    const creatorId =
      targetPost.creator?.id ??
      targetPost.creator?.userId ??
      targetPost.userId ??
      null;

    if (
      authUserId != null &&
      creatorId != null &&
      String(creatorId) !== String(authUserId)
    ) {
      throw new Error('You can only delete your own posts.');
    }

    pendingDelete.current.add(String(postId));
    try {
      await homePostService.deletePost(postId);

      // Remove post from local list only after backend confirms success
      setPosts((prev) => prev.filter((p) => String(p.id) !== String(postId)));

      // Refresh post counts
      profileService
        .getMyPostCounts()
        .then((counts) => setPostCounts(counts))
        .catch((err) =>
          console.warn('[ProfilePage] Post counts refresh after delete:', err.message)
        );

      // Refresh appreciation / helpful / learned totals (AFTER the delete succeeds)
      loadEngagement();
      loadLearnedTotal();
      loadDailyStats();

      showToast('Post deleted.');
    } finally {
      pendingDelete.current.delete(String(postId));
    }
  }, [posts, authUserId, showToast, loadEngagement, loadLearnedTotal, loadDailyStats]);

  const handleCommentCountChange = useCallback((postId, delta) => {
    setPosts(prev => prev.map(p =>
      String(p.id) !== String(postId) ? p
        : { ...p, comments: Math.max(0, (p.comments ?? 0) + delta) }
    ));
  }, []);
  if (!authUser) return null;
  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="pp-layout" aria-label="EVOLV profile page">
      <ProfileSidebar
        user={authUser}
        profile={profileData}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <main className="pp-main" aria-label="Profile content">
        {/* Topbar */}
        <div className="pp-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="pp-mobile-menu-btn"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isSidebarOpen}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <h1 className="pp-topbar-title">My Profile</h1>
          </div>

          <div className="pp-topbar-actions">
            <button
              type="button"
              className="pp-mobile-overview-btn"
              onClick={() => setIsRightPanelOpen(true)}
              aria-expanded={isRightPanelOpen}
              title="Quick Overview"
            >
              <BarChart3 size={18} aria-hidden="true" />
              <span>Overview</span>
            </button>

          </div>
        </div>

        {/* Content */}
        <div className="pp-content">
          {profileLoading ? (
            <div>
              <div className="pp-hero-card">
                <div
                  className="pp-skeleton pp-skeleton-hero"
                  style={{ borderRadius: '20px 20px 0 0' }}
                />
                <div style={{ padding: '0 28px 24px' }}>
                  <div
                    style={{
                      marginTop: -44,
                      marginBottom: 16,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div
                      className="pp-skeleton"
                      style={{
                        width: 90,
                        height: 90,
                        borderRadius: '50%',
                        border: '4px solid #fff',
                      }}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <div
                        className="pp-skeleton"
                        style={{ width: 80, height: 36, borderRadius: 10 }}
                      />
                      <div
                        className="pp-skeleton"
                        style={{ width: 36, height: 36, borderRadius: 10 }}
                      />
                    </div>
                  </div>
                  <div
                    className="pp-skeleton"
                    style={{ width: 200, height: 24, marginBottom: 8 }}
                  />
                  <div
                    className="pp-skeleton"
                    style={{ width: 120, height: 16, marginBottom: 12 }}
                  />
                  <div
                    className="pp-skeleton"
                    style={{ width: '80%', height: 14, marginBottom: 6 }}
                  />
                  <div
                    className="pp-skeleton"
                    style={{ width: '60%', height: 14 }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <ProfileHero
                profile={profileData}
                user={authUser}
                identities={identities}
                showToast={showToast}
                onOpenSettings={() => setShowSettingsModal(true)}
                postCounts={postCounts}
                connectionsCount={connectionsCount}
                skills={skills}
                college={college}
                school={school}
                identityOrgs={identityOrgs}
              />

              <SkillsCard skills={skills} onEditSkills={handleOpenSkillsModal} />

              {postsLoading ? (
                <div className="pp-content-card" aria-busy="true">
                  <div style={{ padding: 20, display: 'flex', gap: 12 }}>
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="pp-skeleton"
                        style={{ flex: 1, aspectRatio: '1', borderRadius: 12 }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <ContentSection
                  posts={posts}
                  authUserId={authUserId}
                  onDiscuss={handleDiscuss}
                  onDelete={handleDeletePost}
                />
              )}
            </>
          )}
        </div>
      </main>


      {!profileLoading && (
        <ProfileRightPanel
          profile={profileData}
          skills={skills}
          identities={identities}
          postCount={
            postCounts != null
              ? postCounts.totalPosts
              : posts.length
          }
          posts={posts}
          totals={reactionTotals}
          dailyStats={dailyStats}
          isOpen={isRightPanelOpen}
          onClose={() => setIsRightPanelOpen(false)}
        />
      )}


      {showSkillsModal && (
        <EditSkillsModal
          skills={skills}
          onClose={handleCloseSkillsModal}
          onSaved={handleSkillsSaved}
        />
      )}

      {showSettingsModal && (
        <SettingsModal onClose={() => setShowSettingsModal(false)} />
      )}

      <div
        className={`pp-toast ${toast.visible ? 'show' : ''}${toast.isError ? ' error' : ''}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {toast.message}
      </div>

      {/* Comment panel — slide-in panel for profile post comments */}
      {openCommentPostId && (
        <CommentPanel
          postId={openCommentPostId}
          currentUser={authUser}
          onClose={() => setOpenCommentPostId(null)}
          onCountChange={handleCommentCountChange}
        />
      )}
    </div>
  );
}
