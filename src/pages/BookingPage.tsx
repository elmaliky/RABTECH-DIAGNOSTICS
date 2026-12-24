import { useState, useMemo, type FormEvent } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Info, Search } from 'lucide-react';
import type { AuthUser, HealthPackage, LabTest, SiteSettings } from '../types/models';
import type { AppRoute } from '../components/SiteLayout';
import { apiRequest, formatCurrency, formatDate } from '../lib/api';

interface BookingPageProps {
  settings: SiteSettings;
  tests: LabTest[];
  packages: HealthPackage[];
  user: AuthUser | null;
  preselectPackageId?: string;
  preselectTestId?: string;
  navigate: (r: AppRoute) => void;
}

const TIME_SLOTS = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00',
  '10:30', '11:00', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30',
];

interface SubmittedConfirmation {
  reference: string;
  status: string;
  preferredDate: string;
  preferredTime: string;
  packageName?: string;
  testNames: string[];
  estimatedAmount: number;
  patientName: string;
  email: string;
}

export function BookingPage({
  settings,
  tests,
  packages,
  user,
  preselectPackageId,
  preselectTestId,
  navigate,
}: BookingPageProps) {
  const [selectedPackageId, setSelectedPackageId] = useState(preselectPackageId || '');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>(
    preselectTestId ? [preselectTestId] : []
  );
  const [testSearch, setTestSearch] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [preferredTime, setPreferredTime] = useState('09:00');
  const [patientName, setPatientName] = useState(user?.role === 'patient' ? user.fullName : '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.role === 'patient' ? user.email : '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<SubmittedConfirmation | null>(null);

  const activeTests = useMemo(
    () =>
      tests.filter(
        (t) =>
          t.active &&
          (t.name.toLowerCase().includes(testSearch.toLowerCase()) ||
            t.category.toLowerCase().includes(testSearch.toLowerCase()) ||
            t.code.toLowerCase().includes(testSearch.toLowerCase()))
      ),
    [tests, testSearch]
  );

  const selectedPackage = packages.find((p) => p.id === selectedPackageId);
  const selectedTests = tests.filter((t) => selectedTestIds.includes(t.id));
  const estimatedTotal =
    (selectedPackage?.price ?? 0) + selectedTests.reduce((s, t) => s + t.price, 0);

  const toggleTest = (id: string) => {
    setSelectedTestIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedPackageId && selectedTestIds.length === 0) {
      setError('Please select a health package or at least one laboratory test.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ booking: SubmittedConfirmation }>('/api/public/bookings', {
        method: 'POST',
        body: JSON.stringify({
          patientName,
          phone,
          email,
          packageId: selectedPackageId || undefined,
          testIds: selectedTestIds,
          preferredDate,
          preferredTime,
          notes,
        }),
      });
      setConfirmation(res.booking);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="animate-settle max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="p-8 rounded-xl border border-slate-200 bg-white">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mb-5">
            <Clock className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-amber-700 mb-1">
            Status: Pending Laboratory Confirmation
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
            Booking request received
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Thank you, {confirmation.patientName}. Your request has been logged and assigned a unique reference number. <strong>Your appointment is not confirmed until our laboratory administrator or reception desk reviews and approves it.</strong>
          </p>

          <div className="mt-6 p-5 bg-[#F3F7FB] rounded-lg border border-slate-200 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Booking Reference</span>
              <span className="font-mono font-bold text-[#0B2545] tabular-nums">
                {confirmation.reference}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Requested Date & Time</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatDate(confirmation.preferredDate)} · {confirmation.preferredTime}
              </span>
            </div>
            {confirmation.packageName && (
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Health Package</span>
                <span className="font-medium text-slate-900 text-right">{confirmation.packageName}</span>
              </div>
            )}
            {confirmation.testNames.length > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Selected Tests</span>
                <span className="font-medium text-slate-900 text-right">
                  {confirmation.testNames.join(', ')}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
              <span className="text-slate-600 font-medium">Estimated Fee</span>
              <span className="font-mono font-bold text-[#0B2545] tabular-nums">
                {formatCurrency(confirmation.estimatedAmount, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-md bg-white border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
            <span>
              Keep your reference number handy. A notification update will be sent to{' '}
              <span className="font-medium text-slate-900">{confirmation.email}</span> (and inside your Patient Portal if registered) once your appointment is reviewed.
            </span>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'patient-portal' })}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
            >
              Open Patient Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSelectedPackageId('');
                setSelectedTestIds([]);
                setNotes('');
              }}
              className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-teal-300 font-medium mb-2">Online Test Booking</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Request a laboratory appointment
          </h1>
          <p className="mt-3 text-slate-300 max-w-2xl text-sm sm:text-base">
            Choose individual diagnostic tests or a screening package, pick a preferred date and time slot, and submit your details for confirmation by our reception team.
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        <div className="lg:col-span-8 space-y-10">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
              {error}
            </div>
          )}

          {/* Step 1: Health Package */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B2545]">
              01. Optional Health Screening Package
            </h2>
            <select
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              className="w-full px-3.5 py-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              <option value="">No package selected (choose individual tests below)</option>
              {packages
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.price, settings.currencySymbol)}
                  </option>
                ))}
            </select>
            {selectedPackage && (
              <div className="p-4 bg-[#F3F7FB] rounded-md border border-slate-200 text-xs text-slate-700">
                <div className="font-semibold text-[#0B2545] mb-1">
                  Includes: {selectedPackage.includedTests.join(', ')}
                </div>
                <div>Preparation: {selectedPackage.preparation}</div>
              </div>
            )}
          </div>

          {/* Step 2: Individual Tests */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0B2545]">
                02. Select Individual Laboratory Tests
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={testSearch}
                  onChange={(e) => setTestSearch(e.target.value)}
                  placeholder="Filter tests..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-[340px] overflow-y-auto bg-white">
              {activeTests.map((t) => {
                const checked = selectedTestIds.includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`flex items-center justify-between gap-4 px-4 py-3 cursor-pointer transition-colors ${
                      checked ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTest(t.id)}
                        className="mt-1 accent-[#0D9488] w-4 h-4 rounded"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {t.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {t.category} · {t.specimenType} · {t.turnaround}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums shrink-0">
                      {formatCurrency(t.price, settings.currencySymbol)}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Step 3: Preferred Date & Time */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B2545]">
              03. Choose Preferred Date & Time
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Appointment Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Selected Time
                </label>
                <div className="px-3.5 py-2.5 text-sm border border-slate-200 bg-slate-50 rounded-md font-mono text-[#0B2545] tabular-nums">
                  {preferredTime}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPreferredTime(slot)}
                  className={`px-3 py-2 text-xs font-mono font-medium rounded-md border transition-colors tabular-nums ${
                    preferredTime === slot
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#0D9488]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {/* Step 4: Patient Details */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B2545]">04. Your Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Relevant Booking Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Fasting status, referring clinician, accessibility needs, or cycle day for hormonal assays..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>
        </div>

        {/* Sticky Booking Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 p-6 rounded-lg border border-slate-200 bg-[#F6F8FB] space-y-5">
          <div className="flex items-center gap-2 font-bold text-[#0B2545] text-lg">
            <CalendarCheck className="w-5 h-5 text-[#0D9488]" />
            Request Summary
          </div>

          <div className="space-y-2.5 text-sm border-y border-slate-200 py-4">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Preferred Date</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatDate(preferredDate)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Preferred Time</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {preferredTime}
              </span>
            </div>
            {selectedPackage && (
              <div className="pt-2 border-t border-slate-200/70 flex justify-between gap-2">
                <span className="text-slate-700">{selectedPackage.name}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(selectedPackage.price, settings.currencySymbol)}
                </span>
              </div>
            )}
            {selectedTests.map((t) => (
              <div key={t.id} className="flex justify-between gap-2 text-xs">
                <span className="text-slate-600">{t.name}</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  {formatCurrency(t.price, settings.currencySymbol)}
                </span>
              </div>
            ))}
            {!selectedPackage && selectedTests.length === 0 && (
              <div className="text-xs text-slate-500 italic">
                Select a package or test to see estimated fees.
              </div>
            )}
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-slate-700">Estimated Total</span>
            <span className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
              {formatCurrency(estimatedTotal, settings.currencySymbol)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] disabled:opacity-60 rounded-md transition-colors"
          >
            {submitting ? 'Submitting Request...' : 'Submit Booking Request'}
          </button>

          <p className="text-xs text-slate-500 leading-relaxed flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
            <span>
              Submitting sends a booking request. Your slot becomes confirmed only after review by our team.
            </span>
          </p>
        </aside>
      </form>
    </div>
  );
}
