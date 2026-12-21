import React, { useMemo, useState } from 'react';
import { Search, MessageSquareReply, Lock } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { formatCurrency, formatDateShort, formatTime12h, formatTimestamp } from '../../lib/businessRules';
import { StarRating, StatusBadge } from '../ui/Primitives';

export function ReviewsAdminTab() {
  const { state, replyToReview } = useBsams();
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const reviews = useMemo(
    () => (ratingFilter === 0 ? state.reviews : state.reviews.filter((r) => r.rating === ratingFilter)),
    [state.reviews, ratingFilter]
  );

  const submitReply = (reviewId: string) => {
    const res = replyToReview(reviewId, replyText);
    if (res.ok) {
      setReplyingId(null);
      setReplyText('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reviews & Locked Official Replies</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Once an Admin reply is published, it is permanently locked and cannot be edited.
          </p>
        </div>
        <select value={ratingFilter} onChange={(e) => setRatingFilter(Number(e.target.value))} className="px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg">
          <option value={0}>All Ratings ({state.reviews.length})</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {reviews.map((rev) => {
          const cust = state.users.find((u) => u.id === rev.customerId);
          const sty = state.users.find((u) => u.id === rev.stylistId);
          const srv = state.services.find((s) => s.id === rev.serviceId);
          const hasLockedReply = Boolean(rev.adminReply || rev.adminReplyLocked);
          const isReplying = replyingId === rev.id && !hasLockedReply;

          return (
            <div key={rev.id} className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{cust?.name}</p>
                    <StarRating rating={rev.rating} size={14} />
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                    {srv?.name} · Stylist: {sty?.name} · {formatTimestamp(rev.createdAt)}
                  </p>
                </div>

                {/* Only show Reply button if NO reply has been posted yet */}
                {!hasLockedReply && !isReplying && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingId(rev.id);
                      setReplyText('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 hover:bg-[#800020] hover:text-white rounded-lg transition-colors"
                  >
                    <MessageSquareReply size={13} /> Post Official Reply
                  </button>
                )}

                {hasLockedReply && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    <Lock size={12} /> Reply Locked
                  </span>
                )}
              </div>

              <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-3 leading-relaxed">{rev.comment}</p>

              {/* LOCKED, NON-EDITABLE OFFICIAL REPLY (no edit button or input) */}
              {hasLockedReply && (
                <div className="mt-4 p-4 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/20 border border-[#F2D0D7] dark:border-[#800020]/50">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-[#800020] dark:text-[#f8b4c4]">
                      Official Salon Response · {rev.adminReplyAt ? formatTimestamp(rev.adminReplyAt) : ''}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                      <Lock size={10} /> Non-editable
                    </span>
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-1">{rev.adminReply}</p>
                </div>
              )}

              {isReplying && (
                <div className="mt-4 space-y-2">
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    Note: Official replies are permanently locked after publishing and cannot be edited later.
                  </p>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your official salon response..."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setReplyingId(null)} className="px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
                    <button type="button" onClick={() => submitReply(rev.id)} className="px-4 py-1.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
                      Publish & Lock Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GlobalSearchTab() {
  const { state } = useBsams();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const matchedServices = useMemo(
    () => (!q ? state.services.slice(0, 6) : state.services.filter((s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))),
    [state.services, q]
  );
  const matchedStylists = useMemo(
    () => state.users.filter((u) => u.role === 'stylist' && (!q || u.name.toLowerCase().includes(q) || u.phone.includes(q))),
    [state.users, q]
  );
  const matchedCustomers = useMemo(
    () => state.users.filter((u) => u.role === 'customer' && (!q || u.name.toLowerCase().includes(q) || u.phone.includes(q) || (u.email?.toLowerCase().includes(q) ?? false))),
    [state.users, q]
  );
  const matchedAppointments = useMemo(
    () => state.appointments.filter((a) => !q || a.bookingCode.toLowerCase().includes(q) || a.status.toLowerCase().includes(q) || (a.customerName?.toLowerCase().includes(q) ?? false)),
    [state.appointments, q]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Global Search System</h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Search across sub-services, stylists, customers, phone numbers, and Booking IDs.</p>
      </div>
      <div className="relative max-w-xl">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#800020] dark:text-[#f8b4c4]" />
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search braiding, bridal, +251, VM-2026..." className="w-full pl-10 pr-4 py-3 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-[#800020]" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold mb-3 tabular-nums">Sub-Services ({matchedServices.length})</h2>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
            {matchedServices.map((s) => (
              <div key={s.id} className="py-2.5 flex justify-between gap-2">
                <span className="font-medium">{s.name}</span>
                <span className="font-semibold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{formatCurrency(s.price)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold mb-3 tabular-nums">Stylists ({matchedStylists.length})</h2>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
            {matchedStylists.map((u) => (
              <div key={u.id} className="py-2.5 flex justify-between gap-2">
                <span className="font-medium">{u.name}</span>
                <span className="text-neutral-500 tabular-nums">{u.phone}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold mb-3 tabular-nums">Customers ({matchedCustomers.length})</h2>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
            {matchedCustomers.map((u) => (
              <div key={u.id} className="py-2.5 flex justify-between gap-2">
                <span className="font-medium">{u.name}</span>
                <span className="text-neutral-500 tabular-nums">{u.phone}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold mb-3 tabular-nums">Appointments ({matchedAppointments.length})</h2>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs max-h-60 overflow-y-auto">
            {matchedAppointments.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{a.bookingCode} · {a.customerName}</p>
                  <p className="text-[11px] text-neutral-500 tabular-nums">{formatDateShort(a.date)} {formatTime12h(a.startTime)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
