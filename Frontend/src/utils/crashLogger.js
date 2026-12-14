const KEY = 'evolvs_log_current';
const PREV = 'evolvs_log_prev';
const ALIVE = 'evolvs_alive';

export function initCrashLogger() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.get('debug') === '1') localStorage.setItem('evolvs_debug', '1');
    if (params.get('debug') === '0') localStorage.removeItem('evolvs_debug');
    if (localStorage.getItem('evolvs_debug') !== '1') return;

    const wasAlive = localStorage.getItem(ALIVE) === '1';
    const prevLog = localStorage.getItem(KEY) || '';
    localStorage.setItem(PREV, prevLog);
    localStorage.setItem(ALIVE, '1');

    const buf = [];
    const log = (type, data = '') => {
      buf.push(`${(performance.now() / 1000).toFixed(1)}s ${type} ${data}`);
      if (buf.length > 200) buf.shift();
      try { localStorage.setItem(KEY, buf.join('\n')); } catch (e) {}
    };

    log('START', navigator.userAgent);

    window.addEventListener('error', (e) =>
      log('ERROR', `${e.message} @ ${e.filename}:${e.lineno}`));
    window.addEventListener('unhandledrejection', (e) =>
      log('PROMISE', String(e.reason)));
    window.addEventListener('pagehide', () => {
      log('PAGEHIDE');
      localStorage.setItem(ALIVE, '0');
    });
    document.addEventListener('visibilitychange', () =>
      log('VISIBILITY', document.visibilityState));

    // Zoom / viewport tracking (throttled)
    const vv = window.visualViewport;
    let lastVV = 0;
    if (vv) {
      const onVV = (type) => () => {
        const now = Date.now();
        if (now - lastVV < 300) return;
        lastVV = now;
        log(type, `scale=${vv.scale.toFixed(2)} w=${Math.round(vv.width)} h=${Math.round(vv.height)}`);
      };
      vv.addEventListener('resize', onVV('VV_RESIZE'));
      vv.addEventListener('scroll', onVV('VV_SCROLL'));
    }

    // Heartbeat: DOM nodes + running animations (memory pressure indicators)
    setInterval(() => {
      const anims = document.getAnimations ? document.getAnimations().length : -1;
      log(
        'HB',
        `nodes=${document.getElementsByTagName('*').length} anims=${anims} zoom=${vv ? vv.scale.toFixed(2) : '?'}`
      );
    }, 1000);

    // Overlay if last session did not end cleanly
    if (wasAlive && prevLog) {
      window.addEventListener('DOMContentLoaded', () => {
        const box = document.createElement('div');
        box.style.cssText =
          'position:fixed;inset:0;z-index:999999;background:#000e;color:#0f0;font:11px monospace;padding:12px;overflow:auto;white-space:pre-wrap';
        box.textContent = '⚠ PREVIOUS SESSION CRASHED?\n\n' + prevLog.split('\n').slice(-60).join('\n');
        const copy = document.createElement('button');
        copy.textContent = 'Copy log';
        copy.style.cssText = 'position:sticky;top:0;margin:8px 8px 8px 0;padding:8px 12px';
        copy.onclick = () => navigator.clipboard?.writeText(prevLog);
        const close = document.createElement('button');
        close.textContent = 'Close';
        close.style.cssText = 'position:sticky;top:0;padding:8px 12px';
        close.onclick = () => box.remove();
        box.prepend(close);
        box.prepend(copy);
        document.body.appendChild(box);
      });
    }
  } catch (e) {}
}