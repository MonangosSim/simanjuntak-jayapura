import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Anak } from '@/types';
import {
  UserCircle, Plus, X, Eye, EyeOff, KeyRound, Check, Save, MapPin,
} from 'lucide-react';
import MapPreview from '@/components/MapPreview';

const TAROMBO_OPTIONS = ['Hula-Hula', 'Boru'] as const;
const SIMANJUNTAK_OPTIONS = ['Mardaup', 'Sitombuk', 'Hutabulu'] as const;
const GENDER_OPTIONS = ['Laki-laki', 'Perempuan'] as const;

type AnakForm = Omit<Anak, 'id' | 'anggota_id' | 'created_at'>;

export default function ProfilPage() {
  const { user, login } = useAuth();

  // Profile form
  const [form, setForm] = useState({
    nama_kel: '', tarombo: 'Hula-Hula' as typeof TAROMBO_OPTIONS[number],
    simanjuntak: 'Mardaup' as typeof SIMANJUNTAK_OPTIONS[number],
    alamat: '',
    latitude: '' as string, longitude: '' as string,
  });
  const [anakList, setAnakList] = useState<AnakForm[]>([]);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Password form
  const [pwForm, setPwForm] = useState({ oldPw: '', newPw: '', confirmPw: '' });
  const [showPw, setShowPw] = useState({ old: false, new_: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwError, setPwError] = useState('');

  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('anggota')
      .select('nama_kel, tarombo, simanjuntak, alamat, latitude, longitude, anak(*)')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setForm({
        nama_kel: data.nama_kel ?? '',
        tarombo: data.tarombo ?? 'Hula-Hula',
        simanjuntak: data.simanjuntak ?? 'Mardaup',
        alamat: data.alamat ?? '',
        latitude: data.latitude?.toString() ?? '',
        longitude: data.longitude?.toString() ?? '',
      });
      const anak: Anak[] = (data as any).anak ?? [];
      setAnakList(
        anak
          .sort((a, b) => a.anak_ke - b.anak_ke)
          .map(c => ({ anak_ke: c.anak_ke, nama: c.nama, tgl_lahir: c.tgl_lahir ?? '', jenis_kelamin: c.jenis_kelamin }))
      );
    }
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!form.nama_kel.trim()) { setProfileError('Nama Keluarga wajib diisi.'); return; }
    setProfileSaving(true);
    setProfileError('');

    const { error } = await supabase
      .from('anggota')
      .update({
        nama_kel: form.nama_kel, tarombo: form.tarombo, simanjuntak: form.simanjuntak, alamat: form.alamat,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
      })
      .eq('id', user!.id);

    if (error) { setProfileError(error.message); setProfileSaving(false); return; }

    // Sync anak
    await supabase.from('anak').delete().eq('anggota_id', user!.id);
    if (anakList.length > 0) {
      await supabase.from('anak').insert(
        anakList.map((a, i) => ({
          anggota_id: user!.id, anak_ke: i + 1,
          nama: a.nama, tgl_lahir: a.tgl_lahir || null, jenis_kelamin: a.jenis_kelamin,
        }))
      );
    }
    await supabase.from('anggota').update({ jumlah_anak: anakList.length }).eq('id', user!.id);

    setProfileSaving(false);
    setProfileSuccess(true);
    setTimeout(() => setProfileSuccess(false), 3000);
  };

  const handleSavePw = async () => {
    if (!pwForm.oldPw.trim()) { setPwError('Password lama wajib diisi.'); return; }
    if (pwForm.newPw.length < 6) { setPwError('Password baru minimal 6 karakter.'); return; }
    if (pwForm.newPw !== pwForm.confirmPw) { setPwError('Konfirmasi password tidak cocok.'); return; }

    setPwSaving(true);
    setPwError('');

    const { data: check } = await supabase.rpc('verify_login', {
      p_username: user!.username,
      p_password: pwForm.oldPw,
    });
    if (!check || check.length === 0) { setPwError('Password lama salah.'); setPwSaving(false); return; }

    const { error } = await supabase.from('anggota').update({ password: pwForm.newPw }).eq('id', user!.id);
    setPwSaving(false);
    if (error) { setPwError(error.message); return; }

    setPwForm({ oldPw: '', newPw: '', confirmPw: '' });
    setPwSuccess(true);
    setTimeout(() => setPwSuccess(false), 3000);
  };

  const addAnak = () =>
    setAnakList(p => [...p, { anak_ke: p.length + 1, nama: '', tgl_lahir: '', jenis_kelamin: 'Laki-laki' }]);
  const removeAnak = (i: number) => setAnakList(p => p.filter((_, idx) => idx !== i));
  const updateAnak = (i: number, field: string, value: string) =>
    setAnakList(p => p.map((a, idx) => idx === i ? { ...a, [field]: value } : a));

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-400 py-10">
        <span className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        Memuat profil...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-700 flex items-center justify-center shadow">
          <span className="text-white text-xl font-bold">{form.nama_kel.charAt(0).toUpperCase() || '?'}</span>
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">{form.nama_kel || user?.nama_kel}</h2>
          <p className="text-sm text-gray-500">No. Anggota: <span className="font-semibold text-blue-700">{user?.nomor}</span> &bull; @{user?.username}</p>
        </div>
      </div>

      {/* Data Keluarga Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50 bg-gray-50/60">
          <UserCircle size={18} className="text-blue-700" />
          <p className="font-bold text-gray-700 text-sm">Data Keluarga</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <Field label="Alamat" className="sm:col-span-2">
              <textarea
                value={form.alamat}
                onChange={e => setForm(p => ({ ...p, alamat: e.target.value }))}
                className={`${inputCls} resize-none`}
                rows={2}
                placeholder="Alamat lengkap"
              />
            </Field>

            <Field label="Latitude (Lintang)" className="sm:col-span-1">
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={e => setForm(p => ({ ...p, latitude: e.target.value }))}
                className={inputCls}
                placeholder="Contoh: -2.5333"
              />
            </Field>
            <Field label="Longitude (Bujur)" className="sm:col-span-1">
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
              <button
                type="button"
                onClick={() => {
                  if (!navigator.geolocation) return;
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      setForm(p => ({
                        ...p,
                        latitude: pos.coords.latitude.toFixed(6),
                        longitude: pos.coords.longitude.toFixed(6),
                      }));
                    },
                    () => alert('Tidak dapat mendeteksi lokasi. Pastikan izin lokasi diaktifkan.'),
                    { enableHighAccuracy: true, timeout: 10000 },
                  );
                }}
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
              >
                <MapPin className="w-4 h-4" />
                Deteksi Lokasi Saya
              </button>
            </div>
            <div className="sm:col-span-2">
              <MapPreview latitude={form.latitude} longitude={form.longitude} label={form.alamat || 'Lokasi saya'} />
            </div>
          </div>

          {/* Data Anak */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-700 text-sm">Data Anak ({anakList.length})</h4>
              <button
                onClick={addAnak}
                className="flex items-center gap-1 text-xs text-blue-700 hover:text-blue-900 font-semibold border border-blue-200 hover:border-blue-400 px-2.5 py-1.5 rounded-lg transition"
              >
                <Plus size={13} /> Tambah Anak
              </button>
            </div>
            <div className="space-y-2">
              {anakList.length === 0 && (
                <p className="text-xs text-gray-400 py-2">Belum ada data anak.</p>
              )}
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
                    <input type="date" value={a.tgl_lahir ?? ''}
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

          {profileError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-xl">{profileError}</div>
          )}

          <div className="flex items-center justify-between pt-1">
            {profileSuccess ? (
              <span className="text-sm text-green-600 font-semibold flex items-center gap-1.5 bg-green-50 border border-green-200 px-3 py-1.5 rounded-xl">
                <Check size={14} /> Data berhasil disimpan
              </span>
            ) : <span />}
            <button
              onClick={handleSaveProfile}
              disabled={profileSaving}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-60 shadow-sm"
            >
              {profileSaving
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Menyimpan...</>
                : <><Save size={15} /> Simpan Data</>}
            </button>
          </div>
        </div>
      </div>

      {/* Ubah Password Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-50 bg-gray-50/60">
          <KeyRound size={18} className="text-amber-600" />
          <p className="font-bold text-gray-700 text-sm">Ubah Password</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Password Lama *">
              <div className="relative">
                <input
                  type={showPw.old ? 'text' : 'password'}
                  value={pwForm.oldPw}
                  onChange={e => setPwForm(p => ({ ...p, oldPw: e.target.value }))}
                  className={`${inputCls} pr-9`}
                  placeholder="Password saat ini"
                />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, old: !p.old }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPw.old ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </Field>
            <Field label="Password Baru *">
              <div className="relative">
                <input
                  type={showPw.new_ ? 'text' : 'password'}
                  value={pwForm.newPw}
                  onChange={e => setPwForm(p => ({ ...p, newPw: e.target.value }))}
                  className={`${inputCls} pr-9`}
                  placeholder="Min. 6 karakter"
                />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, new_: !p.new_ }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPw.new_ ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </Field>
            <Field label="Konfirmasi Password *">
              <div className="relative">
                <input
                  type={showPw.confirm ? 'text' : 'password'}
                  value={pwForm.confirmPw}
                  onChange={e => setPwForm(p => ({ ...p, confirmPw: e.target.value }))}
                  className={`${inputCls} pr-9`}
                  placeholder="Ulangi password baru"
                />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPw.confirm ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </Field>
          </div>

          {pwError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-xl">{pwError}</div>
          )}

          <div className="flex items-center justify-between pt-1">
            {pwSuccess ? (
              <span className="text-sm text-green-600 font-semibold flex items-center gap-1.5 bg-green-50 border border-green-200 px-3 py-1.5 rounded-xl">
                <Check size={14} /> Password berhasil diubah
              </span>
            ) : <span />}
            <button
              onClick={handleSavePw}
              disabled={pwSaving}
              className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-60 shadow-sm"
            >
              {pwSaving
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Menyimpan...</>
                : <><KeyRound size={15} /> Simpan Password</>}
            </button>
          </div>
        </div>
      </div>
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
