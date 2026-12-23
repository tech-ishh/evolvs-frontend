import { useState } from 'react';
import './MediaThumb.css';

export default function MediaThumb({ src, alt = 'Post' }) {
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState(src ? 'loading' : 'error');
  const url = tries ? `${src}${src.includes('?') ? '&' : '?'}r=${tries}` : src;

  const handleError = () => {
    if (tries < 3) setTimeout(() => setTries((t) => t + 1), 1500 * (tries + 1));
    else setStatus('error');
  };

  return (
    <div className="mt-box">
      {status === 'loading' && <span className="mt-spinner" aria-label="Loading" />}
      {status === 'error' ? (
        <span className="mt-fail">Preview unavailable</span>
      ) : (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={status === 'ready' ? 'ready' : ''}
          onLoad={() => setStatus('ready')}
          onError={handleError}
        />
      )}
    </div>
  );
}