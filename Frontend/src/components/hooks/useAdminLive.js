import { useEffect, useRef } from 'react';
import { useApiLogsSocket } from './useApiLogsSocket.js';

const isDataChange = (log) =>
  ['POST', 'PUT', 'PATCH', 'DELETE'].includes(String(log.method).toUpperCase()) &&
  log.statusCode < 400;

export function useAdminLive(refetch, shouldRefresh = isDataChange, pollMs = 30000) {
  const ref = useRef(refetch);
  ref.current = refetch;
  const timer = useRef(null);

  useApiLogsSocket((log) => {
    if (!shouldRefresh(log) || timer.current) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      ref.current();
    }, 2000);
  });

  useEffect(() => {
    // backup: socket band hoy to pan update thay
    const id = setInterval(() => { if (!document.hidden) ref.current(); }, pollMs);
    return () => {
      clearInterval(id);
      clearTimeout(timer.current);
      timer.current = null;
    };
  }, [pollMs]);
}