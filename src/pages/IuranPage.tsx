import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Iuran, Anggota } from '@/types';
import {
  DollarSign, Plus, Pencil, Trash2, X, Search, CheckCircle, Clock, Filter,
} from 'lucide-react';

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const formatTgl = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

/** Returns list of {bulan (0-based), tahun} covered by a payment */
function coveredMonths(awalPeriode: string, jumlah: number, iuranPerBulan: number) {
  if (iuranPerBulan <= 0) return [];
  const bulanCount = Math.floor(jumlah / iuranPerBulan);
  const d = new Date(awalPeriode);
  const result: { bulan: number; tahun: number }[] = [];
  for (let i = 0; i < bulanCount; i++) {
    result.push({ bulan: d.getMonth(), tahun: d.getFullYear() });
    d.setMonth(d.getMonth() + 1);
  }
  return result;
}

export default function IuranPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return isAdmin ? <AdminIuranPage /> : <AnggotaIuranPage />;
}

// ─────────────────────────────────────────────────────────────
// ADMIN VIEW
// ─────────────────────────────────────────────────────────────
function AdminIuranPage() {
  const [list, setList] = useState<Iuran[]>([]);
  const [anggotaList, setAnggotaList] = useState<Pick<Anggota, 'id' | 'nama_kel' | 'nomor'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTahun, setFilterTahun] = useState(String(new Date().getFullYear()));

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => { loadData(); loadAnggota(); }, []);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('iuran')
      .select('*, anggota:anggota_id(nama_kel, nomor)')
      .order('tgl_bayar', { ascending: false });
    if (data) setList(data as Iuran[]);
    setLoading(false);
  };

  const loadAnggota = async () => {
    const { data } = await supabase
      .from('anggota')
      .select('id, nama_kel, nomor')
      .eq('role', 'anggota')
      .order('nomor');
    if (data) setAnggotaList(data);
  };

  const filtered = list.filter(i => {
    const namaMatch = (i.anggota as any)?.nama_kel?.toLowerCase().includes(search.toLowerCase()) ?? false;
    const noMatch = String((i.anggota as any)?.nomor ?? '').includes(search);
    const tahunMatch = filterTahun
      ? new Date(i.tgl_bayar).getFullYear() === Number(filterTahun)
      : true;
    return (namaMatch || noMatch) && tahunMatch;
  });

  const totalJumlah = filtered.reduce((s, i) => s + Number(i.jumlah), 0);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm());
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (i: Iuran) => {
    setEditId(i.id);
    setForm({
      anggota_id: i.anggota_id,
      tgl_bayar: i.tgl_bayar,
      jumlah: Number(i.jumlah),
      awal_periode: i.awal_periode,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus data pembayaran ini?')) return;
    await supabase.from('iuran').delete().eq('id', id);
    loadData();
  };

  const handleSave = async () => {
    if (!form.anggota_id) { setFormError('Pilih anggota terlebih dahulu.'); return; }
    if (!form.tgl_bayar) { setFormError('Tanggal bayar wajib diisi.'); return; }
    if (form.jumlah <= 0) { setFormError('Jumlah harus lebih dari 0.'); return; }
    if (!form.awal_periode) { setFormError('Awal periode wajib dipilih.'); return; }

    setSaving(true);
    setFormError('');

    const anggota = anggotaList.find(a => a.id === form.anggota_id);
    const payload = {
      anggota_id: form.anggota_id,
      no_anggota: anggota?.nomor ?? null,
      tgl_bayar: form.tgl_bayar,
      jumlah: form.jumlah,
      awal_periode: form.awal_periode + '-01',
    };

    const { error } = editId
      ? await supabase.from('iuran').update(payload).eq('id', editId)
      : await supabase.from('iuran').insert(payload);

    setSaving(false);
    if (error) { setFormError(error.message); return; }
    setShowModal(false);
    loadData();
  };

  // Build awal_periode options (months in yyyy-MM format for <input type="month">)
  const today = new Date();
  const periodeOptions = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - 12 + i, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${BULAN[d.getMonth()]} ${d.getFullYear()}`,
    };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <DollarSign size={22} className="text-blue-700" /> Data Iuran
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} transaksi</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm self-start"
        >
          <Plus size={16} /> Tambah Pembayaran
        </button>
      </div>

      {/* Summary */}
      <div className="bg-green-50 border border-green-100 rounded-2xl p-4 flex items-center gap-4">
        <CheckCircle size={22} className="text-green-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-green-800">Total Pembayaran (tampil)</p>
          <p className="text-2xl font-bold text-green-700">{formatRp(totalJumlah)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-1.5 text-sm text-gray-500">
          <Filter size={15} /> Filter:
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari anggota / no..."
            className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 w-44"
          />
        </div>
        <input
          type="number" value={filterTahun}
          onChange={e => setFilterTahun(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 w-24"
          placeholder="Tahun"
        />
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
            <DollarSign size={40} className="mx-auto mb-2 opacity-30" />
            <p>Belum ada data pembayaran</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className={th}>No</th>
                  <th className={th}>No. Anggota</th>
                  <th className={th}>Nama Keluarga</th>
                  <th className={th}>Tgl Bayar</th>
                  <th className={`${th} text-right`}>Jumlah Bayar</th>
                  <th className={th}>Awal Periode</th>
                  <th className={th}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((i, idx) => (
                  <tr key={i.id} className="hover:bg-gray-50/50 transition">
                    <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-bold text-blue-700 text-center">{(i.anggota as any)?.nomor ?? '-'}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{(i.anggota as any)?.nama_kel ?? '-'}</td>
                    <td className="px-4 py-3 text-gray-700">{i.tgl_bayar ? formatTgl(i.tgl_bayar) : '-'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-800">{formatRp(Number(i.jumlah))}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {i.awal_periode
                        ? `${BULAN[new Date(i.awal_periode).getMonth()]} ${new Date(i.awal_periode).getFullYear()}`
                        : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(i)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(i.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Pembayaran' : 'Tambah Pembayaran'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className={lbl}>No. Anggota / Nama *</label>
                <select value={form.anggota_id} onChange={e => setForm(p => ({ ...p, anggota_id: e.target.value }))} className={inputCls}>
                  <option value="">-- Pilih Anggota --</option>
                  {anggotaList.map(a => (
                    <option key={a.id} value={a.id}>No. {a.nomor} — {a.nama_kel}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={lbl}>Tgl Bayar *</label>
                <input
                  type="date" value={form.tgl_bayar}
                  onChange={e => setForm(p => ({ ...p, tgl_bayar: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={lbl}>Jumlah Bayar (Rp) *</label>
                <input
                  type="number" value={form.jumlah} min={0}
                  onChange={e => setForm(p => ({ ...p, jumlah: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={lbl}>Awal Periode *</label>
                <select value={form.awal_periode} onChange={e => setForm(p => ({ ...p, awal_periode: e.target.value }))} className={inputCls}>
                  <option value="">-- Pilih Bulan Awal --</option>
                  {periodeOptions.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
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

// ─────────────────────────────────────────────────────────────
// ANGGOTA VIEW
// ─────────────────────────────────────────────────────────────
function AnggotaIuranPage() {
  const { user } = useAuth();
  const [transaksi, setTransaksi] = useState<Iuran[]>([]);
  const [iuranPerBulan, setIuranPerBulan] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tahun, setTahun] = useState(new Date().getFullYear());

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: trx }, { data: cfg }] = await Promise.all([
      supabase.from('iuran').select('*').eq('anggota_id', user!.id).order('tgl_bayar', { ascending: false }),
      supabase.from('konfigurasi').select('nilai').eq('kunci', 'iuran_per_bulan').maybeSingle(),
    ]);
    if (trx) setTransaksi(trx as Iuran[]);
    if (cfg) setIuranPerBulan(parseInt(cfg.nilai, 10) || 0);
    setLoading(false);
  };

  // Build a set of all paid months: "yyyy-M" (0-based month)
  const paidSet = new Set<string>();
  for (const t of transaksi) {
    if (!t.awal_periode || !t.jumlah) continue;
    for (const m of coveredMonths(t.awal_periode, Number(t.jumlah), iuranPerBulan)) {
      paidSet.add(`${m.tahun}-${m.bulan}`);
    }
  }

  const availYears = Array.from(
    new Set([
      new Date().getFullYear() - 1,
      new Date().getFullYear(),
      new Date().getFullYear() + 1,
      ...transaksi.map(t => new Date(t.awal_periode).getFullYear()),
    ])
  ).sort();

  const sudahCount = BULAN.filter((_, i) => paidSet.has(`${tahun}-${i}`)).length;
  const belumCount = 12 - sudahCount;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <DollarSign size={22} className="text-blue-700" /> Iuran Saya
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Iuran per bulan: <span className="font-semibold text-gray-700">{iuranPerBulan ? formatRp(iuranPerBulan) : '—'}</span>
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-8">
          <span className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
          Memuat data...
        </div>
      ) : (
        <>
          {/* Riwayat Pembayaran */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-50 bg-gray-50/60">
              <p className="text-sm font-bold text-gray-700">Riwayat Pembayaran</p>
            </div>
            {transaksi.length === 0 ? (
              <div className="text-center py-10 text-gray-400">
                <Clock size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Belum ada transaksi pembayaran</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className={th}>No</th>
                      <th className={th}>Tgl Bayar</th>
                      <th className={`${th} text-right`}>Jumlah Bayar</th>
                      <th className={th}>Awal Periode</th>
                      <th className={th}>Cover</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {transaksi.map((t, idx) => {
                      const months = coveredMonths(t.awal_periode, Number(t.jumlah), iuranPerBulan);
                      const last = months[months.length - 1];
                      const coverLabel = months.length > 0
                        ? `${BULAN[months[0].bulan]} — ${last ? BULAN[last.bulan] + ' ' + last.tahun : ''} (${months.length} bln)`
                        : '-';
                      return (
                        <tr key={t.id} className="hover:bg-gray-50/50 transition">
                          <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                          <td className="px-4 py-3 text-gray-700">{t.tgl_bayar ? formatTgl(t.tgl_bayar) : '-'}</td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-800">{formatRp(Number(t.jumlah))}</td>
                          <td className="px-4 py-3 text-gray-700">
                            {t.awal_periode
                              ? `${BULAN[new Date(t.awal_periode).getMonth()]} ${new Date(t.awal_periode).getFullYear()}`
                              : '-'}
                          </td>
                          <td className="px-4 py-3 text-xs text-blue-700 font-medium">{coverLabel}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Status Bulanan */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50 bg-gray-50/60">
              <p className="text-sm font-bold text-gray-700">Status Bulanan</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <CheckCircle size={11} /> {sudahCount} Lunas
                </span>
                <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <Clock size={11} /> {belumCount} Belum
                </span>
                <select
                  value={tahun}
                  onChange={e => setTahun(Number(e.target.value))}
                  className="ml-1 px-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-300"
                >
                  {availYears.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {BULAN.map((b, i) => {
                const paid = paidSet.has(`${tahun}-${i}`);
                return (
                  <div
                    key={b}
                    className={`rounded-xl px-3 py-3 text-center border transition ${
                      paid
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-100'
                    }`}
                  >
                    <p className={`text-xs font-bold ${paid ? 'text-green-800' : 'text-red-700'}`}>{b}</p>
                    <div className={`mt-1.5 mx-auto w-5 h-5 rounded-full flex items-center justify-center ${
                      paid ? 'bg-green-500' : 'bg-red-300'
                    }`}>
                      {paid
                        ? <CheckCircle size={12} className="text-white" />
                        : <Clock size={11} className="text-white" />}
                    </div>
                    <p className={`text-[10px] mt-1 font-semibold ${paid ? 'text-green-600' : 'text-red-400'}`}>
                      {paid ? 'Sudah' : 'Belum'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
function emptyForm() {
  return { anggota_id: '', tgl_bayar: '', jumlah: 0, awal_periode: '' };
}

const th = 'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide';
const lbl = 'block text-xs font-semibold text-gray-600 mb-1';
const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';
