import React, { useRef, useState, useEffect,forwardRef } from 'react';
import { Heart } from 'lucide-react';

/**
 * Wrap any image/video box with this.
 *  - single tap  -> onSingleTap (after a short delay, so a double tap is not mistaken for it)
 *  - double tap  -> onDoubleTap + big heart animation
 * Works with mouse double-click AND phone double-tap.
 */
const DoubleTapArea = forwardRef(function DoubleTapArea(
  { onSingleTap, onDoubleTap, delay = 260, children, style, ...rest },
  ref
) {
  const lastTap = useRef(0);
  const timer = useRef(null);
  const [burst, setBurst] = useState(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClick = (e) => {
    const now = Date.now();

    // second tap -> double tap
    if (now - lastTap.current < delay) {
      clearTimeout(timer.current);
      lastTap.current = 0;
      setBurst((n) => n + 1);
      onDoubleTap?.(e);
      return;
    }

    // first tap -> wait a bit to see if a second one comes
    lastTap.current = now;
    if (onSingleTap) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        lastTap.current = 0;
        onSingleTap(e);
      }, delay);
    }
  };

   return (
    <div ref={ref} {...rest} onClick={handleClick} style={{ touchAction: 'manipulation', userSelect: 'none', ...style }}>
      {children}

      {burst > 0 && (
        <span key={burst} className="dta-heart" aria-hidden="true">
          <Heart size={96} fill="currentColor" strokeWidth={0} />
        </span>
      )}

      <style>{`
        .dta-heart {
          position: absolute; top: 50%; left: 50%; z-index: 30;
          color: #ff3b6b; pointer-events: none;
          filter: drop-shadow(0 4px 14px rgba(0,0,0,.45));
          animation: dtaPop .8s ease-out forwards;
        }
        @keyframes dtaPop {
          0%   { opacity: 0; transform: translate(-50%,-50%) scale(.3); }
          20%  { opacity: 1; transform: translate(-50%,-50%) scale(1.15); }
          40%  { transform: translate(-50%,-50%) scale(.95); }
          70%  { opacity: 1; transform: translate(-50%,-50%) scale(1); }
          100% { opacity: 0; transform: translate(-50%,-60%) scale(1.1); }
        }
      `}</style>
    </div>
  );
});
export default DoubleTapArea;