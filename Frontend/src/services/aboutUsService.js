const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';

const SKILLS_ENDPOINT = '/api/skills/total-count';
const SUMMARY_ENDPOINT = '/api/admin/dashboard/summary'; // public route, no token needed

const getJson = async (path) => {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`${path} failed (${res.status})`);
  const raw = await res.json();
  return raw?.data ?? raw ?? {};
};

const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : null);

export const aboutUsService = {
  /** Returns { skills, users, posts, reactions }. A failed API gives null for its values. */
  async getStats() {
    const [skillsRes, summaryRes] = await Promise.allSettled([
      getJson(SKILLS_ENDPOINT),
      getJson(SUMMARY_ENDPOINT),
    ]);

    if (skillsRes.status === 'rejected') console.warn('[aboutUs]', skillsRes.reason.message);
    if (summaryRes.status === 'rejected') console.warn('[aboutUs]', summaryRes.reason.message);

    const skills = skillsRes.status === 'fulfilled' ? skillsRes.value : {};
    const summary = summaryRes.status === 'fulfilled' ? summaryRes.value : {};

    return {
      skills: num(skills.totalSkills),
      users: num(summary.totalUsers),
      posts: num(summary.totalPosts),
      reactions: num(summary.totalReactions),
    };
  },
};