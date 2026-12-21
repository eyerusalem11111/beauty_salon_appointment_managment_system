import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { SalonAvatar } from '../ui/Primitives';

export function ProfileView() {
  const { currentUser, state, updateCurrentUserProfile } = useBsams();
  const stylistProfile = state.stylistProfiles.find((p) => p.userId === currentUser?.id);

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [notes, setNotes] = useState(currentUser?.notes || '');
  const [bio, setBio] = useState(stylistProfile?.bio || '');
  const [specialty, setSpecialty] = useState(stylistProfile?.specialty || '');
  const [certsText, setCertsText] = useState(stylistProfile?.certifications.join(', ') || '');

  useEffect(() => {
    setName(currentUser?.name || '');
    setPhone(currentUser?.phone || '');
    setEmail(currentUser?.email || '');
    setNotes(currentUser?.notes || '');
    setBio(stylistProfile?.bio || '');
    setSpecialty(stylistProfile?.specialty || '');
    setCertsText(stylistProfile?.certifications.join(', ') || '');
  }, [currentUser, stylistProfile]);

  if (!currentUser) return null;
  const isStylist = currentUser.role === 'stylist';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile(
      isStylist ? { phone, notes } : { name, phone, email: email.trim() || undefined, notes },
      isStylist
        ? {
            bio,
            specialty,
            certifications: certsText.split(',').map((c) => c.trim()).filter(Boolean),
          }
        : undefined
    );
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 pb-6 mb-6 border-b border-neutral-200 dark:border-neutral-800">
        <SalonAvatar src={currentUser.avatarUrl} name={currentUser.name} size="xl" />
        <div>
          <h2 className="text-xl font-semibold">{currentUser.name}</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
            {currentUser.phone} {currentUser.email ? `· ${currentUser.email}` : ''} ·{' '}
            <span className="capitalize text-[#800020] dark:text-[#f8b4c4] font-medium">{currentUser.role}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              disabled={isStylist}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Phone Number (Required)</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Email Address (Optional)</label>
          <input
            type="email"
            disabled={isStylist}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Optional"
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020] disabled:opacity-60"
          />
        </div>

        {isStylist && stylistProfile && (
          <>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Specialty</label>
              <input type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Bio</label>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Certifications (comma-separated)</label>
              <input type="text" value={certsText} onChange={(e) => setCertsText(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Notes & Preferences</label>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]" />
        </div>

        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#800020] hover:bg-[#5A0016] text-white text-sm font-medium rounded-lg">
          <Save size={15} /> Save Profile Changes
        </button>
      </form>
    </div>
  );
}
