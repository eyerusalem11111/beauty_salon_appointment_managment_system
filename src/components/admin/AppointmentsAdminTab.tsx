import React, { useMemo, useState } from 'react';
import { Calendar, List, Plus, Search, CalendarClock } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { Appointment, AppointmentStatus } from '../../types';
import { ALL_APPOINTMENT_STATUSES, ALLOWED_TRANSITIONS } from '../../lib/constants';
import { formatCurrency, formatDateShort, formatTime12h } from '../../lib/businessRules';
import { Modal, StatusBadge } from '../ui/Primitives';
import { ScheduleCalendar } from '../shared/ScheduleCalendar';
import { BookingModal } from '../shared/BookingModal';

export function AppointmentsAdminTab() {
  const { state, transitionAppointmentStatus, verifyDeposit } = useBsams();
  const [view, setView] = useState<'table' | 'calendar'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [detailTarget, setDetailTarget] = useState<Appointment | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.appointments
      .filter((a) => {
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (!q) return true;
        const cust = (a.customerName || state.users.find((u) => u.id === a.customerId)?.name || '').toLowerCase();
        const sty = (state.users.find((u) => u.id === a.stylistId)?.name || '').toLowerCase();
        const srv = (state.services.find((s) => s.id === a.serviceId)?.name || '').toLowerCase();
        return cust.includes(q) || sty.includes(q) || srv.includes(q) || a.bookingCode.toLowerCase().includes(q) || a.date.includes(q);
      })
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  }, [state.appointments, state.users, state.services, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Appointments, Deposits & Calendar</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Verify 200 ETB deposits, reschedule appointments, and enforce the 8-state status workflow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
            <button type="button" onClick={() => setView('table')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${view === 'table' ? 'bg-white dark:bg-neutral-900 text-[#800020] dark:text-[#f8b4c4] shadow-xs' : 'text-neutral-600 dark:text-neutral-400'}`}>
              <List size={13} /> List
            </button>
            <button type="button" onClick={() => setView('calendar')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${view === 'calendar' ? 'bg-white dark:bg-neutral-900 text-[#800020] dark:text-[#f8b4c4] shadow-xs' : 'text-neutral-600 dark:text-neutral-400'}`}>
              <Calendar size={13} /> Calendar
            </button>
          </div>
          <button type="button" onClick={() => { setRescheduleTarget(null); setBookingOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
            <Plus size={14} /> New Booking
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Booking ID, customer, service..." className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)} className="px-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg">
          <option value="all">All Statuses ({state.appointments.length})</option>
          {ALL_APPOINTMENT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {view === 'calendar' ? (
        <ScheduleCalendar appointments={filtered} onSelectAppointment={(a) => setDetailTarget(a)} />
      ) : (
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  <th className="px-4 py-3">Booking & Time</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3 text-right">Price (ETB)</th>
                  <th className="px-4 py-3">200 ETB Deposit</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions & Transitions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                {filtered.map((a) => {
                  const cust = state.users.find((u) => u.id === a.customerId);
                  const sty = state.users.find((u) => u.id === a.stylistId);
                  const srv = state.services.find((s) => s.id === a.serviceId);
                  const allowedNext = ALLOWED_TRANSITIONS[a.status].filter((s) => state.salonSettings.enabledStatuses.includes(s));
                  const canResched = ['Pending', 'Confirmed', 'Rescheduled'].includes(a.status);
                  return (
                    <tr key={a.id} className="hover:bg-[#FDF2F4]/40 dark:hover:bg-[#800020]/10">
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                        <p className="font-bold text-[#800020] dark:text-[#f8b4c4]">{a.bookingCode}</p>
                        <p className="text-[11px] text-neutral-500">{formatDateShort(a.date)} · {formatTime12h(a.startTime)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{a.customerName || cust?.name}</p>
                        <p className="text-[11px] text-neutral-500 tabular-nums">{a.customerPhone || cust?.phone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{srv?.name}</p>
                        <p className="text-[11px] text-neutral-500">{sty?.name}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(a.price)}</td>
                      <td className="px-4 py-3">
                        {a.deposit ? (
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-medium">{a.deposit.method} · {a.deposit.status}</p>
                            <p className="text-[10px] text-neutral-500 tabular-nums">{a.deposit.referenceNumber}</p>
                            {a.deposit.status === 'Submitted' && (
                              <button type="button" onClick={() => verifyDeposit(a.id, 'Verified')} className="text-[10px] font-semibold text-[#800020] dark:text-[#f8b4c4] underline">
                                Mark Verified
                              </button>
                            )}
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center gap-1.5 justify-end">
                          {canResched && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTarget(a);
                                setBookingOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#F2D0D7] dark:border-[#800020]/60 bg-[#FDF2F4] dark:bg-[#800020]/25 text-[#800020] dark:text-[#f8b4c4] hover:bg-[#800020] hover:text-white transition-colors whitespace-nowrap"
                            >
                              <CalendarClock size={11} /> Reschedule
                            </button>
                          )}
                          {allowedNext.filter((n) => n !== 'Rescheduled').map((next) => (
                            <button
                              key={next}
                              type="button"
                              onClick={() => transitionAppointmentStatus(a.id, next)}
                              className={`px-2 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                                next === 'Confirmed' || next === 'In Progress' || next === 'Completed'
                                  ? 'border-[#800020] text-[#800020] dark:text-[#f8b4c4] hover:bg-[#800020] hover:text-white'
                                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                              }`}
                            >
                              {next}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(detailTarget)} onClose={() => setDetailTarget(null)} title={`Booking ${detailTarget?.bookingCode || ''}`} maxWidth="max-w-md">
        {detailTarget && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{state.services.find((s) => s.id === detailTarget.serviceId)?.name}</span>
                <StatusBadge status={detailTarget.status} />
              </div>
              <p className="tabular-nums">{formatDateShort(detailTarget.date)} · {formatTime12h(detailTarget.startTime)} – {formatTime12h(detailTarget.endTime)}</p>
              <p>{detailTarget.customerName} ({detailTarget.customerPhone})</p>
              {detailTarget.deposit?.screenshotUrl && (
                <img src={detailTarget.deposit.screenshotUrl} alt="Deposit receipt" className="mt-2 max-h-40 rounded border border-neutral-200" />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {['Pending', 'Confirmed', 'Rescheduled'].includes(detailTarget.status) && (
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleTarget(detailTarget);
                    setDetailTarget(null);
                    setBookingOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#800020] text-[#800020] dark:text-[#f8b4c4]"
                >
                  Reschedule
                </button>
              )}
              {ALLOWED_TRANSITIONS[detailTarget.status].filter((n) => n !== 'Rescheduled').map((next) => (
                <button
                  key={next}
                  type="button"
                  onClick={() => {
                    transitionAppointmentStatus(detailTarget.id, next);
                    setDetailTarget(null);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#800020] hover:bg-[#5A0016] text-white"
                >
                  Mark {next}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <BookingModal
        open={bookingOpen}
        onClose={() => {
          setBookingOpen(false);
          setRescheduleTarget(null);
        }}
        rescheduleTarget={rescheduleTarget}
      />
    </div>
  );
}
