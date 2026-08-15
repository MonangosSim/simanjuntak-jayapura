import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Settings, DollarSign, Pencil, X, Check } from 'lucide-react';

interface KonfigItem {
  id: string;
  kunci: string;
  nilai: string;
  keterangan: string;
  updated_at: string;
  updated_by: string;
}

function formatRupiah(val: string) {
  const n = parseInt(val, 10);
  if (isNaN(n)) return val;
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default function KonfigurasiPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<KonfigItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline edit state
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successKey, setSuccessKey] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase.from('konfigurasi').select('*').order('kunci');
    if (data) setItems(data);
    setLoading(false);
  };

  const startEdit = (item: KonfigItem) => {
    setEditKey(item.kunci);
    setEditValue(item.nilai);
    setError('');
  };

  const cancelEdit = () => {
    setEditKey(null);
    setEditValue('');
    setError('');
  };

  const saveEdit = async (item: KonfigItem) => {
    const trimmed = editValue.trim();
    if (!trimmed) { setError('Nilai tidak boleh kosong.'); return; }

    // Validate numeric for iuran_per_bulan
    if (item.kunci === 'iuran_per_bulan') {
      const num = parseInt(trimmed, 10);
      if (isNaN(num) || num <= 0) { setError('Masukkan angka yang valid (lebih dari 0).'); return; }
    }

    setSaving(true);
    setError('');
    const { error: err } = await supabase
      .from('konfigurasi')
      .update({ nilai: trimmed, updated_at: new Date().toISOString(), updated_by: user?.username ?? '' })
      .eq('kunci', item.kunci);

    setSaving(false);
    if (err) { setError(err.message); return; }

    setEditKey(null);
    setSuccessKey(item.kunci);
    setTimeout(() => setSuccessKey(null), 2500);
    loadData();
  };

  const iuranItem = items.find(i => i.kunci === 'iuran_per_bulan');

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Settings size={22} className="text-blue-700" /> Konfigurasi
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">Pengaturan umum aplikasi PSSSI</p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-8">
          <span className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
          Memuat konfigurasi...
        </div>
      ) : (
        <div className="space-y-4">
          {/* Iuran Per Bulan Card */}
          {iuranItem && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50 bg-blue-50/40">
                <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                  <DollarSign size={18} className="text-blue-700" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">Iuran Per Bulan</p>
                  <p className="text-xs text-gray-500">{iuranItem.keterangan}</p>
                </div>
              </div>

              <div className="px-5 py-5">
                {editKey === iuranItem.kunci ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-gray-600">Besaran Iuran (Rp)</label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">Rp</span>
                        <input
                          type="number"
                          min={1}
                          value={editValue}
                          onChange={e => setEditValue(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') saveEdit(iuranItem); if (e.key === 'Escape') cancelEdit(); }}
                          className="w-full pl-10 pr-4 py-2.5 border border-blue-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 font-semibold"
                          autoFocus
                        />
                      </div>
                      <button
                        onClick={() => saveEdit(iuranItem)}
                        disabled={saving}
                        className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-60"
                      >
                        {saving
                          ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          : <Check size={15} />}
                        Simpan
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    {error && (
                      <p className="text-red-600 text-xs bg-red-50 border border-red-100 px-3 py-1.5 rounded-lg">{error}</p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-blue-700">{formatRupiah(iuranItem.nilai)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        per bulan &bull; terakhir diubah{' '}
                        {iuranItem.updated_by ? `oleh ${iuranItem.updated_by}` : ''}{' '}
                        {iuranItem.updated_at
                          ? new Date(iuranItem.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {successKey === iuranItem.kunci && (
                        <span className="text-xs text-green-600 bg-green-50 border border-green-200 px-3 py-1 rounded-full font-medium flex items-center gap-1">
                          <Check size={12} /> Tersimpan
                        </span>
                      )}
                      <button
                        onClick={() => startEdit(iuranItem)}
                        className="flex items-center gap-1.5 text-sm text-blue-700 hover:text-blue-900 hover:bg-blue-50 border border-blue-200 hover:border-blue-400 px-3 py-1.5 rounded-xl font-medium transition"
                      >
                        <Pencil size={14} /> Ubah
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
