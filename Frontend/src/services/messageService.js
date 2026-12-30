import { forceLogout } from './sessionService.js';
const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';
const BASE = `${API_BASE_URL}/api/messaging`;
const TOKEN_KEYS = ['evolv_auth_token', 'token', 'accessToken', 'access_token'];

const getToken = () => {
  for (const key of TOKEN_KEYS) {
    const t = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (t) return t.replace(/^"|"$/g, '');
  }
  return null;
};

async function request(path, options = {}) {
  const token = getToken();
  const url = `${BASE}${path}`;

  // For FormData the browser must set Content-Type (with the boundary) itself
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const res = await fetch(url, {
    ...options,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401 && token) forceLogout();

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(' ')
      : payload?.message || payload?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

const toList = (res, key) => {
  if (Array.isArray(res)) return res;
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (key && Array.isArray(d?.[key])) return d[key];
  return [];
};

const formatTime = (d) =>
  d ? new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';

// ── file helpers ──
export const getFileKind = (file) =>
  file?.type?.startsWith('image/') ? 'image'
    : file?.type?.startsWith('video/') ? 'video'
      : 'document';

export const attachmentLabel = (att) => {
  if (!att) return '';
  if (att.kind === 'image') return '📷 Photo';
  if (att.kind === 'video') return '🎥 Video';
  return '📄 Document';
};

const detectKind = (mime = '', type = '', url = '') => {
  const s = `${mime} ${type}`.toLowerCase();
  if (s.includes('image')) return 'image';
  if (s.includes('video')) return 'video';
  if (/\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url)) return 'image';
  if (/\.(mp4|webm|mov|mkv)(\?|$)/i.test(url)) return 'video';
  return 'document';
};

const normaliseConversation = (c = {}, myId) => {
  const participants = Array.isArray(c.participants) ? c.participants : [];
  const other =
    participants.find((p) => String(p.userId) !== String(myId)) ??
    participants[0] ??
    c.otherUser ?? c.participant ?? c.user ?? c.partner ?? {};

  const last = c.lastMessage;
  const lastText =
    typeof last === 'string' ? last : last?.text ?? last?.content ?? last?.message ?? '';
  const lastTime = typeof last === 'object' ? last?.createdAt : null;

  return {
    id: c.id ?? c.conversationId ?? c.conversation?.id,
    userId: other.userId ?? other.id,
    user:
      other.name ?? other.username ?? c.otherUserName ?? c.name ??
      (typeof c.user === 'string' ? c.user : 'Unknown'),
    avatar: other.avatarUrl ?? c.otherUserAvatar ?? c.avatarUrl ?? c.avatar ?? '',
    online: Boolean(other.online ?? c.online),
    lastMessage: lastText,
    timestamp: formatTime(lastTime ?? c.updatedAt ?? c.lastMessageAt) || c.timestamp || '',
    unreadCount: Number(c.unreadCount ?? 0),
  };
};

export const normaliseMessage = (m = {}, myId) => {
  const senderId = m.senderId ?? m.sender_id ?? m.sender?.id;

  // attachment (field names guessed from common backends – adjust here if yours differ)
  const att = m.attachment ?? m.file ?? {};
  let url = m.attachmentUrl ?? m.fileUrl ?? m.mediaUrl ?? att.url ?? att.fileUrl ?? '';
  if (url && url.startsWith('/')) url = `${API_BASE_URL}${url}`;

  const attachment = url
    ? {
      url,
      kind: detectKind(
        att.mimeType ?? att.mimetype ?? m.mimeType ?? '',
        att.type ?? m.attachmentType ?? m.type ?? '',
        url
      ),
      name: att.fileName ?? att.originalName ?? att.name ?? m.fileName ?? url.split('/').pop(),
      size: att.size ?? m.fileSize ?? null,
    }
    : null;

  return {
    id: m.id ?? m.messageId,
    sender: String(senderId) === String(myId) ? 'me' : 'them',
    text: m.text ?? m.content ?? m.message ?? '',
    timestamp: formatTime(m.createdAt ?? m.created_at) || m.timestamp || '',
    createdAt: m.createdAt ?? m.created_at ?? null,
    status: m.status ?? (m.readAt || m.isRead ? 'read' : 'delivered'),
    type: attachment ? 'attachment' : (m.type ?? 'text'),
    attachment,
    card: m.card,
  };
};

export const messageService = {
  async getConversations(myId) {
    const res = await request('/conversations');
    return toList(res, 'conversations').map((c) => normaliseConversation(c, myId));
  },

  async startConversation(userId, person, myId) {
    const res = await request(`/conversations/start/${userId}`, { method: 'POST' });
    const raw = res?.data?.conversation ?? res?.data ?? res;
    const conv = normaliseConversation(raw, myId);
    return {
      ...conv,
      user: conv.user === 'Unknown' ? person?.name ?? person?.username ?? 'Unknown' : conv.user,
      avatar: conv.avatar || person?.avatarUrl || '',
    };
  },

  async getMessages(conversationId, myId) {
    const res = await request(`/conversations/${conversationId}/messages`);
    return toList(res, 'messages').map((m) => normaliseMessage(m, myId));
  },

  async sendMessage(conversationId, text, myId) {
    const res = await request(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, content: text }),
    });
    return normaliseMessage(res?.data?.message ?? res?.data ?? res, myId);
  },

  // POST /messaging/conversations/:id/messages/attachment  (form-data: content, file)
  // Same endpoint for image, video and document.
  async sendAttachment(conversationId, file, text, myId) {
    const form = new FormData();
    form.append('content', text || '');
    form.append('file', file);
    const res = await request(`/conversations/${conversationId}/messages/attachment`, {
      method: 'POST',
      body: form,
    });
    return normaliseMessage(res?.data?.message ?? res?.data ?? res, myId);
  },

  async markRead(conversationId) {
    return request(`/conversations/${conversationId}/read`, { method: 'PATCH' });
  },

  async searchConnections(query) {
    const res = await request(`/connections/search?search=${encodeURIComponent(query)}`);
    return toList(res);
  },
};