import { useState, useEffect, useRef } from 'react';

const ZERO = { x: 0, y: 0 };
const INITIAL = { layer1: ZERO, layer2: ZERO, layer3: ZERO, layer4: ZERO, layer5: ZERO };

export function useParallaxMouse(containerRef) {
  const [offsets, setOffsets] = useState(INITIAL);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const raf = useRef(null);

  useEffect(() => {
    const hasFinePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!hasFinePointer || reduced) return;

    const f = (v) => Number(v.toFixed(2));

    const tick = () => {
      const c = current.current;
      const t = target.current;
      c.x += (t.x - c.x) * 0.06;
      c.y += (t.y - c.y) * 0.06;

      setOffsets({
        layer1: ZERO,
        layer2: { x: f(c.x * 2.2), y: f(c.y * 2.2) },
        layer3: { x: f(c.x * 3.4), y: f(c.y * 3.4) },
        layer4: { x: f(c.x * 5.0), y: f(c.y * 5.0) },
        layer5: { x: f(c.x * 6.5), y: f(c.y * 6.5) },
      });

      const settled = Math.abs(t.x - c.x) < 0.001 && Math.abs(t.y - c.y) < 0.001;
      raf.current = settled ? null : requestAnimationFrame(tick);
    };

    const start = () => { if (!raf.current) raf.current = requestAnimationFrame(tick); };

    const onMove = (e) => {
      const rect = containerRef?.current?.getBoundingClientRect()
        ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      target.current = {
        x: Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2)),
      };
      start();
    };
    const onLeave = () => { target.current = { x: 0, y: 0 }; start(); };

    const el = containerRef?.current || window;
    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [containerRef]);

  return offsets;
}