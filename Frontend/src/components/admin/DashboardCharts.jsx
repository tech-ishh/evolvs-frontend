import { useMemo } from 'react';

/* ───────────── STATIC DATA (used until the API is ready) ───────────── */

const STATIC_SKILL_POSTS = [
  { name: 'Web Development', value: 21 },
  { name: 'JavaScript', value: 18 },
  { name: 'AI/ML', value: 16 },
  { name: 'Physics', value: 14 },
  { name: 'Time Management', value: 11 },
  { name: 'Photography', value: 10 },
  { name: 'Filmmaking', value: 9 },
  { name: 'Editing', value: 9 },
];

const STATIC_IDENTITY_USERS = [
  { name: 'Student', value: 62 },
  { name: 'Creator', value: 38 },
  { name: 'Professional', value: 27 },
  { name: 'Mentor', value: 14 },
  { name: 'Freelancer', value: 11 },
  { name: 'Other', value: 6 },
];

const COLORS = ['#7C3AED', '#A66DF0', '#C4A0F5', '#22C55E', '#F59E0B', '#38BDF8', '#EF4444', '#EC4899', '#14B8A6', '#64748B'];

/* ───────────── API → chart rows ─────────────
   Accepts [{ skill, posts }] or { data: [...] }. Adjust the key lists
   below if your backend uses different field names. */

const toRows = (payload, nameKeys, valueKeys) => {
  const raw = payload?.data ?? payload;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  return raw.map((r) => ({
    name: nameKeys.map((k) => r?.[k]).find(Boolean) ?? 'Unknown',
    value: Number(valueKeys.map((k) => r?.[k]).find((v) => v != null) ?? 0),
  }));
};

const styles = `
.adm-dc-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem; }
@media (max-width: 1000px) { .adm-dc-grid { grid-template-columns: 1fr; } }
.adm-dc-grid .adm-dash-section { margin-bottom: 0; }
.adm-dc-body { padding: 1.25rem; }
.adm-dc-sample { font-size: 0.68rem; font-weight: 600; color: #B86B00; background: #FFF6E0; padding: 0.15rem 0.55rem; border-radius: 20px; }
.adm-dc-row { display: grid; grid-template-columns: 130px 1fr 36px; align-items: center; gap: 0.75rem; margin-bottom: 0.7rem; font-size: 0.82rem; }
.adm-dc-row:last-child { margin-bottom: 0; }
.adm-dc-name { color: #51485D; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.adm-dc-track { height: 10px; background: #F0ECF4; border-radius: 99px; overflow: hidden; }
.adm-dc-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #AA45F5, #8B2FD8); }
.adm-dc-val { text-align: right; font-weight: 700; color: #211B2B; }
.adm-dc-donut { display: flex; flex-wrap: wrap; gap: 1.25rem; align-items: center; justify-content: center; }
.adm-dc-legend { flex: 1; min-width: 190px; display: flex; flex-direction: column; gap: 0.55rem; }
.adm-dc-leg-row { display: flex; align-items: center; gap: 0.55rem; font-size: 0.82rem; color: #51485D; }
.adm-dc-leg-row b { margin-left: auto; color: #211B2B; }
.adm-dc-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.adm-dc-pct { color: #81788D; font-size: 0.75rem; min-width: 44px; text-align: right; }
.adm-dc-legend { max-height: 220px; overflow-y: auto; padding-right: 0.25rem; }
.adm-dc-skills-scroll { max-height: 420px; overflow-y: auto; }
.adm-dc-skills-scroll::-webkit-scrollbar { width: 6px; }
.adm-dc-skills-scroll::-webkit-scrollbar-thumb { background: rgba(170,69,245,0.25); border-radius: 4px; }
`;

function SkillPostsChart({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="adm-dc-skills-scroll">
      <div className="adm-dc-body">
        {rows.map((r) => (
          <div className="adm-dc-row" key={r.name}>
            <span className="adm-dc-name" title={r.name}>{r.name}</span>
            <div className="adm-dc-track"><div className="adm-dc-fill" style={{ width: `${(r.value / max) * 100}%` }} /></div>
            <span className="adm-dc-val">{r.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IdentityUsersChart({ rows }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const radius = 60;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="adm-dc-body adm-dc-donut">
      <svg width="190" height="190" viewBox="0 0 160 160" role="img" aria-label="Users by identity">
        <g transform="rotate(-90 80 80)">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#F0ECF4" strokeWidth="22" />
          {rows.map((r, i) => {
            const len = (r.value / total) * circ;
            const el = (
              <circle
                key={r.name} cx="80" cy="80" r={radius} fill="none"
                stroke={COLORS[i % COLORS.length]} strokeWidth="22"
                strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </g>
        <text x="80" y="76" textAnchor="middle" style={{ fontSize: 11, fill: '#81788D' }}>Total users</text>
        <text x="80" y="98" textAnchor="middle" style={{ fontSize: 24, fontWeight: 800, fill: '#211B2B' }}>{total.toLocaleString()}</text>
      </svg>

      <div className="adm-dc-legend">
        {rows.map((r, i) => (
          <div className="adm-dc-leg-row" key={r.name}>
            <i className="adm-dc-dot" style={{ background: COLORS[i % COLORS.length] }} />
            <span>{r.name}</span>
            <b>{r.value.toLocaleString()}</b>
            <span className="adm-dc-pct">{((r.value / total) * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* skillPosts / identityUsers: API responses (or null while the API doesn't exist) */
export default function DashboardCharts({ skillPosts = null, identityUsers = null }) {
  const skillRows = useMemo(
    () => toRows(skillPosts, ['skillName', 'skill', 'name', 'label'], ['totalPosts', 'posts', 'postCount', 'count', 'total']),
    [skillPosts],
  );
  const identityRows = useMemo(
    () => toRows(identityUsers, ['identityName', 'identity', 'name', 'label'], ['totalUsers', 'users', 'userCount', 'count', 'total']),
    [identityUsers],
  );

  const skills = (skillRows ?? STATIC_SKILL_POSTS).slice().sort((a, b) => b.value - a.value);
  const identities = (identityRows ?? STATIC_IDENTITY_USERS).slice().sort((a, b) => b.value - a.value);

  return (
    <>
      <style>{styles}</style>
      <div className="adm-dc-grid">
        <div className="adm-dash-section">
          <div className="adm-dash-section-header">
            <span className="adm-dash-section-title">Posts by Skill ({skills.length})</span>
            {!skillRows && <span className="adm-dc-sample">Sample data</span>}
          </div>
          <SkillPostsChart rows={skills} />
        </div>

        <div className="adm-dash-section">
          <div className="adm-dash-section-header">
            <span className="adm-dash-section-title">Users by Identity</span>
            {!identityRows && <span className="adm-dc-sample">Sample data</span>}
          </div>
          <IdentityUsersChart rows={identities} />
        </div>
      </div>
    </>
  );
}
