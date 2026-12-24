import { useState, useEffect, useCallback } from 'react';
import type { AuthUser, PublicBootstrapPayload, SiteSettings } from './types/models';
import { apiRequest, setAuthToken } from './lib/api';
import { SiteLayout, type AppRoute } from './components/SiteLayout';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  PackagesPage,
  ServiceDetailPage,
  ServicesListPage,
} from './pages/ServicePages';
import { ArticleDetailPage, NewsPage, ResearchPage } from './pages/ResearchNewsPages';
import { ContactPage } from './pages/ContactPage';
import { BookingPage } from './pages/BookingPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { DashboardWorkspace } from './pages/DashboardWorkspace';

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [bootstrap, setBootstrap] = useState<PublicBootstrapPayload | null>(null);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);

  const loadPublicData = useCallback(async () => {
    try {
      const data = await apiRequest<PublicBootstrapPayload>('/api/public/bootstrap');
      setBootstrap(data);
      setLoadError('');
    } catch (err) {
      setLoadError((err as Error).message || 'Could not load laboratory data.');
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAuthSuccess = (token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    setUser(nextUser);
    if (nextUser.role === 'patient') {
      navigate({ page: 'patient-portal' });
    } else if (nextUser.role === 'admin') {
      navigate({ page: 'admin-dashboard' });
    } else {
      navigate({ page: 'staff-dashboard' });
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during sign-out
    }
    setAuthToken(null);
    setUser(null);
    navigate({ page: 'home' });
  };

  const handleSiteSettingsUpdated = useCallback((settings: SiteSettings) => {
    setBootstrap((prev) => (prev ? { ...prev, settings } : prev));
  }, []);

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB] p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="text-xl font-bold text-[#0B2545]">Unable to reach server</h1>
          <p className="mt-2 text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={loadPublicData}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0D9488] animate-spin" />
        <p className="text-sm font-medium text-slate-500">
          Loading Rabtech Diagnostics and Research Centre...
        </p>
      </div>
    );
  }

  // Dedicated full-viewport dashboard views for authenticated staff & admin
  if (
    (route.page === 'admin-dashboard' || route.page === 'staff-dashboard') &&
    user &&
    user.role !== 'patient'
  ) {
    return (
      <DashboardWorkspace
        user={user}
        onLogout={handleLogout}
        onGoPublic={() => {
          loadPublicData();
          navigate({ page: 'home' });
        }}
        onSiteSettingsUpdated={handleSiteSettingsUpdated}
      />
    );
  }

  const { settings, services, tests, packages, research, articles } = bootstrap;

  return (
    <SiteLayout settings={settings} route={route} navigate={navigate} user={user}>
      {route.page === 'home' && (
        <HomePage
          settings={settings}
          services={services}
          packages={packages}
          navigate={navigate}
        />
      )}
      {route.page === 'about' && <AboutPage settings={settings} navigate={navigate} />}
      {route.page === 'services' && (
        <ServicesListPage services={services} navigate={navigate} mode="services" />
      )}
      {route.page === 'departments' && (
        <ServicesListPage services={services} navigate={navigate} mode="departments" />
      )}
      {route.page === 'service-detail' && (
        <ServiceDetailPage
          slug={route.slug}
          services={services}
          tests={tests}
          settings={settings}
          navigate={navigate}
        />
      )}
      {route.page === 'packages' && (
        <PackagesPage packages={packages} settings={settings} navigate={navigate} />
      )}
      {route.page === 'research' && (
        <ResearchPage research={research} settings={settings} navigate={navigate} />
      )}
      {route.page === 'news' && <NewsPage articles={articles} navigate={navigate} />}
      {route.page === 'article-detail' && (
        <ArticleDetailPage slug={route.slug} articles={articles} navigate={navigate} />
      )}
      {route.page === 'contact' && <ContactPage settings={settings} />}
      {route.page === 'book' && (
        <BookingPage
          settings={settings}
          tests={tests}
          packages={packages}
          user={user}
          preselectPackageId={route.preselectPackageId}
          preselectTestId={route.preselectTestId}
          navigate={navigate}
        />
      )}
      {route.page === 'patient-portal' && (
        <PatientPortalPage
          settings={settings}
          user={user}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onUserUpdated={setUser}
          navigate={navigate}
        />
      )}
      {(route.page === 'staff-login' ||
        route.page === 'admin-dashboard' ||
        route.page === 'staff-dashboard') && (
        <StaffLoginPage settings={settings} onAuthSuccess={handleAuthSuccess} />
      )}
    </SiteLayout>
  );
}
