create table if not exists public.jenis_surat (
  kode text primary key,
  nama text not null,
  deskripsi text not null,
  field_schema jsonb not null,
  persyaratan text[] not null default '{}',
  template_body text not null,
  constraint jenis_surat_kode_check check (kode in ('SKD', 'SKTM', 'SKU', 'SPN', 'SKL', 'SKCK'))
);

insert into public.jenis_surat (kode, nama, deskripsi, field_schema, persyaratan, template_body)
values
  (
    'SKD',
    'Surat Keterangan Domisili',
    'Menerangkan bahwa pemohon benar berdomisili di Desa Sumbermakmur.',
    $js$
    {
      "fields": [
        {"key": "keperluan", "label": "Keperluan", "type": "text", "required": true, "minLength": 5, "maxLength": 200},
        {"key": "alamat_domisili", "label": "Alamat Domisili", "type": "textarea", "required": true, "minLength": 10, "maxLength": 300, "defaultFromProfile": "alamat"},
        {"key": "lama_menetap_tahun", "label": "Lama Menetap (tahun)", "type": "number", "required": true, "min": 0, "max": 100, "integer": true}
      ]
    }
    $js$::jsonb,
    array['KTP & KK pemohon'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa {{nama_lengkap}}, NIK {{nik}}, beralamat di {{alamat}}, benar berdomisili di Desa Sumbermakmur selama {{lama_menetap_tahun}} tahun. Surat keterangan ini dibuat untuk keperluan {{keperluan}}.'
  ),
  (
    'SKTM',
    'Surat Keterangan Tidak Mampu',
    'Menerangkan kondisi ekonomi pemohon untuk keperluan bantuan atau keringanan biaya.',
    $js$
    {
      "fields": [
        {"key": "keperluan", "label": "Keperluan", "type": "text", "required": true, "minLength": 5, "maxLength": 200},
        {"key": "penghasilan_bulanan", "label": "Penghasilan Bulanan (Rp)", "type": "number", "required": true, "min": 0, "integer": true},
        {"key": "jumlah_tanggungan", "label": "Jumlah Tanggungan", "type": "number", "required": true, "min": 0, "max": 50, "integer": true},
        {"key": "status_pekerjaan", "label": "Status Pekerjaan", "type": "text", "required": true, "minLength": 3, "maxLength": 100}
      ]
    }
    $js$::jsonb,
    array['KTP & KK pemohon', 'Keterangan penghasilan'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa {{nama_lengkap}}, NIK {{nik}}, beralamat di {{alamat}}, memiliki penghasilan bulanan sebesar Rp {{penghasilan_bulanan}} dengan {{jumlah_tanggungan}} tanggungan dan status pekerjaan {{status_pekerjaan}}. Surat keterangan ini dibuat untuk keperluan {{keperluan}}.'
  ),
  (
    'SKU',
    'Surat Keterangan Usaha',
    'Menerangkan keberadaan dan jenis usaha yang dijalankan pemohon.',
    $js$
    {
      "fields": [
        {"key": "nama_usaha", "label": "Nama Usaha", "type": "text", "required": true, "minLength": 3, "maxLength": 150},
        {"key": "jenis_usaha", "label": "Jenis Usaha", "type": "text", "required": true, "minLength": 3, "maxLength": 100},
        {"key": "alamat_usaha", "label": "Alamat Usaha", "type": "textarea", "required": true, "minLength": 10, "maxLength": 300},
        {"key": "lama_usaha_tahun", "label": "Lama Usaha (tahun)", "type": "number", "required": true, "min": 0, "max": 100, "integer": true},
        {"key": "jumlah_karyawan", "label": "Jumlah Karyawan", "type": "number", "required": true, "min": 0, "max": 1000, "integer": true}
      ]
    }
    $js$::jsonb,
    array['KTP & KK pemohon', 'Keterangan usaha'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa {{nama_lengkap}}, NIK {{nik}}, beralamat di {{alamat}}, memiliki usaha bernama {{nama_usaha}} dengan jenis usaha {{jenis_usaha}} di {{alamat_usaha}} yang telah berjalan selama {{lama_usaha_tahun}} tahun dan mempekerjakan {{jumlah_karyawan}} karyawan.'
  ),
  (
    'SPN',
    'Surat Pengantar Nikah',
    'Surat pengantar untuk keperluan pendaftaran pernikahan di Kantor Urusan Agama.',
    $js$
    {
      "fields": [
        {"key": "nama_calon_pasangan", "label": "Nama Calon Pasangan", "type": "text", "required": true, "minLength": 3, "maxLength": 150},
        {"key": "nik_calon", "label": "NIK Calon Pasangan", "type": "text", "required": true, "minLength": 16, "maxLength": 16, "pattern": "^[0-9]{16}$"},
        {"key": "alamat_calon", "label": "Alamat Calon Pasangan", "type": "textarea", "required": true, "minLength": 10, "maxLength": 300},
        {"key": "tanggal_rencana_akad", "label": "Tanggal Rencana Akad", "type": "date", "required": true},
        {"key": "tempat_akad", "label": "Tempat Akad", "type": "text", "required": true, "minLength": 3, "maxLength": 150}
      ]
    }
    $js$::jsonb,
    array['KTP & KK pemohon', 'Data calon pasangan'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa {{nama_lengkap}}, NIK {{nik}}, beralamat di {{alamat}}, bermaksud melangsungkan pernikahan dengan {{nama_calon_pasangan}} (NIK {{nik_calon}}), beralamat di {{alamat_calon}}, pada tanggal {{tanggal_rencana_akad}} di {{tempat_akad}}.'
  ),
  (
    'SKL',
    'Surat Keterangan Kelahiran',
    'Menerangkan kelahiran anak untuk keperluan administrasi kependudukan.',
    $js$
    {
      "fields": [
        {"key": "nama_anak", "label": "Nama Anak", "type": "text", "required": true, "minLength": 3, "maxLength": 150},
        {"key": "jenis_kelamin", "label": "Jenis Kelamin", "type": "select", "required": true, "options": ["Laki-laki", "Perempuan"]},
        {"key": "tanggal_lahir", "label": "Tanggal Lahir", "type": "date", "required": true, "maxToday": true},
        {"key": "tempat_lahir", "label": "Tempat Lahir", "type": "text", "required": true, "minLength": 3, "maxLength": 150},
        {"key": "nama_ayah", "label": "Nama Ayah", "type": "text", "required": true, "minLength": 3, "maxLength": 150},
        {"key": "nama_ibu", "label": "Nama Ibu", "type": "text", "required": true, "minLength": 3, "maxLength": 150}
      ]
    }
    $js$::jsonb,
    array['KTP & KK orang tua', 'Keterangan lahir'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa telah lahir seorang anak bernama {{nama_anak}}, jenis kelamin {{jenis_kelamin}}, pada tanggal {{tanggal_lahir}} di {{tempat_lahir}}, dari pasangan ayah {{nama_ayah}} dan ibu {{nama_ibu}}.'
  ),
  (
    'SKCK',
    'Surat Pengantar SKCK',
    'Surat pengantar untuk pengurusan Surat Keterangan Catatan Kepolisian.',
    $js$
    {
      "fields": [
        {"key": "keperluan", "label": "Keperluan", "type": "text", "required": true, "minLength": 5, "maxLength": 200},
        {"key": "instansi_tujuan", "label": "Instansi Tujuan", "type": "text", "required": true, "minLength": 3, "maxLength": 150}
      ]
    }
    $js$::jsonb,
    array['KTP & KK pemohon', 'Persyaratan kepolisian'],
    'Yang bertanda tangan di bawah ini Kepala Desa Sumbermakmur menerangkan bahwa {{nama_lengkap}}, NIK {{nik}}, beralamat di {{alamat}}, adalah warga yang berkelakuan baik. Surat pengantar ini dibuat untuk keperluan {{keperluan}} di {{instansi_tujuan}}.'
  )
on conflict (kode) do update
set
  nama = excluded.nama,
  deskripsi = excluded.deskripsi,
  field_schema = excluded.field_schema,
  persyaratan = excluded.persyaratan,
  template_body = excluded.template_body;
