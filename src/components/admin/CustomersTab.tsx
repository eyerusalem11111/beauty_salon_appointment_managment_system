import React, { useMemo, useState } from 'react';
import { Search, Pencil, UserX, UserCheck } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { User } from '../../types';
import { formatCurrency, formatDateShort } from '../../lib/businessRules';
import { Modal, SalonAvatar } from '../ui/Primitives';

export function CustomersTab() {
  const { state, updateCustomer, toggleUserActive } = useBsams();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const customers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (u.role !== 'customer') return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.phone.toLowerCase().includes(q) || (u.email?.toLowerCase().includes(q) ?? false);
    });
  }, [state.users, search]);

  const openEdit = (u: User) => {
    setEditing(u);
    setName(u.name);
    setPhone(u.phone);
    setEmail(u.email || '');
    setNotes(u.notes || '');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateCustomer(editing.id, { name, phone, email: email.trim() || undefined, notes });
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customer Directory</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Soft-delete only: deactivating preserves all past bookings.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or phone..." className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
        </div>
      </div>

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Appointments</th>
                <th className="px-4 py-3 text-right">Spend (ETB)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              {customers.map((c) => {
                const appts = state.appointments.filter((a) => a.customerId === c.id);
                const spend = appts.filter((a) => a.status === 'Completed').reduce((acc, a) => acc + a.price, 0);
                return (
                  <tr key={c.id} className={`hover:bg-[#FDF2F4]/40 dark:hover:bg-[#800020]/10 ${!c.isActive ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SalonAvatar name={c.name} size="sm" />
                        <div>
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-[11px] text-neutral-500">{c.email || 'No email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{c.phone}</td>
                    <td className="px-4 py-3 text-neutral-500 tabular-nums">{formatDateShort(c.createdAt.slice(0, 10))}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{appts.length}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{formatCurrency(spend)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] font-medium ${c.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-neutral-500'}`}>{c.isActive ? 'Active' : 'Deactivated'}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(c)} className="p-1.5 text-neutral-500 hover:text-[#800020] rounded" aria-label={`Edit ${c.name}`}><Pencil size={14} /></button>
                        <button type="button" onClick={() => toggleUserActive(c.id)} className="p-1.5 text-neutral-500 hover:text-[#800020] rounded" aria-label="Toggle active">{c.isActive ? <UserX size={14} /> : <UserCheck size={14} />}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Customer" maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone (Required)</label>
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email (Optional)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Optional" className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] rounded-lg">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
