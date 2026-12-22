import React, { Children, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './GemSlider.css';

export default function GemSlider({ children }) {
  const trackRef = useRef(null);
  const [pos, setPos] = useState({ progress: 0, scrollable: false });
  const count = Children.count(children);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setPos({
      scrollable: max > 4,
      progress: max > 4 ? Math.min(Math.max(el.scrollLeft / max, 0), 1) : 0,
    });
  }, []);

  useEffect(() => {
    update();
    const ro = new ResizeObserver(update);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [update, count]);

  const move = (dir) => {
    const el = trackRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div className="gs">
      <div className="gs-track" ref={trackRef} onScroll={update}>
        {Children.map(children, (child) => <div className="gs-item">{child}</div>)}
      </div>

      {pos.scrollable && (
        <div className="gs-control">
          <button type="button" onClick={() => move(-1)} disabled={pos.progress < 0.01} aria-label="Previous people">
            <ChevronLeft size={20} strokeWidth={3} />
          </button>
          <span className="gs-rail" aria-hidden="true">
            <span className="gs-dot" style={{ left: `${pos.progress * 100}%` }} />
          </span>
          <button type="button" onClick={() => move(1)} disabled={pos.progress > 0.99} aria-label="Next people">
            <ChevronRight size={20} strokeWidth={3} />
          </button>
        </div>
      )}
    </div>
  );
}
