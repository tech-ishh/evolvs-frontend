import React, { useEffect, useState } from 'react';
import { Layers, ChevronRight } from 'lucide-react';
import { seriesService } from '../../services/seriesService.js';
import { navigate } from '../../utils/navigate.js';

/** Series info for ANY post (yours or someone else's). */
export function getPostSeriesInfo(post) {
  if (!post) return null;

  const s = post.series;
  if (s && (s.seriesId ?? s.id) != null) {
    return {
      postId: post.id,
      seriesId: s.seriesId ?? s.id,
      seriesName: s.seriesName ?? s.name ?? null,
      partNumber: s.partNumber ?? s.part ?? post.partNumber ?? null,
    };
  }

  const id = post.seriesId ?? post.series_id ?? null;
  if (id != null) {
    return {
      postId: post.id,
      seriesId: id,
      seriesName: post.seriesName ?? post.series_name ?? null,
      partNumber: post.partNumber ?? post.part_number ?? post.seriesPart ?? null,
    };
  }

  const mine = seriesService.getSeriesForPost(post.id);
  return mine ? { postId: post.id, ...mine } : null;
}

/** Loads my-series once so my own posts get their badge, then re-renders. */
export function useSeriesWarmup() {
  const [, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    seriesService
      .getMySeries()
      .then(() => { if (!cancelled) setTick((t) => t + 1); })
      .catch(() => { });
    return () => { cancelled = true; };
  }, []);
}

// ── name + part lookup for posts that only carry a seriesId ──
const seriesCache = new Map();    // seriesId -> { name, ids[] }
const seriesLoading = new Map();  // seriesId -> Promise

function loadSeries(seriesId) {
  const key = String(seriesId);
  if (seriesCache.has(key)) return Promise.resolve(seriesCache.get(key));
  if (seriesLoading.has(key)) return seriesLoading.get(key);

  const p = seriesService
    .getSeriesById(seriesId)
    .then((s) => {
      const data = {
        name: s?.name ?? null,
        ids: (s?.rawPosts || []).map((r) => String(r.id ?? r._id ?? r.postId)),
      };
      seriesCache.set(key, data);
      return data;
    })
    .catch(() => {
      const data = { name: null, ids: [] };
      seriesCache.set(key, data);
      return data;
    })
    .finally(() => seriesLoading.delete(key));

  seriesLoading.set(key, p);
  return p;
}

function useResolvedInfo(info) {
  const [, setTick] = useState(0);
  const seriesId = info?.seriesId ?? null;
  const needs = seriesId != null && (!info.seriesName || info.partNumber == null);

  useEffect(() => {
    if (!needs) return undefined;
    let cancelled = false;
    loadSeries(seriesId).then(() => { if (!cancelled) setTick((t) => t + 1); });
    return () => { cancelled = true; };
  }, [seriesId, needs]);

  if (!info || seriesId == null) return null;
  if (!needs) return info;

  const data = seriesCache.get(String(seriesId));
  if (!data) return info;

  const idx = data.ids.indexOf(String(info.postId));
  return {
    ...info,
    seriesName: info.seriesName ?? data.name,
    partNumber: info.partNumber ?? (idx >= 0 ? idx + 1 : null),
  };
}

const CSS = `
.se-wrap{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;
  flex-wrap:wrap;box-sizing:border-box;width:100%;padding:8px 12px;border-radius:12px;margin:0 0 10px;
  position:relative;z-index:5;pointer-events:auto}
.se-label{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;
  font-size:13px;font-weight:600;line-height:1.3}
.se-label svg{flex-shrink:0}
.se-label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.se-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:0 0 auto;
  padding:7px 14px;border:none;border-radius:999px;background:#aa45f5;color:#fff;
  font-size:13px;font-weight:700;line-height:1;cursor:pointer;white-space:nowrap;
  pointer-events:auto;touch-action:manipulation}
.se-btn:hover{background:#9535e0}

.se-row{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;
  min-height:40px;margin:0;padding:4px 14px 8px;border:0;background:none;
  font:inherit;font-size:13px;color:#4b4558;text-align:left}
.se-row svg{flex-shrink:0}
.se-row-name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.se-row-action{display:inline-flex;align-items:center;gap:2px;flex-shrink:0;
  color:#7c3aed;font-weight:600}
button.se-row{cursor:pointer}
button.se-row:hover .se-row-action{text-decoration:underline}
button.se-row:focus-visible{outline:2px solid #7c3aed;outline-offset:-2px}
.se-row.se-row--reel{color:#fff;padding:0;margin:8px 0 0;min-height:32px;
  position:relative;z-index:5;pointer-events:auto;cursor:pointer;
  text-shadow:0 1px 4px rgba(0,0,0,.6)}
.se-row.se-row--reel .se-row-action{color:#c4a1ff}
.se-dark{background:rgba(255,255,255,.14);color:#fff;backdrop-filter:blur(6px);
  width:fit-content;max-width:100%}
.se-fullscreen{background:rgba(255,255,255,.14);color:#fff;backdrop-filter:blur(6px);
  max-width:640px;margin:0 auto 10px;width:calc(100% - 64px);
  position:relative;left:-32px}
@media (max-width:640px){
  .se-fullscreen{width:calc(100% - 56px);left:-28px}
}
`;

export default function SeriesExploreButton({ info, variant = 'light', hideButton = false }) {
  const resolved = useResolvedInfo(info);
  if (!resolved || resolved.seriesId == null) return null;

  const open = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('[Series] opening', resolved);
    navigate(`/series/${resolved.seriesId}`);
    window.dispatchEvent(new Event('navigated'));
  };

  const name = resolved.seriesName || 'Series';
  const text = resolved.partNumber != null ? `${name} · Part ${resolved.partNumber}` : name;
    if (variant === 'light' || variant === 'reel') {
    const Row = hideButton ? 'div' : 'button';
    return (
      <Row
        className={`se-row ${variant === 'reel' ? 'se-row--reel' : ''}`}
        {...(hideButton ? {} : { type: 'button', onClick: open })}
      >
        <style>{CSS}</style>
        <Layers size={16} aria-hidden="true" />
        <span className="se-row-name" title={text}>{text}</span>
        {!hideButton && (
          <span className="se-row-action">
            View series <ChevronRight size={14} aria-hidden="true" />
          </span>
        )}
      </Row>
    );
  }

  return (
    <div className={`se-wrap se-${variant}`}>
      <style>{CSS}</style>
      <div className="se-label">
        <Layers size={14} aria-hidden="true" />
        <span title={text}>{text}</span>
      </div>
      {!hideButton && (
        <button type="button" className="se-btn" onClick={open}>
          Explore other parts <ChevronRight size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}