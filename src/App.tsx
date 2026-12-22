import { env, isEnvConfigured } from '@/lib/env'

export default function App() {
  if (!isEnvConfigured) {
    return (
      <main className="setup-card" aria-live="polite">
        <p className="eyebrow">Layanan Administrasi Desa</p>
        <h1>Konfigurasi LADESA diperlukan</h1>
        <p>
          Salin <code>.env.example</code> menjadi <code>.env.local</code>, lalu isi URL dan anon key
          Supabase untuk menjalankan aplikasi.
        </p>
      </main>
    )
  }

  return (
    <main className="setup-card">
      <p className="eyebrow">Desa Sumbermakmur · Sukamaju · Cendana</p>
      <h1>Selamat datang di LADESA</h1>
      <p>Fondasi aplikasi siap. Halaman dan alur layanan akan ditambahkan pada task berikutnya.</p>
      <p className="connection-note">Proyek: {new URL(env.supabaseUrl).host}</p>
    </main>
  )
}
