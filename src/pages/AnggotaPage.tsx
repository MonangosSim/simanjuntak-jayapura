import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { AnggotaWithAnak, Anak } from '@/types';
import {
  Plus, Pencil, Trash2, X, ChevronDown, ChevronUp,
  Search, Users, UserPlus, Eye, EyeOff, KeyRound
} from 'lucide-react';
import MapPreview from '@/components/MapPreview';

const TAROMBO_OPTIONS = ['Hula-Hula', 'Boru'];
const SIMANJUNTAK_OPTIONS = ['Mardaup', 'Sitombuk', 'Hutabulu'];
const GENDER_OPTIONS = ['Laki-laki', 'Perempuan'];

const emptyForm = {
  username: '', password: '', nama_kel: '', tarombo: 'Hula-Hula',
  simanjuntak: 'Mardaup', nomor: 14, jumlah_anak: 0, alamat: '', role: 'anggota' as const,
  latitude: '' as string, longitude: '' as string,
};

const emptyAnak: Omit<Anak, 'id' | 'anggota_id' | 'created_at'> = {
  anak_ke: 1, nama: '', tgl_lahir: '', jenis_kelamin: 'Laki-laki',
};

export default function AnggotaPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [list, setList] = useState<AnggotaWithAnak[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Edit modal state
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [anakList, setAnakList] = useState<typeof emptyAnak[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Change password modal state
  const [pwTarget, setPwTarget] = useState<{ id: string; nama: string } | null>(null);
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ old: false, new: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('anggota')
      .select('*, anak(*)')
      .or(`role.eq.anggota,id.eq.${user?.id}`);

    if (!error && data) {
      const SIMANJUNTAK_ORDER: Record<string, number> = { Mardaup: 0, Sitombuk: 1, Hutabulu: 2 };
      const sorted = [...(data as AnggotaWithAnak[])].sort((a, b) => {
        if (a.nomor !== b.nomor) return a.nomor - b.nomor;
        const taromboA = a.tarombo === 'Hula-Hula' ? 1 : 0;
        const taromboB = b.tarombo === 'Hula-Hula' ? 1 : 0;
        if (taromboA !== taromboB) return taromboB - taromboA;
        return (SIMANJUNTAK_ORDER[a.simanjuntak] ?? 99) - (SIMANJUNTAK_ORDER[b.simanjuntak] ?? 99);
      });
      setList(sorted);
    }
    setLoading(false);
  };

  const filtered = list.filter(a =>
    a.nama_kel.toLowerCase().includes(search.toLowerCase()) ||
    a.username.toLowerCase().includes(search.toLowerCase()) ||
    a.simanjuntak.toLowerCase().includes(search.toLowerCase())
  );

  // ── Edit / Add modal ──────────────────────────────────
  const openAdd = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setAnakList([]);
    setFormError('');
    setShowPass(false);
    setShowModal(true);
  };

  const openEdit = (a: AnggotaWithAnak) => {
    setEditId(a.id);
    setForm({
      username: a.username, password: '',
      nama_kel: a.nama_kel, tarombo: a.tarombo,
      simanjuntak: a.simanjuntak, nomor: a.nomor,
      jumlah_anak: a.jumlah_anak, alamat: a.alamat ?? '', role: a.role,
      latitude: a.latitude?.toString() ?? '', longitude: a.longitude?.toString() ?? '',
    });
    setAnakList(a.anak.map(c => ({
      anak_ke: c.anak_ke, nama: c.nama,
      tgl_lahir: c.tgl_lahir ?? '', jenis_kelamin: c.jenis_kelamin,
    })));
    setFormError('');
    setShowPass(false);
    setShowModal(true);
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Hapus anggota "${nama}"?`)) return;
    const { error } = await supabase.from('anggota').delete().eq('id', id);
    if (!error) loadData();
  };

  const handleSave = async () => {
    if (!form.username.trim() || !form.nama_kel.trim()) {
      setFormError('Username dan Nama Keluarga wajib diisi.'); return;
    }
    if (!editId && !form.password.trim()) {
      setFormError('Password wajib diisi untuk anggota baru.'); return;
    }
    setSaving(true);
    setFormError('');

    let anggotaId = editId;

    if (editId) {
      const updateData: any = {
        username: form.username, nama_kel: form.nama_kel,
        tarombo: form.tarombo, simanjuntak: form.simanjuntak,
        nomor: form.nomor, alamat: form.alamat, role: form.role,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
      };
      const { error } = await supabase.from('anggota').update(updateData).eq('id', editId);
      if (error) { setFormError(error.message); setSaving(false); return; }
    } else {
      const { data, error } = await supabase
        .from('anggota')
        .insert({
          username: form.username, password: form.password,
          nama_kel: form.nama_kel, tarombo: form.tarombo,
          simanjuntak: form.simanjuntak, nomor: form.nomor,
          jumlah_anak: anakList.length, alamat: form.alamat, role: form.role,
          latitude: form.latitude ? parseFloat(form.latitude) : null,
          longitude: form.longitude ? parseFloat(form.longitude) : null,
        })
        .select()
        .single();
      if (error) { setFormError(error.message); setSaving(false); return; }
      anggotaId = data.id;
    }

    if (anggotaId) {
      await supabase.from('anak').delete().eq('anggota_id', anggotaId);
      if (anakList.length > 0) {
        const anakData = anakList.map((a, i) => ({
          anggota_id: anggotaId!, anak_ke: i + 1,
          nama: a.nama, tgl_lahir: a.tgl_lahir || null, jenis_kelamin: a.jenis_kelamin,
        }));
        await supabase.from('anak').insert(anakData);
      }
      await supabase.from('anggota').update({ jumlah_anak: anakList.length }).eq('id', anggotaId);
    }

    setSaving(false);
    setShowModal(false);
    loadData();
  };

  const addAnak = () => setAnakList(prev => [...prev, { ...emptyAnak, anak_ke: prev.length + 1 }]);
  const removeAnak = (i: number) => setAnakList(prev => prev.filter((_, idx) => idx !== i));
  const updateAnak = (i: number, field: string, value: string) => {
    setAnakList(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a));
  };

  // ── Change Password modal ─────────────────────────────
  const openChangePw = (id: string, nama: string) => {
    setPwTarget({ id, nama });
    setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    setShowPw({ old: false, new: false, confirm: false });
    setPwError('');
    setPwSuccess('');
  };

  const handleChangePw = async () => {
    const { newPassword, confirmPassword, oldPassword } = pwForm;
    if (!newPassword.trim()) { setPwError('Password baru wajib diisi.'); return; }
    if (newPassword.length < 6) { setPwError('Password baru minimal 6 karakter.'); return; }
    if (newPassword !== confirmPassword) { setPwError('Konfirmasi password tidak cocok.'); return; }

    // If changing own password, verify old password first
    if (!isAdmin || pwTarget?.id === user?.id) {
      if (!oldPassword.trim()) { setPwError('Password lama wajib diisi.'); return; }
      const { data: check } = await supabase.rpc('verify_login', {
        p_username: user!.username,
        p_password: oldPassword,
      });
      if (!check || check.length === 0) {
        setPwError('Password lama salah.'); return;
      }
    }

    setPwSaving(true);
    setPwError('');

    const { error } = await supabase
      .from('anggota')
      .update({ password: newPassword })
      .eq('id', pwTarget!.id);

    setPwSaving(false);
    if (error) { setPwError(error.message); return; }
    setPwSuccess('Password berhasil diubah.');
    setTimeout(() => setPwTarget(null), 1500);
  };

  const nomorsOptions = Array.from({ length: 50 }, (_, i) => i + 1);

  const canChangePw = (a: AnggotaWithAnak) => isAdmin || a.id === user?.id;
  const canEdit = (a: AnggotaWithAnak) => isAdmin || a.id === user?.id;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Users size={22} className="text-blue-700" /> Data Anggota
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} anggota terdaftar</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari anggota..."
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 w-52 bg-white"
            />
          </div>
          {isAdmin && (
            <button
              onClick={openAdd}
              className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm"
            >
              <UserPlus size={16} /> Tambah
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <span className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin mr-2" />
            Memuat data...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Users size={40} className="mx-auto mb-2 opacity-30" />
            <p>Belum ada anggota</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">No</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Nama Keluarga</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Tarombo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Simanjuntak</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Nomor</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Anak</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Alamat</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((a, idx) => (
                  <>
                    <tr key={a.id} className={`transition ${a.id === user?.id ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-gray-50/50'}`}>
                      <td className="px-4 py-3 text-gray-500 font-medium">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-800">{a.nama_kel}</p>
                          {a.role === 'admin' && (
                            <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-full tracking-wide">ADMIN</span>
                          )}
                          {a.id === user?.id && (
                            <span className="text-[10px] font-bold bg-blue-700 text-white px-2 py-0.5 rounded-full tracking-wide">SAYA</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">@{a.username}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          a.tarombo === 'Hula-Hula' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
                        }`}>
                          {a.tarombo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{a.simanjuntak}</td>
                      <td className="px-4 py-3 text-center font-bold text-blue-700">{a.nomor}</td>
                      <td className="px-4 py-3">
                        {a.anak && a.anak.length > 0 ? (
                          <button
                            onClick={() => setExpandedId(expandedId === a.id ? null : a.id)}
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium text-xs"
                          >
                            {a.anak.length} anak
                            {expandedId === a.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{a.alamat || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {/* Ubah Password — admin sees all, anggota sees only own row */}
                          {canChangePw(a) && (
                            <button
                              onClick={() => openChangePw(a.id, a.nama_kel)}
                              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                              title="Ubah Password"
                            >
                              <KeyRound size={15} />
                            </button>
                          )}
                          {canEdit(a) && (
                            <button
                              onClick={() => openEdit(a)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Edit Data"
                            >
                              <Pencil size={15} />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(a.id, a.nama_kel)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Hapus"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId === a.id && a.anak && a.anak.length > 0 && (
                      <tr key={`${a.id}-children`} className="bg-blue-50/40">
                        <td colSpan={8} className="px-8 py-3">
                          <p className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Detail Anak</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {a.anak.sort((x, y) => x.anak_ke - y.anak_ke).map(c => (
                              <div key={c.id} className="bg-white rounded-xl px-3 py-2 border border-blue-100 text-xs">
                                <p className="font-semibold text-gray-800">Anak ke-{c.anak_ke}: {c.nama}</p>
                                <p className="text-gray-500 mt-0.5">
                                  {c.jenis_kelamin} &bull;{' '}
                                  {c.tgl_lahir
                                    ? new Date(c.tgl_lahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                                    : 'Tgl lahir belum diisi'}
                                </p>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Edit / Add Modal ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 overflow-y-auto p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800 text-lg">
                {editId ? 'Edit Anggota' : 'Tambah Anggota Baru'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={22} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(isAdmin || !editId) && (
                  <Field label="Username *">
                    <input
                      value={form.username}
                      onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                      className={inputCls}
                      placeholder="Username untuk login"
                    />
                  </Field>
                )}
                {!editId && (
                  <Field label="Password *">
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={form.password}
                        onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                        className={`${inputCls} pr-10`}
                        placeholder="Password awal"
                      />
                      <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </Field>
                )}
                <Field label="Nama Keluarga *" className="sm:col-span-2">
                  <input
                    value={form.nama_kel}
                    onChange={e => setForm(p => ({ ...p, nama_kel: e.target.value }))}
                    className={inputCls}
                    placeholder="Nama kepala keluarga"
                  />
                </Field>
                <Field label="Tarombo">
                  <select value={form.tarombo} onChange={e => setForm(p => ({ ...p, tarombo: e.target.value as any }))} className={inputCls}>
                    {TAROMBO_OPTIONS.map(o => <option key={o}>{o}</option>)}
                  </select>
                </Field>
                <Field label="Simanjuntak">
                  <select value={form.simanjuntak} onChange={e => setForm(p => ({ ...p, simanjuntak: e.target.value as any }))} className={inputCls}>
                    {SIMANJUNTAK_OPTIONS.map(o => <option key={o}>{o}</option>)}
                  </select>
                </Field>
                <Field label="Nomor">
                  <select value={form.nomor} onChange={e => setForm(p => ({ ...p, nomor: Number(e.target.value) }))} className={inputCls}>
                    {nomorsOptions.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                {isAdmin && (
                  <Field label="Role">
                    <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value as any }))} className={inputCls}>
                      <option value="anggota">Anggota</option>
                      <option value="admin">Admin</option>
                    </select>
                  </Field>
                )}
                {!isAdmin && editId && (
                  <Field label="Username">
                    <input value={form.username} disabled className="w-full px-3 py-2 border border-gray-100 rounded-lg text-sm bg-gray-50 text-gray-400 cursor-not-allowed" />
                  </Field>
                )}
                <Field label="Alamat" className="sm:col-span-2">
                  <textarea
                    value={form.alamat}
                    onChange={e => setForm(p => ({ ...p, alamat: e.target.value }))}
                    className={`${inputCls} resize-none`}
                    rows={2}
                    placeholder="Alamat lengkap"
                  />
                </Field>
                <Field label="Latitude (Lintang)">
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={e => setForm(p => ({ ...p, latitude: e.target.value }))}
                    className={inputCls}
                    placeholder="Contoh: -2.5333"
                  />
                </Field>
                <Field label="Longitude (Bujur)">
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={e => setForm(p => ({ ...p, longitude: e.target.value }))}
                    className={inputCls}
                    placeholder="Contoh: 140.7181"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <MapPreview latitude={form.latitude} longitude={form.longitude} label={form.alamat || 'Lokasi anggota'} />
                </div>
              </div>

              {/* Anak Section */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-700 text-sm">Data Anak ({anakList.length})</h4>
                  <button
                    type="button"
                    onClick={addAnak}
                    className="flex items-center gap-1 text-xs text-blue-700 hover:text-blue-900 font-semibold border border-blue-200 hover:border-blue-400 px-2.5 py-1.5 rounded-lg transition"
                  >
                    <Plus size={13} /> Tambah Anak
                  </button>
                </div>
                <div className="space-y-2">
                  {anakList.map((a, i) => (
                    <div key={i} className="bg-gray-50 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 relative">
                      <Field label={`Anak ke-${i + 1}`}>
                        <input type="number" min={1} value={a.anak_ke}
                          onChange={e => updateAnak(i, 'anak_ke', e.target.value)}
                          className={inputCls} />
                      </Field>
                      <Field label="Nama">
                        <input value={a.nama} onChange={e => updateAnak(i, 'nama', e.target.value)}
                          className={inputCls} placeholder="Nama anak" />
                      </Field>
                      <Field label="Tgl Lahir">
                        <input type="date" value={a.tgl_lahir}
                          onChange={e => updateAnak(i, 'tgl_lahir', e.target.value)}
                          className={inputCls} />
                      </Field>
                      <Field label="Jenis Kelamin">
                        <select value={a.jenis_kelamin} onChange={e => updateAnak(i, 'jenis_kelamin', e.target.value)} className={inputCls}>
                          {GENDER_OPTIONS.map(g => <option key={g}>{g}</option>)}
                        </select>
                      </Field>
                      <button type="button" onClick={() => removeAnak(i)}
                        className="absolute top-2 right-2 text-red-400 hover:text-red-600 p-1">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-xl">{formError}</div>
              )}
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium">
                Batal
              </button>
              <button
                onClick={handleSave} disabled={saving}
                className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl transition disabled:opacity-60 flex items-center gap-2"
              >
                {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Ubah Password Modal ── */}
      {pwTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div className="flex items-center gap-2">
                <KeyRound size={18} className="text-amber-600" />
                <h3 className="font-bold text-gray-800">Ubah Password</h3>
              </div>
              <button onClick={() => setPwTarget(null)} className="text-gray-400 hover:text-gray-600">
                <X size={22} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <p className="text-sm text-gray-500">
                Anggota: <span className="font-semibold text-gray-800">{pwTarget.nama}</span>
              </p>

              {/* Old password only required when changing own password */}
              {(!isAdmin || pwTarget.id === user?.id) && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Password Lama *</label>
                  <div className="relative">
                    <input
                      type={showPw.old ? 'text' : 'password'}
                      value={pwForm.oldPassword}
                      onChange={e => setPwForm(p => ({ ...p, oldPassword: e.target.value }))}
                      className={`${inputCls} pr-10`}
                      placeholder="Masukkan password lama"
                    />
                    <button type="button" onClick={() => setShowPw(p => ({ ...p, old: !p.old }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                      {showPw.old ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Password Baru *</label>
                <div className="relative">
                  <input
                    type={showPw.new ? 'text' : 'password'}
                    value={pwForm.newPassword}
                    onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                    className={`${inputCls} pr-10`}
                    placeholder="Minimal 6 karakter"
                  />
                  <button type="button" onClick={() => setShowPw(p => ({ ...p, new: !p.new }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPw.new ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Konfirmasi Password Baru *</label>
                <div className="relative">
                  <input
                    type={showPw.confirm ? 'text' : 'password'}
                    value={pwForm.confirmPassword}
                    onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                    className={`${inputCls} pr-10`}
                    placeholder="Ulangi password baru"
                  />
                  <button type="button" onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPw.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {pwError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-xl">{pwError}</div>
              )}
              {pwSuccess && (
                <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-2 rounded-xl">{pwSuccess}</div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
              <button onClick={() => setPwTarget(null)} className="px-4 py-2 text-sm text-gray-600 font-medium">Batal</button>
              <button
                onClick={handleChangePw} disabled={pwSaving}
                className="px-6 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-xl disabled:opacity-60 flex items-center gap-2 transition"
              >
                {pwSaving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {pwSaving ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';
