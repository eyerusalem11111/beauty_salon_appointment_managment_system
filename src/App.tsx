import React, { useState } from 'react';
import { BsamsProvider, useBsams } from './context/BsamsContext';
import { TopHeader } from './components/layout/TopHeader';
import { CustomerPortal } from './components/customer/CustomerPortal';
import { StylistDashboard } from './components/stylist/StylistDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AuthModal } from './components/auth/AuthModal';
import { ToastContainer } from './components/ui/Primitives';

function BsamsShell() {
  const { activeRole, toasts, dismissToast } = useBsams();
  const [customerSection, setCustomerSection] = useState('home');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPreset, setBookingPreset] = useState<{ serviceId?: string; stylistId?: string }>({});
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const openBooking = (serviceId?: string, stylistId?: string) => {
    setBookingPreset({ serviceId, stylistId });
    setBookingOpen(true);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col transition-colors">
      <TopHeader
        customerSection={customerSection}
        onSelectCustomerSection={(sec) => {
          setCustomerSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenBooking={() => openBooking()}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
      />

      {activeRole === 'customer' && (
        <CustomerPortal
          activeSection={customerSection}
          onChangeSection={(sec) => {
            setCustomerSection(sec);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          bookingOpen={bookingOpen}
          initialServiceId={bookingPreset.serviceId}
          initialStylistId={bookingPreset.stylistId}
          onOpenBooking={openBooking}
          onCloseBooking={() => setBookingOpen(false)}
        />
      )}

      {activeRole === 'stylist' && (
        <StylistDashboard
          mobileSidebarOpen={mobileSidebarOpen}
          onCloseMobileSidebar={() => setMobileSidebarOpen(false)}
        />
      )}

      {activeRole === 'admin' && (
        <AdminDashboard
          mobileSidebarOpen={mobileSidebarOpen}
          onCloseMobileSidebar={() => setMobileSidebarOpen(false)}
        />
      )}

      <AuthModal />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <BsamsProvider>
      <BsamsShell />
    </BsamsProvider>
  );
}
