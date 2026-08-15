import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Pengumuman } from '@/types';
import { Bell, Plus, Pencil, Trash2, X, AlertCircle, Info, Megaphone } from 'lucide-react';

const PRIORITAS_OPTIONS = ['Normal', 'Penting', 'Mendesak'] as const;

const emptyForm = {
  judul: '', isi: '', tanggal_mulai: new Date().toISOString().split('T')[0],
  tanggal_selesai: '', prioritas: 'Normal' as const,
};

const prioritasConfig = {
  Normal: { icon: Info, cls: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400', bar: 'bg-gray-400' },
  Penting: { icon: Megaphone, cls: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500', bar: 'bg-orange-500' },
  Mendesak: { icon: AlertCircle, cls: 'bg-red-100 text-red-700 border-red-200', dot: 'bg-red-600', bar: 'bg-red-600' },
};

export default function PengumumanPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [list, setList] = useState<Pengumuman[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('pengumuman')
      .select('*')
      .order('prioritas', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setList(data);
    setLoading(false);
  };

  const openAdd = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (p: Pengumuman) => {
    setEditId(p.id);
    setForm({
      judul: p.judul, isi: p.isi,
      tanggal_mulai: p.tanggal_mulai,
      tanggal_selesai: p.tanggal_selesai ?? '',
      prioritas: p.prioritas,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus pengumuman ini?')) return;
    await supabase.from('pengumuman').delete().eq('id', id);
    loadData();
  };

  const handleSave = async () => {
    if (!form.judul.trim() || !form.isi.trim()) {
      setFormError('Judul dan isi pengumuman wajib diisi.'); return;
    }
    setSaving(true);
    setFormError('');

    const payload = {
      judul: form.judul, isi: form.isi,
      tanggal_mulai: form.tanggal_mulai,
      tanggal_selesai: form.tanggal_selesai || null,
      prioritas: form.prioritas,
      created_by: user?.id ?? null,
    };

    if (editId) {
      const { error } = await supabase.from('pengumuman').update(payload).eq('id', editId);
      if (error) { setFormError(error.message); setSaving(false); return; }
    } else {
      const { error } = await supabase.from('pengumuman').insert(payload);
      if (error) { setFormError(error.message); setSaving(false); return; }
    }

    setSaving(false);
    setShowModal(false);
    loadData();
  };

  const formatTanggal = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Bell size={22} className="text-blue-700" /> Pengumuman
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{list.length} pengumuman</p>
        </div>
        {isAdmin && (
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm self-start"
          >
            <Plus size={16} /> Tambah Pengumuman
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <span className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin mr-2" />
          Memuat pengumuman...
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 text-center py-16 text-gray-400">
          <Bell size={40} className="mx-auto mb-2 opacity-30" />
          <p>Belum ada pengumuman</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(p => {
            const cfg = prioritasConfig[p.prioritas] ?? prioritasConfig.Normal;
            const Icon = cfg.icon;
            const isExpanded = expandedId === p.id;

            return (
              <div key={p.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all hover:shadow-md`}>
                <div className={`h-1.5 ${cfg.bar}`} />
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${cfg.cls}`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-bold text-gray-800 text-base">{p.judul}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.cls}`}>
                          {p.prioritas}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400 mb-2">
                        <span>{formatTanggal(p.tanggal_mulai)}</span>
                        {p.tanggal_selesai && <span>s/d {formatTanggal(p.tanggal_selesai)}</span>}
                      </div>
                      <p className={`text-sm text-gray-600 leading-relaxed ${!isExpanded ? 'line-clamp-2' : ''}`}>
                        {p.isi}
                      </p>
                      {p.isi.length > 120 && (
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : p.id)}
                          className="text-xs text-red-600 hover:text-red-800 font-medium mt-1"
                        >
                          {isExpanded ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
                        </button>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1 flex-shrink-0">
                        <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(p.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Judul *</label>
                <input
                  value={form.judul}
                  onChange={e => setForm(p => ({ ...p, judul: e.target.value }))}
                  className={inputCls}
                  placeholder="Judul pengumuman"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Isi Pengumuman *</label>
                <textarea
                  value={form.isi}
                  onChange={e => setForm(p => ({ ...p, isi: e.target.value }))}
                  className={`${inputCls} resize-none`}
                  rows={4}
                  placeholder="Isi pengumuman selengkapnya..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tanggal Mulai</label>
                  <input type="date" value={form.tanggal_mulai} onChange={e => setForm(p => ({ ...p, tanggal_mulai: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tanggal Selesai</label>
                  <input type="date" value={form.tanggal_selesai} onChange={e => setForm(p => ({ ...p, tanggal_selesai: e.target.value }))} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Prioritas</label>
                <div className="flex gap-2">
                  {PRIORITAS_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, prioritas: opt }))}
                      className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition ${
                        form.prioritas === opt
                          ? prioritasConfig[opt].cls + ' border-current'
                          : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              {formError && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-xl">{formError}</div>}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 font-medium">Batal</button>
              <button
                onClick={handleSave} disabled={saving}
                className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl disabled:opacity-60 flex items-center gap-2"
              >
                {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';
