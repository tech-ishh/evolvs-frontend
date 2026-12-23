const params = new URLSearchParams(window.location.search);
if (params.has('perf')) sessionStorage.setItem('evolv-perf', '1');

const enabled = import.meta.env.DEV || sessionStorage.getItem('evolv-perf') === '1';

if (enabled && !window.__evolvPerf) {
  window.__evolvPerf = true;
  const rows = [];
  let inFlight = 0;

  const short = (url) => String(url || '').split('?')[0].split('/').slice(-2).join('/');
  const log = (type, name, ms, extra = '') => {
    const row = {
      at: Math.round(performance.now()),
      page: window.location.pathname,
      type, name, ms: Math.round(ms), extra,
    };
    rows.push(row);
    const icon = ms > 1500 ? '🔴' : ms > 500 ? '🟡' : '🟢';
    console.log(`${icon} [PERF] ${type} ${name} ${row.ms}ms ${extra}`);
  };

  // 1) API calls
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, options) => {
    const url = input?.url ?? String(input);
    const t = performance.now();
    inFlight += 1;
    const waiting = inFlight;
    try {
      const res = await realFetch(input, options);
      log('API', short(url), performance.now() - t, `status=${res.status} inFlight=${waiting}`);
      return res;
    } catch (err) {
      log('API-FAIL', short(url), performance.now() - t, err.name);
      throw err;
    } finally {
      inFlight -= 1;
    }
  };

  // 2) Video: load thava ma ketlo time
  const started = new WeakMap();
  ['loadstart', 'loadedmetadata', 'loadeddata', 'playing', 'waiting', 'error'].forEach((name) => {
    document.addEventListener(name, (e) => {
      const el = e.target;
      if (el?.tagName !== 'VIDEO') {
        if (name === 'error' && el?.tagName === 'IMG') log('IMG-FAIL', short(el.src), 0);
        return;
      }
      if (name === 'loadstart') started.set(el, performance.now());
      const ms = performance.now() - (started.get(el) ?? performance.now());
      log(`VIDEO ${name}`, short(el.currentSrc || el.src), ms,
        `poster=${el.poster ? 'yes' : 'NO'} preload=${el.preload}`);
    }, true);
  });

  // 3) Images, posters ane video files
  new PerformanceObserver((list) => {
    list.getEntries().forEach((r) => {
      if (r.initiatorType === 'img' || r.initiatorType === 'video' || r.name.includes('/upload/')) {
        log(`FILE ${r.initiatorType}`, short(r.name), r.duration);
      }
    });
  }).observe({ type: 'resource', buffered: true });

  // Console ma evolvPerf() lakho
  window.evolvPerf = () => {
    console.table([...rows].sort((a, b) => b.ms - a.ms).slice(0, 30));
    console.log('Total API calls:', rows.filter((r) => r.type === 'API').length);
  };
}