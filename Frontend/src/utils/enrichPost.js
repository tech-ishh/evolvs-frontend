import {
  getPostReactions, getPostLearned, normaliseReactions, getCachedFlags,
} from '../services/reactionTotals.js';

export async function enrichPost(p) {
  if (!/^\d+$/.test(String(p.id))) return p;
  const cached = getCachedFlags(p.id);
  const [r, l] = await Promise.allSettled([getPostReactions(p.id), getPostLearned(p.id)]);
  return {
    ...p,
    ...(r.status === 'fulfilled'
      ? normaliseReactions(r.value, p.id)
      : { appreciated: cached.appreciated, helpful: cached.helpful }),
    ...(l.status === 'fulfilled' ? l.value : { learned: cached.learned }),
  };
}