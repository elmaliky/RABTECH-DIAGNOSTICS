import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  Bell,
  Calendar,
  Download,
  FileText,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import type {
  AuthUser,
  Booking,
  LabOrder,
  NotificationItem,
  PatientRecord,
  SiteSettings,
} from '../types/models';
import type { AppRoute } from '../components/SiteLayout';
import { apiRequest, formatCurrency, formatDate, formatDateTime } from '../lib/api';
import { downloadLabReportPdf } from '../lib/reportPdf';
import { LabReportModal } from '../components/LabReportModal';

interface ActiveOrderSummary {
  id: string;
  orderNumber: string;
  departmentName: string;
  specimenType: string;
  collectionDate: string;
  status: string;
  testNames: string[];
}

interface PatientPortalData {
  profile: PatientRecord;
  releasedOrders: LabOrder[];
  activeOrders: ActiveOrderSummary[];
  bookings: Booking[];
  notifications: NotificationItem[];
}

interface PatientPortalPageProps {
  settings: SiteSettings;
  user: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  onUserUpdated: (user: AuthUser) => void;
  navigate: (r: AppRoute) => void;
}

export function PatientPortalPage({
  settings,
  user,
  onAuthSuccess,
  onLogout,
  onUserUpdated,
  navigate,
}: PatientPortalPageProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Registration form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regGender, setRegGender] = useState('Prefer not to say');
  const [regPassword, setRegPassword] = useState('');

  // Portal state
  const [activeTab, setActiveTab] = useState<'results' | 'appointments' | 'notifications' | 'profile'>('results');
  const [data, setData] = useState<PatientPortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<LabOrder | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Profile form
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profAddress, setProfAddress] = useState('');
  const [profDob, setProfDob] = useState('');
  const [profEmergency, setProfEmergency] = useState('');

  // Password form
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PatientPortalData>('/api/patient/dashboard');
      setData(res);
      setProfName(res.profile.fullName);
      setProfPhone(res.profile.phone);
      setProfAddress(res.profile.address || '');
      setProfDob(res.profile.dateOfBirth || '');
      setProfEmergency(res.profile.emergencyContact || '');
    } catch (err) {
      setStatusMessage((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'patient') {
      loadDashboard();
    }
  }, [user, loadDashboard]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, portal: 'patient' }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/register-patient',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: regName,
            email: regEmail,
            phone: regPhone,
            dateOfBirth: regDob,
            gender: regGender,
            password: regPassword,
          }),
        }
      );
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    try {
      const res = await apiRequest<{ profile: PatientRecord; user: AuthUser }>(
        '/api/patient/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            fullName: profName,
            phone: profPhone,
            address: profAddress,
            dateOfBirth: profDob,
            emergencyContact: profEmergency,
          }),
        }
      );
      onUserUpdated(res.user);
      setStatusMessage('Personal information updated.');
      loadDashboard();
    } catch (err) {
      setStatusMessage((err as Error).message);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      setStatusMessage('Password changed successfully.');
    } catch (err) {
      setStatusMessage((err as Error).message);
    }
  };

  const markRead = async (id: string) => {
    await apiRequest(`/api/patient/notifications/${id}/read`, { method: 'POST' });
    loadDashboard();
  };

  if (user && user.role !== 'patient') {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B2545]">Signed in with a staff account</h1>
        <p className="mt-3 text-sm text-slate-600">
          You are currently signed in as {user.fullName} ({user.role}). Sign out to access a patient portal account or return to your dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(
                user.role === 'admin' ? { page: 'admin-dashboard' } : { page: 'staff-dashboard' }
              )
            }
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
          >
            Go to Dashboard
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-md"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="animate-settle py-14 px-4 sm:px-6 max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-lg bg-[#F3F7FB] text-[#0B2545] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6 text-[#0D9488]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">Patient Portal</h1>
          <p className="mt-2 text-sm text-slate-600">
            Securely access authorised laboratory reports, appointment history, and release notifications.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => { setAuthTab('login'); setAuthError(''); }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authTab === 'login' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab('register'); setAuthError(''); }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authTab === 'register' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
              {authError}
            </div>
          )}

          {authTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email, User ID, or Patient ID
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. RBT-P-1001 or email"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] disabled:opacity-60 rounded-md transition-colors"
              >
                {authBusy ? 'Signing In...' : 'Sign In to Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={regDob}
                    onChange={(e) => setRegDob(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={regGender}
                  onChange={(e) => setRegGender(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option>Prefer not to say</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password (8+ characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] disabled:opacity-60 rounded-md transition-colors mt-2"
              >
                {authBusy ? 'Creating Account...' : 'Create Patient Account'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-xs text-center text-slate-500 leading-relaxed">
          Laboratory results are strictly private and visible only after formal review and release.
        </p>
      </div>
    );
  }

  const unreadCount = data?.notifications.filter((n) => !n.read).length ?? 0;

  return (
    <div className="animate-settle max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500 font-mono">
            Patient ID: {user.patientCode}
            {user.isDemoRecord && ' · Demonstration Account'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
            {user.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'book' })}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md whitespace-nowrap"
          >
            Book New Test
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit mt-6 mb-8">
        {[
          { id: 'results', label: 'Laboratory Results', icon: FileText },
          { id: 'appointments', label: 'Appointments', icon: Calendar },
          { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
          { id: 'profile', label: 'Profile & Security', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div className="mb-6 p-3.5 bg-teal-50 border border-teal-200 text-teal-900 text-sm rounded-md">
          {statusMessage}
        </div>
      )}

      {loading && !data ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading your portal records...</div>
      ) : (
        <>
          {/* Results Tab */}
          {activeTab === 'results' && data && (
            <div className="space-y-10">
              <div>
                <h2 className="text-lg font-bold text-[#0B2545] mb-4">
                  Released & Authorised Laboratory Reports
                </h2>
                {data.releasedOrders.length === 0 ? (
                  <div className="p-8 bg-[#F6F8FB] border border-slate-200 rounded-lg text-sm text-slate-600">
                    No released laboratory reports are available yet. Reports appear here only after formal laboratory review and authorisation.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-3 px-4 font-semibold">Report Ref</th>
                          <th className="py-3 px-4 font-semibold">Department</th>
                          <th className="py-3 px-4 font-semibold">Collected</th>
                          <th className="py-3 px-4 font-semibold">Released</th>
                          <th className="py-3 px-4 font-semibold">Authorised By</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.releasedOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-4 font-mono font-semibold text-[#0B2545] tabular-nums">
                              {order.orderNumber}
                            </td>
                            <td className="py-3.5 px-4 text-slate-800">
                              {order.departmentName}
                              {order.isDemoRecord && (
                                <span className="ml-2 text-xs text-slate-400">(Demo)</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                              {formatDate(order.collectionDate)}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                              {formatDate(order.releasedAt)}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">
                              {order.authorisedBy || '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right space-x-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setViewingOrder(order)}
                                className="text-xs font-semibold text-[#0B2545] hover:text-[#0D9488]"
                              >
                                View & Print
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadLabReportPdf(order, settings)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:text-[#0B2545]"
                              >
                                <Download className="w-3.5 h-3.5" />
                                PDF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {data.activeOrders.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B2545] mb-3">
                    Investigations In Progress
                  </h2>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                    {data.activeOrders.map((ao) => (
                      <div key={ao.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                        <div>
                          <div className="font-mono font-semibold text-[#0B2545]">{ao.orderNumber}</div>
                          <div className="text-slate-600">
                            {ao.departmentName} · {ao.testNames.join(', ')}
                          </div>
                        </div>
                        <div className="text-xs font-semibold text-amber-700 capitalize">
                          {ao.status.replace('_', ' ')} (Under Review — Not Yet Released)
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Appointments Tab */}
          {activeTab === 'appointments' && data && (
            <div>
              <h2 className="text-lg font-bold text-[#0B2545] mb-4">Appointment History</h2>
              {data.bookings.length === 0 ? (
                <div className="p-8 bg-[#F6F8FB] border border-slate-200 rounded-lg text-sm text-slate-600">
                  No appointments recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-3 px-4 font-semibold">Reference</th>
                        <th className="py-3 px-4 font-semibold">Requested Service</th>
                        <th className="py-3 px-4 font-semibold">Date & Time</th>
                        <th className="py-3 px-4 font-semibold text-right">Estimate</th>
                        <th className="py-3 px-4 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#0B2545]">
                            {b.reference}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {b.packageName || b.testNames.join(', ')}
                            {b.adminNote && (
                              <div className="text-xs text-slate-500 mt-0.5">{b.adminNote}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                            {formatDate(b.preferredDate)} · {b.preferredTime}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            {formatCurrency(b.estimatedAmount, settings.currencySymbol)}
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs font-semibold capitalize">
                            <span
                              className={
                                b.status === 'approved' || b.status === 'completed'
                                  ? 'text-teal-700'
                                  : b.status === 'cancelled'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && data && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[#0B2545] mb-4">Notifications</h2>
              {data.notifications.length === 0 ? (
                <div className="p-8 bg-[#F6F8FB] border border-slate-200 rounded-lg text-sm text-slate-600">
                  No notifications yet.
                </div>
              ) : (
                data.notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-lg border flex items-start justify-between gap-4 ${
                      n.read ? 'bg-white border-slate-200' : 'bg-teal-50/60 border-teal-200'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#0B2545]">{n.title}</div>
                      <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                      <div className="text-xs text-slate-400 mt-1.5 tabular-nums">
                        {formatDateTime(n.createdAt)}
                      </div>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Profile & Security Tab */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <form
                onSubmit={handleProfileSave}
                className="p-6 rounded-lg border border-slate-200 bg-white space-y-4"
              >
                <h2 className="text-lg font-bold text-[#0B2545]">Personal Information</h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={profDob}
                      onChange={(e) => setProfDob(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={profAddress}
                    onChange={(e) => setProfAddress(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={profEmergency}
                    onChange={(e) => setProfEmergency(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
                >
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="p-6 rounded-lg border border-slate-200 bg-white space-y-4 h-fit"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0D9488]" />
                  <h2 className="text-lg font-bold text-[#0B2545]">Change Password</h2>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New Password (minimum 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {viewingOrder && (
        <LabReportModal
          order={viewingOrder}
          settings={settings}
          onClose={() => setViewingOrder(null)}
        />
      )}
    </div>
  );
}
