import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  BellRing,
  Calendar,
  Clock,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scissors,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { BARBERSHOP_LOGO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { auth, googleProvider } from '../lib/firebase';
import { formatDateBRShort } from '../lib/schedule';
import { AdminBookingsTab } from './AdminBookingsTab';
import { AdminDashboardTab } from './AdminDashboardTab';
import { AdminLogin } from './AdminLogin';
import {
  AdminHoursTab,
  AdminPlansTab,
  AdminProductsTab,
  AdminProfessionalsTab,
  AdminServicesTab,
  AdminSettingsTab,
} from './AdminManagementTabs';
import { ResilientImage } from './ResilientImage';

type AdminTab =
  | 'dashboard'
  | 'bookings'
  | 'hours'
  | 'professionals'
  | 'services'
  | 'plans'
  | 'products'
  | 'settings';

interface AdminPanelProps {
  onExitAdmin: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExitAdmin }) => {
  const {
    user,
    authReady,
    isCloudAdmin,
    adminSessionActive,
    setAdminSessionActive,
    shopConfig,
    businessHours,
    professionals,
    services,
    plans,
    products,
    appointments,
    latestAppointmentAlert,
    dismissAppointmentAlert,
    pushEnabled,
    setPushEnabled,
  } = useShop();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0A0A0A] text-sm text-neutral-500">
        Verificando sessão...
      </div>
    );
  }

  if (!user && !adminSessionActive) {
    return <AdminLogin onBackToSite={onExitAdmin} />;
  }

  const isBootstrapOwner =
    Boolean(user) &&
    ((user?.email === 'juniorwebcode@gmail.com' && user?.emailVerified === true) ||
      user?.uid === 'PzfmxvmaS5V4trUVZ1dXNqIPmLN2');

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'bookings', label: 'Agendamentos', icon: <Calendar className="w-4 h-4" /> },
    { id: 'hours', label: 'Horários', icon: <Clock className="w-4 h-4" /> },
    { id: 'professionals', label: 'Profissionais', icon: <Users className="w-4 h-4" /> },
    { id: 'services', label: 'Serviços', icon: <Scissors className="w-4 h-4" /> },
    { id: 'plans', label: 'Planos', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'products', label: 'Produtos', icon: <Package className="w-4 h-4" /> },
    { id: 'settings', label: 'Configurações & Tema', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = async () => {
    setAdminSessionActive(false);
    await signOut(auth).catch(() => {});
    onExitAdmin();
  };

  const handleQuickGoogleElevate = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Conta proprietária conectada ao Firestore.');
    } catch {
      showToast('Não foi possível conectar via Google.');
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-neutral-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0E0E0E]">
        <div className="h-16 px-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-3">
          <ResilientImage
            src={shopConfig.logoUrl}
            fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
            alt={shopConfig.shopName}
            className="w-8 h-8 rounded-lg object-cover border border-neutral-200 dark:border-neutral-800"
          />
          <span className="font-display text-sm font-bold truncate">{shopConfig.shopName}</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ver Site Público</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair do Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white/85 dark:bg-[#0E0E0E]/85 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menu admin"
              className="lg:hidden p-2 rounded-xl border border-neutral-200 dark:border-neutral-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold truncate">
              Administração · {navItems.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-xs text-neutral-500 dark:text-neutral-400">
              {user?.email || 'admin@x.com'}
            </span>
            <button
              type="button"
              onClick={onExitAdmin}
              className="lg:hidden px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
            >
              Site
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Cloud Admin Authorization Banner if logged in with unverified account */}
          {!isCloudAdmin && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-100 space-y-1 min-w-0">
                  <p className="font-bold break-words">
                    Permissão Firestore pendente para este usuário ({user?.email || 'não autenticado'})
                  </p>
                  <p className="break-words">
                    Conecte com a conta Google proprietária (juniorwebcode@gmail.com) ou autorize o UID{' '}
                    <span className="font-mono break-all">{user?.uid || '—'}</span> na coleção admins.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleQuickGoogleElevate}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Conectar Google Proprietário
              </button>
            </div>
          )}

          {/* Real-Time New Appointment Toast */}
          {latestAppointmentAlert && (
            <div className="rounded-2xl border border-[#D4AF37] bg-white dark:bg-[#161616] p-4 flex items-center justify-between gap-4 shadow-md">
              <div className="flex items-center gap-3">
                <BellRing className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-neutral-950 dark:text-white">
                    Novo agendamento recebido!
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-300 tabular-nums">
                    {latestAppointmentAlert.clientName} · {latestAppointmentAlert.serviceName} com{' '}
                    {latestAppointmentAlert.professionalName} em{' '}
                    {formatDateBRShort(latestAppointmentAlert.date)} às {latestAppointmentAlert.time}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissAppointmentAlert}
                aria-label="Dispensar alerta"
                className="p-2 text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && <AdminDashboardTab appointments={appointments} />}

          {activeTab === 'bookings' && (
            <AdminBookingsTab
              appointments={appointments}
              professionals={professionals}
              canWriteCloud={isCloudAdmin}
            />
          )}

          {activeTab === 'hours' && (
            <AdminHoursTab businessHours={businessHours} onSaved={showToast} />
          )}

          {activeTab === 'professionals' && (
            <AdminProfessionalsTab professionals={professionals} onSaved={showToast} />
          )}

          {activeTab === 'services' && (
            <AdminServicesTab services={services} onSaved={showToast} />
          )}

          {activeTab === 'plans' && <AdminPlansTab plans={plans} onSaved={showToast} />}

          {activeTab === 'products' && (
            <AdminProductsTab products={products} onSaved={showToast} />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              shopConfig={shopConfig}
              currentUid={user?.uid}
              isBootstrapOwner={isBootstrapOwner}
              pushEnabled={pushEnabled}
              onTogglePush={setPushEnabled}
              onSaved={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Admin Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-sm flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-[85vw] max-w-72 overflow-y-auto bg-white dark:bg-[#0E0E0E] h-full p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <span className="font-display font-bold">{shopConfig.shopName}</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 text-neutral-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold ${
                      activeTab === item.id
                        ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
              <button
                type="button"
                onClick={onExitAdmin}
                className="w-full py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
              >
                Ver Site Público
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-4 py-3 text-xs font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
