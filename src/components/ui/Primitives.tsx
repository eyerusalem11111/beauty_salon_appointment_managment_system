import React, { useEffect, useState } from 'react';
import { X, Star, CheckCircle2, AlertCircle, Info, Scissors } from 'lucide-react';
import { AppointmentStatus } from '../../types';
import { STATUS_STYLES } from '../../lib/constants';
import { ToastMessage } from '../../context/BsamsContext';

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold tracking-wide rounded border whitespace-nowrap shrink-0 ${s.bg} ${s.text} ${s.border}`}
    >
      {status}
    </span>
  );
}

export function StarRating({
  rating,
  size = 15,
  interactive = false,
  onChange,
}: {
  rating: number;
  size?: number;
  interactive?: boolean;
  onChange?: (val: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        if (interactive && onChange) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="p-0.5 rounded focus-visible:outline-2 focus-visible:outline-[#800020] transition-transform hover:scale-110"
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            >
              <Star
                size={size}
                className={filled ? 'fill-[#800020] text-[#800020] dark:fill-[#f4728c] dark:text-[#f4728c]' : 'text-neutral-300 dark:text-neutral-600'}
              />
            </button>
          );
        }
        return (
          <Star
            key={star}
            size={size}
            className={filled ? 'fill-[#800020] text-[#800020] dark:fill-[#f4728c] dark:text-[#f4728c]' : 'text-neutral-200 dark:text-neutral-700'}
          />
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bsams-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
          <div className="min-w-0">
            <h2 id="bsams-modal-title" className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 leading-tight">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 -mr-2 text-neutral-500 dark:text-neutral-400 hover:text-[#800020] hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/30 rounded-lg transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1 text-neutral-900 dark:text-neutral-100">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50/40 dark:bg-neutral-900/40">
      <div className="w-11 h-11 rounded-full bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4] flex items-center justify-center mb-3">
        {icon || <Scissors size={20} />}
      </div>
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SalonAvatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [failed, setFailed] = useState(false);
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-base'
        : size === 'xl'
          ? 'w-20 h-20 text-xl'
          : 'w-10 h-10 text-sm';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top border border-neutral-200 dark:border-neutral-700 shrink-0 bg-[#FDF2F4] dark:bg-neutral-800`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4] border border-[#F2D0D7] dark:border-[#800020]/50 font-semibold flex items-center justify-center shrink-0`}
      aria-label={name}
    >
      {initials || 'S'}
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  fallbackEmoji,
  fallbackVariant = 'burgundy',
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  fallbackEmoji?: string;
  fallbackVariant?: 'burgundy' | 'soft';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const palette =
    fallbackVariant === 'burgundy'
      ? 'bg-gradient-to-br from-[#800020] via-[#68001A] to-[#420010] text-white'
      : 'bg-gradient-to-br from-[#FDF2F4] via-white to-[#F7E6EA] dark:from-neutral-900 dark:via-neutral-900 dark:to-[#3b0a17] text-[#800020] dark:text-[#f8b4c4]';

  return (
    <div
      role="img"
      aria-label={alt}
      className={`${className} flex flex-col items-center justify-center ${palette} p-5 text-center select-none`}
    >
      {fallbackEmoji ? (
        <span className="text-3xl leading-none mb-2 drop-shadow-sm" aria-hidden="true">
          {fallbackEmoji}
        </span>
      ) : (
        <Scissors size={26} className="opacity-85 mb-2" />
      )}
      {fallbackTitle && <span className="text-xs font-semibold tracking-tight leading-snug">{fallbackTitle}</span>}
      {fallbackSubtitle && <span className="text-[11px] opacity-80 mt-0.5">{fallbackSubtitle}</span>}
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] no-print">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle size={16} className="text-[#800020] dark:text-[#f8b4c4] shrink-0" />
          ) : (
            <Info size={16} className="text-[#800020] dark:text-[#f8b4c4] shrink-0" />
          );
        const border =
          t.type === 'error'
            ? 'border-[#800020]/40 bg-[#FDF2F4] dark:bg-[#3b0a17]'
            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900';
        return (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-xs font-medium text-neutral-900 dark:text-neutral-100 ${border}`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-relaxed">{t.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
