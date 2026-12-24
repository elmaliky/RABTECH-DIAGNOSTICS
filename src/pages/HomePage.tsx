import {
  Activity,
  ArrowRight,
  Bug,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Dna,
  Droplet,
  FlaskConical,
  HeartPulse,
  Layers,
  Lock,
  Microscope,
  ScanSearch,
  Shield,
  ShieldCheck,
  Stethoscope,
  TestTube2,
  Users,
} from 'lucide-react';
import type { HealthPackage, LabService, SiteSettings } from '../types/models';
import type { AppRoute } from '../components/SiteLayout';
import { SafeImage } from '../components/SafeImage';
import { formatCurrency } from '../lib/api';

export function ServiceIcon({ iconKey, className = 'w-5 h-5' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'droplet': return <Droplet className={className} strokeWidth={1.7} />;
    case 'flask': return <FlaskConical className={className} strokeWidth={1.7} />;
    case 'microscope': return <Microscope className={className} strokeWidth={1.7} />;
    case 'bug': return <Bug className={className} strokeWidth={1.7} />;
    case 'layers': return <Layers className={className} strokeWidth={1.7} />;
    case 'shield': return <Shield className={className} strokeWidth={1.7} />;
    case 'dna': return <Dna className={className} strokeWidth={1.7} />;
    case 'heart-pulse': return <HeartPulse className={className} strokeWidth={1.7} />;
    case 'test-tube': return <TestTube2 className={className} strokeWidth={1.7} />;
    case 'activity': return <Activity className={className} strokeWidth={1.7} />;
    case 'scan': return <ScanSearch className={className} strokeWidth={1.7} />;
    case 'shield-check': return <ShieldCheck className={className} strokeWidth={1.7} />;
    default: return <Stethoscope className={className} strokeWidth={1.7} />;
  }
}

interface HomePageProps {
  settings: SiteSettings;
  services: LabService[];
  packages: HealthPackage[];
  navigate: (route: AppRoute) => void;
}

export function HomePage({ settings, services, packages, navigate }: HomePageProps) {
  const featuredPackages = packages.filter((p) => p.featured).slice(0, 4);
  const displayPackages = featuredPackages.length > 0 ? featuredPackages : packages.slice(0, 4);

  const whyChooseItems = [
    {
      icon: CheckCircle2,
      title: 'Quality laboratory investigations',
      text: 'Standardised pre-analytical, analytical, and post-analytical procedures guide every specimen received.',
    },
    {
      icon: Microscope,
      title: 'Reliable and accurate results',
      text: 'Documented review checks and clear reference intervals support trustworthy clinical interpretation.',
    },
    {
      icon: Activity,
      title: 'Modern diagnostic equipment',
      text: 'Calibrated instrumentation maintained with scheduled routine internal quality checks.',
    },
    {
      icon: Users,
      title: 'Qualified laboratory professionals',
      text: 'Investigations are processed and reviewed by trained personnel operating within role-based permissions.',
    },
    {
      icon: Lock,
      title: 'Patient confidentiality',
      text: 'Records remain access-controlled and released solely to verified patients and authorised staff.',
    },
    {
      icon: Clock,
      title: 'Efficient service delivery',
      text: 'Structured sample tracking minimises delays across routine, specialised, and preventive screening panels.',
    },
    {
      icon: Stethoscope,
      title: 'Professional customer support',
      text: 'Helpful preparation guidance, clear booking updates, and accessible reception assistance.',
    },
    {
      icon: ShieldCheck,
      title: 'Commitment to quality assurance',
      text: 'Continuous monitoring, QC logs, and immutable amendment histories uphold diagnostic integrity.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Book your laboratory test',
      text: 'Choose individual investigations or a screening package online and request a preferred date and time.',
    },
    {
      num: '02',
      title: 'Visit the laboratory for sample collection',
      text: 'Arrive at our reception desk once confirmed. Our team completes respectful, sterile specimen collection.',
    },
    {
      num: '03',
      title: 'Our professionals process your sample',
      text: 'Specimens move through tracked departmental analysis, internal checks, and supervisory review.',
    },
    {
      num: '04',
      title: 'Receive your results securely',
      text: 'Once authorised and released, view, print, or download your official PDF report via the Patient Portal.',
    },
  ];

  return (
    <div className="animate-settle">
      {/* A. Hero Section */}
      <section className="relative min-h-[540px] lg:min-h-[600px] flex items-center bg-[#0B2545] overflow-hidden">
        <SafeImage
          src={settings.heroImage}
          alt="Modern clinical diagnostic laboratory at Rabtech Diagnostics and Research Centre"
          fallbackLabel="Rabtech Diagnostics Laboratory"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(6,22,41,0.92) 0%, rgba(11,37,69,0.78) 50%, rgba(11,37,69,0.38) 100%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 w-full">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-300 tracking-wide mb-4">
              {settings.businessName}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.1] tracking-tight">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {settings.heroSubtitle}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate({ page: 'book' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#061629] bg-teal-400 hover:bg-teal-300 rounded-md transition-colors whitespace-nowrap"
              >
                <CalendarCheck className="w-4 h-4" />
                Book a Test
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'services' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-md transition-colors whitespace-nowrap"
              >
                Explore Our Services
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Service Summary Strip (No fake numbers or unverified certifications) */}
      <section className="bg-[#F3F7FB] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <div className="font-mono text-lg font-semibold text-[#0B2545] tabular-nums">
              {services.length} Departments
            </div>
            <div className="text-slate-600 mt-0.5">Clinical & specialised units</div>
          </div>
          <div>
            <div className="font-mono text-lg font-semibold text-[#0B2545] tabular-nums">
              {packages.length} Packages
            </div>
            <div className="text-slate-600 mt-0.5">Preventive health screenings</div>
          </div>
          <div>
            <div className="font-mono text-lg font-semibold text-[#0B2545]">Authorised Release</div>
            <div className="text-slate-600 mt-0.5">Reviewed before portal access</div>
          </div>
          <div>
            <div className="font-mono text-lg font-semibold text-[#0B2545]">PDF & Print</div>
            <div className="text-slate-600 mt-0.5">Verified digital reports</div>
          </div>
        </div>
      </section>

      {/* B. About Our Laboratory */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-slate-200 min-h-[320px]">
            <SafeImage
              src={settings.aboutImage}
              alt="Medical laboratory professionals reviewing diagnostic specimens"
              fallbackLabel="Laboratory Team"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0D9488] mb-2">About Our Laboratory</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight leading-tight">
              {settings.aboutTitle}
            </h2>
            <p className="mt-5 text-base text-slate-600 leading-relaxed">
              {settings.aboutSummary}
            </p>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              Every diagnostic pathway at {settings.businessName} emphasises specimen integrity, clear communication with patients and referring clinicians, and disciplined confidentiality.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate({ page: 'about' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors"
              >
                Read More
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'research' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#0D9488] transition-colors"
              >
                View Research Initiatives
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* C. Our Laboratory Services (All 12) */}
      <section className="py-20 lg:py-24 bg-[#F6F8FB] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#0D9488] mb-2">Our Laboratory Services</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight">
                Comprehensive clinical diagnostic disciplines
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Select any laboratory service below to inspect sample requirements, typical turnaround times, and included investigations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'departments' })}
              className="text-sm font-semibold text-[#0B2545] hover:text-[#0D9488] inline-flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
            >
              All Departments
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc, idx) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => navigate({ page: 'service-detail', slug: svc.slug })}
                className="group text-left bg-white p-6 rounded-lg border border-slate-200 hover:border-[#0D9488] transition-colors flex flex-col justify-between min-h-[195px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="w-10 h-10 rounded-md bg-[#F3F7FB] text-[#0B2545] group-hover:bg-teal-50 group-hover:text-[#0D9488] flex items-center justify-center transition-colors">
                      <ServiceIcon iconKey={svc.iconKey} />
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')} · {svc.departmentCode}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#0B2545] group-hover:text-[#0D9488] transition-colors">
                    {svc.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {svc.shortDescription}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{svc.typicalTurnaround}</span>
                  <span className="font-semibold text-[#0B2545] group-hover:text-[#0D9488] inline-flex items-center gap-1">
                    Details <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* D. Why Choose Us */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-sm font-semibold text-[#0D9488] mb-2">Why Choose Us</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight">
              Built around accuracy, confidentiality, and patient respect
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {whyChooseItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="pt-5 border-t border-slate-200">
                  <Icon className="w-5 h-5 text-[#0D9488] mb-3" strokeWidth={1.8} />
                  <h3 className="text-base font-semibold text-[#0B2545]">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. How It Works */}
      <section className="py-20 lg:py-24 bg-[#0B2545] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-sm font-semibold text-teal-300 mb-2">How It Works</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Four clear steps from booking to verified report
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step) => (
              <div key={step.num} className="pt-6 border-t border-slate-700/80">
                <div className="font-mono text-2xl font-semibold text-teal-400 tabular-nums mb-4">
                  {step.num}
                </div>
                <h3 className="text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* F. Featured Health Packages */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#0D9488] mb-2">Health Packages</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight">
                Featured screening panels for preventive care
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Thoughtfully grouped diagnostic investigations with transparent pricing managed directly by the centre.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'packages' })}
              className="text-sm font-semibold text-[#0B2545] hover:text-[#0D9488] inline-flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
            >
              View All {packages.length} Packages
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between p-6 rounded-lg border border-slate-200 bg-[#FBFDFE] hover:border-[#0B2545]/40 transition-colors"
              >
                <div>
                  <div className="text-xs text-slate-500 font-medium">
                    {pkg.category} · {pkg.turnaround}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[#0B2545]">{pkg.name}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{pkg.summary}</p>
                  <div className="mt-5 font-mono text-2xl font-semibold text-[#0B2545] tabular-nums">
                    {formatCurrency(pkg.price, settings.currencySymbol)}
                  </div>
                  <ul className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-700">
                    {pkg.includedTests.slice(0, 4).map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))}
                    {pkg.includedTests.length > 4 && (
                      <li className="text-slate-500 pl-5">
                        + {pkg.includedTests.length - 4} more included investigations
                      </li>
                    )}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'book', preselectPackageId: pkg.id })}
                  className="mt-6 w-full py-2.5 px-4 text-sm font-semibold text-[#0B2545] bg-white border border-slate-300 hover:bg-[#0B2545] hover:text-white hover:border-[#0B2545] rounded-md transition-colors"
                >
                  Book Package
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. Call to Action */}
      <section className="py-20 bg-[#F3F7FB] border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight">
            Schedule your laboratory investigation with confidence
          </h2>
          <p className="mt-4 text-base text-slate-600 max-w-2xl mx-auto">
            Submit an appointment request online in minutes or sign in to the Patient Portal to access released laboratory reports securely.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'book' })}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors"
            >
              Book a Test
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'patient-portal' })}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B2545] bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
            >
              Access Patient Portal
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
