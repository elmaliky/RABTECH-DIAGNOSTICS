import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  FlaskConical,
  Globe,
  History,
  KeyRound,
  LogOut,
  Menu,
  Search,
  Settings2,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type {
  AnalyticsSummary,
  ArticleItem,
  AuditLog,
  AuthUser,
  Booking,
  BookingStatus,
  ContactMessage,
  HealthPackage,
  LabOrder,
  LabService,
  LabTest,
  NotificationItem,
  PatientRecord,
  QCRecord,
  ResearchItem,
  SiteSettings,
  StaffMember,
  StaffPermission,
  StaffRole,
} from '../types/models';
import { apiRequest, formatCurrency, formatDate, formatDateTime, getAuthToken } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { AnalyticsSection } from '../components/dashboard/AnalyticsSection';
import { LabWorkflowSection } from '../components/dashboard/LabWorkflowSection';
import { WebsiteManagementSection } from '../components/dashboard/WebsiteManagementSection';

interface WorkspacePayload {
  user: AuthUser;
  settings: SiteSettings;
  services: LabService[];
  tests: LabTest[];
  packages: HealthPackage[];
  notifications: NotificationItem[];
  patients?: PatientRecord[];
  bookings?: Booking[];
  orders?: LabOrder[];
  qcRecords?: QCRecord[];
  staff?: StaffMember[];
  research?: ResearchItem[];
  articles?: ArticleItem[];
  messages?: ContactMessage[];
  analytics?: AnalyticsSummary;
  auditLogs?: AuditLog[];
}

interface DashboardWorkspaceProps {
  user: AuthUser;
  onLogout: () => void;
  onGoPublic: () => void;
  onSiteSettingsUpdated: (settings: SiteSettings) => void;
}

type SectionKey =
  | 'analytics'
  | 'bookings'
  | 'patients'
  | 'lab'
  | 'tests'
  | 'staff'
  | 'website'
  | 'audit'
  | 'security';

export function DashboardWorkspace({
  user,
  onLogout,
  onGoPublic,
  onSiteSettingsUpdated,
}: DashboardWorkspaceProps) {
  const can = useCallback(
    (perm: StaffPermission) => user.role === 'admin' || user.permissions.includes(perm),
    [user]
  );

  const defaultSection: SectionKey = can('analytics:view')
    ? 'analytics'
    : can('specimens:manage') || can('results:enter')
    ? 'lab'
    : can('bookings:manage')
    ? 'bookings'
    : 'patients';

  const [section, setSection] = useState<SectionKey>(defaultSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Patient search & registration
  const [patientSearch, setPatientSearch] = useState('');
  const [newPatName, setNewPatName] = useState('');
  const [newPatEmail, setNewPatEmail] = useState('');
  const [newPatPhone, setNewPatPhone] = useState('');
  const [newPatDob, setNewPatDob] = useState('');
  const [newPatGender, setNewPatGender] = useState('Female');
  const [createdTempPass, setCreatedTempPass] = useState<string | null>(null);

  // Booking reschedule modal
  const [rescheduleBooking, setRescheduleBooking] = useState<Booking | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [reschedNote, setReschedNote] = useState('');

  // New test form
  const [tstCode, setTstCode] = useState('');
  const [tstName, setTstName] = useState('');
  const [tstDeptId, setTstDeptId] = useState('');
  const [tstSpecimen, setTstSpecimen] = useState('Serum (SST)');
  const [tstUnit, setTstUnit] = useState('');
  const [tstRef, setTstRef] = useState('');
  const [tstPrice, setTstPrice] = useState('');

  // Staff registration
  const [stfName, setStfName] = useState('');
  const [stfUserId, setStfUserId] = useState('');
  const [stfEmail, setStfEmail] = useState('');
  const [stfRole, setStfRole] = useState<StaffRole>('scientist');
  const [stfDesignation, setStfDesignation] = useState('');
  const [stfDeptId, setStfDeptId] = useState('all');
  const [stfPassword, setStfPassword] = useState('');

  // Password change
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await apiRequest<WorkspacePayload>('/api/staff/workspace');
      setData(res);
      onSiteSettingsUpdated(res.settings);
      if (!tstDeptId && res.services.length > 0) {
        setTstDeptId(res.services[0].id);
      }
    } catch (err) {
      notify((err as Error).message, true);
    } finally {
      setLoading(false);
    }
  }, [notify, onSiteSettingsUpdated, tstDeptId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const navItems: Array<{ key: SectionKey; label: string; icon: typeof BarChart3; visible: boolean }> = [
    { key: 'analytics', label: 'Reports & Analytics', icon: BarChart3, visible: can('analytics:view') },
    { key: 'bookings', label: 'Appointments', icon: Calendar, visible: can('bookings:manage') },
    { key: 'patients', label: 'Patients', icon: Users, visible: can('patients:read') },
    {
      key: 'lab',
      label: 'Specimens, Results & QC',
      icon: FlaskConical,
      visible: can('specimens:manage') || can('results:enter') || can('qc:manage'),
    },
    { key: 'tests', label: 'Test Catalogue', icon: Settings2, visible: can('tests:manage') },
    { key: 'staff', label: 'Staff & Roles', icon: Shield, visible: can('staff:manage') },
    { key: 'website', label: 'Website Management', icon: Globe, visible: can('website:manage') },
    { key: 'audit', label: 'Audit Trail & Backup', icon: History, visible: can('audit:view') },
    { key: 'security', label: 'Account Security', icon: KeyRound, visible: true },
  ];

  const handleBookingUpdate = async (id: string, status: BookingStatus, adminNote?: string) => {
    try {
      await apiRequest(`/api/staff/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNote }),
      });
      notify(`Appointment updated to ${status}.`);
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleRescheduleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduleBooking) return;
    try {
      await apiRequest(`/api/staff/bookings/${rescheduleBooking.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'rescheduled',
          preferredDate: reschedDate,
          preferredTime: reschedTime,
          adminNote: reschedNote,
        }),
      });
      notify(`Appointment ${rescheduleBooking.reference} rescheduled.`);
      setRescheduleBooking(null);
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleCreatePatient = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ patient: PatientRecord; temporaryPassword?: string }>(
        '/api/staff/patients',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: newPatName,
            email: newPatEmail,
            phone: newPatPhone,
            dateOfBirth: newPatDob,
            gender: newPatGender,
          }),
        }
      );
      setNewPatName('');
      setNewPatEmail('');
      setNewPatPhone('');
      setNewPatDob('');
      if (res.temporaryPassword) {
        setCreatedTempPass(`Patient ${res.patient.patientCode} created. Initial portal password: ${res.temporaryPassword}`);
      }
      notify(`Registered patient ${res.patient.patientCode}.`);
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleCreateTest = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/tests', {
        method: 'POST',
        body: JSON.stringify({
          code: tstCode,
          name: tstName,
          departmentId: tstDeptId,
          specimenType: tstSpecimen,
          unit: tstUnit,
          referenceInterval: tstRef,
          price: Number(tstPrice),
          active: true,
        }),
      });
      setTstCode('');
      setTstName('');
      setTstUnit('');
      setTstRef('');
      setTstPrice('');
      notify('New laboratory investigation added.');
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/members', {
        method: 'POST',
        body: JSON.stringify({
          fullName: stfName,
          userId: stfUserId,
          email: stfEmail,
          role: stfRole,
          designation: stfDesignation,
          departmentId: stfDeptId,
          password: stfPassword,
        }),
      });
      setStfName('');
      setStfUserId('');
      setStfEmail('');
      setStfDesignation('');
      setStfPassword('');
      notify('Staff account registered with role permissions.');
      await loadWorkspace();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/staff/backup', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Backup export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rabtech-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Backup downloaded safely (password hashes excluded).');
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleDownloadSourceZip = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/staff/export-source', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Source code export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rabtech-diagnostics-source-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Source code ZIP downloaded (excludes secrets, node_modules, and runtime data).');
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      notify('Password updated.');
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const visiblePatients = (data?.patients || []).filter(
    (p) =>
      p.fullName.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.patientCode.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.email.toLowerCase().includes(patientSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0B2545] text-slate-200 flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <button
            type="button"
            onClick={onGoPublic}
            className="flex items-center gap-2.5 text-left"
          >
            <BrandLogo logoUrl={data?.settings.logoUrl} size={30} variant="light" />
            <span className="font-display font-bold text-sm text-white truncate">
              {data?.settings.shortName || 'Rabtech'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-slate-800/80 text-xs">
          <div className="text-white font-semibold truncate">{user.fullName}</div>
          <div className="text-teal-300 capitalize mt-0.5">{user.designation || user.role}</div>
          <div className="text-slate-400 font-mono mt-0.5">ID: {user.userId}</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems
            .filter((n) => n.visible)
            .map((item) => {
              const Icon = item.icon;
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSection(item.key);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? 'bg-teal-500/15 text-teal-300'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-1">
          <button
            type="button"
            onClick={onGoPublic}
            className="w-full text-left px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-md"
          >
            ← View Public Website
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-red-300 hover:bg-white/5 rounded-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-md"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-[#0B2545]">
              {user.role === 'admin' ? 'Administrator Dashboard' : 'Laboratory Staff Dashboard'}
            </div>
          </div>
          <div className="text-xs text-slate-500 hidden sm:block">
            Role: <span className="font-semibold text-slate-700 capitalize">{user.role}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {toast && (
            <div
              className={`mb-6 px-4 py-3 rounded-md border text-sm ${
                toast.isError
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-teal-50 border-teal-200 text-teal-900'
              }`}
            >
              {toast.msg}
            </div>
          )}

          {loading || !data ? (
            <div className="py-20 text-center text-sm text-slate-500">
              Loading workspace...
            </div>
          ) : (
            <>
              {/* Analytics */}
              {section === 'analytics' && data.analytics && (
                <AnalyticsSection analytics={data.analytics} settings={data.settings} />
              )}

              {/* Appointments */}
              {section === 'bookings' && data.bookings && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B2545]">Appointment Management</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Review incoming requests, confirm slots, reschedule, cancel, or mark completed.
                    </p>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-3 px-4 font-semibold">Reference</th>
                          <th className="py-3 px-4 font-semibold">Patient</th>
                          <th className="py-3 px-4 font-semibold">Package / Tests</th>
                          <th className="py-3 px-4 font-semibold">Date & Time</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-4 font-mono font-semibold text-[#0B2545]">
                              {b.reference}
                              {b.isDemoRecord && (
                                <div className="text-[11px] font-sans font-normal text-slate-400">Demo</div>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-slate-900">{b.patientName}</div>
                              <div className="text-xs text-slate-500">{b.phone} · {b.email}</div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">
                              {b.packageName && <div className="font-medium">{b.packageName}</div>}
                              {b.testNames.length > 0 && (
                                <div className="text-xs text-slate-500">{b.testNames.join(', ')}</div>
                              )}
                              <div className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                                {formatCurrency(b.estimatedAmount, data.settings.currencySymbol)}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                              {formatDate(b.preferredDate)} · {b.preferredTime}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold capitalize">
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
                            <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                              {b.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => handleBookingUpdate(b.id, 'approved')}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0B2545] rounded"
                                >
                                  Approve
                                </button>
                              )}
                              {b.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => handleBookingUpdate(b.id, 'completed')}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0D9488] rounded"
                                >
                                  Complete
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleBooking(b);
                                  setReschedDate(b.preferredDate);
                                  setReschedTime(b.preferredTime);
                                  setReschedNote(b.adminNote || '');
                                }}
                                className="text-xs font-semibold text-[#0B2545] hover:underline"
                              >
                                Reschedule
                              </button>
                              {b.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => handleBookingUpdate(b.id, 'cancelled')}
                                  className="text-xs font-semibold text-red-600 hover:underline"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Patients */}
              {section === 'patients' && data.patients && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-[#0B2545]">Patient Management</h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Confidential directory of registered patients.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        placeholder="Search name, ID, or email..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                  </div>

                  {createdTempPass && (
                    <div className="p-4 bg-teal-50 border border-teal-200 text-teal-900 text-sm rounded-md font-mono">
                      {createdTempPass}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {can('patients:write') && (
                      <form
                        onSubmit={handleCreatePatient}
                        className="lg:col-span-4 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
                      >
                        <h3 className="text-sm font-bold text-[#0B2545]">Register New Patient</h3>
                        <input
                          type="text"
                          required
                          placeholder="Full Name"
                          value={newPatName}
                          onChange={(e) => setNewPatName(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Email Address"
                          value={newPatEmail}
                          onChange={(e) => setNewPatEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Phone Number"
                          value={newPatPhone}
                          onChange={(e) => setNewPatPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="date"
                            value={newPatDob}
                            onChange={(e) => setNewPatDob(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                          />
                          <select
                            value={newPatGender}
                            onChange={(e) => setNewPatGender(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                          >
                            <option>Female</option>
                            <option>Male</option>
                            <option>Other</option>
                            <option>Prefer not to say</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
                        >
                          Register Patient
                        </button>
                      </form>
                    )}

                    <div
                      className={`${
                        can('patients:write') ? 'lg:col-span-8' : 'lg:col-span-12'
                      } border border-slate-200 rounded-lg bg-white overflow-x-auto`}
                    >
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                            <th className="py-3 px-4 font-semibold">Patient ID</th>
                            <th className="py-3 px-4 font-semibold">Name</th>
                            <th className="py-3 px-4 font-semibold">Contact</th>
                            <th className="py-3 px-4 font-semibold">Gender / DOB</th>
                            <th className="py-3 px-4 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {visiblePatients.map((p) => (
                            <tr key={p.id}>
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B2545]">
                                {p.patientCode}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-900">
                                {p.fullName}
                                {p.isDemoRecord && (
                                  <span className="ml-1.5 text-[11px] text-slate-400">(Demo)</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600">
                                <div>{p.email}</div>
                                <div className="tabular-nums">{p.phone}</div>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                                {p.gender} · {p.dateOfBirth || '—'}
                              </td>
                              <td className="py-3 px-4 text-right text-xs font-semibold">
                                <span className={p.active ? 'text-teal-700' : 'text-slate-400'}>
                                  {p.active ? 'Active' : 'Disabled'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Lab Workflow */}
              {section === 'lab' && (
                <LabWorkflowSection
                  user={user}
                  settings={data.settings}
                  services={data.services}
                  tests={data.tests}
                  patients={data.patients || []}
                  orders={data.orders || []}
                  qcRecords={data.qcRecords || []}
                  onRefresh={loadWorkspace}
                  notify={notify}
                />
              )}

              {/* Tests Catalogue */}
              {section === 'tests' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B2545]">Test Catalogue Management</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Add laboratory investigations, manage reference intervals, units, fees, and availability.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleCreateTest}
                      className="lg:col-span-4 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
                    >
                      <h3 className="text-sm font-bold text-[#0B2545]">Add New Investigation</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Code (e.g. CHEM-08)"
                          value={tstCode}
                          onChange={(e) => setTstCode(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                        />
                        <input
                          type="number"
                          required
                          min="0"
                          placeholder="Price"
                          value={tstPrice}
                          onChange={(e) => setTstPrice(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Investigation name"
                        value={tstName}
                        onChange={(e) => setTstName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <select
                        value={tstDeptId}
                        onChange={(e) => setTstDeptId(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        {data.services.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Specimen type"
                        value={tstSpecimen}
                        onChange={(e) => setTstSpecimen(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Unit (e.g. mmol/L)"
                          value={tstUnit}
                          onChange={(e) => setTstUnit(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="Ref. interval"
                          value={tstRef}
                          onChange={(e) => setTstRef(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
                      >
                        Add Investigation
                      </button>
                    </form>

                    <div className="lg:col-span-8 border border-slate-200 rounded-lg bg-white overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                            <th className="py-3 px-4 font-semibold">Code / Test</th>
                            <th className="py-3 px-4 font-semibold">Reference / Unit</th>
                            <th className="py-3 px-4 font-semibold text-right">Fee</th>
                            <th className="py-3 px-4 font-semibold text-right">Toggle</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {data.tests.map((t) => (
                            <tr key={t.id}>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-900">{t.name}</div>
                                <div className="text-xs font-mono text-slate-400">
                                  {t.code} · {t.category}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs font-mono text-slate-600 tabular-nums">
                                {t.referenceInterval || '—'} {t.unit}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-[#0B2545] tabular-nums">
                                {formatCurrency(t.price, data.settings.currencySymbol)}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiRequest(`/api/staff/tests/${t.id}`, {
                                      method: 'PUT',
                                      body: JSON.stringify({ active: !t.active }),
                                    });
                                    notify(`${t.name} ${!t.active ? 'activated' : 'deactivated'}.`);
                                    await loadWorkspace();
                                  }}
                                  className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                                    t.active
                                      ? 'text-teal-700 border-teal-200 bg-teal-50/50'
                                      : 'text-slate-500 border-slate-200 bg-slate-50'
                                  }`}
                                >
                                  {t.active ? 'Active' : 'Inactive'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Staff Management */}
              {section === 'staff' && data.staff && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B2545]">Staff & Role Management</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Register laboratory professionals and control role-based permissions across the system.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleCreateStaff}
                      className="lg:col-span-4 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
                    >
                      <h3 className="text-sm font-bold text-[#0B2545]">Register Staff Account</h3>
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={stfName}
                        onChange={(e) => setStfName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="User ID"
                          value={stfUserId}
                          onChange={(e) => setStfUserId(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                        />
                        <select
                          value={stfRole}
                          onChange={(e) => setStfRole(e.target.value as StaffRole)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          <option value="scientist">Lab Scientist</option>
                          <option value="technician">Lab Technician</option>
                          <option value="receptionist">Receptionist</option>
                          <option value="supervisor">Supervisor</option>
                          <option value="admin">Administrator</option>
                        </select>
                      </div>
                      <input
                        type="email"
                        required
                        placeholder="Work Email"
                        value={stfEmail}
                        onChange={(e) => setStfEmail(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        placeholder="Designation"
                        value={stfDesignation}
                        onChange={(e) => setStfDesignation(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <select
                        value={stfDeptId}
                        onChange={(e) => setStfDeptId(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        <option value="all">All Departments</option>
                        {data.services.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Initial password (8+ chars)"
                        value={stfPassword}
                        onChange={(e) => setStfPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
                      >
                        Create Staff Account
                      </button>
                    </form>

                    <div className="lg:col-span-8 border border-slate-200 rounded-lg bg-white overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                            <th className="py-3 px-4 font-semibold">Staff Member</th>
                            <th className="py-3 px-4 font-semibold">User ID</th>
                            <th className="py-3 px-4 font-semibold">Role</th>
                            <th className="py-3 px-4 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {data.staff.map((s) => (
                            <tr key={s.id}>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-900">{s.fullName}</div>
                                <div className="text-xs text-slate-500">{s.designation} · {s.email}</div>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-slate-700">{s.userId}</td>
                              <td className="py-3 px-4 text-xs font-semibold capitalize text-[#0B2545]">
                                {s.role}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {s.id === user.id ? (
                                  <span className="text-xs text-teal-700 font-semibold">Current</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await apiRequest(`/api/staff/members/${s.id}`, {
                                        method: 'PUT',
                                        body: JSON.stringify({ active: !s.active }),
                                      });
                                      notify(`${s.userId} ${!s.active ? 'activated' : 'deactivated'}.`);
                                      await loadWorkspace();
                                    }}
                                    className="text-xs font-semibold px-2.5 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                                  >
                                    {s.active ? 'Active' : 'Inactive'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Website Management */}
              {section === 'website' && (
                <WebsiteManagementSection
                  settings={data.settings}
                  packages={data.packages}
                  articles={data.articles || []}
                  research={data.research || []}
                  messages={data.messages || []}
                  onRefresh={loadWorkspace}
                  notify={notify}
                />
              )}

              {/* Audit Logs & Backup */}
              {section === 'audit' && data.auditLogs && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-[#0B2545]">Audit Trail & Data Backup</h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Chronological record of logins, bookings, result entries, amendments, approvals, and configuration changes.
                      </p>
                    </div>
                    {user.role === 'admin' && (
                      <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={handleDownloadSourceZip}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Source Code (ZIP)
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadBackup}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download JSON Backup
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-lg bg-white overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F6F8FB] border-b border-slate-200 text-slate-500">
                          <th className="py-3 px-4 font-semibold">Timestamp</th>
                          <th className="py-3 px-4 font-semibold">Actor</th>
                          <th className="py-3 px-4 font-semibold">Action</th>
                          <th className="py-3 px-4 font-semibold">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                              {log.actorName} <span className="text-slate-400 capitalize">({log.actorRole})</span>
                            </td>
                            <td className="py-3 px-4 font-mono text-[#0B2545] whitespace-nowrap">
                              {log.action}
                            </td>
                            <td className="py-3 px-4 text-slate-600">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Account Security */}
              {section === 'security' && (
                <form
                  onSubmit={handleChangePassword}
                  className="max-w-md p-6 rounded-lg border border-slate-200 bg-white space-y-4"
                >
                  <h2 className="text-lg font-bold text-[#0B2545]">Change Account Password</h2>
                  <p className="text-xs text-slate-500">
                    Passwords are stored using salted scrypt hashing and verified strictly on the server.
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currPass}
                      onChange={(e) => setCurrPass(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      New Password (8+ characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      {/* Reschedule Modal */}
      {rescheduleBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-white w-full max-w-md rounded-xl border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-[#0B2545]">
              Reschedule {rescheduleBooking.reference}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Date</label>
              <input
                type="date"
                required
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Time</label>
              <input
                type="time"
                required
                value={reschedTime}
                onChange={(e) => setReschedTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Note for Patient</label>
              <input
                type="text"
                value={reschedNote}
                onChange={(e) => setReschedNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleBooking(null)}
                className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
