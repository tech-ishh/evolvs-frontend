import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Home, Compass, BookOpen, MessageCircle, User,
  LogOut, Search, MoreHorizontal, Pin,
  Image, Paperclip, Smile, Send, ChevronLeft,
  CheckCheck, Check, X, Menu, Plus, FileText, Film, Download
} from 'lucide-react';
import { authService } from '../../services/authService.js';
import {
  messageService, normaliseMessage, getFileKind, attachmentLabel
} from '../../services/messageService.js';
import socketService from '../../services/socketService.js';
import { notificationService } from '../../services/notificationService.js';
import { isMessageNotification } from '../../components/hooks/useNotificationCount.jsx';
import { navigate } from '../../utils/navigate.js';
import EmojiPicker from 'emoji-picker-react';
import './MessagesPage.css';



// ─── Avatar with image fallback ────────────────────────────────────────────────
function ConvAvatar({ src, name, size = 46, online = false }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = (name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="mp-conv-avatar-wrap">
      <div className="mp-conv-avatar" style={{ width: size, height: size, minWidth: size, minHeight: size }}>
        {src && !imgErr ? (
          <img src={src} alt={name} onError={() => setImgErr(true)} />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {online && <span className="mp-online-dot" />}
    </div>
  );
}

// ─── Nav Rail ─────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'home', Icon: Home, label: 'Home', hash: '/home' },
  { id: 'discover', Icon: Compass, label: 'Discover', hash: '/discover' },
  { id: 'learning', Icon: BookOpen, label: 'Learning', hash: '/learning' },
  { id: 'messages', Icon: MessageCircle, label: 'Messages', hash: '/messages' },
  // { id: 'community', Icon: Users, label: 'Community', hash: '/connections' },
];

function NavRail({ user }) {
  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <nav className="mp-nav-rail" aria-label="Main navigation">

      <div className="mp-nav-items">
        {NAV_ITEMS.map(({ id, Icon, label, hash }) => (
          <button
            key={id}
            className={`mp-nav-btn${id === 'messages' ? ' active' : ''}`}
            onClick={() => navigate(hash)}
            aria-label={label}
            aria-current={id === 'messages' ? 'page' : undefined}
          >
            <Icon size={20} />
            <span className="mp-nav-tooltip">{label}</span>
          </button>
        ))}

        <div className="mp-nav-divider" />

        <button className="mp-nav-btn" onClick={() => navigate('/profile')} aria-label="Profile">
          <User size={20} />
          <span className="mp-nav-tooltip">Profile</span>
        </button>
      </div>

      <div className="mp-nav-bottom">
        <button
          className="mp-nav-btn"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={18} />
          <span className="mp-nav-tooltip">Log out</span>
        </button>
      </div>
    </nav>
  );
}

// ─── Conversation Item ─────────────────────────────────────────────────────────
function ConversationItem({ conv, isActive, onClick }) {
  return (
    <div
      className={`mp-conv-item${isActive ? ' active' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Conversation with ${conv.user}`}
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <ConvAvatar src={conv.avatar} name={conv.user} size={46} online={conv.online} />
      <div className="mp-conv-body">
        <div className="mp-conv-top">
          <span className="mp-conv-name">{conv.user}</span>
          <span className="mp-conv-time">{conv.timestamp}</span>
        </div>
        <div className="mp-conv-bottom">
          <span className={`mp-conv-preview${conv.unreadCount > 0 ? ' unread' : ''}${isEmojiOnly(conv.lastMessage) ? ' mp-preview-emoji' : ''}`}>
            {conv.lastMessage}
          </span>
          {conv.unreadCount > 0 && (
            <span className="mp-unread-badge">{conv.unreadCount}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Learning Goal Card (rich message) ────────────────────────────────────────
function LearningGoalCard({ card }) {
  const skills = Array.isArray(card?.skills) ? card.skills : [];
  const progress = card?.progress ?? 0;

  return (
    <div className="mp-learning-card">
      <div className="mp-lc-label">Learning Goal</div>
      <div className="mp-lc-title">{card?.title}</div>
      <div className="mp-lc-progress-wrap">
        <div className="mp-lc-progress-top">
          <span className="mp-lc-progress-label">Progress</span>
          <span className="mp-lc-progress-pct">{progress}%</span>
        </div>
        <div className="mp-lc-bar">
          <div className="mp-lc-bar-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="mp-lc-skills">
        {skills.map(skill => (
          <span key={skill} className="mp-lc-skill-tag">{skill}</span>
        ))}
      </div>
      <button className="mp-lc-btn">
        View Learning Goal
      </button>
    </div>
  );
}
// true when the text is ONLY emojis (max 3), like WhatsApp
const EMOJI_ONLY_RE = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200D|\uFE0F|\p{Regional_Indicator})+$/u;

const isEmojiOnly = (text = '') => {
  const t = text.trim();
  if (!t || !EMOJI_ONLY_RE.test(t)) return false;
  // count emojis (grapheme clusters), allow up to 3
  const count = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].length;
  return count <= 3;
};

// ─── Attachment helpers ───────────────────────────────────────────────────────
const fileExt = (name = '') =>
  name.includes('.') ? name.split('.').pop().toUpperCase() : 'FILE';

const fileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

// ─── Attachment viewer (image / video / document) ─────────────────────────────
function AttachmentView({ attachment }) {
  const { kind, url, name, size } = attachment;

  if (kind === 'image') {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="mp-att-img-link">
        <img className="mp-att-img" src={url} alt={name || 'image'} />
      </a>
    );
  }

  if (kind === 'video') {
    return <video className="mp-att-video" src={url} controls preload="metadata" playsInline />;
  }

  const sub = [fileExt(name), fileSize(size)].filter(Boolean).join(' · ');

  return (
    <a className="mp-att-doc" href={url} target="_blank" rel="noreferrer" download>
      <span className="mp-att-doc-ico"><FileText size={22} /></span>
      <span className="mp-att-doc-meta">
        <span className="mp-att-doc-name">{name || 'Document'}</span>
        {sub && <span className="mp-att-doc-sub">{sub}</span>}
      </span>
      <Download size={18} className="mp-att-doc-dl" />
    </a>
  );
}

// ─── Single message bubble ────────────────────────────────────────────────────
function MessageBubble({ msg, conv }) {
  const isMe = msg.sender === 'me';

  const renderStatus = () => {
    if (!isMe) return null;
    if (msg.status === 'sending') return <Check size={13} className="mp-msg-status" style={{ opacity: 0.25 }} />;
    if (msg.status === 'delivered') return <Check size={13} className="mp-msg-status" style={{ opacity: 0.5 }} />;
    if (msg.status === 'read') return <CheckCheck size={13} className="mp-msg-status" />;
    return null;
  };

  return (
    <div className={`mp-msg-row ${msg.sender}`} aria-label={isMe ? 'Sent message' : `Message from ${conv?.user}`}>
      {!isMe ? (
        <div className="mp-msg-avatar">
          {conv?.avatar ? (
            <img src={conv.avatar} alt={conv.user} onError={e => { e.target.style.display = 'none'; }} />
          ) : (
            (conv?.user || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
          )}
        </div>
      ) : (
        <div className="mp-msg-avatar-spacer" />
      )}

      <div className="mp-msg-content">
        {msg.type === 'learning-card' ? (
          <LearningGoalCard card={msg.card} />
        ) : (
          <div
            className={`mp-bubble${msg.attachment ? ' mp-bubble-att' : ''}${!msg.attachment && isEmojiOnly(msg.text) ? ' mp-bubble-emoji' : ''
              }`}
          >
            {msg.attachment && <AttachmentView attachment={msg.attachment} />}
            {msg.text ? <div>{msg.text}</div> : null}
          </div>
        )}
        <div className="mp-msg-meta">
          <span className="mp-msg-time">{msg.timestamp}</span>
          {renderStatus()}
        </div>
      </div>

      <div className="mp-msg-avatar-spacer" />
    </div>
  );
}

// ─── Message Composer ─────────────────────────────────────────────────────────
const MAX_MB = { image: 10, video: 50, document: 20 }; // match your backend limits

function MessageComposer({ onSend, onSendFile }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);
  const imageInputRef = useRef(null);
  const docInputRef = useRef(null);

  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);
  const [pending, setPending] = useState(null); // { file, kind, previewUrl }

  const [showEmoji, setShowEmoji] = useState(false);
  const emojiWrapRef = useRef(null);

  const [attachOpen, setAttachOpen] = useState(false);
  const attachWrapRef = useRef(null);

  const showNotice = useCallback((msg) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3000);
  }, []);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  // free the preview blob when it is replaced/removed
  useEffect(() => () => {
    if (pending?.previewUrl) URL.revokeObjectURL(pending.previewUrl);
  }, [pending]);

  // close emoji picker on outside click / Escape
  useEffect(() => {
    if (!showEmoji) return;
    const onDown = (e) => {
      if (emojiWrapRef.current && !emojiWrapRef.current.contains(e.target)) setShowEmoji(false);
    };
    const onKey = (e) => e.key === 'Escape' && setShowEmoji(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showEmoji]);

  // close attach menu on outside click / Escape
  useEffect(() => {
    if (!attachOpen) return;
    const onDown = (e) => {
      if (attachWrapRef.current && !attachWrapRef.current.contains(e.target)) setAttachOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setAttachOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [attachOpen]);

  const handlePick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allows picking the same file again
    if (!file) return;

    const kind = getFileKind(file);
    if (file.size > MAX_MB[kind] * 1024 * 1024) {
      showNotice(`${kind} must be under ${MAX_MB[kind]} MB`);
      return;
    }
    setPending({ file, kind, previewUrl: kind === 'image' ? URL.createObjectURL(file) : '' });
    textareaRef.current?.focus();
  };

  const resetBox = () => {
    setText('');
    setShowEmoji(false);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();

    if (pending) {
      const { file } = pending;
      setPending(null);
      resetBox();
      try {
        await onSendFile(file, trimmed);
      } catch (err) {
        showNotice(err?.message || 'Upload failed');
      }
      return;
    }

    if (!trimmed) return;
    onSend(trimmed);
    resetBox();
  }, [text, pending, onSend, onSendFile, showNotice]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e) => {
    setText(e.target.value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 120) + 'px';
    }
  };

  const handleEmojiClick = (emojiData) => {
    const emoji = emojiData.emoji;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText((prev) => prev.slice(0, start) + emoji + prev.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="mp-composer">
      {notice && (
        <div className="mp-coming-soon" role="status" aria-live="polite">{notice}</div>
      )}

      {/* selected file preview */}
      {pending && (
        <div className="mp-pending">
          {pending.kind === 'image' ? (
            <img src={pending.previewUrl} alt="" className="mp-pending-thumb" />
          ) : (
            <span className="mp-pending-ico">
              {pending.kind === 'video' ? <Film size={20} /> : <FileText size={20} />}
            </span>
          )}
          <span className="mp-pending-name">{pending.file.name}</span>
          <button type="button" className="mp-pending-x" onClick={() => setPending(null)} aria-label="Remove file">
            <X size={14} />
          </button>
        </div>
      )}

      {/* hidden file inputs */}
      <input
        ref={docInputRef}
        type="file"
        hidden
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
        onChange={handlePick}
      />
      <input
        ref={imageInputRef}
        type="file"
        hidden
        accept="image/*,video/*"
        onChange={handlePick}
      />

      <div className="mp-composer-inner">
        {/* + button with attach menu */}
        <div className="mp-attach-wrap" ref={attachWrapRef}>
          <button
            type="button"
            className={`mp-attach-btn${attachOpen ? ' open' : ''}`}
            aria-label="Attach"
            aria-expanded={attachOpen}
            onClick={() => { setAttachOpen((v) => !v); setShowEmoji(false); }}
          >
            <Plus size={22} />
          </button>

          {attachOpen && (
            <div className="mp-attach-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setAttachOpen(false); imageInputRef.current?.click(); }}
              >
                <span className="mp-attach-ico photo"><Image size={18} /></span>
                Photo or video
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { setAttachOpen(false); docInputRef.current?.click(); }}
              >
                <span className="mp-attach-ico doc"><FileText size={18} /></span>
                Document
              </button>
            </div>
          )}
        </div>

        {/* text field with emoji button inside */}
        <div className="mp-composer-field">
          <textarea
            ref={textareaRef}
            className="mp-composer-textarea"
            placeholder={pending ? 'Add a caption…' : 'Write a message...'}
            value={text}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            rows={1}
            aria-label="Message input"
          />

          <div className="mp-emoji-wrap" ref={emojiWrapRef}>
            <button
              type="button"
              className="mp-composer-icon-btn"
              aria-label="Emoji"
              aria-expanded={showEmoji}
              onClick={() => { setShowEmoji((v) => !v); setAttachOpen(false); }}
            >
              <Smile size={20} />
            </button>

            {showEmoji && (
              <div className="mp-emoji-popover">
                <EmojiPicker
                  onEmojiClick={handleEmojiClick}
                  width={320}
                  height={380}
                  lazyLoadEmojis
                  skinTonesDisabled
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="mp-send-btn"
          onClick={handleSend}
          disabled={!text.trim() && !pending}
          aria-label="Send message"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}

// ─── New Chat Panel (search connections → start conversation) ─────────────────
function NewChatPanel({ onPick, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults([]); setError(''); return; }

    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const list = await messageService.searchConnections(term);
        if (!cancelled) setResults(list);
      } catch (err) {
        if (!cancelled) setError('Search failed.');
        console.error('[NewChatPanel]', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350); // debounce

    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);

  return (
    <div className="mp-newchat">
      <div className="mp-newchat-top">
        <input
          className="mp-search-input mp-newchat-input"
          placeholder="Search your connections…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        <button type="button" className="mp-newchat-close" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      {loading && <div className="mp-newchat-note">Searching…</div>}
      {error && <div className="mp-newchat-note" style={{ color: '#c41c4a' }}>{error}</div>}
      {!loading && !error && q.trim().length >= 2 && results.length === 0 && (
        <div className="mp-newchat-note">No connections found</div>
      )}

      {results.map((p) => (
        <div
          key={p.userId}
          className="mp-conv-item"
          role="button"
          tabIndex={0}
          onClick={() => onPick(p)}
          onKeyDown={(e) => e.key === 'Enter' && onPick(p)}
        >
          <ConvAvatar src={p.avatarUrl} name={p.name} size={38} />
          <div className="mp-conv-body">
            <div className="mp-conv-name">{p.name}</div>
            <div className="mp-conv-preview">@{p.username}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ChatWindow({
  conv, messages, onSend, onSendFile, onBack, chatOpen, onMenu, loading,
  isPinned, onTogglePin, onMarkRead,
}) {
  const endRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  // reset the little panels when another conversation is opened
  useEffect(() => {
    setSearchOpen(false); setTerm(''); setMenuOpen(false); setMediaOpen(false);
  }, [conv?.id]);

  useEffect(() => {
    if (!term) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, term]);

  if (!conv) {
    return (
      <div className={`mp-chat${chatOpen ? ' chat-open' : ''}`}>
        <div className="mp-empty-chat">
          <div className="mp-empty-chat-icon"><MessageCircle size={28} /></div>
          <p>Select a conversation to start chatting</p>
        </div>
      </div>
    );
  }

  const openProfile = () => {
    if (!conv.userId) return;
    navigate(`/profile/${conv.userId}`);
  };

  const q = term.trim().toLowerCase();
  const visible = q
    ? messages.filter((m) =>
      (m.text || '').toLowerCase().includes(q) ||
      (m.attachment?.name || '').toLowerCase().includes(q))
    : messages;

  const mediaItems = messages.filter((m) => m.attachment);
  const photosVideos = mediaItems.filter((m) => m.attachment.kind !== 'document');
  const docs = mediaItems.filter((m) => m.attachment.kind === 'document');

  return (
    <div className={`mp-chat${chatOpen ? ' chat-open' : ''}`}>
      <header className="mp-chat-header">
        <button type="button" className="mp-back-btn" onClick={onBack} aria-label="Back to conversations">
          <ChevronLeft size={20} />
        </button>
        <button type="button" className="mp-mobile-menu-btn" onClick={onMenu} aria-label="Open navigation menu">
          <Menu size={22} />
        </button>

        {/* avatar + name → user profile */}
        <button type="button" className="mp-chat-header-profile" onClick={openProfile} aria-label={`View ${conv.user}'s profile`}>
          <ConvAvatar src={conv.avatar} name={conv.user} size={40} online={conv.online} />
          <div className="mp-chat-header-info">
            <div className="mp-chat-header-name">{conv.user}</div>
          </div>
        </button>

        <div className="mp-chat-header-actions">
          <button
            type="button"
            className={`mp-header-action-btn${searchOpen ? ' active' : ''}`}
            aria-label="Search messages"
            onClick={() => { setSearchOpen((v) => !v); setTerm(''); }}
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            className={`mp-header-action-btn${isPinned ? ' active' : ''}`}
            aria-label={isPinned ? 'Unpin conversation' : 'Pin conversation'}
            onClick={onTogglePin}
          >
            <Pin size={18} fill={isPinned ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className={`mp-header-action-btn${mediaOpen ? ' active' : ''}`}
            aria-label="Media"
            onClick={() => setMediaOpen((v) => !v)}
          >
            <Image size={18} />
          </button>

          <div className="mp-more-wrap">
            <button
              type="button"
              className="mp-header-action-btn"
              aria-label="More options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MoreHorizontal size={18} />
            </button>

            {menuOpen && (
              <>
                <button type="button" className="mp-more-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
                <div className="mp-more-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); openProfile(); }}>
                    View profile
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onMarkRead(); }}>
                    Mark as read
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="mp-chat-search">
          <Search size={15} />
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search in this chat…"
          />
          <button type="button" onClick={() => { setSearchOpen(false); setTerm(''); }} aria-label="Close search">
            <X size={15} />
          </button>
        </div>
      )}

      {mediaOpen && (
        <div className="mp-media-panel">
          <div className="mp-media-head">
            <strong>Shared media</strong>
            <button type="button" onClick={() => setMediaOpen(false)} aria-label="Close media"><X size={16} /></button>
          </div>

          {mediaItems.length === 0 && <p className="mp-media-empty">No media shared yet</p>}

          {photosVideos.length > 0 && (
            <div className="mp-media-grid">
              {photosVideos.map((m) => (
                <a key={m.id} href={m.attachment.url} target="_blank" rel="noreferrer" className="mp-media-tile">
                  {m.attachment.kind === 'image'
                    ? <img src={m.attachment.url} alt="" />
                    : <video src={m.attachment.url} preload="metadata" />}
                </a>
              ))}
            </div>
          )}

          {docs.map((m) => (
            <a key={m.id} href={m.attachment.url} target="_blank" rel="noreferrer" className="mp-att-doc mp-media-doc">
              <FileText size={20} />
              <span className="mp-att-doc-name">{m.attachment.name || 'Document'}</span>
            </a>
          ))}
        </div>
      )}

      <div className="mp-messages-area" role="log" aria-live="polite" aria-label="Messages">
        <div className="mp-date-sep"><span className="mp-date-sep-label">Today</span></div>

        {loading && messages.length === 0 && (
          <p style={{ textAlign: 'center', fontSize: 13, color: 'rgba(9,3,15,0.4)' }}>Loading messages…</p>
        )}

        {q && visible.length === 0 && (
          <p style={{ textAlign: 'center', fontSize: 13, color: 'rgba(9,3,15,0.4)' }}>No messages found</p>
        )}

        {visible.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} conv={conv} />
        ))}

        <div ref={endRef} />
      </div>

      <MessageComposer onSend={onSend} onSendFile={onSendFile} />
    </div>
  );
}

// ─── Messages Page (root) ─────────────────────────────────────────────────────
export default function MessagesPage() {
  const user = authService.getCurrentUser();
  const myId = user?.id ?? user?.userId ?? user?._id ?? null;

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [allMessages, setAllMessages] = useState({});
  const [convLoading, setConvLoading] = useState(true);
  const [convError, setConvError] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [pinnedIds, setPinnedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mp-pinned') || '[]'); } catch { return []; }
  });

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;
  const activeMessages = (activeId && allMessages[activeId]) || [];

  const togglePin = (id) =>
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try { localStorage.setItem('mp-pinned', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });

  // Load conversations on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setConvLoading(true);
        setConvError('');
        const list = await messageService.getConversations(myId);
        if (!cancelled) setConversations(list);
      } catch (err) {
        if (!cancelled) setConvError('Could not load conversations.');
        console.error('[MessagesPage]', err);
      } finally {
        if (!cancelled) setConvLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const activeIdRef = useRef(null);
  useEffect(() => { activeIdRef.current = activeId; }, [activeId]);

  // ── Real-time messages ──
  useEffect(() => {
    socketService.connect();   // must be called BEFORE onMessageNew

    const off = socketService.onMessageNew(async (payload) => {
      const raw = payload?.message ?? payload;
      const convId = payload?.conversationId ?? raw?.conversationId;
      if (!convId) return;

      const msg = normaliseMessage(raw, myId);
      if (msg.sender === 'me') return;                 // I already added it when sending

      const isActive = String(activeIdRef.current) === String(convId);

      // 1) append to the open chat (no duplicates)
      setAllMessages((prev) => {
        const list = prev[convId];
        if (!list) return prev;
        if (list.some((m) => String(m.id) === String(msg.id))) return prev;
        return { ...prev, [convId]: [...list, msg] };
      });

      // 2) update the sidebar
      let found = false;
      setConversations((prev) =>
        prev.map((c) => {
          if (String(c.id) !== String(convId)) return c;
          found = true;
          return {
            ...c,
            lastMessage: msg.text || attachmentLabel(msg.attachment),
            timestamp: msg.timestamp,
            unreadCount: isActive ? 0 : (c.unreadCount || 0) + 1,
          };
        })
      );
      if (!found) {
        try { setConversations(await messageService.getConversations(myId)); } catch { }
      }

      // 3) chat is open → mark read
      if (isActive) messageService.markRead(convId).catch(() => { });
    });

    return () => {
      off();
      socketService.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId]);

  const handleStartChat = async (person) => {
    try {
      const conv = await messageService.startConversation(person.userId, person, myId);
      if (!conv.id) throw new Error('Backend did not return a conversation id');

      setConversations((prev) =>
        prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
      );
      setNewChatOpen(false);
      setSearchQuery('');
      handleSelectConversation(conv); // opens chat and loads messages
    } catch (err) {
      console.error('[MessagesPage] start conversation failed:', err);
      setConvError('Could not start conversation.');
    }
  };
  const [msgNotifs, setMsgNotifs] = useState([]);

  const loadMsgNotifs = useCallback(async () => {
    try {
      const list = await notificationService.getAll();
      setMsgNotifs(list.filter((n) => !n.isRead && isMessageNotification(n)));
    } catch {
      /* keep previous */
    }
  }, []);

  // Load now, refresh every 15s, and when another page changes notifications
  useEffect(() => {
    loadMsgNotifs();
    const t = setInterval(loadMsgNotifs, 15000);
    window.addEventListener('notifications-changed', loadMsgNotifs);
    return () => {
      clearInterval(t);
      window.removeEventListener('notifications-changed', loadMsgNotifs);
    };
  }, [loadMsgNotifs]);

  // Keep the conversation list fresh so new messages appear
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        setConversations(await messageService.getConversations(myId));
      } catch { /* ignore */ }
    }, 15000);
    return () => clearInterval(t);
  }, [myId]);

  // Notification text is "<Name> sent you a message." so match on the name
  const notifsFor = (conv) => {
    const name = (conv?.user || '').toLowerCase();
    if (!name) return [];
    return msgNotifs.filter((n) => String(n.message || '').toLowerCase().includes(name));
  };

  const unreadFor = (conv) => Math.max(conv.unreadCount || 0, notifsFor(conv).length);

  const markConvNotifsRead = async (conv) => {
    const mine = notifsFor(conv);
    if (mine.length === 0) return;
    setMsgNotifs((prev) => prev.filter((n) => !mine.some((m) => m.id === n.id))); // instant
    try {
      await Promise.all(mine.map((n) => notificationService.markRead(n.id)));
      window.dispatchEvent(new Event('notifications-changed')); // updates Home badge
    } catch {
      loadMsgNotifs(); // restore the real state if it failed
    }
  };

  // If a new message arrives while that chat is open, clear it straight away
  useEffect(() => {
    if (activeConv) markConvNotifsRead(activeConv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msgNotifs]);


  // Filter conversations by search
  const q = searchQuery.toLowerCase();
  const filteredConversations = conversations
    .filter((c) =>
      (c.user || '').toLowerCase().includes(q) ||
      (c.lastMessage || '').toLowerCase().includes(q)
    )
    .sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id)));

  const handleSelectConversation = async (conv) => {
    setActiveId(conv.id);
    setChatOpen(true);
    markConvNotifsRead(conv);

    // clear unread badge locally
    setConversations((prev) =>
      prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
    );
    if (conv.unreadCount > 0) messageService.markRead(conv.id).catch(() => { });

    try {
      setMsgLoading(true);
      const msgs = await messageService.getMessages(conv.id, myId);
      setAllMessages((prev) => ({ ...prev, [conv.id]: msgs }));
    } catch (err) {
      console.error('[MessagesPage] load messages failed:', err);
      setAllMessages((prev) => ({ ...prev, [conv.id]: [] }));
    } finally {
      setMsgLoading(false);
    }
  };

  // Open a chat requested from a profile page ("Message" button)
  useEffect(() => {
    if (convLoading) return;               // wait until the list has loaded

    let target = null;
    try {
      const raw = sessionStorage.getItem('evolv-chat-with');
      if (raw) {
        sessionStorage.removeItem('evolv-chat-with');   // use only once
        target = JSON.parse(raw);
      }
    } catch { /* ignore */ }
    if (!target?.userId) return;

    const existing = conversations.find(
      (c) => String(c.userId) === String(target.userId)
    );

    if (existing) {
      handleSelectConversation(existing);
    } else {
      handleStartChat({
        userId: target.userId,
        name: target.name,
        username: target.username,
        avatarUrl: target.avatarUrl,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convLoading]);

  const handleSend = useCallback(async (text) => {
    if (!activeId) return;
    const convId = activeId;
    const tempId = `local-${Date.now()}`;
    const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const tempMsg = { id: tempId, sender: 'me', text, timestamp: timeStr, status: 'sending', type: 'text' };

    setAllMessages((prev) => ({ ...prev, [convId]: [...(prev[convId] || []), tempMsg] }));
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, lastMessage: text, timestamp: timeStr } : c))
    );

    try {
      const saved = await messageService.sendMessage(convId, text, myId);
      setAllMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) => (m.id === tempId ? saved : m)),
      }));
    } catch (err) {
      console.error('[MessagesPage] send failed:', err);
      setAllMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).filter((m) => m.id !== tempId),
      }));
    }
  }, [activeId, myId]);

  const handleSendFile = useCallback(async (file, text) => {
    if (!activeId) return;
    const convId = activeId;
    const tempId = `local-${Date.now()}`;
    const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const attachment = {
      url: URL.createObjectURL(file),   // instant local preview
      kind: getFileKind(file),
      name: file.name,
      size: file.size,
    };

    const tempMsg = {
      id: tempId, sender: 'me', text: text || '', timestamp: timeStr,
      status: 'sending', type: 'attachment', attachment,
    };

    setAllMessages((prev) => ({ ...prev, [convId]: [...(prev[convId] || []), tempMsg] }));
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, lastMessage: text || attachmentLabel(attachment), timestamp: timeStr } : c
      )
    );

    try {
      const saved = await messageService.sendAttachment(convId, file, text, myId);
      const finalMsg = { ...saved, attachment: saved.attachment ?? attachment };
      setAllMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).map((m) => (m.id === tempId ? finalMsg : m)),
      }));
    } catch (err) {
      setAllMessages((prev) => ({
        ...prev,
        [convId]: (prev[convId] || []).filter((m) => m.id !== tempId),
      }));
      throw err; // composer shows the error text
    }
  }, [activeId, myId]);

  return (
    <div className="mp-layout">
      {/* Left navigation rail */}
      <NavRail user={user} />

      {mobileMenuOpen && (
        <div className="mp-mobile-nav-layer">
          <button
            type="button"
            className="mp-mobile-nav-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          />

          <aside className="mp-mobile-nav-drawer" aria-label="Main navigation">
            <div className="mp-mobile-nav-header">
              <div className="mp-nav-logo">
                <span>ev</span>
              </div>

              <button
                type="button"
                className="mp-mobile-menu-btn"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={22} />
              </button>
            </div>

            {NAV_ITEMS.map(({ id, Icon, label, hash }) => (
              <button
                key={id}
                type="button"
                className={`mp-mobile-nav-item ${id === 'messages' ? 'active' : ''}`}
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (id !== 'messages') navigate(hash);
                }}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            ))}

            <div className="mp-mobile-nav-divider" />

            <button
              type="button"
              className="mp-mobile-nav-item"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/profile');
              }}
            >
              <User size={20} />
              <span>Profile</span>
            </button>

            <button
              type="button"
              className="mp-mobile-nav-item"
              onClick={async () => {
                setMobileMenuOpen(false);
                await authService.logout();
                navigate('/login');
              }}
            >
              <LogOut size={20} />
              <span>Log out</span>
            </button>
          </aside>
        </div>
      )}

      {/* Conversation sidebar */}
      <aside className={`mp-sidebar${chatOpen ? ' chat-open' : ''}`} aria-label="Conversations">
        <div className="mp-sidebar-header">
          <div className="mp-hero">
            <h1 className="mp-sidebar-title">Messages</h1>
            <button
              type="button"
              className="mp-newchat-btn"
              onClick={() => setNewChatOpen((v) => !v)}
              aria-label="New conversation"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              className="mp-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
        {newChatOpen && (
          <NewChatPanel onPick={handleStartChat} onClose={() => setNewChatOpen(false)} />
        )}
        <div className="mp-conv-list" role="list" aria-label="Conversation list">
          {convLoading ? (
            <div style={{ padding: '24px 20px', fontSize: 14, color: 'rgba(9,3,15,0.4)' }}>
              Loading conversations…
            </div>
          ) : convError ? (
            <div style={{ padding: '24px 20px', fontSize: 14, color: '#c41c4a' }}>{convError}</div>
          ) : filteredConversations.length === 0 ? (
            <div style={{ padding: '24px 20px', fontSize: 14, color: 'rgba(9,3,15,0.35)' }}>
              {conversations.length === 0 ? 'No conversations yet' : 'No conversations found'}
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <ConversationItem
                key={conv.id}
                conv={{ ...conv, unreadCount: conv.id === activeId ? 0 : unreadFor(conv) }}
                isActive={conv.id === activeId}
                onClick={() => handleSelectConversation(conv)}
              />
            ))
          )}
        </div>
      </aside>

      {/* Chat window */}
      <ChatWindow
        conv={activeConv}
        messages={activeMessages}
        onSend={handleSend}
        onSendFile={handleSendFile}
        onBack={() => setChatOpen(false)}
        chatOpen={chatOpen}
        loading={msgLoading}
        onMenu={() => setMobileMenuOpen(true)}
        isPinned={activeId ? pinnedIds.includes(activeId) : false}
        onTogglePin={() => activeId && togglePin(activeId)}
        onMarkRead={() => {
          if (!activeConv) return;
          markConvNotifsRead(activeConv);
          messageService.markRead(activeConv.id).catch(() => { });
          setConversations((prev) => prev.map((c) => (c.id === activeConv.id ? { ...c, unreadCount: 0 } : c)));
        }}
      />
    </div>
  );
}