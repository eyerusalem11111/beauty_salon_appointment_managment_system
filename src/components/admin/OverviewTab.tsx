import React, { useMemo } from 'react';
import { Download, Printer, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { ALL_APPOINTMENT_STATUSES } from '../../lib/constants';
import { downloadFile, escapeCsvValue, formatCurrency, formatDateShort, formatTime12h, getTodayISO } from '../../lib/businessRules';
import { StatusBadge } from '../ui/Primitives';

export function OverviewTab({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { state, transitionAppointmentStatus, notifyToast } = useBsams();
  const today = getTodayISO();

  const metrics = useMemo(() => {
    const bookingsToday = state.appointments.filter((a) => a.date === today).length;
    const pendingApprovals = state.appointments.filter((a) => a.status === 'Pending').length;
    const pendingDepositsCount = state.appointments.filter((a) => a.deposit?.status === 'Submitted').length;
    const pendingDepositsAmount = state.appointments
      .filter((a) => a.deposit?.status === 'Submitted')
      .reduce((acc, a) => acc + (a.deposit?.amount || 0), 0);
    const totalRevenue = state.appointments
      .filter((a) => a.status === 'Completed')
      .reduce((acc, a) => acc + a.price, 0);
    const projectedRevenue = state.appointments
      .filter((a) => ['Confirmed', 'Rescheduled', 'In Progress', 'Completed'].includes(a.status))
      .reduce((acc, a) => acc + a.price, 0);
    const activeStylists = state.users.filter((u) => u.role === 'stylist' && u.isActive).length;
    return { bookingsToday, pendingApprovals, pendingDepositsCount, pendingDepositsAmount, totalRevenue, projectedRevenue, activeStylists };
  }, [state.appointments, state.users, today]);

  const revenueByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of state.categories) map.set(cat.name, 0);
    for (const a of state.appointments) {
      if (!['Completed', 'Confirmed', 'In Progress', 'Rescheduled'].includes(a.status)) continue;
      const srv = state.services.find((s) => s.id === a.serviceId);
      const cat = state.categories.find((c) => c.id === srv?.categoryId);
      const label = cat?.name || 'Other';
      map.set(label, (map.get(label) || 0) + a.price);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [state.appointments, state.services, state.categories]);

  const maxCatVal = Math.max(1, ...revenueByCategory.map((c) => c.value));
  const pendingList = state.appointments.filter((a) => a.status === 'Pending');

  const handleExportCsv = () => {
    const headers = ['BookingID', 'Date', 'Start', 'End', 'Customer', 'Phone', 'Stylist', 'Service', 'Price_ETB', 'Deposit_ETB', 'Deposit_Method', 'Deposit_Ref', 'Status'];
    const rows = state.appointments.map((a) => {
      const cust = state.users.find((u) => u.id === a.customerId);
      const sty = state.users.find((u) => u.id === a.stylistId)?.name || '';
      const srv = state.services.find((s) => s.id === a.serviceId)?.name || '';
      return [
        a.bookingCode, a.date, a.startTime, a.endTime,
        a.customerName || cust?.name || '', a.customerPhone || cust?.phone || '',
        sty, srv, a.price, a.deposit?.amount || 0, a.deposit?.method || '', a.deposit?.referenceNumber || '', a.status,
      ].map(escapeCsvValue).join(',');
    });
    downloadFile([headers.join(','), ...rows].join('\n'), `bsams-etb-report-${today}.csv`, 'text/csv;charset=utf-8;');
    notifyToast('success', 'ETB CSV report downloaded.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Executive Overview & Reports</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Live ETB revenue, pending 200 ETB deposits, and 24-hour salon operations.
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 hover:border-[#800020] rounded-lg">
            <Printer size={14} /> Print
          </button>
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Revenue (ETB)</p>
          <p className="text-xl font-semibold mt-1 tabular-nums">{formatCurrency(metrics.totalRevenue)}</p>
          <p className="text-[10px] text-neutral-400 mt-0.5 tabular-nums">Pipeline: {formatCurrency(metrics.projectedRevenue)}</p>
        </div>
        <div className="p-4 rounded-xl border border-[#F2D0D7] dark:border-[#800020]/60 bg-[#FDF2F4] dark:bg-[#800020]/25">
          <p className="text-[11px] font-medium text-[#800020] dark:text-[#f8b4c4]">Pending Deposits</p>
          <p className="text-xl font-semibold text-[#800020] dark:text-[#f8b4c4] mt-1 tabular-nums">{formatCurrency(metrics.pendingDepositsAmount)}</p>
          <p className="text-[10px] text-[#800020]/75 dark:text-[#f8b4c4]/80 mt-0.5 tabular-nums">{metrics.pendingDepositsCount} awaiting check</p>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Bookings Today</p>
          <p className="text-2xl font-semibold mt-1 tabular-nums">{metrics.bookingsToday}</p>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Pending Approvals</p>
          <p className="text-2xl font-semibold mt-1 tabular-nums">{metrics.pendingApprovals}</p>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Active Stylists</p>
          <p className="text-2xl font-semibold mt-1 tabular-nums">{metrics.activeStylists}</p>
        </div>
      </div>

      {/* Category Revenue + Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold">Revenue by Category (ETB)</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 mb-5">Across all 7 service categories.</p>
          <div className="space-y-3.5">
            {revenueByCategory.map((item) => {
              const pct = Math.round((item.value / maxCatVal) * 100);
              return (
                <div key={item.name}>
                  <div className="flex items-baseline justify-between text-xs mb-1">
                    <span className="font-medium truncate">{item.name}</span>
                    <span className="font-semibold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{formatCurrency(item.value)}</span>
                  </div>
                  <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#800020] rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
          <h2 className="text-sm font-semibold">8-State Status Breakdown</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 mb-4">Controlled appointment lifecycle.</p>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {ALL_APPOINTMENT_STATUSES.map((status) => (
              <div key={status} className="flex items-center justify-between py-2 text-xs">
                <StatusBadge status={status} />
                <span className="font-semibold tabular-nums">{state.appointments.filter((a) => a.status === status).length}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Approvals */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2 className="text-sm font-semibold">Pending Booking & Deposit Approvals</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{pendingList.length} awaiting confirmation</p>
          </div>
          <button type="button" onClick={() => onNavigate('appointments')} className="inline-flex items-center gap-1 text-xs font-semibold text-[#800020] dark:text-[#f8b4c4] no-print">
            View All <ArrowRight size={13} />
          </button>
        </div>
        {pendingList.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500">All bookings are reviewed.</div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {pendingList.map((a) => {
              const sty = state.users.find((u) => u.id === a.stylistId);
              const srv = state.services.find((s) => s.id === a.serviceId);
              return (
                <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">
                      <span className="text-[#800020] dark:text-[#f8b4c4] mr-2 tabular-nums">{a.bookingCode}</span>
                      {srv?.name}
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 tabular-nums mt-0.5">
                      {a.customerName} · {sty?.name} · {formatDateShort(a.date)} {formatTime12h(a.startTime)} · {formatCurrency(a.price)}
                      {a.deposit && ` · Deposit: ${a.deposit.method} (${a.deposit.referenceNumber})`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 no-print">
                    <button type="button" onClick={() => transitionAppointmentStatus(a.id, 'Confirmed')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
                      <CheckCircle2 size={13} /> Confirm
                    </button>
                    <button type="button" onClick={() => transitionAppointmentStatus(a.id, 'Rejected')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700 rounded-lg">
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
