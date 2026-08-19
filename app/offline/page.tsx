export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6 text-center">
      <h1 className="text-2xl font-bold mb-2">Anda Sedang Offline</h1>
      <p className="text-slate-400 max-w-sm">
        Koneksi internet tidak tersedia. Silakan periksa jaringan Wi-Fi atau data seluler Anda untuk melanjutkan ke Portal SSB.
      </p>
    </div>
  );
}
