import React, { useRef, useState } from 'react';
import { Save, Download, Upload, RotateCcw, Search, AlertCircle } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { ALL_APPOINTMENT_STATUSES } from '../../lib/constants';
import { AppointmentStatus } from '../../types';
import { downloadFile, formatTimestamp, getTodayISO } from '../../lib/businessRules';

export function SettingsAdminTab() {
  const { state, updateSalonSettings } = useBsams();
  const [form, setForm] = useState(state.salonSettings);

  const toggleStatusEnabled = (st: AppointmentStatus) => {
    const exists = form.enabledStatuses.includes(st);
    setForm((prev) => ({
      ...prev,
      enabledStatuses: exists ? prev.enabledStatuses.filter((x) => x !== st) : [...prev.enabledStatuses, st],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSalonSettings(form);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Salon Information & Payment Settings</h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Configure salon profile, 200 ETB deposit accounts (Telebirr / CBE Birr), and workflow rules.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Salon Name</label>
            <input type="text" required value={form.salonName} onChange={(e) => setForm({ ...form, salonName: e.target.value })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Contact Phone</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div>
            <label className="block text-xs font-medium mb-1">Deposit Amount (ETB)</label>
            <input type="number" min={0} value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Telebirr Number</label>
            <input type="text" value={form.telebirrNumber} onChange={(e) => setForm({ ...form, telebirrNumber: e.target.value })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">CBE Birr Account</label>
            <input type="text" value={form.cbeBirrAccount} onChange={(e) => setForm({ ...form, cbeBirrAccount: e.target.value })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Address</label>
          <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5 text-xs">
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={form.isOpen24Hours} onChange={(e) => setForm({ ...form, isOpen24Hours: e.target.checked })} className="accent-[#800020] w-4 h-4" />
            24-Hour Continuous Salon Operations
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={form.allowSelfCancellation} onChange={(e) => setForm({ ...form, allowSelfCancellation: e.target.checked })} className="accent-[#800020] w-4 h-4" />
            Allow Customer Self-Cancellation
          </label>
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <p className="text-xs font-semibold mb-2">Enabled Appointment Statuses</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {ALL_APPOINTMENT_STATUSES.map((st) => (
              <label key={st} className="flex items-center gap-2">
                <input type="checkbox" checked={form.enabledStatuses.includes(st)} onChange={() => toggleStatusEnabled(st)} className="accent-[#800020]" />
                {st}
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
          <Save size={14} /> Save Settings
        </button>
      </form>
    </div>
  );
}

export function AuditLogsTab() {
  const { state } = useBsams();
  const [search, setSearch] = useState('');
  const filtered = state.auditLogs.filter((l) => {
    const q = search.trim().toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || l.userName.toLowerCase().includes(q) || l.targetEntity.toLowerCase().includes(q) || l.details.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Audit Logs (Read-Only)</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Tracks price edits, reschedules, deposit checks, locked replies, and backups.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter logs..." className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
        </div>
      </div>

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-neutral-500 tabular-nums whitespace-nowrap">{formatTimestamp(log.timestamp)}</td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{log.userName}</td>
                  <td className="px-4 py-3 capitalize text-[#800020] dark:text-[#f8b4c4] font-medium">{log.userRole}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">{log.action}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{log.targetEntity}</td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function BackupRecoveryTab() {
  const { state, exportBackupJson, importBackupJson, resetDemoData, notifyToast } = useBsams();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = () => {
    downloadFile(exportBackupJson(), `bsams-etb-backup-${getTodayISO()}.json`, 'application/json');
    notifyToast('success', 'JSON backup downloaded.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''));
      if (!res.ok) setError(res.error || 'Restore failed.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Backup & Recovery</h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Export or restore the complete Ethiopia ETB salon database as JSON.</p>
      </div>
      {error && <div className="flex items-start gap-2 p-3 rounded-lg bg-[#FDF2F4] text-xs text-[#800020]"><AlertCircle size={15} /> {error}</div>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { label: 'Categories', count: state.categories.length },
          { label: 'Sub-Services', count: state.services.length },
          { label: 'Appointments', count: state.appointments.length },
          { label: 'Audit Entries', count: state.auditLogs.length },
        ].map((item) => (
          <div key={item.label} className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900">
            <p className="text-neutral-500 dark:text-neutral-400">{item.label}</p>
            <p className="text-xl font-semibold tabular-nums mt-0.5">{item.count}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 space-y-3">
          <h2 className="text-sm font-semibold">Export JSON Backup</h2>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">Saves all users, categories, ETB prices, shifts, bookings, deposits, and locked replies.</p>
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
            <Download size={14} /> Download Backup JSON
          </button>
        </div>
        <div className="p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 space-y-3">
          <h2 className="text-sm font-semibold">Restore from JSON</h2>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">Restore a previously exported BSAMS JSON file directly into localStorage.</p>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleFileChange} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50 rounded-lg">
            <Upload size={14} /> Upload & Restore JSON
          </button>
        </div>
      </div>
      <div className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold">Reset Seed Data</p>
          <p className="text-[11px] text-neutral-500">Restore the default 7 categories, 30 ETB sub-services, and sample bookings.</p>
        </div>
        <button type="button" onClick={resetDemoData} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg">
          <RotateCcw size={13} /> Reset Demo Data
        </button>
      </div>
    </div>
  );
}
