import { forceLogout } from './sessionService.js';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';
const TOKEN_KEY = 'evolv_auth_token';
const SEARCH_ENDPOINT = '/api/profile/search';

// UI tab id -> response ni key
const RESPONSE_KEY = { user: 'users', skill: 'skills', post: 'posts', series: 'series' };

const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;

const fullUrl = (url) => (url && url.startsWith('/') ? `${API_BASE_URL}${url}` : url || '');

const NORMALISE = {
  user: (u) => ({
    id: u.userId ?? u.id ?? u._id,
    name: u.fullName ?? u.name ?? u.username ?? '',
    username: u.username ?? '',
    avatar: fullUrl(u.avatarUrl ?? u.avatar),
    field: u.field ?? u.role ?? '',
  }),
  skill: (s) => ({ id: s.skillId ?? s.id ?? s._id, name: s.name ?? s.skillName ?? s.title ?? '' }),
  // posts / series no response haji joyo nathi, etle ghana field names check karya che
  post: (p) => ({
    id: p.postId ?? p.id ?? p._id,
    name: p.caption || p.title || p.content || 'Post',
    raw: { ...p, id: p.id ?? p.postId ?? p._id },
  }),
  series: (s) => ({
    id: s.seriesId ?? s.id ?? s._id,
    name: s.name ?? s.title ?? s.seriesName ?? 'Series',
  }),
};

async function search(query, type = 'user', { signal } = {}) {
  const q = query.trim();
  if (!q) return [];

  const token = getToken();
  const params = new URLSearchParams({ search: q, type });
  const res = await fetch(`${API_BASE_URL}${SEARCH_ENDPOINT}?${params}`, {
    signal,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401 && token) forceLogout();
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload?.message || `Search failed (${res.status})`);

  // Response: data.users.results / data.skills.results ...
  // supports data: [...], data.users.results, data.users and data.results
  const data = payload?.data;
  const group = data?.[RESPONSE_KEY[type]];
  const list = [data, group?.results, group, data?.results].find(Array.isArray) ?? [];

  return list.map(NORMALISE[type]).filter((item) => item.id != null);
}

export const userSearchService = {
  search,
  // juno function, biji koi file vaparti hoy to chalu rahe
  searchUsers: (query) => search(query, 'user'),
};
