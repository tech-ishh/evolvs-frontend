import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { adminService } from '../../services/adminService.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE_URL;

// Use ONLY in the admin API Logs page.
// The socket opens when the page mounts and closes when you leave it.
export function useApiLogsSocket(onLog) {
  const [status, setStatus] = useState('connecting'); // connecting | live | offline
  const onLogRef = useRef(onLog);

  useEffect(() => { onLogRef.current = onLog; }, [onLog]);

  useEffect(() => {
    if (!adminService.isLoggedIn()) {
      setStatus('offline');
      return undefined;
    }

    const socket = io(`${SOCKET_URL}/admin-logs`, {
      auth: (cb) => cb({ token: adminService.getToken() }),
      withCredentials: true,
    });

    socket.on('connect', () => setStatus('live'));
    socket.on('disconnect', (reason) => {
      console.error('[ApiLogsSocket] disconnected:', reason);
      setStatus('offline');
    });
    socket.on('connect_error', (err) => {
      console.error('[ApiLogsSocket]', err.message);
      setStatus('offline');
    });
    socket.on('API_LOG_CREATED', (log) => onLogRef.current?.(log));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  return status;
}
