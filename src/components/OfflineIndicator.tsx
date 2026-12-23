import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-40 inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-3.5 py-2.5 text-xs font-medium text-ink shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-ink-muted shrink-0" />
      <span>Офлайн-режим — усі дані зберігаються локально на пристрої.</span>
    </div>
  );
};
