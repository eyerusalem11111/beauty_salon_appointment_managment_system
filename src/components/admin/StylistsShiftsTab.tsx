import React, { useState } from 'react';
import { Plus, Pencil, UserX, UserCheck, Star, Clock } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { DayOfWeek, ShiftPreset, ShiftSchedule, User } from '../../types';
import { DAYS_OF_WEEK, SHIFT_PRESETS } from '../../lib/constants';
import { formatTime12h } from '../../lib/businessRules';
import { Modal, SalonAvatar } from '../ui/Primitives';

export function StylistsShiftsTab() {
  const { state, createStylist, updateStylistProfile, toggleUserActive, updateShiftSchedule } = useBsams();
  const stylists = state.users.filter((u) => u.role === 'stylist');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStylist, setEditingStylist] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState(5);
  const [certs, setCerts] = useState('');

  const [editingShift, setEditingShift] = useState<{ stylist: User; day: DayOfWeek; current?: ShiftSchedule } | null>(null);
  const [shiftPreset, setShiftPreset] = useState<ShiftPreset>('Morning');
  const [shiftStart, setShiftStart] = useState('06:00');
  const [shiftEnd, setShiftEnd] = useState('14:00');

  const openAdd = () => {
    setEditingStylist(null);
    setName('');
    setPhone('+251 9');
    setEmail('');
    setTitle('Senior Hair Stylist');
    setSpecialty('');
    setBio('');
    setExperienceYears(4);
    setCerts('Licensed Cosmetologist');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    const prof = state.stylistProfiles.find((p) => p.userId === u.id);
    setEditingStylist(u);
    setName(u.name);
    setPhone(u.phone);
    setEmail(u.email || '');
    setTitle(prof?.title || '');
    setSpecialty(prof?.specialty || '');
    setBio(prof?.bio || '');
    setExperienceYears(prof?.experienceYears || 1);
    setCerts(prof?.certifications.join(', ') || '');
    setModalOpen(true);
  };

  const saveStylist = (e: React.FormEvent) => {
    e.preventDefault();
    const certList = certs.split(',').map((c) => c.trim()).filter(Boolean);
    if (editingStylist) {
      updateStylistProfile(editingStylist.id, { name, phone, email: email.trim() || undefined }, { title, specialty, bio, experienceYears: Number(experienceYears), certifications: certList });
    } else {
      createStylist({ name, phone, email: email.trim() || undefined, title, specialty, bio, experienceYears: Number(experienceYears), certifications: certList });
    }
    setModalOpen(false);
  };

  const openShiftCell = (stylist: User, day: DayOfWeek) => {
    const current = state.schedules.find((s) => s.stylistId === stylist.id && s.dayOfWeek === day);
    setEditingShift({ stylist, day, current });
    setShiftPreset(current?.preset || 'Morning');
    setShiftStart(current?.startTime || '06:00');
    setShiftEnd(current?.endTime || '14:00');
  };

  const handlePresetChange = (preset: ShiftPreset) => {
    setShiftPreset(preset);
    if (preset !== 'Custom') {
      setShiftStart(SHIFT_PRESETS[preset].startTime);
      setShiftEnd(SHIFT_PRESETS[preset].endTime);
    }
  };

  const saveShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShift) return;
    updateShiftSchedule(editingShift.stylist.id, editingShift.day, {
      preset: shiftPreset,
      startTime: shiftPreset === 'Off' ? '00:00' : shiftStart,
      endTime: shiftPreset === 'Off' ? '00:00' : shiftEnd,
      isWorking: shiftPreset !== 'Off',
    });
    setEditingShift(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stylists & 24-Hour Shift Scheduler</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Deactivating uses soft delete so historical appointments are preserved.</p>
        </div>
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
          <Plus size={14} /> Add Stylist
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stylists.map((u) => {
          const prof = state.stylistProfiles.find((p) => p.userId === u.id);
          const apptsCount = state.appointments.filter((a) => a.stylistId === u.id).length;
          return (
            <div key={u.id} className={`p-5 border rounded-xl bg-white dark:bg-neutral-900 flex flex-col ${u.isActive ? 'border-neutral-200 dark:border-neutral-800' : 'border-neutral-200 dark:border-neutral-800 opacity-60'}`}>
              <div className="flex items-start gap-3">
                <SalonAvatar src={u.avatarUrl} name={u.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold truncate">{u.name}</h3>
                    <span className={`text-[11px] font-medium ${u.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-neutral-500'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  <p className="text-xs text-[#800020] dark:text-[#f8b4c4] font-medium truncate">{prof?.specialty}</p>
                  <p className="text-[11px] text-neutral-500 mt-1 tabular-nums flex items-center gap-1">
                    <Star size={11} className="fill-[#800020] text-[#800020] dark:fill-[#f8b4c4] dark:text-[#f8b4c4]" />
                    {prof?.rating.toFixed(1) || '5.0'} · {prof?.experienceYears || 0} yrs · {apptsCount} appts
                  </p>
                </div>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-3 line-clamp-2 flex-1">{prof?.bio}</p>
              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <button type="button" onClick={() => openEdit(u)} className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 hover:bg-[#800020] hover:text-white rounded-lg transition-colors">
                  <Pencil size={12} /> Edit
                </button>
                <button type="button" onClick={() => toggleUserActive(u.id)} className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 rounded-lg">
                  {u.isActive ? <><UserX size={12} /> Deactivate</> : <><UserCheck size={12} /> Restore</>}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold flex items-center gap-2"><Clock size={15} className="text-[#800020] dark:text-[#f8b4c4]" /> 7-Day 24-Hour Shift Schedule</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Click any cell to change Morning, Evening, Overnight, Custom, or Off.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                <th className="px-4 py-3 w-44">Stylist</th>
                {DAYS_OF_WEEK.map((d) => <th key={d.day} className="px-2 py-3 text-center">{d.short}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              {stylists.map((sty) => (
                <tr key={sty.id} className={!sty.isActive ? 'opacity-50' : ''}>
                  <td className="px-4 py-3 font-semibold">{sty.name}</td>
                  {DAYS_OF_WEEK.map((d) => {
                    const sh = state.schedules.find((s) => s.stylistId === sty.id && s.dayOfWeek === d.day);
                    const working = sh?.isWorking && sh.preset !== 'Off';
                    return (
                      <td key={d.day} className="p-1.5">
                        <button
                          type="button"
                          onClick={() => openShiftCell(sty, d.day)}
                          className={`w-full px-2 py-2 rounded-lg border text-center transition-colors ${
                            !working
                              ? 'bg-neutral-50 dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 text-neutral-400'
                              : sh?.preset === 'Night'
                                ? 'bg-[#800020] border-[#800020] text-white'
                                : 'bg-[#FDF2F4] dark:bg-[#800020]/25 border-[#F2D0D7] dark:border-[#800020]/50 text-[#800020] dark:text-[#f8b4c4]'
                          }`}
                        >
                          <span className="block text-[11px] font-semibold">{working ? sh?.preset : 'Off'}</span>
                          {working && sh && (
                            <span className={`block text-[10px] tabular-nums mt-0.5 ${sh.preset === 'Night' ? 'text-white/85' : 'opacity-75'}`}>
                              {sh.startTime}–{sh.endTime}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingStylist ? 'Edit Stylist' : 'Add Stylist'} maxWidth="max-w-lg">
        <form onSubmit={saveStylist} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone (Required)</label>
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email (Optional)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Optional" className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Specialty</label>
              <input type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Years Exp.</label>
              <input type="number" min={0} value={experienceYears} onChange={(e) => setExperienceYears(Number(e.target.value))} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Bio</label>
            <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Certifications (comma-separated)</label>
            <input type="text" value={certs} onChange={(e) => setCerts(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] rounded-lg">{editingStylist ? 'Save' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editingShift)} onClose={() => setEditingShift(null)} title={`Edit Shift — ${editingShift?.stylist.name || ''}`} subtitle={editingShift ? DAYS_OF_WEEK.find((d) => d.day === editingShift.day)?.label : ''} maxWidth="max-w-sm">
        <form onSubmit={saveShift} className="space-y-4">
          <div className="grid grid-cols-1 gap-2">
            {(['Morning', 'Evening', 'Night', 'Custom', 'Off'] as ShiftPreset[]).map((preset) => (
              <button key={preset} type="button" onClick={() => handlePresetChange(preset)} className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs flex justify-between ${shiftPreset === preset ? 'bg-[#FDF2F4] dark:bg-[#800020]/30 border-[#800020] text-[#800020] dark:text-[#f8b4c4] font-semibold' : 'border-neutral-200 dark:border-neutral-700'}`}>
                <span>{SHIFT_PRESETS[preset].label}</span>
                <span className="tabular-nums opacity-75">{SHIFT_PRESETS[preset].hoursText}</span>
              </button>
            ))}
          </div>
          {shiftPreset !== 'Off' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Start</label>
                <input type="time" required value={shiftStart} onChange={(e) => { setShiftStart(e.target.value); setShiftPreset('Custom'); }} className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">End</label>
                <input type="time" required value={shiftEnd} onChange={(e) => { setShiftEnd(e.target.value); setShiftPreset('Custom'); }} className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
              </div>
              <p className="col-span-2 text-[11px] text-neutral-500 tabular-nums">{formatTime12h(shiftStart)} – {formatTime12h(shiftEnd)}</p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingShift(null)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] rounded-lg">Save Shift</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
