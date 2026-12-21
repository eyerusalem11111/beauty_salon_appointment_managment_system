export type UserRole = 'customer' | 'stylist' | 'admin';

export type Language = 'en' | 'om' | 'am';

export type ThemeMode = 'light' | 'dark';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Rejected'
  | 'Cancelled'
  | 'Rescheduled'
  | 'In Progress'
  | 'Completed'
  | 'No Show';

export type ShiftPreset = 'Morning' | 'Evening' | 'Night' | 'Custom' | 'Off';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun, 1 = Mon, ... 6 = Sat

export interface LocalizedText {
  en: string;
  om: string;
  am: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;        // REQUIRED primary identifier
  phoneVerified?: boolean;
  email?: string;       // STRICTLY OPTIONAL
  password: string;     // Mock demo password stored locally
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  avatarUrl?: string;
  notes?: string;
}

export interface StylistProfile {
  userId: string;
  title: string;
  bio: string;
  specialty: string;
  certifications: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  iconKey?: string;
  emoji?: string;
  imageUrl?: string;
  imagePosition?: string;
  translations?: {
    name?: Partial<LocalizedText>;
    description?: Partial<LocalizedText>;
  };
  isActive: boolean;
}

export interface SalonService {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number; // In ETB
  imageUrl?: string;
  imagePosition?: string;
  translations?: {
    name?: Partial<LocalizedText>;
    description?: Partial<LocalizedText>;
  };
  isActive: boolean;
}

export interface ShiftSchedule {
  id: string;
  stylistId: string;
  dayOfWeek: DayOfWeek;
  preset: ShiftPreset;
  startTime: string; // "HH:mm" 24-hour format
  endTime: string;   // "HH:mm" 24-hour format (may be <= startTime for overnight)
  isWorking: boolean;
}

export type DepositMethod = 'Telebirr' | 'CBE Birr';

export type DepositStatus = 'Submitted' | 'Verified' | 'Refunded';

export interface AppointmentDeposit {
  amount: number; // 200 ETB
  method: DepositMethod;
  referenceNumber: string;
  screenshotUrl?: string; // Data URL preview if uploaded
  status: DepositStatus;
  submittedAt: string;
}

export interface Appointment {
  id: string;
  bookingCode: string; // Readable Booking ID e.g. VM-2026-1042
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  stylistId: string;
  serviceId: string;
  date: string;      // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  status: AppointmentStatus;
  price: number;     // Snapshot at booking time in ETB
  durationMinutes: number;
  customerNotes: string;
  stylistNotes?: string;
  deposit?: AppointmentDeposit;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  appointmentId: string;
  customerId: string;
  stylistId: string;
  serviceId: string;
  rating: number; // 1–5
  comment: string;
  createdAt: string;
  adminReply?: string;
  adminReplyAt?: string;
  adminReplyLocked?: boolean; // Once submitted, cannot be edited!
}

export type NotificationType =
  | 'booking_created'
  | 'confirmed'
  | 'rejected'
  | 'rescheduled'
  | 'cancelled'
  | 'in_progress'
  | 'completed'
  | 'no_show'
  | 'review'
  | 'system';

export interface NotificationItem {
  id: string;
  userId: string;
  roleTarget?: UserRole;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface SalonSettings {
  salonName: string;
  motto: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  currencySymbol: string; // "ETB"
  depositAmount: number;  // 200 ETB
  telebirrNumber: string;
  cbeBirrAccount: string;
  isOpen24Hours: boolean;
  slotIntervalMinutes: number;
  allowSelfCancellation: boolean;
  requireAdminApproval: boolean;
  enabledStatuses: AppointmentStatus[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  targetEntity: string;
  details: string;
}

export interface SessionData {
  token: string;
  userId: string;
  role: UserRole;
  issuedAt: number;
  expiresAt: number;
}

export interface AppState {
  users: User[];
  stylistProfiles: StylistProfile[];
  categories: ServiceCategory[];
  services: SalonService[];
  schedules: ShiftSchedule[];
  appointments: Appointment[];
  reviews: Review[];
  notifications: NotificationItem[];
  salonSettings: SalonSettings;
  auditLogs: AuditLogEntry[];
}
