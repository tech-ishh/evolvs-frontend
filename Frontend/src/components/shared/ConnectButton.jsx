import React from 'react';
import { CheckCheck } from 'lucide-react';
import { authService } from '../../services/authService.js';
import { useConnections } from '../hooks/useConnections.js';

const CONFIG = {
  none: { label: '+ Connect', cls: '', aria: (n) => `Connect with ${n}` },
  pending: { label: 'Requested', cls: 'following', aria: (n) => `Cancel request to ${n}` },
  incoming: { label: 'Accept', cls: '', aria: (n) => `Accept request from ${n}` },
  connected: { label: 'Connected', cls: 'following', aria: (n) => `Disconnect from ${n}` },
};

export default function ConnectButton({ userId, name = 'this user' }) {
  const user = authService.getCurrentUser();
  const me = user?.id ?? user?.userId ?? user?._id ?? null;
  const { statusMap, statusReady, toggle } = useConnections(me);

  // potani post par button nahi
  if (me == null || userId == null || String(userId) === String(me)) return null;

  const status = statusMap[String(userId)]?.status ?? 'none';
  const config = CONFIG[status];

  return (
    <button
      type="button"
      className={`hp-follow-btn ${config.cls}`}
      disabled={!statusReady}
      onClick={() => toggle({ id: userId, name })}
      aria-label={config.aria(name)}
    >
      {status === 'connected' && <CheckCheck size={13} aria-hidden="true" />}
      {config.label}
    </button>
  );
}
