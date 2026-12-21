import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Appointment,
  AppointmentDeposit,
  AppointmentStatus,
  AuditLogEntry,
  DayOfWeek,
  Language,
  NotificationItem,
  NotificationType,
  Review,
  SalonService,
  SalonSettings,
  ServiceCategory,
  SessionData,
  ShiftPreset,
  StylistProfile,
  ThemeMode,
  User,
  UserRole,
} from '../types';
import { CATEGORY_MEDIA_MAP, SERVICE_MEDIA_MAP, STORAGE_KEYS } from '../lib/constants';
import {
  checkCustomerOverlap,
  checkStylistOverlap,
  createMockSession,
  generateBookingCode,
  generateId,
  isValidStatusTransition,
  isWithinStylistShift,
  minutesToTime,
  normalizePhone,
  parseMockSession,
  timeToMinutes,
  validateServicePrice,
} from '../lib/businessRules';
import { createSeedData } from '../lib/seedData';
import { UI_TEXT } from '../lib/i18n';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface BsamsContextValue {
  state: AppState;
  session: SessionData | null;
  currentUser: User | null;
  activeRole: UserRole;
  theme: ThemeMode;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof UI_TEXT)['en'];
  isAuthModalOpen: boolean;
  authModalView: 'login' | 'register' | 'reset';
  openAuthModal: (view?: 'login' | 'register' | 'reset') => void;
  closeAuthModal: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notifyToast: (type: ToastMessage['type'], text: string) => void;

  // Auth (Phone required, email optional)
  login: (identifier: string, password: string) => ActionResult<User>;
  register: (payload: { name: string; phone: string; email?: string; password: string; phoneVerified?: boolean }) => ActionResult<User>;
  resetPassword: (phone: string, newPassword: string) => ActionResult;
  logout: () => void;
  switchDemoRole: (role: UserRole) => void;

  // Appointments
  createAppointment: (payload: {
    customerId: string;
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    stylistId: string;
    serviceId: string;
    date: string;
    startTime: string;
    customerNotes: string;
    deposit?: AppointmentDeposit;
  }) => ActionResult<Appointment>;
  rescheduleAppointment: (
    appointmentId: string,
    payload: { date: string; startTime: string; stylistId?: string; notes?: string }
  ) => ActionResult<Appointment>;
  transitionAppointmentStatus: (
    appointmentId: string,
    nextStatus: AppointmentStatus,
    stylistNotes?: string
  ) => ActionResult<Appointment>;
  verifyDeposit: (appointmentId: string, status: AppointmentDeposit['status']) => ActionResult;
  updateAppointmentNotes: (appointmentId: string, stylistNotes: string) => ActionResult;

  // Services & Categories
  createCategory: (payload: Omit<ServiceCategory, 'id'>) => ActionResult<ServiceCategory>;
  updateCategory: (id: string, payload: Partial<Omit<ServiceCategory, 'id'>>) => ActionResult;
  deleteCategory: (id: string) => ActionResult;
  createService: (payload: Omit<SalonService, 'id'>) => ActionResult<SalonService>;
  updateService: (id: string, payload: Partial<Omit<SalonService, 'id'>>) => ActionResult;
  toggleServiceActive: (id: string) => ActionResult;

  // Stylists & Shifts
  createStylist: (payload: {
    name: string;
    phone: string;
    email?: string;
    title: string;
    specialty: string;
    bio: string;
    experienceYears: number;
    certifications: string[];
  }) => ActionResult<User>;
  updateStylistProfile: (
    userId: string,
    userUpdates: Partial<Pick<User, 'name' | 'phone' | 'email'>>,
    profileUpdates: Partial<Omit<StylistProfile, 'userId'>>
  ) => ActionResult;
  toggleUserActive: (userId: string) => ActionResult;
  updateShiftSchedule: (
    stylistId: string,
    dayOfWeek: DayOfWeek,
    payload: { preset: ShiftPreset; startTime: string; endTime: string; isWorking: boolean }
  ) => ActionResult;

  // Customers & Profile
  updateCustomer: (userId: string, updates: Partial<Pick<User, 'name' | 'email' | 'phone' | 'notes'>>) => ActionResult;
  updateCurrentUserProfile: (
    updates: Partial<Pick<User, 'name' | 'phone' | 'email' | 'notes'>>,
    stylistUpdates?: Partial<Pick<StylistProfile, 'bio' | 'specialty' | 'certifications'>>
  ) => ActionResult;

  // Reviews (Admin replies are PERMANENT / NON-EDITABLE once submitted)
  submitReview: (payload: { appointmentId: string; rating: number; comment: string }) => ActionResult<Review>;
  replyToReview: (reviewId: string, replyText: string) => ActionResult;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings
  updateSalonSettings: (updates: Partial<SalonSettings>) => ActionResult;

  // Backup & Restore
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => ActionResult;
  resetDemoData: () => void;
}

const BsamsContext = createContext<BsamsContextValue | null>(null);

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APP_STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.categories) && parsed.salonSettings) {
        return {
          ...parsed,
          categories: parsed.categories.map((cat) => {
            const media = CATEGORY_MEDIA_MAP[cat.id];
            if (!media) return cat;
            return {
              ...cat,
              imageUrl: cat.imageUrl || media.imageUrl,
              emoji: cat.emoji || media.emoji,
              imagePosition: cat.imagePosition || media.imagePosition,
            };
          }),
          services: Array.isArray(parsed.services)
            ? parsed.services.map((srv) => {
                const media = SERVICE_MEDIA_MAP[srv.id];
                if (!media) return srv;
                const isOldLocalAsset = !srv.imageUrl || srv.imageUrl.startsWith('/src/assets/images/');
                if (isOldLocalAsset) {
                  return {
                    ...srv,
                    imageUrl: media.imageUrl,
                    imagePosition: media.imagePosition,
                  };
                }
                return srv;
              })
            : parsed.services,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  const seed = createSeedData();
  localStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(seed));
  return seed;
}

function loadInitialSession(state: AppState): SessionData {
  const existing = parseMockSession(localStorage.getItem(STORAGE_KEYS.SESSION));
  if (existing && state.users.some((u) => u.id === existing.userId && u.isActive)) {
    return existing;
  }
  const defaultCustomer = state.users.find((u) => u.role === 'customer' && u.isActive) || state.users[0];
  const session = createMockSession(defaultCustomer.id, defaultCustomer.role);
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  return session;
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function loadInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    if (saved === 'en' || saved === 'om' || saved === 'am') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

export function BsamsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [session, setSession] = useState<SessionData | null>(() => loadInitialSession(loadInitialState()));
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [language, setLanguageState] = useState<Language>(() => loadInitialLanguage());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<'login' | 'register' | 'reset'>('login');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Apply .dark class to <html> and persist theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE, language);
    } catch {
      // ignore
    }
    document.documentElement.lang = language === 'am' ? 'am' : language === 'om' ? 'om' : 'en';
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }, [session]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const currentUser = useMemo(() => {
    if (!session) return null;
    return state.users.find((u) => u.id === session.userId) || null;
  }, [session, state.users]);

  const activeRole: UserRole = currentUser?.role || 'customer';
  const t = UI_TEXT[language] as (typeof UI_TEXT)['en'];

  const notifyToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const appendAudit = (
    prev: AppState,
    action: string,
    targetEntity: string,
    details: string,
    actorOverride?: User
  ): AuditLogEntry[] => {
    const actor = actorOverride || currentUser || prev.users[0];
    const entry: AuditLogEntry = {
      id: generateId('log'),
      timestamp: new Date().toISOString(),
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action,
      targetEntity,
      details,
    };
    return [entry, ...prev.auditLogs].slice(0, 300);
  };

  const pushNotification = (
    prev: AppState,
    userId: string,
    title: string,
    message: string,
    type: NotificationType,
    relatedEntityId?: string
  ): NotificationItem[] => {
    const item: NotificationItem = {
      id: generateId('notif'),
      userId,
      title,
      message,
      type,
      relatedEntityId,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    return [item, ...prev.notifications].slice(0, 150);
  };

  const openAuthModal = useCallback((view: 'login' | 'register' | 'reset' = 'login') => {
    setAuthModalView(view);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  // Login accepts Phone Number (primary) OR optional Email
  const login = useCallback(
    (identifier: string, password: string): ActionResult<User> => {
      const cleanedPhone = normalizePhone(identifier);
      const lowered = identifier.trim().toLowerCase();
      const found = state.users.find(
        (u) => normalizePhone(u.phone) === cleanedPhone || (u.email && u.email.toLowerCase() === lowered)
      );
      if (!found) {
        return { ok: false, error: 'No account found with that phone number or email.' };
      }
      if (!found.isActive) {
        return { ok: false, error: 'This account has been deactivated. Contact the salon administrator.' };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. Demo accounts use "password123".' };
      }
      const nextSession = createMockSession(found.id, found.role);
      setSession(nextSession);
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, 'USER_LOGIN', found.name, `Signed in as ${found.role} (${found.phone}).`, found),
      }));
      setIsAuthModalOpen(false);
      notifyToast('success', `Welcome back, ${found.name}.`);
      return { ok: true, data: found };
    },
    [state.users, notifyToast]
  );

  // Registration: Phone REQUIRED, Email STRICTLY OPTIONAL
  const register = useCallback(
    (payload: { name: string; phone: string; email?: string; password: string; phoneVerified?: boolean }): ActionResult<User> => {
      const phoneNorm = normalizePhone(payload.phone);
      if (!payload.name.trim()) return { ok: false, error: 'Full name is required.' };
      if (!phoneNorm || phoneNorm.length < 9) return { ok: false, error: 'A valid phone number is required.' };
      if (!payload.password || payload.password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
      if (state.users.some((u) => normalizePhone(u.phone) === phoneNorm)) {
        return { ok: false, error: 'An account with this phone number already exists.' };
      }
      const cleanEmail = payload.email?.trim().toLowerCase() || undefined;
      if (cleanEmail && state.users.some((u) => u.email?.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'That email address is already registered.' };
      }
      const newUser: User = {
        id: generateId('user_customer'),
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        phoneVerified: payload.phoneVerified ?? true,
        email: cleanEmail,
        password: payload.password,
        role: 'customer',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const nextSession = createMockSession(newUser.id, newUser.role);
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        notifications: pushNotification(
          prev,
          newUser.id,
          'Welcome to ' + prev.salonSettings.salonName,
          'Phone verified! Browse 7 service categories and book anytime.',
          'system'
        ),
        auditLogs: appendAudit(
          prev,
          'USER_REGISTERED',
          newUser.name,
          `Registered via verified phone ${newUser.phone}${cleanEmail ? ` (${cleanEmail})` : ' (no email)'}.`,
          newUser
        ),
      }));
      setSession(nextSession);
      setIsAuthModalOpen(false);
      notifyToast('success', `Account created & verified! Welcome, ${newUser.name}.`);
      return { ok: true, data: newUser };
    },
    [state.users, notifyToast]
  );

  const resetPassword = useCallback(
    (phoneOrEmail: string, newPassword: string): ActionResult => {
      const cleaned = normalizePhone(phoneOrEmail);
      const lowered = phoneOrEmail.trim().toLowerCase();
      const target = state.users.find(
        (u) => normalizePhone(u.phone) === cleaned || (u.email && u.email.toLowerCase() === lowered)
      );
      if (!target) return { ok: false, error: 'No account found matching that phone number or email.' };
      if (newPassword.length < 6) return { ok: false, error: 'New password must be at least 6 characters.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === target.id ? { ...u, password: newPassword } : u)),
        auditLogs: appendAudit(prev, 'PASSWORD_RESET', target.name, 'Completed password reset via phone verification.', target),
      }));
      notifyToast('success', 'Password updated. You can now sign in.');
      return { ok: true };
    },
    [state.users, notifyToast]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, 'USER_LOGOUT', currentUser.name, `Signed out (${currentUser.role}).`, currentUser),
      }));
    }
    setSession(null);
    setIsAuthModalOpen(true);
    setAuthModalView('login');
  }, [currentUser]);

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      const target = state.users.find((u) => u.role === role && u.isActive);
      if (!target) {
        notifyToast('error', `No active ${role} account available.`);
        return;
      }
      setSession(createMockSession(target.id, target.role));
      setIsAuthModalOpen(false);
      notifyToast('info', `Switched view to ${target.name} (${role.toUpperCase()}).`);
    },
    [state.users, notifyToast]
  );

  const createAppointment = useCallback(
    (payload: {
      customerId: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      stylistId: string;
      serviceId: string;
      date: string;
      startTime: string;
      customerNotes: string;
      deposit?: AppointmentDeposit;
    }): ActionResult<Appointment> => {
      const service = state.services.find((s) => s.id === payload.serviceId && s.isActive);
      const stylist = state.users.find((u) => u.id === payload.stylistId && u.role === 'stylist' && u.isActive);
      const customer = state.users.find((u) => u.id === payload.customerId && u.isActive);

      if (!service) return { ok: false, error: 'Selected service is unavailable.' };
      if (!stylist) return { ok: false, error: 'Selected stylist is unavailable.' };
      if (!customer) return { ok: false, error: 'Customer account not found.' };

      const endTime = minutesToTime(timeToMinutes(payload.startTime) + service.durationMinutes);

      if (!isWithinStylistShift(state.schedules, stylist.id, payload.date, payload.startTime, service.durationMinutes)) {
        return {
          ok: false,
          error: `${stylist.name} is not scheduled to work during this time window.`,
        };
      }
      const stylistConflict = checkStylistOverlap(state.appointments, stylist.id, payload.date, payload.startTime, endTime);
      if (stylistConflict) {
        return {
          ok: false,
          error: `${stylist.name} already has an overlapping booking (${stylistConflict.startTime}–${stylistConflict.endTime}).`,
        };
      }
      const customerConflict = checkCustomerOverlap(state.appointments, customer.id, payload.date, payload.startTime, endTime);
      if (customerConflict) {
        return {
          ok: false,
          error: `You already have an active appointment overlapping ${customerConflict.startTime}–${customerConflict.endTime}.`,
        };
      }

      const nowIso = new Date().toISOString();
      const bookingCode = generateBookingCode();
      const newAppt: Appointment = {
        id: generateId('appt'),
        bookingCode,
        customerId: customer.id,
        customerName: payload.customerName?.trim() || customer.name,
        customerPhone: payload.customerPhone?.trim() || customer.phone,
        customerEmail: payload.customerEmail?.trim() || customer.email,
        stylistId: stylist.id,
        serviceId: service.id,
        date: payload.date,
        startTime: payload.startTime,
        endTime,
        status: 'Pending',
        price: service.price,
        durationMinutes: service.durationMinutes,
        customerNotes: payload.customerNotes.trim(),
        deposit: payload.deposit,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setState((prev) => {
        let notifs = prev.notifications;
        notifs = pushNotification(
          { ...prev, notifications: notifs },
          customer.id,
          `Booking ${bookingCode} Pending`,
          `${service.name} with ${stylist.name} on ${payload.date} at ${payload.startTime}. Deposit received.`,
          'booking_created',
          newAppt.id
        );
        notifs = pushNotification(
          { ...prev, notifications: notifs },
          stylist.id,
          'New Booking Assigned',
          `${newAppt.customerName} booked ${service.name} for ${payload.date} at ${payload.startTime}.`,
          'booking_created',
          newAppt.id
        );
        const admins = prev.users.filter((u) => u.role === 'admin' && u.isActive);
        for (const adm of admins) {
          notifs = pushNotification(
            { ...prev, notifications: notifs },
            adm.id,
            `New Booking (${bookingCode})`,
            `${newAppt.customerName} · ${service.name} (${service.price} ETB) · Deposit: ${payload.deposit?.method || 'None'} ${payload.deposit?.referenceNumber || ''}`,
            'booking_created',
            newAppt.id
          );
        }
        return {
          ...prev,
          appointments: [newAppt, ...prev.appointments],
          notifications: notifs,
          auditLogs: appendAudit(
            prev,
            'APPOINTMENT_CREATED',
            `Appointment ${bookingCode}`,
            `${newAppt.customerName} booked ${service.name} (${service.price} ETB) with ${stylist.name}. Deposit: ${payload.deposit?.amount || 0} ETB via ${payload.deposit?.method || 'N/A'}.`
          ),
        };
      });

      notifyToast('success', `Booking ${bookingCode} submitted (Status: Pending).`);
      return { ok: true, data: newAppt };
    },
    [state, notifyToast]
  );

  const rescheduleAppointment = useCallback(
    (
      appointmentId: string,
      payload: { date: string; startTime: string; stylistId?: string; notes?: string }
    ): ActionResult<Appointment> => {
      const appt = state.appointments.find((a) => a.id === appointmentId);
      if (!appt) return { ok: false, error: 'Appointment not found.' };
      if (!['Pending', 'Confirmed', 'Rescheduled'].includes(appt.status)) {
        return { ok: false, error: `Cannot reschedule an appointment with status "${appt.status}".` };
      }

      const targetStylistId = payload.stylistId || appt.stylistId;
      const stylist = state.users.find((u) => u.id === targetStylistId && u.role === 'stylist' && u.isActive);
      const service = state.services.find((s) => s.id === appt.serviceId);
      if (!stylist) return { ok: false, error: 'Stylist unavailable.' };

      const endTime = minutesToTime(timeToMinutes(payload.startTime) + appt.durationMinutes);
      if (!isWithinStylistShift(state.schedules, targetStylistId, payload.date, payload.startTime, appt.durationMinutes)) {
        return { ok: false, error: `${stylist.name} is not working during that time window.` };
      }
      const sConflict = checkStylistOverlap(state.appointments, targetStylistId, payload.date, payload.startTime, endTime, appt.id);
      if (sConflict) return { ok: false, error: `${stylist.name} has an overlapping booking (${sConflict.startTime}–${sConflict.endTime}).` };
      const cConflict = checkCustomerOverlap(state.appointments, appt.customerId, payload.date, payload.startTime, endTime, appt.id);
      if (cConflict) return { ok: false, error: `Customer already has a booking overlapping ${cConflict.startTime}–${cConflict.endTime}.` };

      const updated: Appointment = {
        ...appt,
        stylistId: targetStylistId,
        date: payload.date,
        startTime: payload.startTime,
        endTime,
        status: 'Rescheduled',
        customerNotes: payload.notes !== undefined ? payload.notes : appt.customerNotes,
        updatedAt: new Date().toISOString(),
      };

      setState((prev) => {
        let notifs = prev.notifications;
        notifs = pushNotification(
          { ...prev, notifications: notifs },
          appt.customerId,
          `Appointment Rescheduled (${appt.bookingCode})`,
          `${service?.name || 'Service'} moved to ${payload.date} at ${payload.startTime} with ${stylist.name}.`,
          'rescheduled',
          appt.id
        );
        notifs = pushNotification(
          { ...prev, notifications: notifs },
          targetStylistId,
          `Schedule Updated (${appt.bookingCode})`,
          `Moved to ${payload.date} at ${payload.startTime}.`,
          'rescheduled',
          appt.id
        );
        return {
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === appt.id ? updated : a)),
          notifications: notifs,
          auditLogs: appendAudit(
            prev,
            'APPOINTMENT_RESCHEDULED',
            `Appointment ${appt.bookingCode}`,
            `Moved from ${appt.date} ${appt.startTime} to ${payload.date} ${payload.startTime} (Status -> Rescheduled).`
          ),
        };
      });

      notifyToast('success', `${appt.bookingCode} rescheduled to ${payload.date} at ${payload.startTime}.`);
      return { ok: true, data: updated };
    },
    [state, notifyToast]
  );

  const transitionAppointmentStatus = useCallback(
    (appointmentId: string, nextStatus: AppointmentStatus, stylistNotes?: string): ActionResult<Appointment> => {
      const appt = state.appointments.find((a) => a.id === appointmentId);
      if (!appt) return { ok: false, error: 'Appointment not found.' };

      if (activeRole === 'customer' && nextStatus !== 'Cancelled') {
        return { ok: false, error: 'Customers may only cancel their own appointments.' };
      }
      if (activeRole === 'customer' && !state.salonSettings.allowSelfCancellation) {
        return { ok: false, error: 'Self-cancellation is currently disabled.' };
      }
      if (activeRole === 'stylist' && !['Confirmed', 'Rejected', 'In Progress', 'Completed', 'No Show'].includes(nextStatus)) {
        return { ok: false, error: 'Stylists are not authorized to set this status.' };
      }
      if (!isValidStatusTransition(appt.status, nextStatus, state.salonSettings.enabledStatuses)) {
        return { ok: false, error: `Transition from "${appt.status}" to "${nextStatus}" is not allowed.` };
      }

      const updated: Appointment = {
        ...appt,
        status: nextStatus,
        stylistNotes: stylistNotes !== undefined ? stylistNotes : appt.stylistNotes,
        deposit:
          appt.deposit && nextStatus === 'Confirmed'
            ? { ...appt.deposit, status: 'Verified' }
            : appt.deposit && (nextStatus === 'Rejected' || nextStatus === 'Cancelled')
              ? { ...appt.deposit, status: 'Refunded' }
              : appt.deposit,
        updatedAt: new Date().toISOString(),
      };

      const service = state.services.find((s) => s.id === appt.serviceId);
      const notifTypeMap: Record<AppointmentStatus, NotificationType> = {
        Pending: 'booking_created',
        Confirmed: 'confirmed',
        Rejected: 'rejected',
        Cancelled: 'cancelled',
        Rescheduled: 'rescheduled',
        'In Progress': 'in_progress',
        Completed: 'completed',
        'No Show': 'no_show',
      };

      setState((prev) => {
        let notifs = prev.notifications;
        notifs = pushNotification(
          { ...prev, notifications: notifs },
          appt.customerId,
          `${appt.bookingCode} · ${nextStatus}`,
          `${service?.name || 'Appointment'} on ${appt.date} at ${appt.startTime} is now ${nextStatus}.`,
          notifTypeMap[nextStatus],
          appt.id
        );
        return {
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === appt.id ? updated : a)),
          notifications: notifs,
          auditLogs: appendAudit(
            prev,
            'STATUS_UPDATED',
            `Appointment ${appt.bookingCode}`,
            `Changed status from ${appt.status} to ${nextStatus}.`
          ),
        };
      });

      notifyToast('success', `${appt.bookingCode} marked as ${nextStatus}.`);
      return { ok: true, data: updated };
    },
    [state, activeRole, notifyToast]
  );

  const verifyDeposit = useCallback(
    (appointmentId: string, status: AppointmentDeposit['status']): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      const appt = state.appointments.find((a) => a.id === appointmentId);
      if (!appt || !appt.deposit) return { ok: false, error: 'No deposit record found.' };
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId && a.deposit ? { ...a, deposit: { ...a.deposit, status } } : a
        ),
        auditLogs: appendAudit(prev, 'DEPOSIT_UPDATED', `Appointment ${appt.bookingCode}`, `Marked 200 ETB deposit as ${status}.`),
      }));
      notifyToast('success', `Deposit status updated to ${status}.`);
      return { ok: true };
    },
    [activeRole, state.appointments, notifyToast]
  );

  const updateAppointmentNotes = useCallback(
    (appointmentId: string, stylistNotes: string): ActionResult => {
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId ? { ...a, stylistNotes, updatedAt: new Date().toISOString() } : a
        ),
        auditLogs: appendAudit(prev, 'NOTES_UPDATED', `Appointment ${appointmentId}`, 'Updated session notes.'),
      }));
      notifyToast('success', 'Session notes saved.');
      return { ok: true };
    },
    [notifyToast]
  );

  const createCategory = useCallback(
    (payload: Omit<ServiceCategory, 'id'>): ActionResult<ServiceCategory> => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      if (!payload.name.trim()) return { ok: false, error: 'Category name is required.' };
      const item: ServiceCategory = {
        ...payload,
        id: generateId('cat'),
        name: payload.name.trim(),
        description: payload.description.trim(),
      };
      setState((prev) => ({
        ...prev,
        categories: [...prev.categories, item],
        auditLogs: appendAudit(prev, 'CATEGORY_CREATED', item.name, 'Added new service category.'),
      }));
      notifyToast('success', `Category "${item.name}" added.`);
      return { ok: true, data: item };
    },
    [activeRole, notifyToast]
  );

  const updateCategory = useCallback(
    (id: string, payload: Partial<Omit<ServiceCategory, 'id'>>): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...payload } : c)),
        auditLogs: appendAudit(prev, 'CATEGORY_UPDATED', id, `Updated category ${payload.name || id}.`),
      }));
      notifyToast('success', 'Category updated.');
      return { ok: true };
    },
    [activeRole, notifyToast]
  );

  const deleteCategory = useCallback(
    (id: string): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      if (state.services.some((s) => s.categoryId === id)) {
        return { ok: false, error: 'Cannot delete a category that still has sub-services assigned.' };
      }
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
        auditLogs: appendAudit(prev, 'CATEGORY_DELETED', id, 'Removed unused category.'),
      }));
      notifyToast('info', 'Category deleted.');
      return { ok: true };
    },
    [activeRole, state.services, notifyToast]
  );

  const createService = useCallback(
    (payload: Omit<SalonService, 'id'>): ActionResult<SalonService> => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      if (!payload.name.trim()) return { ok: false, error: 'Service name is required.' };
      const priceErr = validateServicePrice(Number(payload.price));
      if (priceErr) return { ok: false, error: priceErr };
      const item: SalonService = {
        ...payload,
        id: generateId('srv'),
        name: payload.name.trim(),
        description: payload.description.trim(),
        price: Number(payload.price),
        durationMinutes: Math.max(15, Number(payload.durationMinutes) || 30),
      };
      setState((prev) => ({
        ...prev,
        services: [...prev.services, item],
        auditLogs: appendAudit(prev, 'SERVICE_CREATED', item.name, `Price: ${item.price} ETB, Duration: ${item.durationMinutes}m.`),
      }));
      notifyToast('success', `Service "${item.name}" created (${item.price} ETB).`);
      return { ok: true, data: item };
    },
    [activeRole, notifyToast]
  );

  const updateService = useCallback(
    (id: string, payload: Partial<Omit<SalonService, 'id'>>): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      if (payload.price !== undefined) {
        const priceErr = validateServicePrice(Number(payload.price));
        if (priceErr) return { ok: false, error: priceErr };
      }
      const existing = state.services.find((s) => s.id === id);
      setState((prev) => ({
        ...prev,
        services: prev.services.map((s) =>
          s.id === id
            ? {
                ...s,
                ...payload,
                price: payload.price !== undefined ? Number(payload.price) : s.price,
                durationMinutes: payload.durationMinutes !== undefined ? Number(payload.durationMinutes) : s.durationMinutes,
              }
            : s
        ),
        auditLogs: appendAudit(
          prev,
          'SERVICE_UPDATED',
          payload.name || existing?.name || id,
          payload.price !== undefined ? `Updated price to ${payload.price} ETB.` : 'Updated service details.'
        ),
      }));
      notifyToast('success', 'Service updated.');
      return { ok: true };
    },
    [activeRole, state.services, notifyToast]
  );

  const toggleServiceActive = useCallback(
    (id: string): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      const target = state.services.find((s) => s.id === id);
      if (!target) return { ok: false, error: 'Service not found.' };
      setState((prev) => ({
        ...prev,
        services: prev.services.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
        auditLogs: appendAudit(prev, 'SERVICE_VISIBILITY', target.name, `Marked ${!target.isActive ? 'active' : 'hidden'}.`),
      }));
      notifyToast('info', `${target.name} ${!target.isActive ? 'activated' : 'hidden'}.`);
      return { ok: true };
    },
    [activeRole, state.services, notifyToast]
  );

  const createStylist = useCallback(
    (payload: {
      name: string;
      phone: string;
      email?: string;
      title: string;
      specialty: string;
      bio: string;
      experienceYears: number;
      certifications: string[];
    }): ActionResult<User> => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      if (!payload.name.trim() || !payload.phone.trim()) return { ok: false, error: 'Name and phone number are required.' };
      const userId = generateId('user_stylist');
      const newUser: User = {
        id: userId,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        phoneVerified: true,
        email: payload.email?.trim().toLowerCase() || undefined,
        password: 'password123',
        role: 'stylist',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const profile: StylistProfile = {
        userId,
        title: payload.title.trim() || 'Salon Stylist',
        specialty: payload.specialty.trim() || 'Beauty Styling',
        bio: payload.bio.trim(),
        certifications: payload.certifications.filter(Boolean),
        experienceYears: Number(payload.experienceYears) || 1,
        rating: 5.0,
        reviewCount: 0,
      };
      const defaultShifts = ([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((day) => ({
        id: `shift_${userId}_${day}`,
        stylistId: userId,
        dayOfWeek: day,
        preset: (day === 0 ? 'Off' : 'Morning') as ShiftPreset,
        startTime: day === 0 ? '00:00' : '06:00',
        endTime: day === 0 ? '00:00' : '14:00',
        isWorking: day !== 0,
      }));
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        stylistProfiles: [...prev.stylistProfiles, profile],
        schedules: [...prev.schedules, ...defaultShifts],
        auditLogs: appendAudit(prev, 'STYLIST_CREATED', newUser.name, `Added stylist (${profile.specialty}).`),
      }));
      notifyToast('success', `Stylist ${newUser.name} added.`);
      return { ok: true, data: newUser };
    },
    [activeRole, notifyToast]
  );

  const updateStylistProfile = useCallback(
    (
      userId: string,
      userUpdates: Partial<Pick<User, 'name' | 'phone' | 'email'>>,
      profileUpdates: Partial<Omit<StylistProfile, 'userId'>>
    ): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...userUpdates } : u)),
        stylistProfiles: prev.stylistProfiles.map((p) => (p.userId === userId ? { ...p, ...profileUpdates } : p)),
        auditLogs: appendAudit(prev, 'STYLIST_UPDATED', userUpdates.name || userId, 'Updated stylist profile.'),
      }));
      notifyToast('success', 'Stylist profile saved.');
      return { ok: true };
    },
    [activeRole, notifyToast]
  );

  const toggleUserActive = useCallback(
    (userId: string): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'User not found.' };
      if (target.id === currentUser?.id) return { ok: false, error: 'Cannot deactivate your own admin account.' };
      const nextActive = !target.isActive;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, isActive: nextActive } : u)),
        auditLogs: appendAudit(
          prev,
          nextActive ? 'ACCOUNT_REACTIVATED' : 'ACCOUNT_SOFT_DELETED',
          `${target.name} (${target.role})`,
          nextActive ? 'Reactivated account.' : 'Soft-deleted account; historical appointments preserved.'
        ),
      }));
      notifyToast('info', `${target.name} ${nextActive ? 'restored' : 'deactivated (history preserved)'}.`);
      return { ok: true };
    },
    [activeRole, state.users, currentUser, notifyToast]
  );

  const updateShiftSchedule = useCallback(
    (
      stylistId: string,
      dayOfWeek: DayOfWeek,
      payload: { preset: ShiftPreset; startTime: string; endTime: string; isWorking: boolean }
    ): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      const stylist = state.users.find((u) => u.id === stylistId);
      setState((prev) => {
        const exists = prev.schedules.some((s) => s.stylistId === stylistId && s.dayOfWeek === dayOfWeek);
        const nextSchedules = exists
          ? prev.schedules.map((s) => (s.stylistId === stylistId && s.dayOfWeek === dayOfWeek ? { ...s, ...payload } : s))
          : [...prev.schedules, { id: `shift_${stylistId}_${dayOfWeek}`, stylistId, dayOfWeek, ...payload }];
        return {
          ...prev,
          schedules: nextSchedules,
          auditLogs: appendAudit(
            prev,
            'SHIFT_UPDATED',
            stylist?.name || stylistId,
            `Day ${dayOfWeek}: ${payload.isWorking ? `${payload.preset} (${payload.startTime}–${payload.endTime})` : 'Off'}.`
          ),
        };
      });
      notifyToast('success', 'Shift schedule updated.');
      return { ok: true };
    },
    [activeRole, state.users, notifyToast]
  );

  const updateCustomer = useCallback(
    (userId: string, updates: Partial<Pick<User, 'name' | 'email' | 'phone' | 'notes'>>): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
        auditLogs: appendAudit(prev, 'CUSTOMER_UPDATED', updates.name || userId, 'Updated customer record.'),
      }));
      notifyToast('success', 'Customer record updated.');
      return { ok: true };
    },
    [activeRole, notifyToast]
  );

  const updateCurrentUserProfile = useCallback(
    (
      updates: Partial<Pick<User, 'name' | 'phone' | 'email' | 'notes'>>,
      stylistUpdates?: Partial<Pick<StylistProfile, 'bio' | 'specialty' | 'certifications'>>
    ): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)),
        stylistProfiles:
          stylistUpdates && currentUser.role === 'stylist'
            ? prev.stylistProfiles.map((p) => (p.userId === currentUser.id ? { ...p, ...stylistUpdates } : p))
            : prev.stylistProfiles,
        auditLogs: appendAudit(prev, 'PROFILE_UPDATED', currentUser.name, 'Updated own profile.'),
      }));
      notifyToast('success', 'Profile saved.');
      return { ok: true };
    },
    [currentUser, notifyToast]
  );

  const submitReview = useCallback(
    (payload: { appointmentId: string; rating: number; comment: string }): ActionResult<Review> => {
      const appt = state.appointments.find((a) => a.id === payload.appointmentId);
      if (!appt) return { ok: false, error: 'Appointment not found.' };
      if (appt.status !== 'Completed') {
        return { ok: false, error: 'Reviews can only be submitted on Completed appointments.' };
      }
      if (state.reviews.some((r) => r.appointmentId === appt.id)) {
        return { ok: false, error: 'You have already reviewed this appointment.' };
      }
      if (!payload.comment.trim()) return { ok: false, error: 'Please write a short review.' };

      const newReview: Review = {
        id: generateId('rev'),
        appointmentId: appt.id,
        customerId: appt.customerId,
        stylistId: appt.stylistId,
        serviceId: appt.serviceId,
        rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
        comment: payload.comment.trim(),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const nextReviews = [newReview, ...prev.reviews];
        const stylistReviews = nextReviews.filter((r) => r.stylistId === appt.stylistId);
        const avg = stylistReviews.reduce((acc, r) => acc + r.rating, 0) / stylistReviews.length;
        return {
          ...prev,
          reviews: nextReviews,
          stylistProfiles: prev.stylistProfiles.map((p) =>
            p.userId === appt.stylistId
              ? { ...p, rating: Number(avg.toFixed(1)), reviewCount: stylistReviews.length }
              : p
          ),
          auditLogs: appendAudit(prev, 'REVIEW_SUBMITTED', `Appointment ${appt.bookingCode}`, `${newReview.rating}-star rating submitted.`),
        };
      });
      notifyToast('success', 'Thank you! Your review has been published.');
      return { ok: true, data: newReview };
    },
    [state, notifyToast]
  );

  // CRITICAL RULE: Admin replies are LOCKED & NON-EDITABLE once submitted
  const replyToReview = useCallback(
    (reviewId: string, replyText: string): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Only administrators can post official responses.' };
      const review = state.reviews.find((r) => r.id === reviewId);
      if (!review) return { ok: false, error: 'Review not found.' };
      if (review.adminReplyLocked || review.adminReply) {
        return { ok: false, error: 'Official admin replies are locked once submitted and cannot be edited.' };
      }
      if (!replyText.trim()) return { ok: false, error: 'Response cannot be empty.' };

      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                adminReply: replyText.trim(),
                adminReplyAt: new Date().toISOString(),
                adminReplyLocked: true,
              }
            : r
        ),
        notifications: pushNotification(
          prev,
          review.customerId,
          'Official Salon Reply',
          `${prev.salonSettings.salonName} posted a response to your review.`,
          'review',
          reviewId
        ),
        auditLogs: appendAudit(prev, 'REVIEW_REPLIED_LOCKED', `Review ${reviewId}`, 'Published permanent non-editable admin response.'),
      }));
      notifyToast('success', 'Official response published and locked.');
      return { ok: true };
    },
    [activeRole, state.reviews, notifyToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.userId === currentUser.id ? { ...n, isRead: true } : n)),
    }));
  }, [currentUser]);

  const updateSalonSettings = useCallback(
    (updates: Partial<SalonSettings>): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      setState((prev) => ({
        ...prev,
        salonSettings: { ...prev.salonSettings, ...updates },
        auditLogs: appendAudit(prev, 'SETTINGS_UPDATED', 'Salon Settings', 'Updated salon configuration.'),
      }));
      notifyToast('success', 'Salon settings saved.');
      return { ok: true };
    },
    [activeRole, notifyToast]
  );

  const exportBackupJson = useCallback(
    () => JSON.stringify({ exportedAt: new Date().toISOString(), schemaVersion: '2.0-ETB', data: state }, null, 2),
    [state]
  );

  const importBackupJson = useCallback(
    (rawJson: string): ActionResult => {
      if (activeRole !== 'admin') return { ok: false, error: 'Admin permission required.' };
      try {
        const parsed = JSON.parse(rawJson);
        const candidate = (parsed.data || parsed) as AppState;
        if (!Array.isArray(candidate.users) || !Array.isArray(candidate.services) || !candidate.salonSettings) {
          return { ok: false, error: 'Invalid BSAMS backup file.' };
        }
        setState({
          ...candidate,
          auditLogs: [
            {
              id: generateId('log'),
              timestamp: new Date().toISOString(),
              userId: currentUser?.id || 'admin',
              userName: currentUser?.name || 'Admin',
              userRole: 'admin',
              action: 'BACKUP_RESTORED',
              targetEntity: 'System State',
              details: `Restored ${candidate.services.length} services and ${candidate.appointments.length} appointments.`,
            },
            ...(candidate.auditLogs || []),
          ],
        });
        notifyToast('success', 'Backup restored successfully.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file.' };
      }
    },
    [activeRole, currentUser, notifyToast]
  );

  const resetDemoData = useCallback(() => {
    const seed = createSeedData();
    setState(seed);
    const defaultAdmin = seed.users.find((u) => u.role === 'admin')!;
    setSession(createMockSession(defaultAdmin.id, 'admin'));
    notifyToast('info', 'Reset to Ethiopia ETB seed data.');
  }, [notifyToast]);

  const value: BsamsContextValue = {
    state,
    session,
    currentUser,
    activeRole,
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    isAuthModalOpen,
    authModalView,
    openAuthModal,
    closeAuthModal,
    toasts,
    dismissToast,
    notifyToast,
    login,
    register,
    resetPassword,
    logout,
    switchDemoRole,
    createAppointment,
    rescheduleAppointment,
    transitionAppointmentStatus,
    verifyDeposit,
    updateAppointmentNotes,
    createCategory,
    updateCategory,
    deleteCategory,
    createService,
    updateService,
    toggleServiceActive,
    createStylist,
    updateStylistProfile,
    toggleUserActive,
    updateShiftSchedule,
    updateCustomer,
    updateCurrentUserProfile,
    submitReview,
    replyToReview,
    markNotificationRead,
    markAllNotificationsRead,
    updateSalonSettings,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
  };

  return <BsamsContext.Provider value={value}>{children}</BsamsContext.Provider>;
}

export function useBsams() {
  const ctx = useContext(BsamsContext);
  if (!ctx) throw new Error('useBsams must be used inside BsamsProvider');
  return ctx;
}
