import { useCallback, useEffect, useRef } from 'react';
import { homePostService } from '../../services/homePostService.js';

// Each button has its own flag + count, so they never affect each other
const FIELDS = {
  APPRECIATE: ['appreciated', 'appreciations'],
  HELPFUL: ['helpful', 'helpfulCount'],
  LEARNED: ['learned', 'learnedCount'],
};

// Saves still running: "HELPFUL:12" -> { want, saved }
const jobs = new Map();
// setPosts of every mounted page
const pages = new Set();

function apply(post, type, on) {
  const [flag, countKey] = FIELDS[type];
  if (Boolean(post[flag]) === on) return post;

  const next = {
    ...post,
    [flag]: on,
    [countKey]: Math.max(0, (Number(post[countKey]) || 0) + (on ? 1 : -1)),
  };
  if (type === 'APPRECIATE') next.liked = on;
  return next;
}

function patch(setPosts, id, type, on) {
  setPosts((list) => {
    let changed = false;
    const next = list.map((p) => {
      if (String(p.id) !== String(id)) return p;
      const updated = apply(p, type, on);
      if (updated !== p) changed = true;
      return updated;
    });
    return changed ? next : list;
  });
}

const broadcast = (id, type, on) =>
  pages.forEach((setPosts) => patch(setPosts, id, type, on));

function send(id, type, on) {
  if (type === 'LEARNED') {
    return on ? homePostService.markLearned(id) : homePostService.unmarkLearned(id);
  }
  return on
    ? homePostService.addReaction(id, type)
    : homePostService.removeReaction(id, type);
}

// One request at a time per button; fast clicks end on the last choice
async function run(key, id, type, job) {
  while (job.want !== job.saved) {
    const target = job.want;
    try {
      await send(id, type, target);
      job.saved = target;
    } catch (err) {
      console.warn(`[usePostReactions] ${type} failed:`, err.message);
      job.want = job.saved; // rollback
      broadcast(id, type, job.saved);
      break;
    }
  }
  jobs.delete(key);
}

export function usePostReactions(posts, setPosts) {
  const postsRef = useRef(posts);

  useEffect(() => {
    pages.add(setPosts);
    return () => { pages.delete(setPosts); };
  }, [setPosts]);

  // If a page loads old data while a save is running, keep the user's choice
  useEffect(() => {
    postsRef.current = posts;
    jobs.forEach((job, key) => {
      const [type, id] = key.split(':');
      patch(setPosts, id, type, job.want);
    });
  }, [posts, setPosts]);

  const toggle = useCallback((id, type) => {
    if (!FIELDS[type] || !/^\d+$/.test(String(id))) return;

    const key = `${type}:${id}`;
    let job = jobs.get(key);
    const isNew = !job;

    if (isNew) {
      const post = postsRef.current.find((p) => String(p.id) === String(id));
      if (!post) return;
      const now = Boolean(post[FIELDS[type][0]]);
      job = { want: now, saved: now };
      jobs.set(key, job);
    }

    job.want = !job.want;
    broadcast(id, type, job.want); // screen changes immediately
    if (isNew) run(key, id, type, job); // API runs in background
  }, []);

  const toggleReaction = useCallback((id, type) => toggle(id, type), [toggle]);
  const toggleLearned = useCallback((id) => toggle(id, 'LEARNED'), [toggle]);

  return { toggleReaction, toggleLearned };
}

export default usePostReactions;
