import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { JadwalIbadah } from '@/types';
import { Calendar, Plus, Pencil, Trash2, X, MapPin, Clock, User } from 'lucide-react';

const emptyForm = {
  tanggal: '', waktu: '09:00', tempat: '', tema: '', pemimpin: '', keterangan: '',
};

export default function JadwalIbadahPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [list, setList] = useState<JadwalIbadah[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('jadwal_ibadah')
      .select('*')
      .order('tanggal');
    if (data) setList(data);
    setLoading(false);
  };

  const today = new Date().toISOString().split('T')[0];
  const upcoming = list.filter(j => j.tanggal >= today);
  const past = list.filter(j => j.tanggal < today);

  const openAdd = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (j: JadwalIbadah) => {
    setEditId(j.id);
    setForm({
      tanggal: j.tanggal, waktu: j.waktu?.slice(0, 5) ?? '09:00',
      tempat: j.tempat, tema: j.tema, pemimpin: j.pemimpin, keterangan: j.keterangan ?? '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus jadwal ibadah ini?')) return;
    await supabase.from('jadwal_ibadah').delete().eq('id', id);
    loadData();
  };

  const handleSave = async () => {
    if (!form.tanggal || !form.tempat.trim() || !form.tema.trim() || !form.pemimpin.trim()) {
      setFormError('Tanggal, tempat, tema, dan pemimpin wajib diisi.'); return;
    }
    setSaving(true);
    setFormError('');

    const payload = {
      tanggal: form.tanggal, waktu: form.waktu,
      tempat: form.tempat, tema: form.tema,
      pemimpin: form.pemimpin, keterangan: form.keterangan || null,
    };

    if (editId) {
      const { error } = await supabase.from('jadwal_ibadah').update(payload).eq('id', editId);
      if (error) { setFormError(error.message); setSaving(false); return; }
    } else {
      const { error } = await supabase.from('jadwal_ibadah').insert(payload);
      if (error) { setFormError(error.message); setSaving(false); return; }
    }

    setSaving(false);
    setShowModal(false);
    loadData();
  };

  const formatTanggal = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const formatWaktu = (t: string) => `${t?.slice(0, 5)} WIB`;

  const JadwalCard = ({ j, isPast }: { j: JadwalIbadah; isPast?: boolean }) => (
    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden hover:shadow-md transition-all ${isPast ? 'border-gray-100 opacity-70' : 'border-blue-100 hover:-translate-y-0.5'}`}>
      <div className={`h-2 ${isPast ? 'bg-gray-300' : 'bg-gradient-to-r from-blue-600 to-blue-800'}`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="font-bold text-gray-800 text-base leading-tight">{j.tema}</p>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar size={14} className="text-blue-600 flex-shrink-0" />
                <span>{formatTanggal(j.tanggal)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock size={14} className="text-blue-500 flex-shrink-0" />
                <span>{formatWaktu(j.waktu)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin size={14} className="text-green-500 flex-shrink-0" />
                <span>{j.tempat}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User size={14} className="text-purple-500 flex-shrink-0" />
                <span>{j.pemimpin}</span>
              </div>
            </div>
            {j.keterangan && (
              <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1.5 italic">{j.keterangan}</p>
            )}
          </div>
          {isAdmin && (
            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => openEdit(j)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition">
                <Pencil size={15} />
              </button>
              <button onClick={() => handleDelete(j.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition">
                <Trash2 size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar size={22} className="text-blue-700" /> Jadwal Ibadah
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{upcoming.length} jadwal mendatang</p>
        </div>
        {isAdmin && (
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm self-start"
          >
            <Plus size={16} /> Tambah Jadwal
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <span className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin mr-2" />
          Memuat jadwal...
        </div>
      ) : (
        <>
          {/* Upcoming */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Jadwal Mendatang ({upcoming.length})
            </h3>
            {upcoming.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 text-center py-10 text-gray-400">
                <Calendar size={36} className="mx-auto mb-2 opacity-30" />
                <p>Belum ada jadwal ibadah mendatang</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map(j => <JadwalCard key={j.id} j={j} />)}
              </div>
            )}
          </div>

          {/* Past */}
          {past.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-gray-400 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gray-400" />
                Jadwal Lalu ({past.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {past.slice().reverse().map(j => <JadwalCard key={j.id} j={j} isPast />)}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Jadwal' : 'Tambah Jadwal Ibadah'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Tanggal *</label>
                  <input type="date" value={form.tanggal} onChange={e => setForm(p => ({ ...p, tanggal: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Waktu *</label>
                  <input type="time" value={form.waktu} onChange={e => setForm(p => ({ ...p, waktu: e.target.value }))} className={inputCls} />
                </div>
              </div>
              {[
                { key: 'tema', label: 'Tema / Judul Ibadah *', placeholder: 'Masukkan tema ibadah' },
                { key: 'tempat', label: 'Tempat *', placeholder: 'Lokasi ibadah' },
                { key: 'pemimpin', label: 'Pemimpin Ibadah *', placeholder: 'Nama pemimpin' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
                  <input
                    value={(form as any)[f.key]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className={inputCls}
                    placeholder={f.placeholder}
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Keterangan</label>
                <textarea
                  value={form.keterangan}
                  onChange={e => setForm(p => ({ ...p, keterangan: e.target.value }))}
                  className={`${inputCls} resize-none`}
                  rows={2}
                  placeholder="Keterangan tambahan (opsional)"
                />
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
