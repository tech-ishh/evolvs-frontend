import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './ImageCropModal.css';
import { AlignLeft, AlignCenter, AlignRight } from 'lucide-react';

const SHAPES = [
  { id: 'free', label: 'Free', ratio: null },
  { id: 'circle', label: 'Round', ratio: 1 },
  { id: 'square', label: '1:1', ratio: 1 },
  { id: 'portrait', label: '4:5', ratio: 4 / 5 },
  { id: 'wide', label: '16:9', ratio: 16 / 9 },
];

// each filter is a list of [cssFunction, value]; preview and export both use it
const FILTERS = [
  { id: 'none', label: 'Normal', ops: [] },
  { id: 'bright', label: 'Bright', ops: [['brightness', 1.15], ['contrast', 1.05]] },
  { id: 'vivid', label: 'Vivid', ops: [['saturate', 1.45], ['contrast', 1.1]] },
  { id: 'warm', label: 'Warm', ops: [['sepia', 0.25], ['saturate', 1.2]] },
  { id: 'soft', label: 'Soft', ops: [['contrast', 0.9], ['brightness', 1.08], ['saturate', 0.9]] },
  { id: 'drama', label: 'Drama', ops: [['contrast', 1.3], ['brightness', 0.92]] },
  { id: 'vintage', label: 'Vintage', ops: [['sepia', 0.5], ['contrast', 0.95], ['saturate', 0.85]] },
  { id: 'bw', label: 'B&W', ops: [['saturate', 0], ['contrast', 1.1]] },
  { id: 'sepia', label: 'Sepia', ops: [['sepia', 0.9]] },
];

const ADJUSTS = [
  { id: 'brightness', label: 'Brightness' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'saturate', label: 'Saturation' },
];
const NO_ADJUST = { brightness: 1, contrast: 1, saturate: 1 };

const COLORS = ['#ffffff', '#000000', '#aa45f5', '#ef476f', '#ffd166', '#16a05d', '#3b82f6'];

const TEXT_STYLES = [
  { id: 'classic', label: 'Classic', family: 'Inter', weight: 700 },
  { id: 'signature', label: 'Signature', family: 'Dancing Script', weight: 700 },
  { id: 'poster', label: 'Poster', family: 'Bebas Neue', weight: 400, upper: true },
  { id: 'bubble', label: 'Bubble', family: 'Fredoka', weight: 600, bubble: true },
  { id: 'strong', label: 'Strong', family: 'Montserrat', weight: 900, upper: true, stroke: true },
  { id: 'elegant', label: 'Elegant', family: 'Playfair Display', weight: 600, italic: true },
];

const getStyle = (id) => TEXT_STYLES.find((s) => s.id === id) || TEXT_STYLES[0];
const shown = (t) => (getStyle(t.style).upper ? t.text.toUpperCase() : t.text);

// black or white, whichever is readable on the given hex colour
const contrastOf = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return light > 150 ? '#000000' : '#ffffff';
};

const fontCss = (s) => ({
  fontFamily: `'${s.family}', sans-serif`,
  fontWeight: s.weight,
  fontStyle: s.italic ? 'italic' : 'normal',
});

const canvasFont = (s, px) => `${s.italic ? 'italic ' : ''}${s.weight} ${px}px '${s.family}', sans-serif`;

// how a text item looks on screen (must match drawText below)
function textCss(t) {
  const s = getStyle(t.style);
  if (s.bubble) {
    return { ...fontCss(s), color: contrastOf(t.color), background: t.color,
      padding: '0.2em 0.5em', borderRadius: '999px', textShadow: 'none' };
  }
  return { ...fontCss(s), color: t.color,
    ...(s.stroke && { WebkitTextStroke: `0.12em ${contrastOf(t.color)}`, paintOrder: 'stroke fill', textShadow: 'none' }) };
}

function drawText(ctx, t, x, y, fs) {
  const s = getStyle(t.style);
  const text = shown(t);
  ctx.save();
  ctx.font = canvasFont(s, fs);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width + (s.bubble ? fs : 0);
  if (t.align === 'start') x += width / 2;
  if (t.align === 'end') x -= width / 2;
  if (s.bubble) {
    const h = fs * 1.6;
    const half = Math.max(0, (ctx.measureText(text).width + fs - h) / 2);
    ctx.lineCap = 'round';
    ctx.lineWidth = h;
    ctx.strokeStyle = t.color;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x + half + 0.01, y);
    ctx.stroke();
    ctx.fillStyle = contrastOf(t.color);
  } else if (s.stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = fs * 0.12;
    ctx.strokeStyle = contrastOf(t.color);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = t.color;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = fs * 0.15;
    ctx.shadowOffsetY = fs * 0.04;
    ctx.fillStyle = t.color;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

const ALIGNS = [
  { id: 'start', label: 'Align start', icon: <AlignLeft size={18} />, shift: '0%' },
  { id: 'center', label: 'Align center', icon: <AlignCenter size={18} />, shift: '-50%' },
  { id: 'end', label: 'Align end', icon: <AlignRight size={18} />, shift: '-100%' },
];

const MIN = 0.1;
const MAX_SIDE = 2048;

function fitBox(ratio, size) {
  if (!ratio || !size) return { x: 0, y: 0, w: 1, h: 1 };
  let w = 1;
  let h = size.w / (ratio * size.h);
  if (h > 1) { h = 1; w = (ratio * size.h) / size.w; }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// pixel version of CSS filters (ctx.filter does not work in Safari)
function applyOps(ctx, width, height, ops) {
  if (!ops.length) return;
  const image = ctx.getImageData(0, 0, width, height);
  const d = image.data; // Uint8ClampedArray keeps values in 0..255

  ops.forEach(([name, v]) => {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (name === 'brightness') {
        d[i] = r * v; d[i + 1] = g * v; d[i + 2] = b * v;
      } else if (name === 'contrast') {
        d[i] = (r - 127.5) * v + 127.5;
        d[i + 1] = (g - 127.5) * v + 127.5;
        d[i + 2] = (b - 127.5) * v + 127.5;
      } else if (name === 'saturate') {
        const gray = 0.213 * r + 0.715 * g + 0.072 * b;
        d[i] = gray + (r - gray) * v;
        d[i + 1] = gray + (g - gray) * v;
        d[i + 2] = gray + (b - gray) * v;
      } else if (name === 'sepia') {
        d[i] = r * (1 - 0.607 * v) + g * 0.769 * v + b * 0.189 * v;
        d[i + 1] = r * 0.349 * v + g * (1 - 0.314 * v) + b * 0.168 * v;
        d[i + 2] = r * 0.272 * v + g * 0.534 * v + b * (1 - 0.869 * v);
      }
    }
  });
  ctx.putImageData(image, 0, 0);
}

export default function ImageCropModal({ file, onCancel, onApply, hideShapes = [] }) {
  const [img, setImg] = useState(null);
  const [turn, setTurn] = useState(0);
  const [shape, setShape] = useState(SHAPES[0]);
  const [size, setSize] = useState(null);
  const [box, setBox] = useState(fitBox(null));
  const [filter, setFilter] = useState(FILTERS[0]);
  const [adjust, setAdjust] = useState(NO_ADJUST);
  const [texts, setTexts] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [viewW, setViewW] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const textDragRef = useRef(null);
  const nextId = useRef(1);

  const ops = [...filter.ops, ...ADJUSTS.filter((a) => adjust[a.id] !== 1).map((a) => [a.id, adjust[a.id]])];
  const cssFilter = ops.map(([n, v]) => `${n}(${v})`).join(' ') || 'none';
  const active = texts.find((t) => t.id === activeId);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => setImg(image);
    image.onerror = () => setError('This image cannot be edited in your browser.');
    image.src = url;
    return () => {
      image.onload = null;
      image.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // on-screen image width, so the text preview matches the saved photo
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setViewW(e.contentRect.width));
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const sideways = turn % 2 === 1;
    canvas.width = sideways ? h : w;
    canvas.height = sideways ? w : h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((turn * Math.PI) / 2);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    setSize({ w: canvas.width, h: canvas.height });
  }, [img, turn]);

  useEffect(() => { setBox(fitBox(shape.ratio, size)); }, [shape, size]);

  // ── crop drag ──
  const startDrag = (mode) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      mode, box, x: e.clientX, y: e.clientY,
      rect: canvasRef.current.getBoundingClientRect(),
    };
  };

  const onDrag = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const { mode, box: b, rect } = d;

    if (mode === 'move') {
      setBox({
        ...b,
        x: clamp(b.x + (e.clientX - d.x) / rect.width, 0, 1 - b.w),
        y: clamp(b.y + (e.clientY - d.y) / rect.height, 0, 1 - b.h),
      });
      return;
    }

    const west = mode.includes('w');
    const north = mode.includes('n');
    const ax = west ? b.x + b.w : b.x;
    const ay = north ? b.y + b.h : b.y;
    const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    const maxW = west ? ax : 1 - ax;
    const maxH = north ? ay : 1 - ay;
    let w = west ? ax - px : px - ax;
    let h = north ? ay - py : py - ay;

    if (shape.ratio) {
      const k = size.w / (shape.ratio * size.h);
      const limit = Math.min(maxW, maxH / k);
      w = clamp(Math.max(w, h / k), Math.min(MIN, limit), limit);
      h = w * k;
    } else {
      w = clamp(w, Math.min(MIN, maxW), maxW);
      h = clamp(h, Math.min(MIN, maxH), maxH);
    }
    setBox({ x: west ? ax - w : ax, y: north ? ay - h : ay, w, h });
  };

  const endDrag = () => { dragRef.current = null; };

  // ── text ──
  const addText = () => {
    const id = nextId.current++;
    setTexts((list) => [...list, {
      id, text: 'Your text', style: 'classic', align: 'center', color: '#ffffff', size: 0.07,
      x: box.x + box.w / 2, y: box.y + box.h / 2,
    }]);
    setActiveId(id);
  };

  const updateActive = (patch) =>
    setTexts((list) => list.map((t) => (t.id === activeId ? { ...t, ...patch } : t)));

  // snap the text to the left, middle or right of the crop area
  const alignActive = (align) => {
    const gap = box.w * 0.04;
    const x = { start: box.x + gap, center: box.x + box.w / 2, end: box.x + box.w - gap }[align];
    updateActive({ align, x });
  };

  const removeActive = () => {
    setTexts((list) => list.filter((t) => t.id !== activeId));
    setActiveId(null);
  };

  const startTextDrag = (t) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveId(t.id);
    textDragRef.current = {
      id: t.id, tx: t.x, ty: t.y, x: e.clientX, y: e.clientY,
      rect: canvasRef.current.getBoundingClientRect(),
    };
  };

  const onTextDrag = (e) => {
    const d = textDragRef.current;
    if (!d) return;
    const x = clamp(d.tx + (e.clientX - d.x) / d.rect.width, 0, 1);
    const y = clamp(d.ty + (e.clientY - d.y) / d.rect.height, 0, 1);
    setTexts((list) => list.map((t) => (t.id === d.id ? { ...t, x, y } : t)));
  };

  const endTextDrag = () => { textDragRef.current = null; };

  const reset = () => {
    setTurn(0);
    setShape(SHAPES[0]);
    setBox(fitBox(null));
    setFilter(FILTERS[0]);
    setAdjust(NO_ADJUST);
    setTexts([]);
    setActiveId(null);
  };

  // ── save: crop, then filter, then text ──
  const apply = async () => {
    const src = canvasRef.current;
    if (!src || !size || saving) return;
    setSaving(true);
    // canvas needs the fonts loaded before it can draw them
    await Promise.all(texts.map((t) =>
      document.fonts.load(canvasFont(getStyle(t.style), 64), shown(t)).catch(() => {})));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(box.w * size.w));
    out.height = Math.max(1, Math.round(box.h * size.h));
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, box.x * size.w, box.y * size.h, box.w * size.w, box.h * size.h, 0, 0, out.width, out.height);
    applyOps(ctx, out.width, out.height, ops);

    if (shape.id === 'circle') {
      ctx.beginPath();
      ctx.rect(0, 0, out.width, out.height);
      ctx.arc(out.width / 2, out.height / 2, Math.min(out.width, out.height) / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill('evenodd');
    }

    texts.filter((t) => t.text.trim()).forEach((t) => {
      drawText(ctx, t, (t.x - box.x) * size.w, (t.y - box.y) * size.h, t.size * size.w);
    });

    out.toBlob((blob) => {
      if (!blob) { setError('Could not save this image.'); setSaving(false); return; }
      const name = `${file.name.replace(/\.[^.]+$/, '')}-edited.jpg`;
      onApply(new File([blob], name, { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.92);
  };

  const percent = (v) => `${v * 100}%`;

  return createPortal(
    <div className="icm-overlay" role="dialog" aria-modal="true" aria-label="Edit photo">
      <div className="icm-box">
        <h2 className="icm-title">Edit photo</h2>

        <div className="icm-stage">
          {error && <p className="icm-error">{error}</p>}
          <div className="icm-frame" hidden={!!error}>
            <canvas ref={canvasRef} style={{ filter: cssFilter }} />
            {size && (
              <div
                className={`icm-crop${shape.id === 'circle' ? ' round' : ''}`}
                style={{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }}
                onPointerDown={startDrag('move')}
                onPointerMove={onDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <span className="icm-shade" />
                {['nw', 'ne', 'sw', 'se'].map((c) => (
                  <span key={c} className={`icm-handle ${c}`} onPointerDown={startDrag(c)} />
                ))}
              </div>
            )}
            {size && texts.map((t) => (
              <div
                key={t.id}
                className={`icm-text${t.id === activeId ? ' active' : ''}`}
                style={{ left: percent(t.x), top: percent(t.y), fontSize: t.size * viewW, ...textCss(t),
                  transform: `translate(${ALIGNS.find((a) => a.id === t.align).shift}, -50%)` }}
                onPointerDown={startTextDrag(t)}
                onPointerMove={onTextDrag}
                onPointerUp={endTextDrag}
                onPointerCancel={endTextDrag}
              >
                {shown(t)}
              </div>
            ))}
          </div>
        </div>

        <div className="icm-shapes">
          {SHAPES.filter((s) => !hideShapes.includes(s.id)).map((s) => (
            <button key={s.id} type="button" className={shape.id === s.id ? 'active' : ''}
              onClick={() => setShape(s)} aria-pressed={shape.id === s.id}>
              {s.label}
            </button>
          ))}
        </div>

        <p className="icm-label">Filters</p>
        <div className="icm-filters">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={filter.id === f.id ? 'active' : ''}
              onClick={() => setFilter(f)} aria-pressed={filter.id === f.id}>
              {f.label}
            </button>
          ))}
        </div>

        {ADJUSTS.map((a) => (
          <label key={a.id} className="icm-slider">
            <span>{a.label}</span>
            <input type="range" min="0.5" max="1.5" step="0.05" value={adjust[a.id]}
              onChange={(e) => setAdjust((v) => ({ ...v, [a.id]: Number(e.target.value) }))} />
          </label>
        ))}

        {active && (
          <div className="icm-textpanel">
            <input className="icm-input" type="text" value={active.text} maxLength={60}
              aria-label="Text on photo" placeholder="Write your text" autoFocus
              onFocus={(e) => e.target.select()}
              onChange={(e) => updateActive({ text: e.target.value })} />
            <div className="icm-filters icm-styles">
              {TEXT_STYLES.map((s) => (
                <button key={s.id} type="button" style={fontCss(s)}
                  className={active.style === s.id ? 'active' : ''}
                  onClick={() => updateActive({ style: s.id })} aria-pressed={active.style === s.id}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="icm-textactions icm-align">
              {ALIGNS.map((a) => (
                <button key={a.id} type="button" className={active.align === a.id ? 'active' : ''}
                  onClick={() => alignActive(a.id)} aria-pressed={active.align === a.id}>
                  {a.icon}
                </button>
              ))}
            </div>
            <div className="icm-colors">
              {COLORS.map((c) => (
                <button key={c} type="button" style={{ background: c }} aria-label={`Text color ${c}`}
                  className={`icm-swatch${active.color === c ? ' selected' : ''}`}
                  onClick={() => updateActive({ color: c })} />
              ))}
              <input type="color" value={active.color} aria-label="Custom text color"
                onChange={(e) => updateActive({ color: e.target.value })} />
            </div>
            <label className="icm-slider">
              <span>Text size</span>
              <input type="range" min="0.03" max="0.2" step="0.005" value={active.size}
                onChange={(e) => updateActive({ size: Number(e.target.value) })} />
            </label>
            <div className="icm-textactions">
              <button type="button" onClick={removeActive}>Delete text</button>
              <button type="button" onClick={() => setActiveId(null)}>Done</button>
            </div>
          </div>
        )}

        <div className="icm-addrow">
          <button type="button" onClick={addText} disabled={!size || !!error}>+ Add text</button>
        </div>

        <div className="icm-actions">
          <button type="button" onClick={() => setTurn((t) => (t + 1) % 4)}>Rotate</button>
          <button type="button" onClick={reset}>Reset</button>
          <span />
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="button" className="primary" onClick={apply} disabled={!size || !!error || saving}>
            {saving ? 'Saving…' : 'Apply'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
