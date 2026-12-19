/**
 * EVOLV Creator Service
 *
 * Handles creator discovery and recommendation logic.
 * Currently uses mock data; swap `fetchRecommendedCreators` for a real
 * API call when the backend is ready — the UI does not need to change.
 *
 * Future API endpoints:
 *   GET  /api/creators/recommended?interests=a,b,c
 *   GET  /api/creators/:id
 *   POST /api/connections  { fromUserId, toCreatorId }
 */
// ─── Avatar fallback helper ────────────────────────────────────────────────────
function avatarUrl(seed) {
  // DiceBear "avataaars" — deterministic, neutral, no external brand assets.
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}


// ─── Recommendation scoring ────────────────────────────────────────────────────
/**
 * Score a creator against a user's interest list.
 *   +3  primary domain exactly matches an interest
 *   +1  per matching skill tag
 * Sorted descending; ties preserve original order.
 */
function scoreCreator(creator, interests) {
  const interestSet = new Set(interests.map((i) => i.toLowerCase().trim()));
  let score = 0;

  if (interestSet.has(creator.domain.toLowerCase().trim())) score += 3;

  for (const skill of creator.skills) {
    if (interestSet.has(skill.toLowerCase().trim())) score += 1;
  }

  return score;
}

/**
 * Fetch recommended creators for the given interest list.
 *
 * @param {string[]} interests   - e.g. ['Web Development', 'AI/ML', 'UI/UX']
 * @param {number}   limit       - max results (default: 10)
 * @returns {Promise<Object[]>}  - resolves with scored + sorted creator list
 */
export async function fetchRecommendedCreators(interests = [], limit = 10) {
  // ── Simulate network latency (remove when using a real API) ──
  await new Promise((resolve) => setTimeout(resolve, 700));

 
  const scored = MOCK_CREATORS.map((c) => ({
    ...c,
    _score: scoreCreator(c, interests),
  }));

  scored.sort((a, b) => b._score - a._score);

  return scored.slice(0, limit);
}

/**
 * Send a connection request to a creator.
 *
 * @param {string} creatorId
 * @returns {Promise<{success: boolean}>}
 */
export async function connectToCreator(creatorId) {
  // ── Simulate network ──
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log(`[creatorService] Connection request sent → ${creatorId}`);
  return { success: true };
}
