import { AppointmentStatus, DayOfWeek, ShiftPreset } from '../types';

export const ASSETS = {
  heroSalon: '/src/assets/images/hero_salon_interior_1797856991647.jpg',
  serviceBraids: '/src/assets/images/service_braids_1797856991918.jpg',
  serviceSilkPress: '/src/assets/images/service_silk_press_1797856992002.jpg',
  hairCutting: '/src/assets/images/hair_cutting_scissors_1797861750407.jpg',
  hairTreatment: '/src/assets/images/hair_treatment_steam_1797861749952.jpg',
  hairColoring: '/src/assets/images/hair_coloring_brush_1797861750276.jpg',
  hairExtensions: '/src/assets/images/hair_extensions_wigs_1797861752322.jpg',
  eventMakeup: '/src/assets/images/event_glam_makeup_1797861753399.jpg',
  bridalMakeup: '/src/assets/images/sub_bridal_makeup.jpg',
  ethiopianBridalMakeup: '/src/assets/images/ethiopian_bridal_makeup_1797861424324.jpg',
  photoshootMakeup: '/src/assets/images/sub_photoshoot_makeup.svg',
  makeupConsult: '/src/assets/images/sub_makeup_consult.svg',
  salonManicurePedicure: '/src/assets/images/salon_manicure_pedicure_1797861425032.jpg',
  spaPedicure: '/src/assets/images/spa_pedicure_soak_1797861752069.jpg',
  nailExtensions: '/src/assets/images/sub_nail_extensions.svg',
  nailArt: '/src/assets/images/sub_nail_art.jpg',
  nailCare: '/src/assets/images/sub_nail_care.jpg',
  facialSkincareGlow: '/src/assets/images/facial_skincare_glow_1797861426706.jpg',
  skincareSerum: '/src/assets/images/sub_skincare_serum.svg',
  eyebrowShaping: '/src/assets/images/sub_eyebrow_shaping.svg',
  eyelashExt: '/src/assets/images/sub_eyelash_ext.svg',
  facialRemoval: '/src/assets/images/sub_facial_removal.svg',
  bodyRemoval: '/src/assets/images/sub_body_removal.svg',
  hairRemovalWaxing: '/src/assets/images/hair_removal_waxing_1797861425999.jpg',
  threadingServices: '/src/assets/images/sub_threading.jpg',
  habeshaWeddingPackage: '/src/assets/images/habesha_wedding_package_1797861428194.jpg',
  weddingGuestPackage: '/src/assets/images/sub_wedding_guest.svg',
  eventBeautyPackage: '/src/assets/images/sub_event_beauty.svg',
  ethiopianSpaMassage: '/src/assets/images/ethiopian_spa_massage_1797861427907.jpg',
  bodyTreatments: '/src/assets/images/sub_body_scrub.jpg',
  relaxationTreatments: '/src/assets/images/sub_spa_relaxation.svg',
  stylistTasha: '/src/assets/images/stylist_amara_1797856991962.jpg',
  stylistElena: '/src/assets/images/stylist_elena_1797856991876.jpg',
  stylistMaya: '/src/assets/images/stylist_maya_1797856991492.jpg',
} as const;

export const CATEGORY_MEDIA_MAP: Record<string, { imageUrl: string; emoji: string; imagePosition: string }> = {
  cat_hair: { imageUrl: ASSETS.serviceBraids, emoji: '💇‍♀️', imagePosition: 'object-[50%_20%]' },
  cat_makeup: { imageUrl: ASSETS.ethiopianBridalMakeup, emoji: '💄', imagePosition: 'object-[50%_18%]' },
  cat_nails: { imageUrl: ASSETS.salonManicurePedicure, emoji: '💅', imagePosition: 'object-center' },
  cat_skin: { imageUrl: ASSETS.facialSkincareGlow, emoji: '✨', imagePosition: 'object-[50%_35%]' },
  cat_removal: { imageUrl: ASSETS.hairRemovalWaxing, emoji: '🌸', imagePosition: 'object-center' },
  cat_bridal: { imageUrl: ASSETS.habeshaWeddingPackage, emoji: '👰', imagePosition: 'object-[50%_16%]' },
  cat_spa: { imageUrl: ASSETS.ethiopianSpaMassage, emoji: '🌿', imagePosition: 'object-center' },
};

// Every single sub-service has its OWN unique imageUrl (0 duplicates across all 30 services)
export const SERVICE_MEDIA_MAP: Record<string, { imageUrl: string; imagePosition: string }> = {
  // 1. Hair Services (6 unique)
  srv_hair_1: { imageUrl: ASSETS.serviceSilkPress, imagePosition: 'object-[50%_25%]' },
  srv_hair_2: { imageUrl: ASSETS.hairCutting, imagePosition: 'object-[50%_18%]' },
  srv_hair_3: { imageUrl: ASSETS.hairTreatment, imagePosition: 'object-[50%_28%]' },
  srv_hair_4: { imageUrl: ASSETS.hairColoring, imagePosition: 'object-center' },
  srv_hair_5: { imageUrl: ASSETS.hairExtensions, imagePosition: 'object-center' },
  srv_hair_6: { imageUrl: ASSETS.serviceBraids, imagePosition: 'object-[50%_20%]' },
  // 2. Makeup Services (5 unique)
  srv_makeup_1: { imageUrl: ASSETS.eventMakeup, imagePosition: 'object-[50%_18%]' },
  srv_makeup_2: { imageUrl: ASSETS.bridalMakeup, imagePosition: 'object-[50%_20%]' },
  srv_makeup_3: { imageUrl: ASSETS.ethiopianBridalMakeup, imagePosition: 'object-[50%_18%]' },
  srv_makeup_4: { imageUrl: ASSETS.photoshootMakeup, imagePosition: 'object-center' },
  srv_makeup_5: { imageUrl: ASSETS.makeupConsult, imagePosition: 'object-center' },
  // 3. Nail Services (5 unique)
  srv_nail_1: { imageUrl: ASSETS.salonManicurePedicure, imagePosition: 'object-center' },
  srv_nail_2: { imageUrl: ASSETS.spaPedicure, imagePosition: 'object-center' },
  srv_nail_3: { imageUrl: ASSETS.nailExtensions, imagePosition: 'object-center' },
  srv_nail_4: { imageUrl: ASSETS.nailArt, imagePosition: 'object-center' },
  srv_nail_5: { imageUrl: ASSETS.nailCare, imagePosition: 'object-center' },
  // 4. Skin Care & Facial Services (4 unique)
  srv_skin_1: { imageUrl: ASSETS.facialSkincareGlow, imagePosition: 'object-[50%_35%]' },
  srv_skin_2: { imageUrl: ASSETS.skincareSerum, imagePosition: 'object-center' },
  srv_skin_3: { imageUrl: ASSETS.eyebrowShaping, imagePosition: 'object-center' },
  srv_skin_4: { imageUrl: ASSETS.eyelashExt, imagePosition: 'object-center' },
  // 5. Hair Removal Services (4 unique)
  srv_rem_1: { imageUrl: ASSETS.facialRemoval, imagePosition: 'object-center' },
  srv_rem_2: { imageUrl: ASSETS.bodyRemoval, imagePosition: 'object-center' },
  srv_rem_3: { imageUrl: ASSETS.hairRemovalWaxing, imagePosition: 'object-center' },
  srv_rem_4: { imageUrl: ASSETS.threadingServices, imagePosition: 'object-center' },
  // 6. Bridal & Wedding Packages (3 unique)
  srv_bridal_1: { imageUrl: ASSETS.habeshaWeddingPackage, imagePosition: 'object-[50%_16%]' },
  srv_bridal_2: { imageUrl: ASSETS.weddingGuestPackage, imagePosition: 'object-center' },
  srv_bridal_3: { imageUrl: ASSETS.eventBeautyPackage, imagePosition: 'object-center' },
  // 7. Spa & Wellness Services (3 unique)
  srv_spa_1: { imageUrl: ASSETS.ethiopianSpaMassage, imagePosition: 'object-[35%_40%]' },
  srv_spa_2: { imageUrl: ASSETS.bodyTreatments, imagePosition: 'object-center' },
  srv_spa_3: { imageUrl: ASSETS.relaxationTreatments, imagePosition: 'object-center' },
};

export const STORAGE_KEYS = {
  APP_STATE: 'bsams_et_state_v2',
  SESSION: 'bsams_et_session_v2',
  THEME: 'bsams_theme_mode',
  LANGUAGE: 'bsams_lang_code',
} as const;

export const DEPOSIT_AMOUNT_ETB = 200;

export const ALL_APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Pending',
  'Confirmed',
  'Rescheduled',
  'In Progress',
  'Completed',
  'Rejected',
  'Cancelled',
  'No Show',
];

export const ACTIVE_BLOCKING_STATUSES: AppointmentStatus[] = [
  'Pending',
  'Confirmed',
  'Rescheduled',
  'In Progress',
];

export const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['Rescheduled', 'In Progress', 'Cancelled', 'No Show'],
  Rescheduled: ['Confirmed', 'In Progress', 'Cancelled', 'No Show'],
  'In Progress': ['Completed'],
  Completed: [],
  Rejected: [],
  Cancelled: [],
  'No Show': [],
};

export const STATUS_STYLES: Record<AppointmentStatus, { text: string; bg: string; border: string }> = {
  Pending: {
    text: 'text-amber-800 dark:text-amber-300',
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    border: 'border-amber-200 dark:border-amber-800',
  },
  Confirmed: {
    text: 'text-[#800020] dark:text-[#f8b4c4]',
    bg: 'bg-[#FDF2F4] dark:bg-[#800020]/30',
    border: 'border-[#F2D0D7] dark:border-[#800020]/60',
  },
  Rescheduled: {
    text: 'text-indigo-800 dark:text-indigo-300',
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    border: 'border-indigo-200 dark:border-indigo-800',
  },
  'In Progress': {
    text: 'text-white',
    bg: 'bg-[#800020]',
    border: 'border-[#800020]',
  },
  Completed: {
    text: 'text-emerald-800 dark:text-emerald-300',
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  Rejected: {
    text: 'text-neutral-700 dark:text-neutral-300',
    bg: 'bg-neutral-100 dark:bg-neutral-800',
    border: 'border-neutral-300 dark:border-neutral-700',
  },
  Cancelled: {
    text: 'text-rose-800 dark:text-rose-300',
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    border: 'border-rose-200 dark:border-rose-800',
  },
  'No Show': {
    text: 'text-neutral-800 dark:text-neutral-200',
    bg: 'bg-neutral-200 dark:bg-neutral-800',
    border: 'border-neutral-300 dark:border-neutral-600',
  },
};

export const DAYS_OF_WEEK: { day: DayOfWeek; label: string; short: string }[] = [
  { day: 0, label: 'Sunday', short: 'Sun' },
  { day: 1, label: 'Monday', short: 'Mon' },
  { day: 2, label: 'Tuesday', short: 'Tue' },
  { day: 3, label: 'Wednesday', short: 'Wed' },
  { day: 4, label: 'Thursday', short: 'Thu' },
  { day: 5, label: 'Friday', short: 'Fri' },
  { day: 6, label: 'Saturday', short: 'Sat' },
];

export const SHIFT_PRESETS: Record<ShiftPreset, { label: string; startTime: string; endTime: string; hoursText: string }> = {
  Morning: { label: 'Morning Shift', startTime: '06:00', endTime: '14:00', hoursText: '6:00 AM – 2:00 PM' },
  Evening: { label: 'Evening Shift', startTime: '14:00', endTime: '22:00', hoursText: '2:00 PM – 10:00 PM' },
  Night: { label: 'Night / Overnight', startTime: '22:00', endTime: '06:00', hoursText: '10:00 PM – 6:00 AM' },
  Custom: { label: 'Custom Hours', startTime: '09:00', endTime: '17:00', hoursText: 'Custom window' },
  Off: { label: 'Day Off', startTime: '00:00', endTime: '00:00', hoursText: 'Not scheduled' },
};
