import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import type { AuthUser, SiteSettings } from '../types/models';
import { BrandLogo } from '../components/BrandLogo';
import { apiRequest } from '../lib/api';

interface StaffLoginPageProps {
  settings: SiteSettings;
  onAuthSuccess: (token: string, user: AuthUser) => void;
}

export function StaffLoginPage({ settings, onAuthSuccess }: StaffLoginPageProps) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: userId, password, portal: 'staff' }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-settle py-16 px-4 sm:px-6 max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <BrandLogo logoUrl={settings.logoUrl} size={48} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
          Staff & Administrator Sign In
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Authorised access for laboratory scientists, technicians, receptionists, supervisors, and centre administrators.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-4"
      >
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            User ID or Work Email
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="Enter assigned User ID"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Password
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] disabled:opacity-60 rounded-md transition-colors"
        >
          <Lock className="w-4 h-4" />
          {busy ? 'Authenticating...' : 'Sign In'}
        </button>
      </form>

      <p className="mt-5 text-xs text-center text-slate-500 leading-relaxed">
        All staff sign-ins, specimen registrations, result edits, and report authorisations are recorded in the centre audit log.
      </p>
    </div>
  );
}
