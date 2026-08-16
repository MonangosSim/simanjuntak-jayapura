export interface Anggota {
  id: string;
  username: string;
  nama_kel: string;
  tarombo: 'Hula-Hula' | 'Boru';
  simanjuntak: 'Mardaup' | 'Sitombuk' | 'Hutabulu';
  nomor: number;
  jumlah_anak: number;
  alamat: string | null;
  latitude: number | null;
  longitude: number | null;
  role: 'admin' | 'anggota';
  created_at: string;
}

export interface AnggotaWithAnak extends Anggota {
  anak: Anak[];
}

export interface Anak {
  id: string;
  anggota_id: string;
  anak_ke: number;
  nama: string;
  tgl_lahir: string | null;
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  created_at: string;
}

export interface Iuran {
  id: string;
  anggota_id: string;
  no_anggota: number | null;
  tgl_bayar: string;        // date ISO string
  jumlah: number;
  awal_periode: string;     // date ISO string, day always 1
  created_at: string;
  anggota?: Pick<Anggota, 'nama_kel' | 'nomor'>;
}

export interface JadwalIbadah {
  id: string;
  tanggal: string;
  waktu: string;
  tempat: string;
  tema: string;
  pemimpin: string;
  keterangan: string | null;
  host_anggota_id: string | null;
  acara_tambahan: string | null;
  created_at: string;
  host?: Pick<Anggota, 'id' | 'nama_kel' | 'alamat' | 'latitude' | 'longitude'> | null;
}

export interface Pengumuman {
  id: string;
  judul: string;
  isi: string;
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  prioritas: 'Normal' | 'Penting' | 'Mendesak';
  created_by: string | null;
  created_at: string;
}
