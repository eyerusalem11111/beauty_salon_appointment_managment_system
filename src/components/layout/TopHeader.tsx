import React, { useState, useRef, useEffect } from 'react';
import { LogOut, User as UserIcon, ChevronDown, Menu, X, Sun, Moon, Globe } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { Language, UserRole } from '../../types';
import { LANGUAGE_OPTIONS } from '../../lib/i18n';
import { NotificationBell } from '../shared/NotificationPanel';
import { SalonAvatar } from '../ui/Primitives';

export function TopHeader({
  customerSection,
  onSelectCustomerSection,
  onOpenBooking,
  onOpenMobileSidebar,
}: {
  customerSection?: string;
  onSelectCustomerSection?: (section: string) => void;
  onOpenBooking?: () => void;
  onOpenMobileSidebar?: () => void;
}) {
  const {
    state,
    currentUser,
    activeRole,
    switchDemoRole,
    openAuthModal,
    logout,
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
  } = useBsams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const roleOptions: { role: UserRole; label: string }[] = [
    { role: 'customer', label: 'Customer' },
    { role: 'stylist', label: 'Stylist' },
    { role: 'admin', label: 'Admin' },
  ];

  const customerNavLinks = [
    { id: 'home', label: t.navServices },
    { id: 'stylists', label: t.navStylists },
    { id: 'appointments', label: t.navBookings },
    { id: 'reviews', label: t.navReviews },
    { id: 'profile', label: t.navProfile },
  ];

  const currentLangMeta = LANGUAGE_OPTIONS.find((l) => l.code === language) || LANGUAGE_OPTIONS[0];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-sm border-b border-neutral-200 dark:border-neutral-800 no-print transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Wordmark */}
        <div className="flex items-center gap-2.5 min-w-0">
          {activeRole !== 'customer' && onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open dashboard menu"
              className="lg:hidden p-2 -ml-2 text-neutral-700 dark:text-neutral-200 hover:text-[#800020] hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 rounded-lg"
            >
              <Menu size={20} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectCustomerSection?.('home')}
            className="text-sm sm:text-base font-bold tracking-tight text-[#800020] dark:text-[#f8b4c4] whitespace-nowrap shrink-0"
          >
            {state.salonSettings.salonName}
          </button>
        </div>

        {/* Center: Customer Navigation */}
        {activeRole === 'customer' && onSelectCustomerSection && (
          <nav className="hidden xl:flex items-center gap-5" aria-label="Primary navigation">
            {customerNavLinks.map((link) => {
              const active = customerSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onSelectCustomerSection(link.id)}
                  className={`relative py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#800020] dark:text-[#f8b4c4]'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[22px] h-0.5 bg-[#800020] dark:bg-[#f8b4c4]" />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Language Switcher + Dark/Light Toggle + Role Switcher + Bell + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label="Switch language"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-[#800020] hover:text-[#800020] dark:hover:text-[#f8b4c4] transition-colors whitespace-nowrap"
            >
              <Globe size={13} />
              <span>{currentLangMeta.short}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl py-1 z-50">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLanguage(opt.code as Language);
                      setLangOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors ${
                      language === opt.code
                        ? 'bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4] font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="text-[10px] opacity-70">{opt.short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:text-[#800020] dark:hover:text-[#f8b4c4] hover:border-[#800020] transition-colors"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* Demo Role Switcher */}
          <div
            className="hidden sm:flex items-center p-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700"
            role="group"
            aria-label="Demo Role Switcher"
          >
            {roleOptions.map((opt) => {
              const active = activeRole === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => switchDemoRole(opt.role)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#800020] text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-[#800020] dark:hover:text-[#f8b4c4]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <NotificationBell />

          {activeRole === 'customer' && onOpenBooking && (
            <button
              type="button"
              onClick={onOpenBooking}
              className="hidden md:inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {t.bookNow}
            </button>
          )}

          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-lg hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 transition-colors"
                aria-label="Account menu"
              >
                <SalonAvatar src={currentUser.avatarUrl} name={currentUser.name} size="sm" />
                <ChevronDown size={13} className="text-neutral-500 hidden sm:block" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl py-1.5 z-50">
                  <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate tabular-nums">{currentUser.phone}</p>
                    {currentUser.email && (
                      <p className="text-[10px] text-neutral-400 truncate">{currentUser.email}</p>
                    )}
                    <p className="text-[10px] font-semibold text-[#800020] dark:text-[#f8b4c4] mt-1 capitalize">
                      {currentUser.role} Account
                    </p>
                  </div>
                  {/* Mobile Role Switcher inside dropdown */}
                  <div className="sm:hidden px-3 py-2 border-b border-neutral-100 dark:border-neutral-800 flex gap-1">
                    {roleOptions.map((opt) => (
                      <button
                        key={opt.role}
                        type="button"
                        onClick={() => {
                          switchDemoRole(opt.role);
                          setMenuOpen(false);
                        }}
                        className={`flex-1 py-1 text-[10px] font-semibold rounded ${
                          activeRole === opt.role
                            ? 'bg-[#800020] text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {activeRole === 'customer' && onSelectCustomerSection && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCustomerSection('profile');
                        setMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 dark:text-neutral-300 hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/20 hover:text-[#800020]"
                    >
                      <UserIcon size={14} /> {t.myProfile}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      openAuthModal('login');
                      setMenuOpen(false);
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 dark:text-neutral-300 hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/20 hover:text-[#800020]"
                  >
                    <UserIcon size={14} /> {t.switchAccount}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-[#800020] dark:text-[#f8b4c4] hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/20"
                  >
                    <LogOut size={14} /> {t.signOut}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-3 py-1.5 text-xs font-semibold text-[#800020] dark:text-[#f8b4c4] border border-[#800020] rounded-lg hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 whitespace-nowrap"
            >
              {t.signIn}
            </button>
          )}

          {activeRole === 'customer' && onSelectCustomerSection && (
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="xl:hidden p-2 text-neutral-700 dark:text-neutral-200 hover:text-[#800020] rounded-lg"
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Customer Mobile Dropdown Nav */}
      {activeRole === 'customer' && mobileNavOpen && onSelectCustomerSection && (
        <div className="xl:hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-4 py-3 space-y-1">
          {customerNavLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                onSelectCustomerSection(link.id);
                setMobileNavOpen(false);
              }}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                customerSection === link.id
                  ? 'bg-[#FDF2F4] dark:bg-[#800020]/30 text-[#800020] dark:text-[#f8b4c4]'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              {link.label}
            </button>
          ))}
          {onOpenBooking && (
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenBooking();
              }}
              className="mt-2 w-full py-2.5 px-4 bg-[#800020] text-white text-sm font-medium rounded-lg"
            >
              {t.bookAppointment}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
