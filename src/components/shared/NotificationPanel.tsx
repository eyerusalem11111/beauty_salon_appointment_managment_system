import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Calendar, Star, Info } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { formatTimestamp } from '../../lib/businessRules';
import { NotificationType } from '../../types';

function NotifIcon({ type }: { type: NotificationType }) {
  if (type === 'review') return <Star size={14} className="text-[#800020] dark:text-[#f8b4c4]" />;
  if (type === 'system') return <Info size={14} className="text-[#800020] dark:text-[#f8b4c4]" />;
  return <Calendar size={14} className="text-[#800020] dark:text-[#f8b4c4]" />;
}

export function NotificationBell() {
  const { state, currentUser, markNotificationRead, markAllNotificationsRead } = useBsams();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const userNotifs = state.notifications.filter((n) => n.userId === currentUser?.id);
  const unreadCount = userNotifs.filter((n) => !n.isRead).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative p-2 text-neutral-700 dark:text-neutral-200 hover:text-[#800020] dark:hover:text-[#f8b4c4] hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 rounded-lg transition-colors"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#800020] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Notifications</h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#800020] dark:text-[#f8b4c4] hover:underline"
              >
                <CheckCheck size={13} />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
            {userNotifs.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No notifications yet.
              </div>
            ) : (
              userNotifs.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full text-left flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[#FDF2F4]/60 dark:hover:bg-[#800020]/15 ${
                    n.isRead ? 'bg-white dark:bg-neutral-900' : 'bg-[#FDF2F4]/40 dark:bg-[#800020]/20'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-[#FDF2F4] dark:bg-[#800020]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <NotifIcon type={n.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-xs ${n.isRead ? 'font-medium text-neutral-700 dark:text-neutral-300' : 'font-semibold text-neutral-900 dark:text-neutral-100'}`}>
                        {n.title}
                      </span>
                      <span className="text-[10px] text-neutral-400 shrink-0 tabular-nums">
                        {formatTimestamp(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">{n.message}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
