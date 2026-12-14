const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';
const TOKEN_KEY = 'evolv_auth_token';

export const formatGender = (g) => {
  const v = String(g ?? '').trim();
  if (!v) return '';
  const map = { PREFER_NOT_TO_SAY: 'Prefer not to say' };
  const key = v.toUpperCase();
  if (map[key]) return map[key];
  return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase().replace(/_/g, ' ');
};

const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;

const PROFILE_ENDPOINT = (id) => `/api/profile/${id}/complete`;
const CONNECTIONS_COUNT_ENDPOINT = null;

const SUGGESTION_ENDPOINT = {
  skills: '/api/skills/suggestions/skills',
  curiosities: '/api/skills/suggestions/curiosities',
};

// Turns one suggestion row into the shape the card uses
function normaliseSuggestion(row) {
  const u = row?.user ?? row ?? {};
  const shared = toNames(
    firstArray(row, [
      'commonSkills', 'matchedSkills', 'sharedSkills', 'skills',
      'commonCuriosities', 'matchedCuriosities', 'sharedCuriosities', 'curiosities',
    ])
  );
  return {
    id: u.id ?? u.userId ?? row?.userId ?? null,
    displayName: u.fullName ?? u.name ?? u.username ?? 'User',
    username: u.username ?? '',
    profileImage: u.avatarUrl ?? u.avatar ?? u.profileImage ?? '',
    domain:
      u.primaryRole ?? u.role ?? u.identity?.name ?? u.identityType?.name ??
      shared[0] ?? 'Community Member',
    matched: shared.slice(0, 3),
  };
}
async function request(path) {
  const token = getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const err = new Error(`Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function toSkillList(src) {
  if (Array.isArray(src)) {
    return src.map((s) => (typeof s === 'string' ? s : s?.name)).filter(Boolean);
  }
  if (typeof src === 'string' && src.trim()) {
    return src.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return null;
}

const pickNumber = (...vals) => {
  for (const v of vals) {
    if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
  }
  return null;
};

const PROFILE_DETAILS_ENDPOINT = (id) => `/api/skills/users/${id}/profile-details`;

const itemName = (i) =>
  typeof i === 'string'
    ? i
    : i?.name ?? i?.skill?.name ?? i?.skillName ?? i?.title ?? i?.category?.name ?? null;

const firstArray = (obj, keys) => {
  for (const k of keys) if (Array.isArray(obj?.[k])) return obj[k];
  return [];
};

const toNames = (arr) => [...new Set(arr.map(itemName).filter(Boolean))];

function normaliseDetails(raw) {
  const root = raw?.data ?? raw ?? {};

  const identities = firstArray(root, ['identities']);
  const primary = identities.find((i) => i.isPrimary) ?? identities[0];

  const skillRows = firstArray(root, ['skills', 'userSkills']);
  const byType = (re) =>
    toNames(skillRows.filter((r) => re.test(String(r.relationshipType ?? ''))));

  return {
    roles: identities.map((i) => i.identityType?.name).filter(Boolean),
    primaryRole: primary?.identityType?.name ?? null,
    learning: byType(/learn/i),
    expertise: byType(/expert|proficient|know|teach/i),
    curiosity: toNames(firstArray(root, ['curiosities', 'curiosity', 'curiousAbout'])),
    skills: toNames(skillRows),
  };
}

function normaliseProfile(raw, fallbackId) {
  const root = raw?.data ?? raw ?? {};
  const p = root.profile ?? root.user ?? root;

  const connectionsCount = pickNumber(
    p.connectionsCount, p.connectionCount, p.connections_count,
    root.connectionsCount, root.connectionCount,
    p.stats?.connections, p.stats?.connectionsCount,
    root.stats?.connections, root.stats?.connectionsCount,
    p._count?.connections,
    Array.isArray(p.connections) ? p.connections.length : null,
    Array.isArray(root.connections) ? root.connections.length : null,
  );

  return {
    id: p.id ?? p.userId ?? p._id ?? fallbackId,
    name: p.fullName ?? p.name ?? p.username ?? 'User',
    username: p.username ?? '',
    avatar: p.avatarUrl ?? p.avatar ?? p.profileImage ?? '',
    bio: p.bio ?? p.about ?? p.description ?? '',
    gender: p.gender ?? null,
    field: p.role ?? p.field ?? p.headline ?? 'Community Member',
    connectionsCount,
    skills: toSkillList(p.skills ?? root.skills ?? p.interests),
  };
}

export const userProfileService = {
  async getUserProfile(userId) {
    if (!PROFILE_ENDPOINT) return null;
    const raw = await request(PROFILE_ENDPOINT(userId));
    return normaliseProfile(raw, userId);
  },
    /** Another user's college. Returns { id, name } or null. */
  async getUserCollege(userId) {
    const raw = await request(`/api/user-identities/college/${userId}`);
    const c = raw?.college ?? raw?.data?.college ?? null;
    if (!c) return null;
    if (typeof c === 'string') return { id: '', name: c };
    const name = c.name ?? c.collegeName ?? '';
    return name ? { id: c.id ?? c.collegeId ?? '', name } : null;
  },

  async getConnectionsCount(userId) {
    if (!CONNECTIONS_COUNT_ENDPOINT) return null;
    const raw = await request(CONNECTIONS_COUNT_ENDPOINT(userId));
    const d = raw?.data ?? raw;
    const n = d?.count ?? d?.connectionsCount ?? d?.total;
    return Number.isFinite(Number(n)) ? Number(n) : null;
  },
  async getProfileDetails(userId) {
    const raw = await request(PROFILE_DETAILS_ENDPOINT(userId));
    return normaliseDetails(raw);
  },
  /** GET /api/posts/profile/:userId  → all public posts of that user */
  async getUserPosts(userId) {
    const raw = await request(`/api/posts/profile/${userId}`);
    const rows = Array.isArray(raw) ? raw : raw?.data ?? raw?.posts ?? [];
    return Array.isArray(rows) ? rows : [];
  },
  /** GET /api/connections/user/:userId → people connected with that user */
  async getUserConnections(userId) {
    const raw = await request(`/api/connections/user/${userId}`);
    const rows = Array.isArray(raw) ? raw : raw?.data ?? [];
    const people = (Array.isArray(rows) ? rows : [])
      .map((r) => {
        const u = r.user ?? r;
        return {
          connectionId: r.connectionId ?? r.id ?? null,
          id: u.id ?? u.userId ?? null,
          name: u.name ?? u.fullName ?? u.username ?? 'User',
          username: u.username ?? '',
          avatar: u.avatarUrl ?? u.avatar ?? '',
        };
      })
      .filter((p) => p.id != null);

    return {
      total: Number(raw?.totalConnections ?? people.length),
      people,
    };
  },
  /** kind = 'skills' | 'curiosities' */
  async getSuggestions(kind, page = 1, limit = 10) {
    const raw = await request(`${SUGGESTION_ENDPOINT[kind]}?page=${page}&limit=${limit}`);
    const rows = Array.isArray(raw) ? raw : raw?.data ?? [];
    return {
      message: raw?.message ?? '',
      people: rows.map(normaliseSuggestion).filter((p) => p.id != null),
    };
  },
};



