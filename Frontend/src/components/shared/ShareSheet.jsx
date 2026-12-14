import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Mail, Share2 } from 'lucide-react';
import { homePostService } from '../../services/homePostService.js';

const enc = encodeURIComponent;

function legacyCopy(text) {
  try {
    const input = document.createElement('input');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    input.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    return ok;
  } catch {
    return false;
  }
}

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

const CSS = `
.ss-overlay{position:fixed;inset:0;z-index:2000;background:rgba(10,6,20,.55);display:flex;align-items:flex-end;justify-content:center;}
.ss-sheet{width:100%;max-width:440px;background:#fff;color:#17102b;border-radius:20px 20px 0 0;padding:18px 18px 26px;box-shadow:0 -8px 30px rgba(0,0,0,.25);animation:ss-up .22s ease;}
@media (min-width:640px){.ss-overlay{align-items:center}.ss-sheet{border-radius:20px;padding-bottom:20px}}
@keyframes ss-up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.ss-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
.ss-title{margin:0;font-size:17px;font-weight:700}
.ss-close{width:34px;height:34px;border:none;border-radius:50%;background:#f1edf9;color:#17102b;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.ss-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 8px;margin-bottom:18px}
.ss-target{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;padding:0;text-decoration:none;color:#17102b;font-size:12px;font-weight:600;cursor:pointer}
.ss-badge{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:15px;transition:transform .15s}
.ss-target:hover .ss-badge{transform:translateY(-2px)}
.ss-label{margin:0 0 8px;font-size:12px;font-weight:700;color:#8b7aa3;letter-spacing:.04em}
.ss-linkrow{display:flex;align-items:center;gap:8px;border:1.5px solid #e0daee;border-radius:12px;padding:6px 6px 6px 12px;background:#faf8ff}
.ss-link{flex:1;min-width:0;border:0;background:transparent;font-size:13px;color:#4a4260;outline:none;text-overflow:ellipsis}
.ss-copy{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:9px;background:#aa45f5;color:#fff;font-weight:700;font-size:13px;padding:9px 14px;cursor:pointer;white-space:nowrap}
.ss-copy.done{background:#16a05d}
.ss-copy:disabled{opacity:.5;cursor:not-allowed}
.ss-note{margin:6px 0 4px;font-size:14px;color:#6b6480;text-align:center}
.ss-error{margin:6px 0 4px;font-size:14px;color:#d1293d;text-align:center;font-weight:600}
.ss-retry{display:block;margin:10px auto 0;border:0;border-radius:9px;background:#f1edf9;color:#17102b;font-weight:700;padding:9px 16px;cursor:pointer}
`;

export default function ShareSheet({ postId, caption = '', onClose }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Create (or reuse) the encrypted share link
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    homePostService
      .createShareLink(postId)
      .then((u) => { if (!cancelled) setUrl(u); })
      .catch((e) => { if (!cancelled) setError(e.message || 'Could not create the share link.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [postId, attempt]);

  // Esc closes ONLY this sheet (capture + stopPropagation so the page behind doesn't go back)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current?.();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  const clean = String(caption || '').trim();
  const snippet = clean
    ? clean.length > 100 ? `${clean.slice(0, 100)}…` : clean
    : 'Check out this post on EVOLV';

  const handleCopy = async () => {
    if (!url) return;
    const ok = await copyText(url);
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 2000);
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const handleNative = () => {
    navigator.share({ title: 'EVOLV', text: snippet, url }).catch(() => { });
  };

  const targets = url
    ? [
      { id: 'whatsapp', label: 'WhatsApp', short: 'WA', color: '#25D366', href: `https://wa.me/?text=${enc(`${snippet} ${url}`)}` },
      { id: 'telegram', label: 'Telegram', short: 'TG', color: '#229ED9', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(snippet)}` },
      { id: 'x', label: 'X', short: 'X', color: '#111111', href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(snippet)}` },
      { id: 'facebook', label: 'Facebook', short: 'f', color: '#1877F2', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
      { id: 'linkedin', label: 'LinkedIn', short: 'in', color: '#0A66C2', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
      { id: 'email', label: 'Email', Icon: Mail, color: '#6b6480', href: `mailto:?subject=${enc('Check out this post on EVOLV')}&body=${enc(`${snippet}\n\n${url}`)}` },
    ]
    : [];

  return createPortal(
    <div
      className="ss-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Share post"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <style>{CSS}</style>
      <div className="ss-sheet">
        <div className="ss-head">
          <h3 className="ss-title">Share post</h3>
          <button type="button" className="ss-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {loading && <p className="ss-note">Creating secure link…</p>}

        {!loading && error && (
          <>
            <p className="ss-error" role="alert">{error}</p>
            <button type="button" className="ss-retry" onClick={() => setAttempt((a) => a + 1)}>
              Try again
            </button>
          </>
        )}

        {!loading && !error && url && (
          <>
            <div className="ss-grid">
              {targets.map((t) => {
                const Icon = t.Icon;
                return (
                  <a
                    key={t.id}
                    className="ss-target"
                    href={t.href}
                    target={t.id === 'email' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                  >
                    <span className="ss-badge" style={{ background: t.color }}>
                      {Icon ? <Icon size={20} /> : t.short}
                    </span>
                    {t.label}
                  </a>
                );
              })}

              {canNativeShare && (
                <button type="button" className="ss-target" onClick={handleNative}>
                  <span className="ss-badge" style={{ background: '#aa45f5' }}>
                    <Share2 size={20} />
                  </span>
                  More
                </button>
              )}
            </div>

            <p className="ss-label">
              {url.includes('/share/') ? 'COPY LINK' : 'COPY EVOLV LINK'}
            </p>
            <div className="ss-linkrow">
              <input
                className="ss-link"
                value={url}
                readOnly
                onFocus={(e) => e.target.select()}
                aria-label="Share link"
              />
              <button
                type="button"
                className={`ss-copy ${copied ? 'done' : ''}`}
                onClick={handleCopy}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}