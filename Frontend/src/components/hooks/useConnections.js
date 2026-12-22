import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { connectionService } from '../../services/connectionService.js';

const POLL_MS = 10000;
const NONE = { status: 'none', connectionId: null };
const EMPTY = {};

// Shared store: page badlo to pn status yaad rahe
let store = { owner: null, map: EMPTY, ready: false };
let version = 0;
const jobs = new Map(); // userId -> chalu backend kaam
const listeners = new Set();

const emit = (patch) => {
  store = { ...store, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => store;
const setEntry = (key, entry) => emit({ map: { ...store.map, [key]: entry } });

let syncing = null; // je user mate GET chalu che

async function syncFromServer(me) {
  const owner = String(me);
  if (store.owner !== owner) { // bijo user login thayo
    jobs.clear();
    emit({ owner, map: EMPTY, ready: false });
  }
  if (jobs.size || syncing === owner) return;

  syncing = owner;
  const started = version;
  try {
    const map = await connectionService.getConnectionMap(me, { strict: true });
    if (started !== version || store.owner !== owner) return; // juno response
    emit({ map: Object.fromEntries(map), ready: true });
  } catch (err) {
    console.warn('[useConnections] sync failed:', err.message);
  } finally {
    if (syncing === owner) syncing = null;
  }
}

// Gama etla button hoy, polling ek j chalse
let watchers = 0;
let stopPolling = null;

function watch(me) {
  watchers += 1;
  if (watchers === 1) {
    syncFromServer(me);
    const refresh = () => { if (!document.hidden) syncFromServer(me); };
    const timer = setInterval(refresh, POLL_MS);
    window.addEventListener('focus', refresh);
    stopPolling = () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }
  return () => {
    watchers -= 1;
    if (watchers === 0) stopPolling();
  };
}

// Ek backend call kare ane server ni navi state return kare
async function runAction(me, userId, action, server) {
  if (action === 'send') {
    try {
      const res = await connectionService.sendConnectionRequest(userId);
      const id = res?.data?.id ?? res?.connection?.id ?? res?.id ?? null;
      return { status: 'pending', connectionId: id };
    } catch (err) {
      if (err.status !== 409) throw err; // 409 = request pehle thi che
      return { status: 'pending', connectionId: null };
    }
  }

  // id na hoy to j GET karvu pade
  let id = server.connectionId;
  if (id == null) {
    const map = await connectionService.getConnectionMap(me, { strict: true });
    id = map.get(String(userId))?.connectionId;
  }

  if (action === 'accept') {
    if (id == null) throw new Error('Connection record not found.');
    await connectionService.acceptConnectionRequest(id);
    return { status: 'connected', connectionId: id };
  }

  if (id != null) {
    try {
      await connectionService.removeConnection(id);
    } catch (err) {
      if (err.status !== 404) throw err; // 404 = pehle thi delete che
    }
  }
  return NONE;
}

export function useConnections(me) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  const mine = me != null && snapshot.owner === String(me);

  // Bija user na accept / reject / remove mate background check
  useEffect(() => {
    if (me == null) return undefined;
    return watch(me);
  }, [me]);

  const toggle = useCallback((person) => {
    const key = String(person.id);
    const current = store.map[key] ?? NONE;
    if (current.status === 'connected' &&
      !window.confirm(`Remove ${person.name} from your connections?`)) return;

    const action =
      current.status === 'none' ? 'send'
        : current.status === 'incoming' ? 'accept'
          : 'remove';
    const next = { send: 'pending', accept: 'connected', remove: 'none' }[action];

    version += 1;
    let job = jobs.get(key);
    if (!job) {
      job = { chain: Promise.resolve(), count: 0, server: current, failed: false };
      jobs.set(key, job);
    }
    job.count += 1;

    // 1) UI turant update
    setEntry(key, { status: next, connectionId: next === 'none' ? null : current.connectionId });

    // 2) Backend calls line ma (POST puru thay pachi j DELETE jay)
    job.chain = job.chain.then(async () => {
      if (!job.failed) {
        try {
          job.server = await runAction(me, person.id, action, job.server);
        } catch (err) {
          console.warn('[useConnections] action failed:', err.message);
          job.failed = true;
        }
      }
      job.count -= 1;
      if (job.count > 0 || jobs.get(key) !== job) return;

      jobs.delete(key);
      setEntry(key, job.server); // success: sachi id; fail: rollback
      if (job.failed) syncFromServer(me);
    });
  }, [me]);

  return {
    statusMap: mine ? snapshot.map : EMPTY,
    statusReady: mine && snapshot.ready,
    toggle,
  };
}
