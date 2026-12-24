import { useState, useEffect, useRef } from 'react';
import { FileText, Heart, BookOpen, Zap, Download, RefreshCw, TrendingUp, TrendingDown,Users } from 'lucide-react';
import AdminLayout from './AdminLayout.jsx';
import AdminProtectedRoute from './AdminProtectedRoute.jsx';
import ApiLogsSection from './ApiLogsSection.jsx';
import { adminService } from '../../services/adminService.js';
import { useAdminLive } from '../hooks/useAdminLive.js';

/* ───────────────────────── MOCK DATA (remove when API is ready) ───────────────────────── */

const MOCK_SKILLS = [
  { name: 'JavaScript', score: 92, growth: 18, explored: 18, completed: 14, likes: 34, done: 19 },
  { name: 'Physics', score: 86, growth: 13.2, explored: 14, completed: 11, likes: 21, done: 14 },
  { name: 'AI/ML', score: 89, growth: 25.4, explored: 16, completed: 12, likes: 41, done: 22 },
  { name: 'Web Development', score: 94, growth: 11.9, explored: 21, completed: 17, likes: 52, done: 27 },
  { name: 'Filmmaking', score: 79, growth: 8.2, explored: 9, completed: 7, likes: 18, done: 9 },
  { name: 'Time Management', score: 82, growth: -3.5, explored: 11, completed: 8, likes: 15, done: 11 },
  { name: 'Videography', score: 77, growth: 10, explored: 8, completed: 6, likes: 14, done: 8 },
  { name: 'Photography', score: 84, growth: 9.1, explored: 10, completed: 8, likes: 26, done: 12 },
  { name: 'Storytelling', score: 75, growth: 8.7, explored: 7, completed: 5, likes: 19, done: 10 },
  { name: 'Editing', score: 81, growth: 9.5, explored: 9, completed: 7, likes: 22, done: 13 },
];

const PERIOD_FACTOR = { today: 0.04, week: 0.25, month: 1, year: 12, custom: 1 };

const buildSeries = (range) => {
  const points = { '7d': 7, '30d': 30, '3m': 12, '1y': 12 }[range] ?? 30;
  return Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    const current = 72 + t * 16 + Math.sin(i * 0.9) * 2;
    const previous = 66 + t * 15 + Math.cos(i * 0.7) * 1.5;
    return { current: +current.toFixed(1), previous: +previous.toFixed(1) };
  });
};

const buildMock = (period, range) => {
  const f = PERIOD_FACTOR[period] ?? 1;
  const n = (v) => Math.max(1, Math.round(v * f));
  return {
    kpis: {
      totalPosts: { value: n(48), change: 14.3 },
      totalEngagement: { value: n(1284), change: 22.8 },
      learningActivity: { value: n(142), change: 9.2 },
      growthScore: { value: 88.4, change: 6.4 },
    },
    series: buildSeries(range),
    weekly: [
      { label: 'Week 1', explored: 32, shared: 8, completed: 26 },
      { label: 'Week 2', explored: 39, shared: 11, completed: 32 },
      { label: 'Week 3', explored: 36, shared: 10, completed: 34 },
      { label: 'Week 4', explored: 47, shared: 14, completed: 40 },
    ],
    engagement: [
      { label: 'Likes', value: n(742) },
      { label: 'Comments', value: n(318) },
      { label: 'Shares & Saves', value: n(146) },
      { label: 'Skill Endorsements', value: n(78) },
    ],
    skills: MOCK_SKILLS,
  };
};

/* ───────────────────────── CONSTANTS ───────────────────────── */

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
  { key: 'custom', label: 'Custom' },
];
const RANGES = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '3m', label: '3 months' },
  { key: '1y', label: '1 year' },
];
/* ───────────────────────── STYLES ───────────────────────── */

const styles = `
.perf-root { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1A1523; }
.perf-root * { box-sizing: border-box; }
.perf-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
.perf-title { font-size: 1.9rem; font-weight: 800; letter-spacing: -0.5px; margin: 0; }
.perf-sub { color: #71677E; font-size: 0.9rem; margin: 0.2rem 0 0; }
.perf-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; }
.perf-seg { display: inline-flex; background: #fff; border: 1px solid #ECE8F2; border-radius: 12px; padding: 4px; gap: 2px; }
.perf-seg button { border: none; background: transparent; padding: 0.45rem 0.9rem; border-radius: 9px; font: inherit; font-size: 0.82rem; font-weight: 600; color: #51485D; cursor: pointer; }
.perf-seg button:hover { color: #7C3AED; }
.perf-seg button.on { background: #7C3AED; color: #fff; }
.perf-seg.small button { padding: 0.35rem 0.75rem; font-size: 0.78rem; }
.perf-seg.small button.on { background: #fff; color: #7C3AED; box-shadow: 0 0 0 1px #E4D9FB; }
.perf-btn { display: inline-flex; align-items: center; gap: 0.45rem; border: none; background: #7C3AED; color: #fff; padding: 0.65rem 1.1rem; border-radius: 12px; font: inherit; font-size: 0.85rem; font-weight: 600; cursor: pointer; box-shadow: 0 6px 16px rgba(124,58,237,0.28); }
.perf-btn:hover { background: #6D28D9; }
.perf-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; border: 1px solid #ECE8F2; background: #fff; color: #51485D; cursor: pointer; }
.perf-icon-btn:hover { color: #7C3AED; border-color: #D8C8F8; }
.perf-spin { animation: perf-rot 0.8s linear infinite; }
@keyframes perf-rot { to { transform: rotate(360deg); } }
.perf-custom { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 1rem; font-size: 0.82rem; color: #71677E; }
.perf-custom input { border: 1px solid #ECE8F2; border-radius: 10px; padding: 0.45rem 0.7rem; font: inherit; background: #fff; color: #1A1523; }
.perf-card { background: #fff; border: 1px solid #F0ECF4; border-radius: 20px; padding: 1.4rem; }
.perf-grid4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.25rem; }
.perf-kpi-top { display: flex; justify-content: space-between; align-items: flex-start; }
.perf-kpi-ico { width: 40px; height: 40px; border-radius: 12px; background: #F3ECFE; color: #7C3AED; display: flex; align-items: center; justify-content: center; }
.perf-kpi-ico.solid { background: #7C3AED; color: #fff; }
.perf-kpi-label { color: #71677E; font-size: 0.85rem; margin-top: 1rem; }
.perf-kpi-value { font-size: 2.1rem; font-weight: 800; line-height: 1.1; margin-top: 0.15rem; }
.perf-kpi-value small { font-size: 0.95rem; font-weight: 500; color: #9A92A6; }
.perf-kpi-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 0.9rem; border-top: 1px solid #F3F0F7; font-size: 0.78rem; color: #9A92A6; }
.perf-chip { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; }
.perf-chip.up { background: #E8F8EF; color: #1E8A4C; }
.perf-chip.down { background: #FDEBEE; color: #D1304A; }
.perf-h2 { font-size: 1.25rem; font-weight: 800; margin: 0; }
.perf-desc { color: #71677E; font-size: 0.85rem; margin: 0.25rem 0 0; }
.perf-sec-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 0.8rem; margin-bottom: 1rem; }
.perf-legend { display: flex; gap: 1rem; align-items: center; font-size: 0.82rem; color: #51485D; flex-wrap: wrap; }
.perf-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 0.35rem; }
.perf-sq { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 0.35rem; }
.perf-grid2 { display: grid; grid-template-columns: 1.15fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem; }
@media (max-width: 1000px) { .perf-grid2 { grid-template-columns: 1fr; } }
.perf-svg { width: 100%; height: auto; display: block; }
.perf-svg text { fill: #9A92A6; font-size: 12px; font-family: inherit; }
.perf-eng { display: flex; flex-wrap: wrap; gap: 1.25rem; align-items: center; }
.perf-eng-list { flex: 1; min-width: 220px; display: flex; flex-direction: column; gap: 0.6rem; }
.perf-eng-row { border: 1px solid #F0ECF4; border-radius: 14px; padding: 0.7rem 0.9rem; }
.perf-eng-line { display: flex; align-items: center; gap: 0.5rem; font-size: 0.88rem; }
.perf-eng-line b { margin-left: auto; }
.perf-pct { background: #F3ECFE; color: #7C3AED; font-weight: 700; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 8px; }
.perf-bar { height: 6px; border-radius: 99px; background: #F3F0F7; margin-top: 0.55rem; overflow: hidden; }
.perf-bar i { display: block; height: 100%; background: #7C3AED; border-radius: 99px; }
.perf-skills { display: grid; grid-template-columns: 340px 1fr; gap: 1.5rem; align-items: center; }
@media (max-width: 1100px) { .perf-skills { grid-template-columns: 1fr; } }
.perf-radar-box { background: #FAF9FC; border: 1px solid #F0ECF4; border-radius: 20px; padding: 1rem; }
.perf-skill-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.8rem; }
.perf-skill { border: 1px solid #F0ECF4; border-radius: 16px; padding: 0.9rem 1rem; }
.perf-skill-top { display: flex; align-items: center; gap: 0.6rem; font-weight: 700; }
.perf-skill-top span:nth-child(2) { margin-left: auto; font-weight: 600; font-size: 0.9rem; }
.perf-skill-meta { display: flex; justify-content: space-between; font-size: 0.76rem; color: #9A92A6; margin-top: 0.6rem; }
.perf-toolbar { display: flex; flex-wrap: wrap; gap: 0.7rem; margin: 1rem 0 1.1rem; }
.perf-search { flex: 1; min-width: 240px; position: relative; }
.perf-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #9A92A6; }
.perf-search input, .perf-select { width: 100%; border: 1px solid #ECE8F2; background: #FAF9FC; border-radius: 12px; padding: 0.65rem 0.9rem; font: inherit; font-size: 0.86rem; color: #1A1523; }
.perf-search input { padding-left: 2.5rem; }
.perf-select { width: auto; min-width: 170px; cursor: pointer; }
.perf-sort { display: inline-flex; align-items: center; gap: 0.5rem; border: 1px solid #ECE8F2; background: #FAF9FC; border-radius: 12px; padding: 0.65rem 1rem; font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer; color: #1A1523; }
.perf-table-wrap { overflow-x: auto; margin: 0 -1.4rem; }
.perf-table { width: 100%; min-width: 860px; border-collapse: collapse; }
.perf-table th { text-align: left; font-size: 0.74rem; color: #9A92A6; font-weight: 700; padding: 0.8rem 1.4rem; background: #FAF9FC; border-top: 1px solid #F0ECF4; border-bottom: 1px solid #F0ECF4; white-space: nowrap; }
.perf-table td { padding: 0.9rem 1.4rem; border-bottom: 1px solid #F5F2F8; font-size: 0.86rem; vertical-align: middle; }
.perf-table tr:last-child td { border-bottom: none; }
.perf-table tbody tr:hover td { background: #FBF8FF; }
.perf-act { display: flex; align-items: center; gap: 0.8rem; max-width: 420px; }
.perf-act-ico { flex: none; width: 40px; height: 40px; border-radius: 12px; background: #F8F5FE; border: 1px solid #F0E9FC; color: #7C3AED; display: flex; align-items: center; justify-content: center; }
.perf-act-title { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 340px; }
.perf-act-id { color: #9A92A6; font-size: 0.76rem; margin-top: 0.15rem; }
.perf-pill { display: inline-block; padding: 0.3rem 0.7rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; white-space: nowrap; }
.perf-pill.type { background: #F3F1F6; color: #3B3346; }
.perf-pill.skill { background: #F3ECFE; color: #7C3AED; }
.perf-pill.Published { background: #F3ECFE; color: #7C3AED; border: 1px solid #E4D9FB; }
.perf-pill.Milestone { background: #FFF6E0; color: #B86B00; border: 1px solid #FBE6A8; }
.perf-pill.Completed { background: #E8F8EF; color: #1E8A4C; border: 1px solid #C5ECD5; }
.perf-pill.Verified { background: #E9F3FD; color: #1D5FA8; border: 1px solid #C9E0F8; }
.perf-date { color: #51485D; white-space: nowrap; }
.perf-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.8rem; padding-top: 1rem; border-top: 1px solid #F0ECF4; font-size: 0.85rem; color: #71677E; }
.perf-pager { display: flex; gap: 0.4rem; align-items: center; }
.perf-pager button { min-width: 38px; height: 38px; padding: 0 0.8rem; border-radius: 10px; border: 1px solid #ECE8F2; background: #fff; font: inherit; font-size: 0.85rem; font-weight: 600; color: #51485D; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; }
.perf-pager button.on { background: #7C3AED; border-color: #7C3AED; color: #fff; }
.perf-pager button:disabled { opacity: 0.45; cursor: not-allowed; }
.perf-empty { text-align: center; padding: 2.5rem 1rem; color: #71677E; }
.perf-empty b { display: block; color: #1A1523; margin-bottom: 0.3rem; }
.perf-reset { margin-top: 0.8rem; border: 1px solid #E4D9FB; background: #F3ECFE; color: #7C3AED; padding: 0.5rem 1rem; border-radius: 10px; font: inherit; font-weight: 600; cursor: pointer; }
.perf-count { background: #F3ECFE; color: #7C3AED; font-size: 0.8rem; font-weight: 700; padding: 0.25rem 0.7rem; border-radius: 99px; margin-left: 0.7rem; vertical-align: middle; }
.perf-loading { text-align: center; padding: 4rem; color: #71677E; }
`;

/* ───────────────────────── SMALL COMPONENTS ───────────────────────── */

function Kpi({ icon, solid, label, value, suffix, change, sparkline }) {
  const up = change >= 0;
  const Trend = up ? TrendingUp : TrendingDown;
  return (
    <div className="perf-card">
      <div className="perf-kpi-top">
        <div className={`perf-kpi-ico${solid ? ' solid' : ''}`}>{icon}</div>
        <svg width="130" height="40" viewBox="0 0 130 40">
          <path d={sparkline} fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="perf-kpi-label">{label}</div>
      <div className="perf-kpi-value">
        {typeof value === 'number' ? value.toLocaleString() : value}
        {suffix && <small> {suffix}</small>}
      </div>
      <div className="perf-kpi-foot">
        <span className={`perf-chip ${up ? 'up' : 'down'}`}><Trend size={13} /> {up ? '+' : ''}{change}%</span>
        <span>vs previous period</span>
      </div>
    </div>
  );
}

const sparkPath = (seed) => {
  const pts = Array.from({ length: 8 }, (_, i) => 30 - i * 3 + Math.sin(i + seed) * 3);
  return pts.map((y, i) => `${i === 0 ? 'M' : 'L'}${(i / 7) * 125 + 2},${y}`).join(' ');
};

function LineChart({ series, range }) {
  const [hover, setHover] = useState(null);
  const W = 900, H = 280, L = 44, R = 12, T = 12, B = 28;
  const min = 50, max = 100;
  const x = (i) => L + (i / (series.length - 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const line = (key) => series.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p[key])}`).join(' ');
  const area = `${line('current')} L${x(series.length - 1)},${H - B} L${x(0)},${H - B} Z`;

  const unit = range === '3m' || range === '1y' ? 'Month' : 'Day';

  // Finds the nearest point from mouse / finger position
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - L) / (W - L - R)) * (series.length - 1));
    setHover(Math.max(0, Math.min(series.length - 1, i)));
  };

  const p = hover !== null ? series[hover] : null;
  const diff = p ? +(p.current - p.previous).toFixed(1) : 0;
  const leftPct = hover !== null ? (x(hover) / W) * 100 : 0;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        className="perf-svg"
        viewBox={`0 0 ${W} ${H}`}
        style={{ touchAction: 'pan-y', cursor: 'crosshair' }}
        onPointerMove={handleMove}
        onPointerDown={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="perfArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#EEE9F4" />
            <text x={L - 10} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        <path d={area} fill="url(#perfArea)" />
        <path d={line('previous')} fill="none" stroke="#C9C3D3" strokeWidth="2" strokeDasharray="6 5" />
        <path d={line('current')} fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinejoin="round" />

        {p && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#7C3AED" strokeDasharray="4 4" opacity="0.5" />
            <circle cx={x(hover)} cy={y(p.previous)} r="5" fill="#fff" stroke="#C9C3D3" strokeWidth="2.5" />
            <circle cx={x(hover)} cy={y(p.current)} r="6" fill="#fff" stroke="#7C3AED" strokeWidth="3" />
          </g>
        )}
      </svg>

      {p && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: `${leftPct}%`,
            transform: hover > series.length / 2 ? 'translateX(calc(-100% - 14px))' : 'translateX(14px)',
            background: '#fff',
            border: '1px solid #E4D9FB',
            borderRadius: 12,
            padding: '0.6rem 0.8rem',
            boxShadow: '0 8px 24px rgba(124,58,237,0.15)',
            fontSize: '0.8rem',
            pointerEvents: 'none',
            minWidth: 150,
            zIndex: 5,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6, color: '#1A1523' }}>{unit} {hover + 1}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#51485D' }}>
            <span><i className="perf-dot" style={{ background: '#7C3AED' }} />Current</span>
            <b style={{ color: '#7C3AED' }}>{p.current}%</b>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#51485D', marginTop: 3 }}>
            <span><i className="perf-dot" style={{ background: '#C9C3D3' }} />Previous</span>
            <b>{p.previous}%</b>
          </div>
          <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #F0ECF4', fontWeight: 700, color: diff >= 0 ? '#1E8A4C' : '#D1304A' }}>
            {diff >= 0 ? '+' : ''}{diff}% vs previous
          </div>
        </div>
      )}
    </div>
  );
}

function WeeklyBars({ data }) {
  const W = 560, H = 260, L = 34, B = 30, T = 10;
  const max = Math.max(...data.flatMap((d) => [d.explored, d.shared, d.completed]), 1);
  const cw = (W - L) / data.length;
  const bw = 26;
  const colors = ['#C4B5FD', '#8B45F0', '#4C1D95'];
  return (
    <svg className="perf-svg" viewBox={`0 0 ${W} ${H}`}>
      {[0, 0.25, 0.5, 0.75, 1].map((p) => {
        const yy = T + (1 - p) * (H - T - B);
        return (
          <g key={p}>
            <line x1={L} x2={W} y1={yy} y2={yy} stroke="#F0ECF4" strokeDasharray="3 4" />
            <text x={L - 8} y={yy + 4} textAnchor="end">{Math.round(max * p)}</text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const base = L + i * cw + (cw - bw * 3 - 8) / 2;
        return (
          <g key={d.label}>
            {['explored', 'shared', 'completed'].map((k, j) => {
              const h = (d[k] / max) * (H - T - B);
              return <rect key={k} x={base + j * (bw + 4)} y={H - B - h} width={bw} height={h} rx="4" fill={colors[j]} />;
            })}
            <text x={L + i * cw + cw / 2} y={H - 8} textAnchor="middle">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Donut({ items }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  const colors = ['#7C3AED', '#A66DF0', '#C4A0F5', '#E6D8FB'];
  const r = 70, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width="220" height="220" viewBox="0 0 200 200">
      <g transform="rotate(-90 100 100)">
        {items.map((it, i) => {
          const len = (it.value / total) * c;
          const el = (
            <circle key={it.label} cx="100" cy="100" r={r} fill="none" stroke={colors[i % 4]}
              strokeWidth="24" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
          );
          offset += len;
          return el;
        })}
      </g>
      <text x="100" y="92" textAnchor="middle" style={{ fontSize: 11, fill: '#9A92A6', letterSpacing: 1 }}>TOTAL</text>
      <text x="100" y="116" textAnchor="middle" style={{ fontSize: 26, fontWeight: 800, fill: '#1A1523' }}>{total.toLocaleString()}</text>
      <text x="100" y="134" textAnchor="middle" style={{ fontSize: 11, fill: '#7C3AED', fontWeight: 600 }}>Interactions</text>
    </svg>
  );
}

function Radar({ skills }) {
  const picks = ['JavaScript', 'Physics', 'AI/ML', 'Web Development', 'Filmmaking', 'Time Management']
    .map((n) => skills.find((s) => s.name === n)).filter(Boolean);
  if (picks.length < 3) return null;
  const cx = 160, cy = 150, R = 100;
  const pt = (i, v) => {
    const a = (Math.PI * 2 * i) / picks.length - Math.PI / 2;
    return [cx + Math.cos(a) * R * (v / 100), cy + Math.sin(a) * R * (v / 100)];
  };
  const poly = (vals) => vals.map((v, i) => pt(i, v).join(',')).join(' ');
  const cur = picks.map((s) => s.score);
  const prev = picks.map((s) => s.score / (1 + s.growth / 100));
  return (
    <svg className="perf-svg" viewBox="0 0 320 320">
      {[0.33, 0.66, 1].map((k) => (
        <polygon key={k} points={poly(picks.map(() => k * 100))} fill="none" stroke="#E9E4F0" />
      ))}
      <polygon points={poly(prev)} fill="none" stroke="#9A92A6" strokeDasharray="4 4" />
      <polygon points={poly(cur)} fill="rgba(124,58,237,0.2)" stroke="#7C3AED" strokeWidth="2.5" />
      {picks.map((s, i) => {
        const [px, py] = pt(i, 100);
        const [lx, ly] = pt(i, 122);
        return (
          <g key={s.name}>
            <line x1={cx} y1={cy} x2={px} y2={py} stroke="#EFEAF5" />
            <circle cx={pt(i, s.score)[0]} cy={pt(i, s.score)[1]} r="4.5" fill="#fff" stroke="#7C3AED" strokeWidth="2.5" />
            <text x={lx} y={ly + 4} textAnchor="middle" style={{ fontSize: 11 }}>{s.name === 'Web Development' ? 'Web Dev' : s.name === 'Time Management' ? 'Time Mgmt' : s.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
// Converts one API block into the { value, change } shape the KPI card uses
const toKpi = (m, fallback) =>
  m ? { value: m.totalCount ?? 0, change: m.changePercentage ?? 0 } : fallback;

// Puts real API numbers into the page data. Charts below still use mock data.
const applyOverview = (base, o) => {
  if (!o) return base;
  return {
    ...base,
    kpis: {
      totalPosts: toKpi(o.posts, base.kpis.totalPosts),
      totalEngagement: toKpi(o.reactions, base.kpis.totalEngagement),
      learningActivity: toKpi(o.learningContent, base.kpis.learningActivity),
      totalUsers: toKpi(o.users, { value: 0, change: 0 }),
    },
  };
};

/* ───────────────────────── PAGE ───────────────────────── */

export default function Performance() {
  // Top filters
  const [period, setPeriod] = useState('month');
  const [range, setRange] = useState('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const highlightId = new URLSearchParams(window.location.search).get('logId');

    const load = async (silent) => {
      if (silent !== true) setLoading(true);
    const base = buildMock(period, range);
    try {
      const params = { period, ...(period === 'custom' ? { from, to } : {}) };
      const res = await adminService.getPerformanceOverview(params);
      if (silent === true && !res) return;
      setData(applyOverview(base, res?.data));
    } catch (err) {
      console.error('Performance load failed, using mock data:', err);
      setData(applyOverview(base, null));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (period === 'custom' && (!from || !to)) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, range, from, to]);

  const exportRef = useRef(null);

  const engTotal = data ? data.engagement.reduce((s, e) => s + e.value, 0) || 1 : 1;

  return (
    <AdminProtectedRoute>
      <style>{styles}</style>
      <AdminLayout pageTitle="Performance">
        <div className="perf-root">
          <div className="perf-head">
            <div>
              <h1 className="perf-title">Performance</h1>
              <p className="perf-sub">Track learning activity, engagement, and overall growth.</p>
            </div>
            <div className="perf-actions">
              <div className="perf-seg">
                {PERIODS.map((p) => (
                  <button key={p.key} className={period === p.key ? 'on' : ''} onClick={() => setPeriod(p.key)}>{p.label}</button>
                ))}
              </div>
              <button className="perf-icon-btn" onClick={load} aria-label="Refresh" title="Refresh">
                <RefreshCw size={18} className={loading ? 'perf-spin' : ''} />
              </button>
              <button className="perf-btn" onClick={() => exportRef.current?.()}><Download size={16} /> Export Report</button>
            </div>
          </div>

          {period === 'custom' && (
            <div className="perf-custom">
              <span>From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
              <span>To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
              {(!from || !to) && <span>Pick both dates to load data.</span>}
            </div>
          )}

          {loading || !data ? (
            <div className="perf-card perf-loading">Loading performance data…</div>
          ) : (
            <>
              {/* KPI cards */}
              <div className="perf-grid4">
                <Kpi icon={<FileText size={20} />} label="Total Posts" value={data.kpis.totalPosts.value} change={data.kpis.totalPosts.change} sparkline={sparkPath(1)} />
                <Kpi icon={<Heart size={20} />} label="Total Engagement" value={data.kpis.totalEngagement.value} change={data.kpis.totalEngagement.change} sparkline={sparkPath(2)} />
                <Kpi icon={<BookOpen size={20} />} label="Learning Activity" value={data.kpis.learningActivity.value} change={data.kpis.learningActivity.change} sparkline={sparkPath(3)} />
                <Kpi icon={<Users size={20} />} solid label="Total Users" value={data.kpis.totalUsers.value} change={data.kpis.totalUsers.change} sparkline={sparkPath(4)} />
              </div>

              {/* Overview chart */}
              <div className="perf-card" style={{ marginBottom: '1.25rem' }}>
                <div className="perf-sec-head">
                  <div>
                    <h2 className="perf-h2">Overall Performance Overview</h2>
                    <p className="perf-desc">Composite growth trajectory across learning and sharing activity.</p>
                  </div>
                  <div className="perf-legend">
                    <span><i className="perf-dot" style={{ background: '#7C3AED' }} />Current Period</span>
                    <span><i className="perf-dot" style={{ background: '#C9C3D3' }} />Previous</span>
                    <div className="perf-seg small">
                      {RANGES.map((r) => (
                        <button key={r.key} className={range === r.key ? 'on' : ''} onClick={() => setRange(r.key)}>{r.label}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <LineChart series={data.series} range={range} />
              </div>

              {/* Learning activity + engagement */}
              <div className="perf-grid2">
                <div className="perf-card">
                  <div className="perf-sec-head">
                    <div>
                      <h2 className="perf-h2">Learning Activity</h2>
                      <p className="perf-desc">Posts explored, posts shared, and modules completed.</p>
                    </div>
                    <div className="perf-legend">
                      <span><i className="perf-sq" style={{ background: '#C4B5FD' }} />Explored</span>
                      <span><i className="perf-sq" style={{ background: '#8B45F0' }} />Shared</span>
                      <span><i className="perf-sq" style={{ background: '#4C1D95' }} />Completed</span>
                    </div>
                  </div>
                  <WeeklyBars data={data.weekly} />
                </div>

                <div className="perf-card">
                  <div className="perf-sec-head">
                    <div>
                      <h2 className="perf-h2">Engagement Analytics</h2>
                      <p className="perf-desc">Community interaction distribution.</p>
                    </div>
                    <span className="perf-pct">{PERIODS.find((p) => p.key === period)?.label}</span>
                  </div>
                  <div className="perf-eng">
                    <Donut items={data.engagement} />
                    <div className="perf-eng-list">
                      {data.engagement.map((e) => {
                        const pct = (e.value / engTotal) * 100;
                        return (
                          <div className="perf-eng-row" key={e.label}>
                            <div className="perf-eng-line">
                              <span>{e.label}</span><b>{e.value.toLocaleString()}</b>
                              <span className="perf-pct">{pct.toFixed(1)}%</span>
                            </div>
                            <div className="perf-bar"><i style={{ width: `${pct}%` }} /></div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills performance */}
              <div className="perf-card" style={{ marginBottom: '1.25rem' }}>
                <h2 className="perf-h2">Skills Performance</h2>
                <p className="perf-desc" style={{ marginBottom: '1.2rem' }}>Proficiency index, explored posts, and growth compared with the previous period.</p>
                <div className="perf-skills">
                  <div className="perf-radar-box">
                    <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.8rem', color: '#71677E' }}>Core competency radar</div>
                    <Radar skills={data.skills} />
                    <div className="perf-legend" style={{ justifyContent: 'center' }}>
                      <span><i className="perf-dot" style={{ background: '#7C3AED' }} />This Period</span>
                      <span><i className="perf-dot" style={{ background: '#C9C3D3' }} />Previous Period</span>
                    </div>
                  </div>
                  <div className="perf-skill-grid">
                    {data.skills.map((s) => (
                      <div className="perf-skill" key={s.name}>
                        <div className="perf-skill-top">
                          <span>{s.name}</span>
                          <span>{s.score}%</span>
                          <span className={`perf-chip ${s.growth >= 0 ? 'up' : 'down'}`}>{s.growth >= 0 ? '+' : ''}{s.growth}%</span>
                        </div>
                        <div className="perf-bar" style={{ height: 8 }}><i style={{ width: `${s.score}%` }} /></div>
                        <div className="perf-skill-meta">
                          <span>{s.explored} posts explored · {s.completed} completed</span>
                          <span>♥ {s.likes} · ✓ {s.done}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <ApiLogsSection period={period} from={from} to={to} exportRef={exportRef} highlightId={highlightId} />
            </>
          )}
        </div>
      </AdminLayout>
    </AdminProtectedRoute>
  );
}
