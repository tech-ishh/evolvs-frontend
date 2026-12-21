import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Cropper from 'react-easy-crop';

const SIZE = 512; // final photo is 512 x 512

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function cropImage(src, area, rotation) {
  const img = await loadImage(src);
  const rad = (rotation * Math.PI) / 180;
  const boxW = Math.abs(Math.cos(rad)) * img.width + Math.abs(Math.sin(rad)) * img.height;
  const boxH = Math.abs(Math.sin(rad)) * img.width + Math.abs(Math.cos(rad)) * img.height;

  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.scale(SIZE / area.width, SIZE / area.height);
  ctx.translate(-area.x, -area.y);
  ctx.translate(boxW / 2, boxH / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const blob = await (await fetch(dataUrl)).blob();
  return { dataUrl, file: new File([blob], 'avatar.jpg', { type: 'image/jpeg' }) };
}

export default function PhotoCropModal({ src, onCancel, onDone }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [area, setArea] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const onCropComplete = useCallback((_, pixels) => setArea(pixels), []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onCancel]);

  const reset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const save = async () => {
    if (!area) return;
    setSaving(true);
    try {
      onDone(await cropImage(src, area, rotation));
    } catch {
      setError('Could not process this image. Please try another.');
      setSaving(false);
    }
  };

  // Portal: the step slot uses transform, which would break position: fixed
  return createPortal(
    <div className="pcm-overlay">
      <div className="pcm-box" role="dialog" aria-modal="true" aria-label="Adjust your photo">
        <h3 className="pcm-title">Adjust your photo</h3>
        <div className="pcm-area">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <label className="pcm-zoom">
          Zoom
          <input type="range" min="1" max="3" step="0.01" value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))} />
        </label>

        {error && <p className="pcm-error" role="alert">{error}</p>}

        <div className="pcm-actions">
          <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)}>Rotate</button>
          <button type="button" onClick={reset}>Reset</button>
          <span className="pcm-space" />
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="button" className="pcm-save" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Apply'}
          </button>
        </div>
      </div>

      <style>{`
        .pcm-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center;
          justify-content: center; padding: 16px; background: rgba(9,3,15,0.7); }
        .pcm-box { width: 100%; max-width: 420px; background: #fff; border: 3px solid #09030F;
          border-radius: 24px; padding: 18px; box-shadow: 4px 5px 0 #09030F; }
        .pcm-title { margin: 0 0 12px; font-size: 1.05rem; color: #09030F; }
        .pcm-area { position: relative; width: 100%; height: min(320px, 50vh); background: #09030F;
          border-radius: 14px; overflow: hidden; }
        .pcm-zoom { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 0.8rem; font-weight: 700; }
        .pcm-zoom input { flex: 1; accent-color: #A943F5; }
        .pcm-error { color: #d1293d; font-size: 0.78rem; }
        .pcm-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
        .pcm-space { flex: 1; }
        .pcm-actions button { padding: 8px 14px; border: 2px solid #09030F; border-radius: 10px;
          background: #fff; color: #09030F; font-weight: 700; font-size: 0.8rem; cursor: pointer; }
        .pcm-actions .pcm-save { background: #09030F; color: #fff; }
      `}</style>
    </div>,
    document.body,
  );
}