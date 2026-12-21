import React, { useMemo, useState } from 'react';
import {
  Search,
  Clock,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Star,
  Award,
  ArrowRight,
  MessageSquare,
  Check,
  Lock,
} from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { ASSETS, CATEGORY_MEDIA_MAP, SERVICE_MEDIA_MAP } from '../../lib/constants';
import { Appointment } from '../../types';
import { getCategoryDesc, getCategoryName, getServiceDesc, getServiceName } from '../../lib/i18n';
import {
  canSubmitReview,
  formatCurrency,
  formatDateShort,
  formatDuration,
  formatTime12h,
  formatTimestamp,
} from '../../lib/businessRules';
import { EmptyState, Modal, SafeImage, SalonAvatar, StarRating, StatusBadge } from '../ui/Primitives';
import { BookingModal } from '../shared/BookingModal';
import { ProfileView } from '../shared/ProfileView';



export function CustomerPortal({
  activeSection,
  onChangeSection,
  bookingOpen,
  initialServiceId,
  initialStylistId,
  onOpenBooking,
  onCloseBooking,
}: {
  activeSection: string;
  onChangeSection: (s: string) => void;
  bookingOpen: boolean;
  initialServiceId?: string;
  initialStylistId?: string;
  onOpenBooking: (serviceId?: string, stylistId?: string) => void;
  onCloseBooking: () => void;
}) {
  const {
    state,
    currentUser,
    transitionAppointmentStatus,
    submitReview,
    openAuthModal,
    language,
    t,
  } = useBsams();

  const activeCategories = useMemo(() => state.categories.filter((c) => c.isActive), [state.categories]);
  const [selectedCategory, setSelectedCategory] = useState<string>(activeCategories[0]?.id || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rescheduleAppt, setRescheduleAppt] = useState<Appointment | null>(null);
  const [reviewAppt, setReviewAppt] = useState<Appointment | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const currentCatObj = activeCategories.find((c) => c.id === selectedCategory);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.services.filter((s) => {
      if (!s.isActive) return false;
      if (!q && selectedCategory !== 'all' && s.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        getServiceName(s, language).toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        getServiceDesc(s, language).toLowerCase().includes(q)
      );
    });
  }, [state.services, selectedCategory, searchQuery, language]);

  const activeStylists = useMemo(
    () => state.users.filter((u) => u.role === 'stylist' && u.isActive),
    [state.users]
  );

  const myAppointments = useMemo(() => {
    if (!currentUser) return [];
    return state.appointments
      .filter((a) => a.customerId === currentUser.id)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  }, [state.appointments, currentUser]);

  const startBooking = (serviceId?: string, stylistId?: string) => {
    setRescheduleAppt(null);
    onOpenBooking(serviceId, stylistId);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAppt) return;
    setReviewError(null);
    const res = submitReview({
      appointmentId: reviewAppt.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!res.ok) {
      setReviewError(res.error || 'Could not submit review.');
      return;
    }
    setReviewAppt(null);
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <div className="bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 min-h-[calc(100vh-4rem)] flex flex-col transition-colors">
      <main className="flex-1">
        {activeSection === 'home' && (
          <>
            {/* Editorial Luxury Hero */}
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-8 pb-12 lg:pt-12 lg:pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <p className="text-xs font-semibold text-[#800020] dark:text-[#f8b4c4] tracking-wide mb-3">
                    {t.open24Hours}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-neutral-900 dark:text-white leading-[1.15] tracking-tight">
                    {t.heroMotto}
                  </h1>
                  <p className="mt-4 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl">
                    {t.heroDesc}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => startBooking()}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#800020] hover:bg-[#5A0016] text-white text-sm font-semibold rounded-lg transition-colors"
                    >
                      {t.bookAppointment}
                      <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeSection('stylists')}
                      className="px-5 py-3 text-sm font-medium text-[#800020] dark:text-[#f8b4c4] border border-[#F2D0D7] dark:border-[#800020]/50 hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 rounded-lg transition-colors"
                    >
                      {t.meetStylists}
                    </button>
                  </div>

                  <div className="mt-9 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-3 gap-4 max-w-md">
                    <div>
                      <p className="text-xl font-semibold tabular-nums">24/7</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">{t.shiftCoverage}</p>
                    </div>
                    <div>
                      <p className="text-xl font-semibold tabular-nums">{activeCategories.length}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">{t.categoriesCount}</p>
                    </div>
                    <div>
                      <p className="text-xl font-semibold tabular-nums">{state.services.filter((s) => s.isActive).length}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">{t.servicesCount}</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
                    <SafeImage
                      src={ASSETS.heroSalon}
                      alt={`${state.salonSettings.salonName} interior`}
                      className="w-full h-full object-cover"
                      fallbackTitle={state.salonSettings.salonName}
                      fallbackSubtitle="24-Hour Luxury Salon · Addis Ababa"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 7 SELECTABLE CATEGORY CARDS + SUB-SERVICES */}
            <section id="catalog" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">{t.selectCategoryHeading}</h2>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{t.selectCategorySub}</p>
                </div>
                <div className="relative w-full md:w-80">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                  />
                </div>
              </div>

              {/* 7 Individual Visual Category Cards + All Categories Showcase */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                {activeCategories.map((cat) => {
                  const isSelected = !searchQuery && selectedCategory === cat.id;
                  const subCount = state.services.filter((s) => s.categoryId === cat.id && s.isActive).length;
                  const media = CATEGORY_MEDIA_MAP[cat.id];
                  const catImage = cat.imageUrl || media?.imageUrl;
                  const catPos = cat.imagePosition || media?.imagePosition || 'object-center';
                  const catEmoji = cat.emoji || media?.emoji || '✨';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory(cat.id);
                      }}
                      className={`group relative aspect-[4/3] w-full text-left rounded-xl overflow-hidden border transition-all focus-visible:outline-2 focus-visible:outline-[#800020] ${
                        isSelected
                          ? 'border-[#800020] ring-2 ring-[#800020] ring-offset-2 dark:ring-offset-neutral-950 shadow-lg'
                          : 'border-neutral-200 dark:border-neutral-800 hover:border-[#800020]/70 hover:shadow-md'
                      }`}
                    >
                      <SafeImage
                        src={catImage}
                        alt={getCategoryName(cat, language)}
                        className={`w-full h-full object-cover ${catPos} group-hover:scale-105 transition-transform duration-500`}
                        fallbackEmoji={catEmoji}
                        fallbackTitle={getCategoryName(cat, language)}
                        fallbackVariant="burgundy"
                      />
                      {/* Dark/burgundy gradient overlay for crisp Light & Dark readability */}
                      <div
                        className={`absolute inset-0 transition-opacity ${
                          isSelected
                            ? 'bg-gradient-to-t from-[#3b000f]/95 via-[#5a0016]/55 to-black/10'
                            : 'bg-gradient-to-t from-black/85 via-[#2a000b]/45 to-black/5 group-hover:from-[#3b000f]/90'
                        }`}
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-black/35 backdrop-blur-sm border border-white/20 text-base leading-none">
                          {catEmoji}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-black/45 backdrop-blur-sm text-[10px] font-semibold text-white/95 tabular-nums">
                            {subCount} {t.servicesCount}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#800020] text-white border border-white/40">
                              <Check size={12} />
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <h3 className="text-sm sm:text-[15px] font-semibold text-white leading-snug drop-shadow-sm">
                          {getCategoryName(cat, language)}
                        </h3>
                        <p className="mt-1 text-[11px] text-white/85 leading-relaxed line-clamp-2 drop-shadow-sm">
                          {getCategoryDesc(cat, language)}
                        </p>
                      </div>
                    </button>
                  );
                })}
                {/* Show All tile */}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className={`group relative aspect-[4/3] w-full text-left rounded-xl overflow-hidden border transition-all focus-visible:outline-2 focus-visible:outline-[#800020] ${
                    !searchQuery && selectedCategory === 'all'
                      ? 'border-[#800020] ring-2 ring-[#800020] ring-offset-2 dark:ring-offset-neutral-950 shadow-lg'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-[#800020]/70 hover:shadow-md'
                  }`}
                >
                  <SafeImage
                    src={ASSETS.heroSalon}
                    alt={t.allCategories}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    fallbackEmoji="✨"
                    fallbackTitle={t.allCategories}
                    fallbackVariant="burgundy"
                  />
                  <div
                    className={`absolute inset-0 ${
                      !searchQuery && selectedCategory === 'all'
                        ? 'bg-gradient-to-t from-[#420010]/95 via-[#800020]/70 to-[#5a0016]/45'
                        : 'bg-gradient-to-t from-black/85 via-[#4a0012]/60 to-black/25'
                    }`}
                  />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 backdrop-blur-sm border border-white/25 text-base leading-none">
                      ✨
                    </span>
                    <span className="px-2 py-0.5 rounded bg-black/40 backdrop-blur-sm text-[10px] font-semibold text-white/95 tabular-nums">
                      {state.services.filter((s) => s.isActive).length} {t.servicesCount}
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-white leading-snug">
                      {t.allCategories}
                    </h3>
                    <p className="mt-1 text-[11px] text-white/85 leading-relaxed line-clamp-2">
                      {t.depositNote}
                    </p>
                  </div>
                </button>
              </div>

              {/* Sub-Service Header */}
              <div className="flex items-baseline justify-between gap-4 mb-5 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-lg font-semibold">
                  {searchQuery
                    ? `Search results (${filteredServices.length})`
                    : selectedCategory === 'all'
                      ? `${t.allCategories} (${filteredServices.length})`
                      : `${t.subServicesFor} ${currentCatObj ? getCategoryName(currentCatObj, language) : ''}`}
                </h3>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:inline">
                  {t.depositNote}
                </span>
              </div>

              {/* Individual Sub-Service Cards */}
              {filteredServices.length === 0 ? (
                <EmptyState
                  title={t.noMatchingServices}
                  description="Try clearing your search or selecting a different category."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#800020] bg-[#FDF2F4] rounded-lg"
                    >
                      {t.resetFilters}
                    </button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredServices.map((srv) => {
                    const cat = state.categories.find((c) => c.id === srv.categoryId);
                    const catMedia = cat ? CATEGORY_MEDIA_MAP[cat.id] : undefined;
                    const srvMedia = SERVICE_MEDIA_MAP[srv.id];
                    const imgSrc = srv.imageUrl;
                    const imgPos = srv.imagePosition || srvMedia?.imagePosition || 'object-center';
                    const catEmoji = cat?.emoji || catMedia?.emoji || '✨';
                    return (
                      <article
                        key={srv.id}
                        className="group flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden hover:border-[#800020]/60 hover:shadow-md transition-all"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#800020] border-b border-neutral-100 dark:border-neutral-800">
                          <SafeImage
                            src={imgSrc}
                            alt={getServiceName(srv, language)}
                            className={`w-full h-full object-cover ${imgPos} group-hover:scale-105 transition-transform duration-500`}
                            fallbackEmoji={catEmoji}
                            fallbackTitle={getServiceName(srv, language)}
                            fallbackSubtitle={cat ? getCategoryName(cat, language) : undefined}
                            fallbackVariant="burgundy"
                          />
                          {/* Subtle dark/burgundy bottom gradient overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-[#3b000f]/20 to-transparent pointer-events-none" />
                          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 pointer-events-none">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/45 backdrop-blur-sm text-[11px] font-medium text-white truncate max-w-[70%]">
                              <span aria-hidden="true">{catEmoji}</span>
                              <span className="truncate">{cat ? getCategoryName(cat, language) : ''}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#800020]/90 backdrop-blur-sm text-[11px] font-semibold text-white tabular-nums shrink-0">
                              <Clock size={11} />
                              {formatDuration(srv.durationMinutes)}
                            </span>
                          </div>
                        </div>
                        <div className="p-5 flex-1 flex flex-col">
                          <h4 className="text-base font-semibold leading-snug text-neutral-900 dark:text-neutral-100">
                            {getServiceName(srv, language)}
                          </h4>
                          <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed flex-1">
                            {getServiceDesc(srv, language)}
                          </p>
                          <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-base font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums">
                                {formatCurrency(srv.price)}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                                {formatDuration(srv.durationMinutes)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => startBooking(srv.id)}
                              className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg transition-colors whitespace-nowrap"
                            >
                              {t.bookNow}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* STYLISTS */}
        {activeSection === 'stylists' && (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">{t.meetStylists}</h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{t.open24Hours}</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {activeStylists.map((sty) => {
                const profile = state.stylistProfiles.find((p) => p.userId === sty.id);
                const primaryShift = state.schedules.find((sh) => sh.stylistId === sty.id && sh.isWorking);
                return (
                  <article
                    key={sty.id}
                    className="flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
                  >
                    <div className="aspect-square bg-[#FDF2F4] dark:bg-neutral-800 overflow-hidden border-b border-neutral-100 dark:border-neutral-800">
                      <SafeImage src={sty.avatarUrl} alt={sty.name} className="w-full h-full object-cover object-top" fallbackTitle={sty.name} />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-semibold">{sty.name}</h3>
                          <p className="text-xs font-medium text-[#800020] dark:text-[#f8b4c4]">{profile?.title}</p>
                        </div>
                        <span className="flex items-center gap-1 text-xs font-semibold tabular-nums">
                          <Star size={14} className="fill-[#800020] text-[#800020] dark:fill-[#f8b4c4] dark:text-[#f8b4c4]" />
                          {profile?.rating.toFixed(1) || '5.0'}
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">{profile?.bio}</p>
                      <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5 text-xs">
                        <p className="text-neutral-600 dark:text-neutral-400">
                          Experience: <strong className="text-neutral-900 dark:text-neutral-100 tabular-nums">{profile?.experienceYears} yrs</strong>
                        </p>
                        <p className="text-neutral-600 dark:text-neutral-400 tabular-nums">
                          Shift: <strong className="text-neutral-900 dark:text-neutral-100">
                            {primaryShift ? `${primaryShift.preset} (${formatTime12h(primaryShift.startTime)}–${formatTime12h(primaryShift.endTime)})` : 'Flexible'}
                          </strong>
                        </p>
                        <p className="text-[11px] text-neutral-500 flex items-center gap-1 pt-1">
                          <Award size={12} className="text-[#800020] dark:text-[#f8b4c4]" />
                          {profile?.certifications.join(' · ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startBooking(undefined, sty.id)}
                        className="mt-6 w-full py-2.5 bg-[#800020] hover:bg-[#5A0016] text-white text-xs font-semibold rounded-lg"
                      >
                        {t.bookNow} · {sty.name.split(' ')[0]}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* MY APPOINTMENTS */}
        {activeSection === 'appointments' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{t.myAppointmentsTitle}</h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">{t.myAppointmentsSub}</p>
              </div>
              <button
                type="button"
                onClick={() => startBooking()}
                className="px-4 py-2.5 bg-[#800020] hover:bg-[#5A0016] text-white text-xs font-semibold rounded-lg"
              >
                {t.newBookingBtn}
              </button>
            </div>

            {!currentUser ? (
              <EmptyState
                title="Sign in to view your appointments"
                description="Sign in with your phone number or switch demo roles."
                action={
                  <button type="button" onClick={() => openAuthModal('login')} className="px-4 py-2 bg-[#800020] text-white text-xs font-semibold rounded-lg">
                    {t.signIn}
                  </button>
                }
              />
            ) : myAppointments.length === 0 ? (
              <EmptyState
                icon={<Calendar size={20} />}
                title="No appointments yet"
                description="Select a category and reserve any 24-hour slot."
                action={
                  <button type="button" onClick={() => startBooking()} className="px-4 py-2 bg-[#800020] text-white text-xs font-semibold rounded-lg">
                    {t.bookAppointment}
                  </button>
                }
              />
            ) : (
              <div className="space-y-3">
                {myAppointments.map((appt) => {
                  const srv = state.services.find((s) => s.id === appt.serviceId);
                  const sty = state.users.find((u) => u.id === appt.stylistId);
                  const hasReview = state.reviews.some((r) => r.appointmentId === appt.id);
                  const eligibleForReview = canSubmitReview(appt, hasReview);
                  const canCancel = ['Pending', 'Confirmed', 'Rescheduled'].includes(appt.status) && state.salonSettings.allowSelfCancellation;
                  const canResched = ['Pending', 'Confirmed', 'Rescheduled'].includes(appt.status);

                  return (
                    <div
                      key={appt.id}
                      className="p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <SalonAvatar src={sty?.avatarUrl} name={sty?.name || 'Stylist'} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-[#800020] dark:text-[#f8b4c4] tabular-nums">{appt.bookingCode}</span>
                            <h3 className="text-sm font-semibold">{srv ? getServiceName(srv, language) : 'Service'}</h3>
                            <StatusBadge status={appt.status} />
                          </div>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 tabular-nums">
                            {formatDateShort(appt.date)} · {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)} · {sty?.name}
                          </p>
                          <p className="text-xs font-semibold text-[#800020] dark:text-[#f8b4c4] mt-1 tabular-nums">
                            {formatCurrency(appt.price)} · {formatDuration(appt.durationMinutes)}
                            {appt.deposit && (
                              <span className="text-neutral-500 dark:text-neutral-400 font-normal">
                                {' '}· Deposit: {formatCurrency(appt.deposit.amount)} ({appt.deposit.method} · {appt.deposit.status})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {eligibleForReview && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewAppt(appt);
                              setReviewRating(5);
                              setReviewComment('');
                              setReviewError(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg"
                          >
                            <Star size={13} /> {t.leaveReviewBtn}
                          </button>
                        )}
                        {hasReview && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 px-2">{t.reviewedLabel}</span>}
                        {canResched && (
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleAppt(appt);
                              onOpenBooking();
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-[#800020] dark:text-[#f8b4c4] border border-[#F2D0D7] dark:border-[#800020]/50 bg-[#FDF2F4] dark:bg-[#800020]/20 hover:bg-[#800020] hover:text-white rounded-lg transition-colors"
                          >
                            {t.rescheduleBtn}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => transitionAppointmentStatus(appt.id, 'Cancelled')}
                            className="px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:border-rose-400 hover:text-rose-600 rounded-lg"
                          >
                            {t.cancelBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* REVIEWS */}
        {activeSection === 'reviews' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold tracking-tight">{t.reviewsHeading}</h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{t.reviewsSub}</p>
            </div>
            <div className="space-y-4">
              {state.reviews.length === 0 ? (
                <EmptyState icon={<MessageSquare size={20} />} title="No reviews yet" description="Reviews appear after appointments are completed." />
              ) : (
                state.reviews.map((rev) => {
                  const cust = state.users.find((u) => u.id === rev.customerId);
                  const sty = state.users.find((u) => u.id === rev.stylistId);
                  const srv = state.services.find((s) => s.id === rev.serviceId);
                  return (
                    <article key={rev.id} className="p-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="text-sm font-semibold">{cust?.name || 'Client'}</p>
                        <StarRating rating={rev.rating} size={14} />
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                        {srv ? getServiceName(srv, language) : ''} · {sty?.name} · {formatTimestamp(rev.createdAt)}
                      </p>
                      <p className="mt-3 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{rev.comment}</p>
                      {rev.adminReply && (
                        <div className="mt-4 p-4 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/20 border border-[#F2D0D7] dark:border-[#800020]/50">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold text-[#800020] dark:text-[#f8b4c4]">
                              {t.officialReply} {state.salonSettings.salonName}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                              <Lock size={10} /> {t.lockedBadge}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-1 leading-relaxed">{rev.adminReply}</p>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* PROFILE */}
        {activeSection === 'profile' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <h2 className="text-2xl font-semibold tracking-tight mb-6">{t.myProfile}</h2>
            <ProfileView />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 py-10 mt-12 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs text-neutral-600 dark:text-neutral-400">
          <div>
            <p className="text-base font-bold text-[#800020] dark:text-[#f8b4c4]">{state.salonSettings.salonName}</p>
            <p className="mt-2 leading-relaxed">{t.heroMotto}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-neutral-900 dark:text-neutral-100 mb-2">{t.visitContact}</p>
            <p className="flex items-center gap-2"><MapPin size={13} className="text-[#800020] dark:text-[#f8b4c4]" /> {state.salonSettings.address}</p>
            <p className="flex items-center gap-2 tabular-nums"><Phone size={13} className="text-[#800020] dark:text-[#f8b4c4]" /> {state.salonSettings.phone}</p>
            <p className="flex items-center gap-2"><Mail size={13} className="text-[#800020] dark:text-[#f8b4c4]" /> {state.salonSettings.email}</p>
          </div>
          <div>
            <p className="font-semibold text-neutral-900 dark:text-neutral-100 mb-2">{t.operatingHours}</p>
            <p>{t.open24Text}</p>
            <p className="mt-1 opacity-80">Telebirr: {state.salonSettings.telebirrNumber} · CBE Birr: {state.salonSettings.cbeBirrAccount}</p>
          </div>
        </div>
      </footer>

      <BookingModal
        open={bookingOpen}
        onClose={() => {
          setRescheduleAppt(null);
          onCloseBooking();
        }}
        initialServiceId={initialServiceId}
        initialStylistId={initialStylistId}
        rescheduleTarget={rescheduleAppt}
      />

      <Modal open={Boolean(reviewAppt)} onClose={() => setReviewAppt(null)} title={t.leaveReviewBtn} subtitle="Only Completed appointments can be reviewed." maxWidth="max-w-md">
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          {reviewError && <p className="text-xs text-[#800020] bg-[#FDF2F4] p-3 rounded-lg">{reviewError}</p>}
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">Rating</label>
            <StarRating rating={reviewRating} size={26} interactive onChange={setReviewRating} />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Comment</label>
            <textarea
              rows={4}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewAppt(null)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg">
              {t.cancelBtn}
            </button>
            <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
              Submit Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
