import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, Palette, Image, X, Check } from 'lucide-react';
import { THEMES, mobileSrc } from './chatThemes.js';

export default function ChatThemeMenu({ themeId, onSelect, onShowMedia }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const wrapRef = useRef(null);

  // close on outside click or Escape
  useEffect(() => {
    if (!menuOpen && !pickerOpen) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { setMenuOpen(false); setPickerOpen(false); }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, pickerOpen]);

  const choose = (id) => {
    onSelect(id);
    setPickerOpen(false);
  };

  return (
    <div className="mp-more-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`mp-header-action-btn${menuOpen ? ' active' : ''}`}
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="More options"
        aria-expanded={menuOpen}
      >
        <MoreVertical size={18} />
      </button>

      {menuOpen && (
        <div className="mp-more-menu">
          <button type="button" onClick={() => { setMenuOpen(false); onShowMedia(); }}>
            <Image size={17} /> Shared media
          </button>
          <button type="button" onClick={() => { setMenuOpen(false); setPickerOpen(true); }}>
            <Palette size={17} /> Choose theme
          </button>
        </div>
      )}

      {pickerOpen && createPortal(
        <div className="mp-theme-layer" onClick={() => setPickerOpen(false)}>
          <div className="mp-theme-box" role="dialog" aria-label="Choose theme" onClick={(e) => e.stopPropagation()}>
            <div className="mp-theme-head">
              <strong>Choose theme</strong>
              <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="mp-theme-grid">
              {[{ id: '', label: 'Default' }, ...THEMES].map((t) => (
                <button
                  key={t.id || 'default'}
                  type="button"
                  className={`mp-theme-card${themeId === t.id ? ' selected' : ''}`}
                  onClick={() => choose(t.id)}
                  aria-pressed={themeId === t.id}
                >
                  <span
                    className="mp-theme-thumb"
                    style={t.id ? { backgroundImage: `url("${mobileSrc(t.id)}")` } : undefined}
                  >
                    {themeId === t.id && <Check size={16} />}
                  </span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
