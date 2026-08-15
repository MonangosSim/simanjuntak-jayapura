import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import DashboardHome from '@/pages/DashboardHome';
import AnggotaPage from '@/pages/AnggotaPage';
import IuranPage from '@/pages/IuranPage';
import JadwalIbadahPage from '@/pages/JadwalIbadahPage';
import PengumumanPage from '@/pages/PengumumanPage';
import KonfigurasiPage from '@/pages/KonfigurasiPage';
import ProfilPage from '@/pages/ProfilPage';

function AppContent() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#E3F2FD' }}>
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-white p-1.5 mx-auto mb-4 shadow-lg">
            <img src="/images/psssi.jpg" alt="PSSSI" className="w-full h-full object-contain" />
          </div>
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-700 rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) return <Login />;

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardHome onNavigate={setActivePage} />;
      case 'anggota': return <AnggotaPage />;
      case 'iuran': return <IuranPage />;
      case 'jadwal': return <JadwalIbadahPage />;
      case 'pengumuman': return <PengumumanPage />;
      case 'konfigurasi': return user?.role === 'admin' ? <KonfigurasiPage /> : <DashboardHome />;
      case 'profil': return user?.role === 'anggota' ? <ProfilPage /> : <DashboardHome />;
      default: return <DashboardHome onNavigate={setActivePage} />;
    }
  };

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return <AppContent />;
}
