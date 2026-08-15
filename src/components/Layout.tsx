import { useAuth } from '@/contexts/AuthContext';
import {
  Users, DollarSign, Calendar, Bell, LogOut, ChevronRight, LayoutDashboard, Settings, UserCircle
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
}

const baseNavItems = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'anggota', label: 'Anggota', icon: Users },
  { key: 'iuran', label: 'Iuran', icon: DollarSign },
  { key: 'jadwal', label: 'Jadwal Ibadah', icon: Calendar },
  { key: 'pengumuman', label: 'Pengumuman', icon: Bell },
];

const adminNavItem = { key: 'konfigurasi', label: 'Konfigurasi', icon: Settings };
const anggotaNavItem = { key: 'profil', label: 'Profil', icon: UserCircle };

export default function Layout({ children, activePage, onNavigate }: LayoutProps) {
  const { user, logout } = useAuth();
  const navItems = user?.role === 'admin'
    ? [...baseNavItems, adminNavItem]
    : [...baseNavItems, anggotaNavItem];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#E3F2FD' }}>
      {/* Top bar: Logo + User info + Logout */}
      <div className="sticky top-0 z-40 shadow-md" style={{ background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)' }}>
        <div className="flex items-center h-14 px-4 lg:px-6">
          {/* Logo + Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white p-0.5 shadow overflow-hidden flex-shrink-0">
              <img src="/images/psssi.jpg" alt="PSSSI" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">Simanjuntak Sitolu Sada Ina</p>
              <p className="text-blue-200 text-xs leading-tight hidden sm:block">Jayapura - Sentani - Keerom</p>
            </div>
          </div>

          {/* User Info + Logout */}
          <div className="ml-auto flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full border-2 border-blue-400 flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: '#1976D2' }}
              >
                <span className="text-white text-xs font-bold">
                  {user?.nama_kel?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="hidden sm:block">
                <p className="text-white text-xs font-semibold leading-tight">{user?.nama_kel}</p>
                <p className="text-blue-200 text-xs leading-tight capitalize">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-blue-200 hover:text-white hover:bg-white/10 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              title="Keluar"
            >
              <LogOut size={15} />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Horizontal Navigation — always visible */}
        <nav
          className="flex items-center gap-1 px-4 lg:px-6 overflow-x-auto"
          style={{ borderTop: '1px solid rgba(255,255,255,0.12)', backgroundColor: 'rgba(0,0,0,0.18)' }}
        >
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all relative ${
                  isActive
                    ? 'text-white'
                    : 'text-blue-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={15} />
                {item.label}
                {/* Active underline indicator */}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t"
                    style={{ backgroundColor: 'white' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Breadcrumb */}
        <div
          className="flex items-center gap-1.5 px-4 lg:px-6 py-1 text-xs"
          style={{ backgroundColor: 'rgba(0,0,0,0.1)', color: '#90CAF9' }}
        >
          <span>PSSSI</span>
          <ChevronRight size={11} />
          <span className="text-white font-medium">
            {navItems.find(n => n.key === activePage)?.label ?? 'Dashboard'}
          </span>
        </div>
      </div>

      {/* Page Content */}
      <main className="flex-1 px-4 lg:px-6 py-6">
        {children}
      </main>

      <footer className="bg-white border-t border-blue-100 py-3 text-center text-xs text-gray-400">
        &copy; {new Date().getFullYear()} PSSSI &mdash; Persatuan Simanjuntak Se-Indonesia
      </footer>
    </div>
  );
}
