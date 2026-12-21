import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Appointment } from '../../types';
import { useBsams } from '../../context/BsamsContext';
import { addDaysISO, formatDateShort, formatTime12h, getStylistShiftForDate, getTodayISO } from '../../lib/businessRules';
import { StatusBadge } from '../ui/Primitives';

export function ScheduleCalendar({
  appointments,
  stylistFilterId,
  onSelectAppointment,
}: {
  appointments: Appointment[];
  stylistFilterId?: string;
  onSelectAppointment?: (appt: Appointment) => void;
}) {
  const { state } = useBsams();
  const [mode, setMode] = useState<'day' | 'week'>('week');
  const [anchorDate, setAnchorDate] = useState(getTodayISO());

  const dates = useMemo(() => {
    if (mode === 'day') return [anchorDate];
    return Array.from({ length: 7 }, (_, i) => addDaysISO(anchorDate, i));
  }, [mode, anchorDate]);

  const shiftWindows = [
    { label: 'Morning (06:00–14:00)', bucket: 0 },
    { label: 'Evening (14:00–22:00)', bucket: 1 },
    { label: 'Night / Overnight (22:00–06:00)', bucket: 2 },
  ];

  const getBucketForTime = (hhmm: string): number => {
    const h = parseInt(hhmm.split(':')[0], 10);
    if (h >= 6 && h < 14) return 0;
    if (h >= 14 && h < 22) return 1;
    return 2;
  };

  const stylistsToShow = stylistFilterId
    ? state.users.filter((u) => u.id === stylistFilterId)
    : state.users.filter((u) => u.role === 'stylist' && u.isActive);

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDaysISO(d, mode === 'day' ? -1 : -7))}
            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-[#800020]"
            aria-label="Previous period"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(getTodayISO())}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-[#800020]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDaysISO(d, mode === 'day' ? 1 : 7))}
            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-[#800020]"
            aria-label="Next period"
          >
            <ChevronRight size={15} />
          </button>
          <span className="ml-2 text-xs font-semibold tabular-nums">
            {mode === 'day' ? formatDateShort(anchorDate) : `${formatDateShort(dates[0])} – ${formatDateShort(dates[6])}`}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
          {(['day', 'week'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1 text-xs font-medium capitalize rounded-md ${
                mode === m ? 'bg-white dark:bg-neutral-900 text-[#800020] dark:text-[#f8b4c4] shadow-xs' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse">
          <thead>
            <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800">
              <th className="w-44 px-3 py-2.5 text-left text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 border-r border-neutral-200 dark:border-neutral-800">
                24-Hour Shift Band
              </th>
              {dates.map((dt) => {
                const isToday = dt === getTodayISO();
                return (
                  <th
                    key={dt}
                    className={`px-3 py-2.5 text-left text-[11px] font-semibold border-r last:border-r-0 border-neutral-200 dark:border-neutral-800 ${
                      isToday ? 'bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4]' : 'text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {formatDateShort(dt)}
                    {isToday && <span className="ml-1 font-normal">· Today</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {shiftWindows.map((win) => (
              <tr key={win.label} className="align-top">
                <td className="px-3 py-3 border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-950/40">
                  <div className="flex items-start gap-1.5 text-xs font-semibold">
                    <Clock size={13} className="text-[#800020] dark:text-[#f8b4c4] mt-0.5 shrink-0" />
                    <span>{win.label}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {stylistsToShow.map((sty) => {
                      const sh = getStylistShiftForDate(state.schedules, sty.id, dates[0]);
                      const match =
                        sh &&
                        sh.isWorking &&
                        ((win.bucket === 0 && sh.preset === 'Morning') ||
                          (win.bucket === 1 && sh.preset === 'Evening') ||
                          (win.bucket === 2 && sh.preset === 'Night'));
                      if (!match) return null;
                      return (
                        <p key={sty.id} className="text-[11px] text-[#800020] dark:text-[#f8b4c4] truncate">
                          {sty.name.split(' ')[0]} on shift
                        </p>
                      );
                    })}
                  </div>
                </td>
                {dates.map((dt) => {
                  const cellAppts = appointments
                    .filter((a) => a.date === dt && getBucketForTime(a.startTime) === win.bucket)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  return (
                    <td
                      key={dt}
                      className={`p-2 border-r last:border-r-0 border-neutral-200 dark:border-neutral-800 ${
                        dt === getTodayISO() ? 'bg-[#FDF2F4]/25 dark:bg-[#800020]/10' : ''
                      }`}
                    >
                      <div className="space-y-1.5">
                        {cellAppts.length === 0 ? (
                          <div className="py-4 text-center text-[10px] text-neutral-300 dark:text-neutral-700">Open</div>
                        ) : (
                          cellAppts.map((a) => {
                            const srv = state.services.find((s) => s.id === a.serviceId);
                            const cust = state.users.find((u) => u.id === a.customerId);
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => onSelectAppointment?.(a)}
                                className="w-full text-left p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 hover:border-[#800020] transition-colors"
                              >
                                <p className="text-[11px] font-semibold text-[#800020] dark:text-[#f8b4c4] tabular-nums">
                                  {formatTime12h(a.startTime)}
                                </p>
                                <p className="text-[11px] font-semibold truncate mt-0.5">{srv?.name}</p>
                                <p className="text-[10px] text-neutral-500 truncate">{a.customerName || cust?.name}</p>
                                <div className="mt-1.5"><StatusBadge status={a.status} /></div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
