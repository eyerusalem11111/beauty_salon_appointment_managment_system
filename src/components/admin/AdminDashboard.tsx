import React, { useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Scissors,
  Clock,
  Users,
  Star,
  Search,
  Settings,
  ShieldCheck,
  DatabaseBackup,
  X,
} from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { OverviewTab } from './OverviewTab';
import { AppointmentsAdminTab } from './AppointmentsAdminTab';
import { ServicesTab } from './ServicesTab';
import { StylistsShiftsTab } from './StylistsShiftsTab';
import { CustomersTab } from './CustomersTab';
import { GlobalSearchTab, ReviewsAdminTab } from './ReviewsSearchTabs';
import { AuditLogsTab, BackupRecoveryTab, SettingsAdminTab } from './SystemTabs';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'stylists'
  | 'customers'
  | 'reviews'
  | 'search'
  | 'settings'
  | 'audit'
  | 'backup';

export function AdminDashboard({
  mobileSidebarOpen,
  onCloseMobileSidebar,
}: {
  mobileSidebarOpen: boolean;
  onCloseMobileSidebar: () => void;
}) {
  const { state, currentUser } = useBsams();
  const [tab, setTab] = useState<AdminTab>('overview');
  const pendingCount = state.appointments.filter((a) => a.status === 'Pending').length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview & Reports', icon: <LayoutDashboard size={16} /> },
    { id: 'appointments', label: 'Appointments & Cal', icon: <Calendar size={16} /> },
    { id: 'services', label: 'Services & ETB Prices', icon: <Scissors size={16} /> },
    { id: 'stylists', label: 'Stylists & Shifts', icon: <Clock size={16} /> },
    { id: 'customers', label: 'Customers', icon: <Users size={16} /> },
    { id: 'reviews', label: 'Reviews & Replies', icon: <Star size={16} /> },
    { id: 'search', label: 'Global Search', icon: <Search size={16} /> },
    { id: 'settings', label: 'Salon & Payments', icon: <Settings size={16} /> },
    { id: 'audit', label: 'Audit Logs', icon: <ShieldCheck size={16} /> },
    { id: 'backup', label: 'Backup & Recovery', icon: <DatabaseBackup size={16} /> },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-neutral-200 dark:border-neutral-800">
        <p className="text-[11px] font-semibold text-[#800020] dark:text-[#f8b4c4]">Administrator</p>
        <p className="text-sm font-semibold mt-0.5 truncate">{currentUser?.name}</p>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{state.salonSettings.salonName}</p>
      </div>
      <nav className="p-3 space-y-0.5 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                onCloseMobileSidebar();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#800020] text-white'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-[#FDF2F4] dark:hover:bg-[#800020]/25 hover:text-[#800020]'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
              {item.id === 'appointments' && pendingCount > 0 && (
                <span className={`ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${active ? 'bg-white text-[#800020]' : 'bg-[#FDF2F4] dark:bg-[#800020]/40 text-[#800020] dark:text-[#f8b4c4]'}`}>
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400">
        ETB Currency · 24-Hour Salon Ops
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 sticky top-16 h-[calc(100vh-4rem)] no-print">
        {renderSidebarContent()}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobileSidebar} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-neutral-950 h-full shadow-xl flex flex-col">
            <button type="button" onClick={onCloseMobileSidebar} aria-label="Close menu" className="absolute top-3 right-3 p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800">
              <X size={18} />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1280px]">
        {tab === 'overview' && <OverviewTab onNavigate={(t) => setTab(t as AdminTab)} />}
        {tab === 'appointments' && <AppointmentsAdminTab />}
        {tab === 'services' && <ServicesTab />}
        {tab === 'stylists' && <StylistsShiftsTab />}
        {tab === 'customers' && <CustomersTab />}
        {tab === 'reviews' && <ReviewsAdminTab />}
        {tab === 'search' && <GlobalSearchTab />}
        {tab === 'settings' && <SettingsAdminTab />}
        {tab === 'audit' && <AuditLogsTab />}
        {tab === 'backup' && <BackupRecoveryTab />}
      </main>
    </div>
  );
}
