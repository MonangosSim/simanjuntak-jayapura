import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, EyeOff, LogIn } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Username dan password harus diisi.');
      return;
    }
    setLoading(true);
    setError('');
    const result = await login(username, password);
    if (result.error) setError(result.error);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#E3F2FD' }}>
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full blur-3xl" style={{ backgroundColor: '#BBDEFB', opacity: 0.6 }} />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full blur-3xl" style={{ backgroundColor: '#90CAF9', opacity: 0.4 }} />
      </div>

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-8 py-10 text-center" style={{ background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)' }}>
            <div className="flex justify-center mb-4">
              <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-lg overflow-hidden flex items-center justify-center">
                <img
                  src="/images/psssi.jpg"
                  alt="Logo PSSSI"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <h1 className="text-white text-2xl font-bold tracking-wide">PSSSI</h1>
            <p className="text-blue-200 text-sm mt-1 font-medium">
              Persatuan Simanjuntak Se-Indonesia
            </p>
            <div className="mt-3 h-px w-24 mx-auto" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} />
            <p className="text-blue-100 text-xs mt-3">
              Komunitas Kumpulan Marga Simanjuntak
            </p>
          </div>

          {/* Form */}
          <div className="px-8 py-8">
            <h2 className="text-gray-800 text-xl font-bold mb-1">Selamat Datang</h2>
            <p className="text-gray-500 text-sm mb-6">Silakan masuk ke akun Anda</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition bg-gray-50 focus:bg-white"
                  style={{ '--tw-ring-color': '#1565C0' } as any}
                  onFocus={e => e.target.style.boxShadow = '0 0 0 2px #1565C0'}
                  onBlur={e => e.target.style.boxShadow = ''}
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none transition bg-gray-50 focus:bg-white"
                    onFocus={e => e.target.style.boxShadow = '0 0 0 2px #1565C0'}
                    onBlur={e => e.target.style.boxShadow = ''}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                style={{ background: loading ? '#1565C0' : 'linear-gradient(135deg, #1976D2 0%, #0D47A1 100%)', boxShadow: '0 4px 14px rgba(21,101,192,0.3)' }}
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogIn size={18} />
                )}
                {loading ? 'Memverifikasi...' : 'Masuk'}
              </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-6">
              &copy; {new Date().getFullYear()} PSSSI &mdash; Marga Simanjuntak
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
