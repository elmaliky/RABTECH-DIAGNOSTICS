import { useState, useRef, useEffect, type ReactNode } from 'react';
import { ChevronDown, Menu, X, Phone, Mail, MapPin } from 'lucide-react';
import type { AuthUser, SiteSettings } from '../types/models';
import { BrandLogo } from './BrandLogo';

export type AppRoute =
  | { page: 'home' }
  | { page: 'about' }
  | { page: 'services' }
  | { page: 'service-detail'; slug: string }
  | { page: 'departments' }
  | { page: 'packages' }
  | { page: 'research' }
  | { page: 'news' }
  | { page: 'article-detail'; slug: string }
  | { page: 'contact' }
  | { page: 'book'; preselectPackageId?: string; preselectTestId?: string }
  | { page: 'patient-portal' }
  | { page: 'staff-login' }
  | { page: 'admin-dashboard' }
  | { page: 'staff-dashboard' };

interface SiteLayoutProps {
  settings: SiteSettings;
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  user: AuthUser | null;
  children: ReactNode;
}

export function SiteLayout({ settings, route, navigate, user, children }: SiteLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'services' | 'research' | 'portals' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const go = (next: AppRoute) => {
    setMobileOpen(false);
    setOpenMenu(null);
    navigate(next);
  };

  const isServicesActive =
    route.page === 'services' ||
    route.page === 'service-detail' ||
    route.page === 'departments' ||
    route.page === 'packages';
  const isResearchActive =
    route.page === 'research' || route.page === 'news' || route.page === 'article-detail';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Top Bar: Clean 3-zone header with single-line nav links & dropdowns for all 11 destinations */}
      <header
        ref={navRef}
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488] rounded"
          >
            <BrandLogo logoUrl={settings.logoUrl} size={34} />
            <span className="font-display text-[17px] font-bold tracking-tight text-[#0B2545]">
              {settings.shortName}
            </span>
          </button>

          {/* Zone 2: Primary Navigation (single line, subtle hover underline) */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => go({ page: 'home' })}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route.page === 'home'
                  ? 'border-[#0D9488] text-[#0B2545] font-semibold'
                  : 'border-transparent hover:text-[#0B2545]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => go({ page: 'about' })}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route.page === 'about'
                  ? 'border-[#0D9488] text-[#0B2545] font-semibold'
                  : 'border-transparent hover:text-[#0B2545]'
              }`}
            >
              About Us
            </button>

            {/* Services / Departments / Packages Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'services' ? null : 'services')}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isServicesActive
                    ? 'border-[#0D9488] text-[#0B2545] font-semibold'
                    : 'border-transparent hover:text-[#0B2545]'
                }`}
              >
                Diagnostics
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'services' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'services' && (
                <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-lg border border-slate-200 shadow-lg py-2 animate-settle">
                  <button
                    type="button"
                    onClick={() => go({ page: 'services' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    Our Services
                  </button>
                  <button
                    type="button"
                    onClick={() => go({ page: 'departments' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    Laboratory Departments
                  </button>
                  <button
                    type="button"
                    onClick={() => go({ page: 'packages' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    Health Packages
                  </button>
                </div>
              )}
            </div>

            {/* Research & News Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'research' ? null : 'research')}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isResearchActive
                    ? 'border-[#0D9488] text-[#0B2545] font-semibold'
                    : 'border-transparent hover:text-[#0B2545]'
                }`}
              >
                Research
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'research' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'research' && (
                <div className="absolute left-0 top-full mt-2 w-52 bg-white rounded-lg border border-slate-200 shadow-lg py-2 animate-settle">
                  <button
                    type="button"
                    onClick={() => go({ page: 'research' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    Research & Publications
                  </button>
                  <button
                    type="button"
                    onClick={() => go({ page: 'news' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    News & Articles
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => go({ page: 'contact' })}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route.page === 'contact'
                  ? 'border-[#0D9488] text-[#0B2545] font-semibold'
                  : 'border-transparent hover:text-[#0B2545]'
              }`}
            >
              Contact Us
            </button>
          </nav>

          {/* Zone 3: Portals + Primary CTA */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'portals' ? null : 'portals')}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#0B2545] hover:bg-[#F3F7FB] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {user ? user.role === 'patient' ? 'My Portal' : 'Dashboard' : 'Portals'}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openMenu === 'portals' && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-lg border border-slate-200 shadow-lg py-2 animate-settle">
                  <button
                    type="button"
                    onClick={() => go({ page: 'patient-portal' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    Patient Portal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      go(
                        user && user.role !== 'patient'
                          ? user.role === 'admin'
                            ? { page: 'admin-dashboard' }
                            : { page: 'staff-dashboard' }
                          : { page: 'staff-login' }
                      )
                    }
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545]"
                  >
                    {user && user.role !== 'patient'
                      ? user.role === 'admin'
                        ? 'Admin Dashboard'
                        : 'Staff Dashboard'
                      : 'Staff / Admin Login'}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => go({ page: 'book' })}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Book a Test
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => go({ page: 'book' })}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-md whitespace-nowrap"
            >
              Book a Test
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 text-slate-700 hover:bg-slate-100 rounded-md min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer containing all 11 navigation items */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 animate-settle max-h-[80vh] overflow-y-auto">
            {[
              { label: 'Home', target: { page: 'home' } as AppRoute },
              { label: 'About Us', target: { page: 'about' } as AppRoute },
              { label: 'Our Services', target: { page: 'services' } as AppRoute },
              { label: 'Laboratory Departments', target: { page: 'departments' } as AppRoute },
              { label: 'Health Packages', target: { page: 'packages' } as AppRoute },
              { label: 'Research', target: { page: 'research' } as AppRoute },
              { label: 'News & Articles', target: { page: 'news' } as AppRoute },
              { label: 'Contact Us', target: { page: 'contact' } as AppRoute },
              { label: 'Book a Test', target: { page: 'book' } as AppRoute },
              { label: 'Patient Portal', target: { page: 'patient-portal' } as AppRoute },
              {
                label: 'Staff / Admin Login',
                target: (
                  user && user.role !== 'patient'
                    ? user.role === 'admin'
                      ? { page: 'admin-dashboard' }
                      : { page: 'staff-dashboard' }
                    : { page: 'staff-login' }
                ) as AppRoute,
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => go(item.target)}
                className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#F3F7FB] hover:text-[#0B2545] rounded-md"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Quiet Editorial Healthcare Footer */}
      <footer className="bg-[#0B2545] text-slate-200 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandLogo logoUrl={settings.logoUrl} size={36} variant="light" />
              <span className="font-display font-bold text-white text-base leading-tight">
                {settings.shortName}
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              {settings.tagline} Delivering reliable clinical diagnostics and structured research support with confidentiality.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Navigation</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><button type="button" onClick={() => go({ page: 'about' })} className="hover:text-teal-300 transition-colors">About Us</button></li>
              <li><button type="button" onClick={() => go({ page: 'services' })} className="hover:text-teal-300 transition-colors">Our Services</button></li>
              <li><button type="button" onClick={() => go({ page: 'departments' })} className="hover:text-teal-300 transition-colors">Laboratory Departments</button></li>
              <li><button type="button" onClick={() => go({ page: 'packages' })} className="hover:text-teal-300 transition-colors">Health Packages</button></li>
              <li><button type="button" onClick={() => go({ page: 'research' })} className="hover:text-teal-300 transition-colors">Research</button></li>
              <li><button type="button" onClick={() => go({ page: 'news' })} className="hover:text-teal-300 transition-colors">News & Articles</button></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Patient & Staff Access</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><button type="button" onClick={() => go({ page: 'book' })} className="hover:text-teal-300 transition-colors">Book a Test</button></li>
              <li><button type="button" onClick={() => go({ page: 'patient-portal' })} className="hover:text-teal-300 transition-colors">Patient Portal</button></li>
              <li><button type="button" onClick={() => go({ page: 'staff-login' })} className="hover:text-teal-300 transition-colors">Staff / Admin Login</button></li>
              <li><button type="button" onClick={() => go({ page: 'contact' })} className="hover:text-teal-300 transition-colors">Contact Us</button></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>{settings.contact.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="tabular-nums">{settings.contact.phones[0] || ''}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{settings.contact.email}</span>
              </li>
            </ul>
            <p className="text-xs text-slate-400 mt-4 leading-relaxed">
              {settings.contact.openingHours}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</span>
            <span>Patient confidentiality protected · Demonstration records are clearly labelled</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
