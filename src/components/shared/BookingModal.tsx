import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Check,
  AlertCircle,
  Star,
  Copy,
  Upload,
  CheckCircle2,
  Users,
  X,
} from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { Appointment, DepositMethod } from '../../types';
import { CATEGORY_MEDIA_MAP, DEPOSIT_AMOUNT_ETB, SERVICE_MEDIA_MAP } from '../../lib/constants';
import { getCategoryName, getServiceDesc, getServiceName } from '../../lib/i18n';
import {
  formatCurrency,
  formatDateLong,
  formatDuration,
  formatTime12h,
  generateSlotsForAnyStylist,
  generateSlotsForStylistDate,
  getStylistShiftForDate,
  getTodayISO,
} from '../../lib/businessRules';
import { Modal, SafeImage, SalonAvatar, StatusBadge } from '../ui/Primitives';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  initialServiceId?: string;
  initialStylistId?: string;
  rescheduleTarget?: Appointment | null;
}

const ANY_STYLIST = '__ANY__';

export function BookingModal({
  open,
  onClose,
  initialServiceId,
  initialStylistId,
  rescheduleTarget,
}: BookingModalProps) {
  const {
    state,
    currentUser,
    activeRole,
    createAppointment,
    rescheduleAppointment,
    openAuthModal,
    language,
    t,
    notifyToast,
  } = useBsams();

  const activeCategories = useMemo(() => state.categories.filter((c) => c.isActive), [state.categories]);
  const activeServices = useMemo(() => state.services.filter((s) => s.isActive), [state.services]);
  const activeStylists = useMemo(
    () => state.users.filter((u) => u.role === 'stylist' && u.isActive),
    [state.users]
  );
  const activeCustomers = useMemo(
    () => state.users.filter((u) => u.role === 'customer' && u.isActive),
    [state.users]
  );

  const isReschedule = Boolean(rescheduleTarget);
  const depositRequired = state.salonSettings.depositAmount || DEPOSIT_AMOUNT_ETB;
  const screenshotInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStylistId, setSelectedStylistId] = useState(ANY_STYLIST);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [selectedTime, setSelectedTime] = useState('');
  const [resolvedStylistId, setResolvedStylistId] = useState('');

  // Step 4: Customer details & notes
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [notes, setNotes] = useState('');

  // Step 5: 200 ETB Deposit
  const [depositMethod, setDepositMethod] = useState<DepositMethod>('Telebirr');
  const [txRef, setTxRef] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Step 6: Confirmed Appointment Result
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmedAppt(null);
    setTxRef('');
    setScreenshotDataUrl('');
    setDepositMethod('Telebirr');

    if (rescheduleTarget) {
      setStep(2);
      const s = state.services.find((srv) => srv.id === rescheduleTarget.serviceId);
      setSelectedCategoryId(s?.categoryId || activeCategories[0]?.id || '');
      setSelectedServiceId(rescheduleTarget.serviceId);
      setSelectedStylistId(rescheduleTarget.stylistId);
      setSelectedCustomerId(rescheduleTarget.customerId);
      setSelectedDate(rescheduleTarget.date);
      setSelectedTime('');
      setResolvedStylistId(rescheduleTarget.stylistId);
      setCustName(rescheduleTarget.customerName || '');
      setCustPhone(rescheduleTarget.customerPhone || '');
      setCustEmail(rescheduleTarget.customerEmail || '');
      setNotes(rescheduleTarget.customerNotes || '');
    } else {
      const initSrv = initialServiceId ? state.services.find((s) => s.id === initialServiceId) : undefined;
      setSelectedCategoryId(initSrv?.categoryId || activeCategories[0]?.id || '');
      setSelectedServiceId(initialServiceId || '');
      setSelectedStylistId(initialStylistId || ANY_STYLIST);
      setSelectedCustomerId(activeRole === 'admin' ? activeCustomers[0]?.id || '' : currentUser?.id || '');
      setSelectedDate(getTodayISO());
      setSelectedTime('');
      setResolvedStylistId(initialStylistId || '');
      const defaultCust = activeRole === 'admin' ? activeCustomers[0] : currentUser;
      setCustName(defaultCust?.name || '');
      setCustPhone(defaultCust?.phone || '');
      setCustEmail(defaultCust?.email || '');
      setNotes('');
      if (initialServiceId && initialStylistId) setStep(3);
      else if (initialServiceId) setStep(2);
      else setStep(1);
    }
  }, [open, initialServiceId, initialStylistId, rescheduleTarget, activeRole, currentUser]);

  const service = state.services.find((s) => s.id === selectedServiceId);
  const categoryServices = useMemo(
    () => activeServices.filter((s) => s.categoryId === selectedCategoryId),
    [activeServices, selectedCategoryId]
  );

  const effectiveStylistId = selectedStylistId === ANY_STYLIST ? resolvedStylistId : selectedStylistId;
  const effectiveStylist = state.users.find((u) => u.id === effectiveStylistId);
  const targetCustomerId = activeRole === 'admin' ? selectedCustomerId : currentUser?.id || '';

  const shift = useMemo(() => {
    if (!selectedStylistId || selectedStylistId === ANY_STYLIST || !selectedDate) return null;
    return getStylistShiftForDate(state.schedules, selectedStylistId, selectedDate);
  }, [state.schedules, selectedStylistId, selectedDate]);

  const slots = useMemo(() => {
    if (!service || !selectedDate) return [];
    if (selectedStylistId === ANY_STYLIST) {
      return generateSlotsForAnyStylist(
        activeStylists,
        state.schedules,
        state.appointments,
        targetCustomerId,
        selectedDate,
        service.durationMinutes,
        state.salonSettings.slotIntervalMinutes || 30,
        rescheduleTarget?.id
      );
    }
    return generateSlotsForStylistDate(
      state.schedules,
      state.appointments,
      selectedStylistId,
      targetCustomerId,
      selectedDate,
      service.durationMinutes,
      state.salonSettings.slotIntervalMinutes || 30,
      rescheduleTarget?.id
    );
  }, [
    state.schedules,
    state.appointments,
    state.salonSettings.slotIntervalMinutes,
    activeStylists,
    service,
    selectedStylistId,
    targetCustomerId,
    selectedDate,
    rescheduleTarget,
  ]);

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    notifyToast('info', `${val} copied`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Payment screenshot must be under 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setScreenshotDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    setError(null);
    if (!currentUser) {
      openAuthModal('login');
      return;
    }
    if (isReschedule && rescheduleTarget) {
      const res = rescheduleAppointment(rescheduleTarget.id, {
        date: selectedDate,
        startTime: selectedTime,
        stylistId: effectiveStylistId || rescheduleTarget.stylistId,
        notes,
      });
      if (!res.ok) {
        setError(res.error || 'Could not reschedule.');
        return;
      }
      onClose();
      return;
    }

    if (!txRef.trim() && !screenshotDataUrl) {
      setError('Please enter a Transaction Reference Number or upload a payment screenshot.');
      return;
    }

    const res = createAppointment({
      customerId: targetCustomerId,
      customerName: custName,
      customerPhone: custPhone,
      customerEmail: custEmail.trim() || undefined,
      stylistId: effectiveStylistId,
      serviceId: selectedServiceId,
      date: selectedDate,
      startTime: selectedTime,
      customerNotes: notes,
      deposit: {
        amount: depositRequired,
        method: depositMethod,
        referenceNumber: txRef.trim() || 'SCREENSHOT-ATTACHED',
        screenshotUrl: screenshotDataUrl || undefined,
        status: 'Submitted',
        submittedAt: new Date().toISOString(),
      },
    });
    if (!res.ok || !res.data) {
      setError(res.error || 'Booking failed.');
      return;
    }
    setConfirmedAppt(res.data);
    setStep(6);
  };

  const stepsMeta = isReschedule
    ? [
        { num: 2, label: t.stepStylist },
        { num: 3, label: t.stepDateTime },
        { num: 4, label: t.stepDetails },
      ]
    : [
        { num: 1, label: t.stepService },
        { num: 2, label: t.stepStylist },
        { num: 3, label: t.stepDateTime },
        { num: 4, label: t.stepDetails },
        { num: 5, label: t.stepDeposit },
        { num: 6, label: t.stepConfirm },
      ];

  const canProceed =
    (step === 1 && Boolean(selectedServiceId)) ||
    (step === 2 && Boolean(selectedStylistId)) ||
    (step === 3 && Boolean(selectedDate && selectedTime && effectiveStylistId)) ||
    (step === 4 && Boolean(custName.trim() && custPhone.replace(/\D/g, '').length >= 9)) ||
    (step === 5 && Boolean(txRef.trim() || screenshotDataUrl));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isReschedule ? t.rescheduleTitle : t.bookingTitle}
      subtitle={isReschedule ? 'Move to a conflict-free time slot (Status updates to Rescheduled).' : t.bookingSubtitle}
      maxWidth="max-w-3xl"
    >
      {/* Stepper */}
      <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto">
        {stepsMeta.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={s.num > step || step === 6}
              onClick={() => s.num < step && setStep(s.num)}
              className={`flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                active ? 'text-[#800020] dark:text-[#f8b4c4]' : done ? 'text-neutral-800 dark:text-neutral-200' : 'text-neutral-400'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border ${
                  active
                    ? 'bg-[#800020] text-white border-[#800020]'
                    : done
                      ? 'bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4] border-[#F2D0D7] dark:border-[#800020]/50'
                      : 'bg-white dark:bg-neutral-900 text-neutral-400 border-neutral-200 dark:border-neutral-700'
                }`}
              >
                {done ? <Check size={12} /> : isReschedule ? s.num - 1 : s.num}
              </span>
              <span className="hidden md:inline">{s.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/30 border border-[#F2D0D7] dark:border-[#800020]/60 text-xs text-[#800020] dark:text-[#f8b4c4]">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Category Card -> Sub-Service Card */}
      {step === 1 && (
        <div className="space-y-5">
          {activeRole === 'admin' && (
            <div className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Booking For Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  const u = activeCustomers.find((c) => c.id === e.target.value);
                  setSelectedCustomerId(e.target.value);
                  if (u) {
                    setCustName(u.name);
                    setCustPhone(u.phone);
                    setCustEmail(u.email || '');
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
              >
                {activeCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 mb-2">{t.selectCatFirst}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {activeCategories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                const media = CATEGORY_MEDIA_MAP[cat.id];
                const imgSrc = cat.imageUrl || media?.imageUrl;
                const imgPos = cat.imagePosition || media?.imagePosition || 'object-center';
                const emoji = cat.emoji || media?.emoji || '✨';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setSelectedServiceId('');
                    }}
                    className={`relative h-20 rounded-xl overflow-hidden border text-left transition-all ${
                      active
                        ? 'border-[#800020] ring-2 ring-[#800020] ring-offset-1 dark:ring-offset-neutral-900'
                        : 'border-neutral-200 dark:border-neutral-700 hover:border-[#800020]'
                    }`}
                  >
                    <SafeImage
                      src={imgSrc}
                      alt={getCategoryName(cat, language)}
                      className={`w-full h-full object-cover ${imgPos}`}
                      fallbackEmoji={emoji}
                      fallbackVariant="burgundy"
                    />
                    <div
                      className={`absolute inset-0 ${
                        active
                          ? 'bg-gradient-to-t from-[#3b000f]/95 via-[#5a0016]/60 to-black/15'
                          : 'bg-gradient-to-t from-black/85 via-[#2a000b]/45 to-black/10'
                      }`}
                    />
                    <span className="absolute top-1.5 right-2 text-xs leading-none" aria-hidden="true">
                      {emoji}
                    </span>
                    <span className="absolute inset-x-2.5 bottom-2 text-[11px] font-semibold text-white leading-tight line-clamp-2 drop-shadow-sm">
                      {getCategoryName(cat, language)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 mb-2">{t.selectSubNext}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {categoryServices.map((srv) => {
                const selected = selectedServiceId === srv.id;
                const cat = state.categories.find((c) => c.id === srv.categoryId);
                const catMedia = cat ? CATEGORY_MEDIA_MAP[cat.id] : undefined;
                const srvMedia = SERVICE_MEDIA_MAP[srv.id];
                const imgSrc = srv.imageUrl;
                const imgPos = srv.imagePosition || srvMedia?.imagePosition || 'object-center';
                const emoji = cat?.emoji || catMedia?.emoji || '✨';
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setSelectedServiceId(srv.id);
                      setSelectedTime('');
                    }}
                    className={`flex items-stretch gap-3 text-left p-2.5 rounded-xl border transition-colors ${
                      selected
                        ? 'border-[#800020] bg-[#FDF2F4] dark:bg-[#800020]/25'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 hover:border-[#800020]'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-[#800020]">
                      <SafeImage
                        src={imgSrc}
                        alt={getServiceName(srv, language)}
                        className={`w-full h-full object-cover ${imgPos}`}
                        fallbackEmoji={emoji}
                        fallbackVariant="burgundy"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-1">
                            {getServiceName(srv, language)}
                          </h4>
                          <span className="text-xs font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums shrink-0">
                            {formatCurrency(srv.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                          {getServiceDesc(srv, language)}
                        </p>
                      </div>
                      <p className="text-[10px] text-neutral-400 mt-1 tabular-nums">{formatDuration(srv.durationMinutes)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Preferred Stylist OR Any Available */}
      {step === 2 && (
        <div className="space-y-3">
          {service && (
            <div className="text-xs text-neutral-600 dark:text-neutral-400 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">{getServiceName(service, language)}</span>{' '}
              · {formatDuration(service.durationMinutes)} ·{' '}
              <span className="font-semibold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{formatCurrency(service.price)}</span>
            </div>
          )}

          {/* Any Available Stylist */}
          <button
            type="button"
            onClick={() => {
              setSelectedStylistId(ANY_STYLIST);
              setSelectedTime('');
            }}
            className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-4 ${
              selectedStylistId === ANY_STYLIST
                ? 'border-[#800020] bg-[#FDF2F4] dark:bg-[#800020]/25'
                : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 hover:border-[#800020]'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-[#FDF2F4] dark:bg-[#800020]/40 text-[#800020] dark:text-[#f8b4c4] flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{t.anyStylist}</h4>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">{t.anyStylistDesc}</p>
            </div>
          </button>

          {activeStylists.map((sty) => {
            const prof = state.stylistProfiles.find((p) => p.userId === sty.id);
            const selected = selectedStylistId === sty.id;
            return (
              <button
                key={sty.id}
                type="button"
                onClick={() => {
                  setSelectedStylistId(sty.id);
                  setResolvedStylistId(sty.id);
                  setSelectedTime('');
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-4 ${
                  selected
                    ? 'border-[#800020] bg-[#FDF2F4] dark:bg-[#800020]/25'
                    : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 hover:border-[#800020]'
                }`}
              >
                <SalonAvatar src={sty.avatarUrl} name={sty.name} size="lg" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{sty.name}</h4>
                      <p className="text-xs text-[#800020] dark:text-[#f8b4c4] font-medium">{prof?.specialty}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
                      <Star size={13} className="fill-[#800020] text-[#800020] dark:fill-[#f8b4c4] dark:text-[#f8b4c4]" />
                      {prof?.rating.toFixed(1) || '5.0'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">{prof?.bio}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5 tabular-nums">
                    {prof?.experienceYears || 0} yrs exp · {prof?.certifications[0]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* STEP 3: Date & Available Time Slots */}
      {step === 3 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.appointmentDate}</label>
              <div className="relative">
                <CalendarIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="date"
                  value={selectedDate}
                  min={getTodayISO()}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedTime('');
                  }}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                />
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50 text-xs">
              <p className="font-semibold text-[#800020] dark:text-[#f8b4c4]">
                {selectedStylistId === ANY_STYLIST ? t.anyStylist : `${effectiveStylist?.name}'s ${t.activeShift}`}
              </p>
              <p className="text-neutral-700 dark:text-neutral-300 mt-0.5 tabular-nums">
                {selectedStylistId === ANY_STYLIST
                  ? '24-Hour combined availability across active stylists'
                  : shift && shift.isWorking
                    ? `${shift.preset}: ${formatTime12h(shift.startTime)} – ${formatTime12h(shift.endTime)}`
                    : 'Day Off'}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{t.availableSlots}</label>
              <span className="text-[11px] text-neutral-500 tabular-nums">
                {slots.filter((s) => s.isAvailable).length} open / {slots.length} total
              </span>
            </div>
            {slots.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-xs text-neutral-500">
                No slots available on {formatDateLong(selectedDate)}. Try another date or choose "{t.anyStylist}".
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                {slots.map((slot) => {
                  const active = selectedTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      disabled={!slot.isAvailable}
                      onClick={() => {
                        setSelectedTime(slot.startTime);
                        if (slot.assignedStylistId) setResolvedStylistId(slot.assignedStylistId);
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-center transition-colors ${
                        !slot.isAvailable
                          ? 'bg-neutral-50 dark:bg-neutral-800/50 border-neutral-200 dark:border-neutral-800 text-neutral-400 line-through'
                          : active
                            ? 'bg-[#800020] border-[#800020] text-white font-semibold'
                            : 'bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:border-[#800020]'
                      }`}
                    >
                      <span className="block text-xs tabular-nums whitespace-nowrap">{slot.label}</span>
                      {!slot.isAvailable && slot.reason && (
                        <span className="block text-[10px] no-underline mt-0.5 text-neutral-400">{slot.reason}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 4: Customer Details & Notes (Phone Required, Email Optional) */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.fullName} *</label>
              <input
                type="text"
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="e.g., Tigist Alemu"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.phoneRequired}</label>
              <input
                type="tel"
                required
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="+251 912 345 678"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.emailOptional}</label>
            <input
              type="email"
              value={custEmail}
              onChange={(e) => setCustEmail(e.target.value)}
              placeholder="Optional — leave blank if you prefer SMS/phone"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.specialNotes}</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
            />
          </div>
        </div>
      )}

      {/* STEP 5: 200 ETB Spot-Saving Deposit Payment */}
      {step === 5 && !isReschedule && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#800020] dark:text-[#f8b4c4]">{t.depositHeading}</h3>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-1 leading-relaxed">{t.depositDesc}</p>
              </div>
              <span className="text-lg font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums shrink-0">
                {formatCurrency(depositRequired)}
              </span>
            </div>
          </div>

          {/* Telebirr & CBE Birr Accounts with Copy buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'Telebirr' as DepositMethod, label: 'Telebirr Account', value: state.salonSettings.telebirrNumber },
              { key: 'CBE Birr' as DepositMethod, label: 'CBE Birr Account', value: state.salonSettings.cbeBirrAccount },
            ].map((acc) => {
              const selected = depositMethod === acc.key;
              return (
                <div
                  key={acc.key}
                  onClick={() => setDepositMethod(acc.key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setDepositMethod(acc.key)}
                  className={`p-4 rounded-xl border transition-colors ${
                    selected
                      ? 'border-[#800020] bg-[#FDF2F4]/60 dark:bg-[#800020]/20'
                      : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">{acc.label}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(acc.value, acc.key);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#F2D0D7] dark:border-[#800020]/50 text-[#800020] dark:text-[#f8b4c4] hover:bg-[#800020] hover:text-white transition-colors"
                    >
                      <Copy size={11} />
                      {copiedKey === acc.key ? t.copiedBtn : t.copyBtn}
                    </button>
                  </div>
                  <p className="mt-2 text-base font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums tracking-wide">
                    {acc.value}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">{state.salonSettings.salonName}</p>
                </div>
              );
            })}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                {t.txRefLabel}
              </label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder={t.txRefPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                {t.uploadScreenshot}
              </label>
              <input
                ref={screenshotInputRef}
                type="file"
                accept="image/*"
                onChange={handleScreenshotUpload}
                className="hidden"
              />
              {!screenshotDataUrl ? (
                <button
                  type="button"
                  onClick={() => screenshotInputRef.current?.click()}
                  className="w-full py-4 px-4 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-[#800020] hover:text-[#800020] transition-colors"
                >
                  <Upload size={15} />
                  {t.uploadScreenshot}
                </button>
              ) : (
                <div className="relative inline-block border border-neutral-200 dark:border-neutral-700 rounded-xl overflow-hidden">
                  <img src={screenshotDataUrl} alt="Payment receipt preview" className="h-36 object-contain bg-neutral-50 dark:bg-neutral-950" />
                  <button
                    type="button"
                    onClick={() => setScreenshotDataUrl('')}
                    className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white hover:bg-[#800020]"
                    aria-label={t.removeScreenshot}
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 6: Confirmation Summary with Booking ID */}
      {step === 6 && confirmedAppt && (
        <div className="space-y-5">
          <div className="text-center py-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{t.bookingConfirmedHeading}</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{t.bookingConfirmedDesc}</p>
          </div>

          <div className="rounded-xl border border-[#F2D0D7] dark:border-[#800020]/50 bg-[#FDF2F4] dark:bg-[#800020]/20 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#F2D0D7] dark:border-[#800020]/40">
              <div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{t.bookingIdLabel}</p>
                <p className="text-base font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{confirmedAppt.bookingCode}</p>
              </div>
              <StatusBadge status={confirmedAppt.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.stepService}</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">
                  {service ? getServiceName(service, language) : 'Service'}
                </p>
              </div>
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.stepStylist}</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">{effectiveStylist?.name}</p>
              </div>
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.stepDateTime}</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5 tabular-nums">
                  {formatDateLong(confirmedAppt.date)} · {formatTime12h(confirmedAppt.startTime)}
                </p>
              </div>
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.depositLabel}</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5 tabular-nums">
                  {formatCurrency(depositRequired)} · {confirmedAppt.deposit?.method} ({confirmedAppt.deposit?.referenceNumber})
                </p>
              </div>
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.totalPriceLabel}</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5 tabular-nums">
                  {formatCurrency(confirmedAppt.price)}
                </p>
              </div>
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">{t.balanceAtSalon}</p>
                <p className="font-semibold text-[#800020] dark:text-[#f8b4c4] mt-0.5 tabular-nums">
                  {formatCurrency(Math.max(0, confirmedAppt.price - depositRequired))}
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-2.5 bg-[#800020] hover:bg-[#5A0016] text-white text-xs font-semibold rounded-lg"
            >
              {t.doneBtn}
            </button>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      {step < 6 && (
        <div className="flex items-center justify-between gap-3 pt-5 mt-6 border-t border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => {
              if (step === 1 || (isReschedule && step === 2)) onClose();
              else setStep((s) => s - 1);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg"
          >
            <ChevronLeft size={15} />
            {step === 1 || (isReschedule && step === 2) ? t.cancelBtn : t.backBtn}
          </button>

          {isReschedule && step === 4 ? (
            <button
              type="button"
              disabled={!selectedTime || !custPhone}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#800020] hover:bg-[#5A0016] disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white text-xs font-semibold rounded-lg"
            >
              <Check size={15} /> {t.confirmRescheduleBtn}
            </button>
          ) : step < 5 ? (
            <button
              type="button"
              disabled={!canProceed}
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#800020] hover:bg-[#5A0016] disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white text-xs font-semibold rounded-lg"
            >
              {t.continueBtn} <ChevronRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canProceed}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#800020] hover:bg-[#5A0016] disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-white text-xs font-semibold rounded-lg"
            >
              <Check size={15} /> {t.confirmBookingBtn}
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
