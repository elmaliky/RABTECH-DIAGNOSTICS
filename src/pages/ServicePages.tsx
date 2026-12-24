import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, FlaskConical, Search, ShieldCheck } from 'lucide-react';
import type { HealthPackage, LabService, LabTest, SiteSettings } from '../types/models';
import type { AppRoute } from '../components/SiteLayout';
import { SafeImage } from '../components/SafeImage';
import { ServiceIcon } from './HomePage';
import { formatCurrency } from '../lib/api';

/* ---------- About Us ---------- */
export function AboutPage({
  settings,
  navigate,
}: {
  settings: SiteSettings;
  navigate: (r: AppRoute) => void;
}) {
  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-teal-300 font-medium mb-2">About Us</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            {settings.businessName}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            {settings.tagline}
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">{settings.aboutTitle}</h2>
          <p className="text-base text-slate-600 leading-relaxed">{settings.aboutSummary}</p>
          <p className="text-base text-slate-600 leading-relaxed">{settings.aboutFull}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-slate-200">
            <div>
              <h3 className="text-base font-semibold text-[#0B2545] mb-2">Our Mission</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                To deliver accurate, timely, and confidential medical laboratory diagnostics supported by disciplined quality assurance and continuous scientific improvement.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0B2545] mb-2">Our Standards</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                We publish regulatory approvals, external accreditations, and specialist qualifications strictly when formally verified and supplied by the centre.
              </p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-lg overflow-hidden border border-slate-200 aspect-[4/3]">
            <SafeImage
              src={settings.aboutImage}
              alt="Rabtech Diagnostics laboratory specialists"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="mt-6 p-6 bg-[#F3F7FB] rounded-lg border border-slate-200 space-y-3">
            <h3 className="text-base font-semibold text-[#0B2545]">Campus Locations</h3>
            {settings.branches.map((br) => (
              <div key={br.id} className="text-sm text-slate-600">
                <div className="font-semibold text-slate-900">{br.name}</div>
                <div>{br.address}</div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">{br.phone} · {br.hours}</div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => navigate({ page: 'book' })}
              className="mt-3 w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors"
            >
              Book a Laboratory Test
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------- Our Services / Departments ---------- */
export function ServicesListPage({
  services,
  navigate,
  mode = 'services',
}: {
  services: LabService[];
  navigate: (r: AppRoute) => void;
  mode?: 'services' | 'departments';
}) {
  const [query, setQuery] = useState('');
  const filtered = services.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.shortDescription.toLowerCase().includes(query.toLowerCase()) ||
      s.keyInvestigations.some((k) => k.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sm text-teal-300 font-medium mb-2">
              {mode === 'departments' ? 'Laboratory Departments' : 'Our Services'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {mode === 'departments'
                ? 'Specialist diagnostic departments'
                : 'Clinical laboratory investigations'}
            </h1>
            <p className="mt-3 text-slate-300 max-w-2xl text-sm sm:text-base">
              Explore all {services.length} diagnostic units, specimen requirements, and key investigations available at Rabtech Diagnostics and Research Centre.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services or tests..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white text-slate-900 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            No services match "{query}". Clear your search to see all departments.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between bg-white rounded-lg border border-slate-200 overflow-hidden hover:border-[#0D9488] transition-colors"
              >
                <div>
                  <div className="aspect-[16/9] overflow-hidden border-b border-slate-100">
                    <SafeImage
                      src={svc.imageUrl}
                      alt={svc.name}
                      fallbackLabel={svc.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-mono">{svc.departmentCode}</span>
                      <span>{svc.typicalTurnaround}</span>
                    </div>
                    <h2 className="text-xl font-bold text-[#0B2545]">{svc.name}</h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {svc.shortDescription}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                      Specimen: {svc.specimenTypes.join(' · ')}
                    </div>
                  </div>
                </div>
                <div className="px-6 pb-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'service-detail', slug: svc.slug })}
                    className="flex-1 py-2 px-3 text-sm font-semibold text-[#0B2545] bg-[#F3F7FB] hover:bg-slate-200/70 rounded-md transition-colors"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'book' })}
                    className="py-2 px-3.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors"
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------- Service Detail ---------- */
export function ServiceDetailPage({
  slug,
  services,
  tests,
  settings,
  navigate,
}: {
  slug: string;
  services: LabService[];
  tests: LabTest[];
  settings: SiteSettings;
  navigate: (r: AppRoute) => void;
}) {
  const service = services.find((s) => s.slug === slug);
  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#0B2545]">Service not found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'services' })}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
        >
          Back to All Services
        </button>
      </div>
    );
  }

  const deptTests = tests.filter((t) => t.departmentId === service.id && t.active);

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate({ page: 'services' })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 hover:text-teal-200 mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Laboratory Services
          </button>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-white/10 text-teal-300 flex items-center justify-center shrink-0">
              <ServiceIcon iconKey={service.iconKey} className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-mono text-slate-300 mb-1">
                Department Code: {service.departmentCode}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{service.name}</h1>
              <p className="mt-3 text-slate-300 max-w-2xl leading-relaxed">{service.overview}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-10">
          <div>
            <h2 className="text-xl font-bold text-[#0B2545] mb-4">Key Investigations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {service.keyInvestigations.map((inv) => (
                <div
                  key={inv}
                  className="flex items-start gap-2.5 p-3.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700"
                >
                  <FlaskConical className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                  <span>{inv}</span>
                </div>
              ))}
            </div>
          </div>

          {deptTests.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#0B2545] mb-4">
                Available Online Test Catalogue
              </h2>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 px-4 font-semibold">Investigation</th>
                      <th className="py-3 px-4 font-semibold">Specimen</th>
                      <th className="py-3 px-4 font-semibold">Turnaround</th>
                      <th className="py-3 px-4 font-semibold text-right">Fee</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {deptTests.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{t.name}</div>
                          <div className="text-xs font-mono text-slate-400">{t.code}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{t.specimenType}</td>
                        <td className="py-3.5 px-4 text-slate-600">{t.turnaround}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#0B2545] tabular-nums">
                          {formatCurrency(t.price, settings.currencySymbol)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'book', preselectTestId: t.id })}
                            className="text-xs font-semibold text-[#0D9488] hover:text-[#0B2545] whitespace-nowrap"
                          >
                            Book Test →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="p-6 bg-[#F3F7FB] rounded-lg border border-slate-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B2545] mb-2">
              <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
              Clinical & Quality Note
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{service.clinicalNote}</p>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-lg overflow-hidden border border-slate-200 aspect-[4/3]">
            <SafeImage src={service.imageUrl} alt={service.name} className="w-full h-full object-cover" />
          </div>
          <div className="p-6 rounded-lg border border-slate-200 bg-white space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-500">Accepted Specimens</div>
              <div className="mt-1 text-sm text-slate-800">{service.specimenTypes.join(', ')}</div>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0D9488]" />
                Typical Turnaround
              </div>
              <div className="mt-1 text-sm font-medium text-slate-800">{service.typicalTurnaround}</div>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Patient Preparation</div>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">{service.preparation}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'book', preselectTestId: deptTests[0]?.id })}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors inline-flex items-center justify-center gap-2"
            >
              Book Investigation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}

/* ---------- Health Packages ---------- */
export function PackagesPage({
  packages,
  settings,
  navigate,
}: {
  packages: HealthPackage[];
  settings: SiteSettings;
  navigate: (r: AppRoute) => void;
}) {
  const categories = ['All', ...Array.from(new Set(packages.map((p) => p.category)))];
  const [selectedCat, setSelectedCat] = useState('All');

  const visible =
    selectedCat === 'All' ? packages : packages.filter((p) => p.category === selectedCat);

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-teal-300 font-medium mb-2">Health Packages</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Preventive diagnostic screening packages
          </h1>
          <p className="mt-3 text-slate-300 max-w-2xl">
            Curated test bundles tailored for general wellness, chronic condition monitoring, women's and men's preventive care, and workplace screening.
          </p>
        </div>
      </section>

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedCat === cat
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col justify-between p-6 rounded-lg border border-slate-200 bg-white hover:border-[#0D9488] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{pkg.category}</span>
                  <span>{pkg.turnaround}</span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-[#0B2545]">{pkg.name}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{pkg.summary}</p>
                <div className="mt-5 font-mono text-2xl font-semibold text-[#0B2545] tabular-nums">
                  {formatCurrency(pkg.price, settings.currencySymbol)}
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-700 mb-2.5">
                    Included Investigations
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {pkg.includedTests.map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  Preparation: {pkg.preparation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'book', preselectPackageId: pkg.id })}
                className="mt-6 w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors"
              >
                Book This Package
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
