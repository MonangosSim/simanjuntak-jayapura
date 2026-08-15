import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Users, DollarSign, Calendar, Bell, TrendingUp, CheckCircle } from 'lucide-react';

interface Stats {
  totalAnggota: number;
  totalIuranLunas: number;
  totalIuranBelum: number;
  jadwalMendatang: number;
  pengumumanAktif: number;
}

interface Props {
  onNavigate: (page: string) => void;
}

export default function DashboardHome({ onNavigate }: Props) {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalAnggota: 0, totalIuranLunas: 0, totalIuranBelum: 0,
    jadwalMendatang: 0, pengumumanAktif: 0,
  });
  const [recentPengumuman, setRecentPengumuman] = useState<any[]>([]);
  const [jadwalMendatang, setJadwalMendatang] = useState<any[]>([]);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const today = new Date().toISOString().split('T')[0];
    const [
      { count: anggota },
      { count: lunas },
      { count: belum },
      { count: jadwal },
      { count: pengumuman },
      { data: recentP },
      { data: recentJ },
    ] = await Promise.all([
      supabase.from('anggota').select('*', { count: 'exact', head: true }).eq('role', 'anggota'),
      supabase.from('iuran').select('*', { count: 'exact', head: true }).eq('status', 'Lunas'),
      supabase.from('iuran').select('*', { count: 'exact', head: true }).eq('status', 'Belum Lunas'),
      supabase.from('jadwal_ibadah').select('*', { count: 'exact', head: true }).gte('tanggal', today),
      supabase.from('pengumuman').select('*', { count: 'exact', head: true }).gte('tanggal_selesai', today).or(`tanggal_selesai.is.null`),
      supabase.from('pengumuman').select('*').order('created_at', { ascending: false }).limit(3),
      supabase.from('jadwal_ibadah').select('*').gte('tanggal', today).order('tanggal').limit(3),
    ]);

    setStats({
      totalAnggota: anggota ?? 0,
      totalIuranLunas: lunas ?? 0,
      totalIuranBelum: belum ?? 0,
      jadwalMendatang: jadwal ?? 0,
      pengumumanAktif: pengumuman ?? 0,
    });
    setRecentPengumuman(recentP ?? []);
    setJadwalMendatang(recentJ ?? []);
  };

  const statCards = [
    { label: 'Total Anggota', value: stats.totalAnggota, icon: Users, bg: '#1565C0', light: '#E3F2FD', text: '#1565C0', page: 'anggota' },
    { label: 'Iuran Lunas', value: stats.totalIuranLunas, icon: CheckCircle, bg: '#2E7D32', light: '#E8F5E9', text: '#2E7D32', page: 'iuran' },
    { label: 'Belum Lunas', value: stats.totalIuranBelum, icon: DollarSign, bg: '#E65100', light: '#FFF3E0', text: '#E65100', page: 'iuran' },
    { label: 'Jadwal Ibadah', value: stats.jadwalMendatang, icon: Calendar, bg: '#6A1B9A', light: '#F3E5F5', text: '#6A1B9A', page: 'jadwal' },
    { label: 'Pengumuman', value: stats.pengumumanAktif, icon: Bell, bg: '#0277BD', light: '#E1F5FE', text: '#0277BD', page: 'pengumuman' },
  ];

  const prioritasColor = (p: string) => {
    if (p === 'Mendesak') return 'bg-red-100 text-red-700 border-red-200';
    if (p === 'Penting') return 'bg-orange-100 text-orange-700 border-orange-200';
    return 'bg-gray-100 text-gray-600 border-gray-200';
  };

  const formatTanggal = (d: string) =>
    new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const formatWaktu = (t: string) => t?.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl p-6 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)' }}>
        <div className="absolute right-0 top-0 bottom-0 opacity-10">
          <div className="w-64 h-64 rounded-full bg-white -translate-y-16 translate-x-16" />
        </div>
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white p-1 shadow-lg flex-shrink-0">
            <img src="/images/psssi.jpg" alt="PSSSI" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-bold">
              Selamat Datang, {user?.nama_kel}!
            </h1>
            <p className="text-blue-200 text-sm mt-0.5">
              Komunitas Kumpulan Marga Simanjuntak &mdash; PSSSI
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-white text-xs px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                {user?.role === 'admin' ? 'Administrator' : 'Anggota'}
              </span>
              <span className="text-white text-xs px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                Simanjuntak {user?.simanjuntak} &bull; No. {user?.nomor}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={() => onNavigate(card.page)}
              className="bg-white rounded-2xl p-4 shadow-sm border border-blue-100 hover:shadow-md hover:-translate-y-0.5 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: card.bg }}>
                <Icon size={20} className="text-white" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{card.value}</p>
              <p className="text-xs text-gray-500 mt-0.5 font-medium">{card.label}</p>
            </button>
          );
        })}
      </div>

      {/* Bottom 2-column */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Jadwal Mendatang */}
        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <Calendar size={18} style={{ color: '#1565C0' }} />
              <h3 className="font-bold text-gray-800 text-sm">Jadwal Ibadah Mendatang</h3>
            </div>
            <button onClick={() => onNavigate('jadwal')} className="text-xs font-medium hover:opacity-70 transition" style={{ color: '#1565C0' }}>
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {jadwalMendatang.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">Belum ada jadwal ibadah</p>
            ) : jadwalMendatang.map((j: any) => (
              <div key={j.id} className="px-5 py-3.5 hover:bg-blue-50/30 transition">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{j.tema}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{j.pemimpin}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold" style={{ color: '#1565C0' }}>{formatTanggal(j.tanggal)}</p>
                    <p className="text-xs text-gray-500">{formatWaktu(j.waktu)} WIB</p>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                  <Calendar size={11} /> {j.tempat}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Pengumuman Terbaru */}
        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <Bell size={18} style={{ color: '#1565C0' }} />
              <h3 className="font-bold text-gray-800 text-sm">Pengumuman Terbaru</h3>
            </div>
            <button onClick={() => onNavigate('pengumuman')} className="text-xs font-medium hover:opacity-70 transition" style={{ color: '#1565C0' }}>
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {recentPengumuman.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">Belum ada pengumuman</p>
            ) : recentPengumuman.map((p: any) => (
              <div key={p.id} className="px-5 py-3.5 hover:bg-blue-50/30 transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{p.judul}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{p.isi}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex-shrink-0 ${prioritasColor(p.prioritas)}`}>
                    {p.prioritas}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">{formatTanggal(p.tanggal_mulai)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Info Bar */}
      <div className="rounded-2xl p-4 flex flex-wrap items-center gap-4" style={{ background: 'linear-gradient(135deg, #0D47A1 0%, #1a237e 100%)' }}>
        <TrendingUp size={20} className="text-blue-300 flex-shrink-0" />
        <div>
          <p className="text-white text-sm font-semibold">Informasi Komunitas</p>
          <p className="text-blue-300 text-xs">
            Tarombo: Hula-Hula &amp; Boru &bull; Sub-marga: Mardaup, Sitombuk, Hutabulu
          </p>
        </div>
      </div>
    </div>
  );
}
