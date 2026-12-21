import React, { useMemo, useState } from 'react';
import { Calendar, Clock, CheckCircle2, XCircle, Play, Star, User as UserIcon, List, Save, X } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { Appointment, AppointmentStatus } from '../../types';
import { DAYS_OF_WEEK } from '../../lib/constants';
import { formatCurrency, formatDateShort, formatDuration, formatTime12h, formatTimestamp, getTodayISO } from '../../lib/businessRules';
import { EmptyState, Modal, SalonAvatar, StarRating, StatusBadge } from '../ui/Primitives';
import { ScheduleCalendar } from '../shared/ScheduleCalendar';
import { ProfileView } from '../shared/ProfileView';

type StylistTab = 'appointments' | 'calendar' | 'shifts' | 'reviews' | 'profile';

export function StylistDashboard({
  mobileSidebarOpen,
  onCloseMobileSidebar,
}: {
  mobileSidebarOpen: boolean;
  onCloseMobileSidebar: () => void;
}) {
  const { state, currentUser, transitionAppointmentStatus, updateAppointmentNotes } = useBsams();
  const [tab, setTab] = useState<StylistTab>('appointments');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const myStylistId = currentUser?.id || '';
  const profile = state.stylistProfiles.find((p) => p.userId === myStylistId);
  const myAppointments = useMemo(
    () => state.appointments.filter((a) => a.stylistId === myStylistId).sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [state.appointments, myStylistId]
  );
  const filteredAppointments = useMemo(
    () => (statusFilter === 'all' ? myAppointments : myAppointments.filter((a) => a.status === statusFilter)),
    [myAppointments, statusFilter]
  );
  const myReviews = useMemo(() => state.reviews.filter((r) => r.stylistId === myStylistId), [state.reviews, myStylistId]);
  const myShifts = useMemo(() => state.schedules.filter((s) => s.stylistId === myStylistId), [state.schedules, myStylistId]);

  const todayISO = getTodayISO();
  const todayCount = myAppointments.filter((a) => a.date === todayISO).length;
  const pendingCount = myAppointments.filter((a) => a.status === 'Pending').length;
  const completedCount = myAppointments.filter((a) => a.status === 'Completed').length;

  const openApptDetail = (a: Appointment) => {
    setSelectedAppt(a);
    setDraftNote(a.stylistNotes || '');
  };

  const navItems: { id: StylistTab; label: string; icon: React.ReactNode }[] = [
    { id: 'appointments', label: 'My Appointments', icon: <List size={16} /> },
    { id: 'calendar', label: 'Schedule Calendar', icon: <Calendar size={16} /> },
    { id: 'shifts', label: 'Weekly Shifts', icon: <Clock size={16} /> },
    { id: 'reviews', label: 'Client Reviews', icon: <Star size={16} /> },
    { id: 'profile', label: 'Profile Settings', icon: <UserIcon size={16} /> },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <SalonAvatar src={currentUser?.avatarUrl} name={currentUser?.name || 'Stylist'} size="md" />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{currentUser?.name}</p>
            <p className="text-[11px] text-[#800020] dark:text-[#f8b4c4] font-medium truncate">{profile?.specialty || 'Stylist'}</p>
          </div>
        </div>
      </div>
      <nav className="p-3 space-y-1 flex-1">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                onCloseMobileSidebar();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                active ? 'bg-[#800020] text-white' : 'text-neutral-700 dark:text-neutral-300 hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 hover:text-[#800020]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'appointments' && pendingCount > 0 && (
                <span className={`ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${active ? 'bg-white text-[#800020]' : 'bg-[#FDF2F4] dark:bg-[#800020]/40 text-[#800020] dark:text-[#f8b4c4]'}`}>
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400">
        Stylist Workspace · Read-only prices & shifts
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 sticky top-16 h-[calc(100vh-4rem)]">
        {renderSidebarContent()}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobileSidebar} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-neutral-950 h-full shadow-xl flex flex-col">
            <button type="button" onClick={onCloseMobileSidebar} aria-label="Close menu" className="absolute top-3 right-3 p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800">
              <X size={18} />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1200px]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Today's Sessions</p>
            <p className="text-2xl font-semibold mt-1 tabular-nums">{todayCount}</p>
          </div>
          <div className="p-4 border border-[#F2D0D7] dark:border-[#800020]/60 rounded-xl bg-[#FDF2F4] dark:bg-[#800020]/25">
            <p className="text-xs text-[#800020] dark:text-[#f8b4c4] font-medium">Pending Requests</p>
            <p className="text-2xl font-semibold text-[#800020] dark:text-[#f8b4c4] mt-1 tabular-nums">{pendingCount}</p>
          </div>
          <div className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Completed</p>
            <p className="text-2xl font-semibold mt-1 tabular-nums">{completedCount}</p>
          </div>
          <div className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Average Rating</p>
            <p className="text-2xl font-semibold mt-1 tabular-nums flex items-center gap-1.5">
              {profile?.rating.toFixed(1) || '5.0'}
              <Star size={16} className="fill-[#800020] text-[#800020] dark:fill-[#f8b4c4] dark:text-[#f8b4c4]" />
            </p>
          </div>
        </div>

        {tab === 'appointments' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h1 className="text-xl font-semibold">Assigned Appointments</h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Accept/reject requests, start sessions, and mark completions.</p>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
                className="px-3 py-2 text-xs font-medium bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg"
              >
                <option value="all">All Statuses ({myAppointments.length})</option>
                {(['Pending', 'Confirmed', 'Rescheduled', 'In Progress', 'Completed', 'Rejected', 'Cancelled', 'No Show'] as AppointmentStatus[]).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {filteredAppointments.length === 0 ? (
              <EmptyState title="No matching appointments" description="Change the status filter to see more bookings." />
            ) : (
              <div className="space-y-3">
                {filteredAppointments.map((appt) => {
                  const cust = state.users.find((u) => u.id === appt.customerId);
                  const srv = state.services.find((s) => s.id === appt.serviceId);
                  return (
                    <div key={appt.id} className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{appt.bookingCode}</span>
                          <h3 className="text-sm font-semibold">{srv?.name}</h3>
                          <StatusBadge status={appt.status} />
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                          Client: <span className="font-medium text-neutral-900 dark:text-neutral-100">{appt.customerName || cust?.name}</span> · {formatDateShort(appt.date)} · {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)} ({formatDuration(appt.durationMinutes)})
                        </p>
                        <p className="text-xs text-[#800020] dark:text-[#f8b4c4] font-semibold tabular-nums">{formatCurrency(appt.price)}</p>
                        {appt.customerNotes && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 pt-1">
                            <span className="font-medium text-neutral-800 dark:text-neutral-200">Note:</span> {appt.customerNotes}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {appt.status === 'Pending' && (
                          <>
                            <button type="button" onClick={() => transitionAppointmentStatus(appt.id, 'Confirmed')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
                              <CheckCircle2 size={13} /> Accept
                            </button>
                            <button type="button" onClick={() => transitionAppointmentStatus(appt.id, 'Rejected')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700 hover:border-rose-400 rounded-lg">
                              <XCircle size={13} /> Reject
                            </button>
                          </>
                        )}
                        {(appt.status === 'Confirmed' || appt.status === 'Rescheduled') && (
                          <>
                            <button type="button" onClick={() => transitionAppointmentStatus(appt.id, 'In Progress')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
                              <Play size={13} /> Start
                            </button>
                            <button type="button" onClick={() => transitionAppointmentStatus(appt.id, 'No Show')} className="px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 rounded-lg">
                              No Show
                            </button>
                          </>
                        )}
                        {appt.status === 'In Progress' && (
                          <button type="button" onClick={() => transitionAppointmentStatus(appt.id, 'Completed')} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg">
                            <CheckCircle2 size={13} /> Completed
                          </button>
                        )}
                        <button type="button" onClick={() => openApptDetail(appt)} className="px-3 py-1.5 text-xs font-medium text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 hover:bg-[#800020] hover:text-white rounded-lg transition-colors">
                          Notes
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'calendar' && (
          <div>
            <h1 className="text-xl font-semibold mb-1">Schedule Calendar</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5">Day and week view across 24-hour salon shifts.</p>
            <ScheduleCalendar appointments={myAppointments} stylistFilterId={myStylistId} onSelectAppointment={openApptDetail} />
          </div>
        )}

        {tab === 'shifts' && (
          <div>
            <h1 className="text-xl font-semibold mb-1">My 7-Day Shift Schedule</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5">Managed by the salon administrator.</p>
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-neutral-900">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                    <th className="px-4 py-3">Day</th>
                    <th className="px-4 py-3">Shift Band</th>
                    <th className="px-4 py-3">Hours</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                  {DAYS_OF_WEEK.map((d) => {
                    const sh = myShifts.find((s) => s.dayOfWeek === d.day);
                    return (
                      <tr key={d.day}>
                        <td className="px-4 py-3 font-medium">{d.label}</td>
                        <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">{sh?.isWorking ? sh.preset : 'Off'}</td>
                        <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300 tabular-nums">
                          {sh?.isWorking ? `${formatTime12h(sh.startTime)} – ${formatTime12h(sh.endTime)}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-[#800020] dark:text-[#f8b4c4]">{sh?.isWorking ? 'Scheduled' : 'Off'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div>
            <h1 className="text-xl font-semibold mb-5">Client Reviews</h1>
            {myReviews.length === 0 ? (
              <EmptyState title="No reviews yet" description="Reviews appear after completed appointments." />
            ) : (
              <div className="space-y-3">
                {myReviews.map((rev) => {
                  const cust = state.users.find((u) => u.id === rev.customerId);
                  const srv = state.services.find((s) => s.id === rev.serviceId);
                  return (
                    <div key={rev.id} className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{cust?.name || 'Client'}</p>
                        <StarRating rating={rev.rating} size={14} />
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">{srv?.name} · {formatTimestamp(rev.createdAt)}</p>
                      <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-2.5 leading-relaxed">{rev.comment}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div>
            <h1 className="text-xl font-semibold mb-6">Stylist Profile Settings</h1>
            <ProfileView />
          </div>
        )}
      </main>

      <Modal open={Boolean(selectedAppt)} onClose={() => setSelectedAppt(null)} title="Appointment Details & Notes" maxWidth="max-w-md">
        {selectedAppt && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{state.services.find((s) => s.id === selectedAppt.serviceId)?.name}</span>
                <StatusBadge status={selectedAppt.status} />
              </div>
              <p className="tabular-nums">{formatDateShort(selectedAppt.date)} · {formatTime12h(selectedAppt.startTime)} – {formatTime12h(selectedAppt.endTime)}</p>
            </div>
            <div>
              <p className="text-xs font-medium mb-1">Customer Notes</p>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3">
                {selectedAppt.customerNotes || 'None provided.'}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stylist Session Notes</label>
              <textarea rows={3} value={draftNote} onChange={(e) => setDraftNote(e.target.value)} className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedAppt(null)} className="px-3.5 py-2 text-xs text-neutral-600 dark:text-neutral-400">Close</button>
              <button type="button" onClick={() => { updateAppointmentNotes(selectedAppt.id, draftNote); setSelectedAppt(null); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
                <Save size={13} /> Save Notes
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
