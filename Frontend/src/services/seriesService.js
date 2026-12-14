/**
 * EVOLV Series Service — REAL API
 *
 * GET    /api/series                         -> all my series (with posts[])
 * GET    /api/series/:id                     -> single series
 * POST   /api/series                         -> create series  { name }
 * DELETE /api/series/:id                     -> delete series (posts detach thay)
 * POST   /api/series/:seriesId/posts/:postId -> existing post ne series ma add
 * PATCH  /api/series/:seriesId/posts/:postId -> series post update { caption }
 * DELETE /api/series/:seriesId/posts/:postId -> series post remove
 *
 * UI shape:
 *   { id, name, description, totalPosts, createdAt,
 *     parts: [{ number, postId, caption, postType, createdAt }] }
 */
import { forceLogout } from './sessionService.js';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';
const TOKEN_KEY = 'evolv_auth_token';

const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;

const request = async (path, options = {}) => {
  const token = getToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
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
};

// postId -> { seriesId, seriesName, partNumber }  (feed ma badge batavva mate)
const seriesByPost = new Map();

const mapSeries = (s) => {
  const posts = Array.isArray(s?.posts) ? [...s.posts] : [];
  posts.sort(
    (a, b) =>
      new Date(a.publishedAt || a.createdAt || 0) -
      new Date(b.publishedAt || b.createdAt || 0)
  );

  return {
    id: s.id,
    name: s.name,
    description: s.description ?? '',
    totalPosts: s.totalPosts ?? posts.length,
    createdAt: s.createdAt,
    rawPosts: posts,
    parts: posts.map((p, i) => ({
      number: i + 1,
      postId: String(p.id),
      caption: p.caption ?? '',
      postType: p.postType ?? '',
      createdAt: p.createdAt,
    })),
  };
};

const cacheSeries = (series) => {
  series.parts.forEach((p) => {
    seriesByPost.set(p.postId, {
      seriesId: series.id,
      seriesName: series.name,
      partNumber: p.number,
    });
  });
};

export const seriesService = {
  /** GET /api/series */
  async getMySeries() {
    const result = await request('/api/series', { method: 'GET' });
    const raw = Array.isArray(result)
      ? result
      : Array.isArray(result?.data)
        ? result.data
        : [];

    const list = raw.map(mapSeries);
    seriesByPost.clear();
    list.forEach(cacheSeries);
    return list;
  },

  /** GET /api/series/:id */
  async getSeriesById(id) {
    const result = await request(`/api/series/${id}`, { method: 'GET' });
    const series = mapSeries(result?.data ?? result);
    cacheSeries(series);
    return series;
  },

  /** POST /api/series  body: { name } */
  async createSeries(name) {
    const title = String(name || '').trim();
    if (!title) throw new Error('Enter a series name.');
    if (title.length > 60) throw new Error('Series name can be up to 60 characters.');

    const result = await request('/api/series', {
      method: 'POST',
      body: JSON.stringify({ name: title }),
    });
    return mapSeries(result?.data ?? result);
  },

  /** DELETE /api/series/:id */
  async deleteSeries(id) {
    const result = await request(`/api/series/${id}`, { method: 'DELETE' });
    for (const [postId, info] of seriesByPost) {
      if (info.seriesId === id) seriesByPost.delete(postId);
    }
    return result;
  },

  /**
   * POST /api/series/:seriesId/posts/:postId
   * partNumber backend ne nathi jatu, fakt badge cache mate vaparyu che.
   */
  async addPostToSeries(seriesId, partNumber, postId) {
    if (!/^\d+$/.test(String(postId))) {
      throw new Error('Post is still uploading. Try again in a moment.');
    }
    const result = await request(`/api/series/${seriesId}/posts/${postId}`, {
      method: 'POST',
    });
    return result;
  },

  /** PATCH /api/series/:seriesId/posts/:postId  body: { caption } */
  async updatePostInSeries(seriesId, postId, caption) {
    const text = String(caption || '').trim();
    if (!text) throw new Error('Caption cannot be empty.');
    return request(`/api/series/${seriesId}/posts/${postId}`, {
      method: 'PATCH',
      body: JSON.stringify({ caption: text }),
    });
  },

  /** DELETE /api/series/:seriesId/posts/:postId */
  async removePostFromSeries(seriesId, postId) {
    const result = await request(`/api/series/${seriesId}/posts/${postId}`, {
      method: 'DELETE',
    });
    seriesByPost.delete(String(postId));
    return result;
  },

  /** Sync lookup (FeedPost badge). getMySeries() pachi cache bhrai jay che. */
  getSeriesForPost(postId) {
    return seriesByPost.get(String(postId)) ?? null;
  },
};