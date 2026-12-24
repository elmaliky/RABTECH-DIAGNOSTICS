import { useState, type FormEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import type {
  ArticleItem,
  ContactMessage,
  HealthPackage,
  ResearchItem,
  SiteSettings,
} from '../../types/models';
import { apiRequest, fileToDataUrl, formatCurrency, formatDate } from '../../lib/api';
import { BrandLogo } from '../BrandLogo';

interface WebsiteManagementSectionProps {
  settings: SiteSettings;
  packages: HealthPackage[];
  articles: ArticleItem[];
  research: ResearchItem[];
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

export function WebsiteManagementSection({
  settings,
  packages,
  articles,
  research,
  messages,
  onRefresh,
  notify,
}: WebsiteManagementSectionProps) {
  const [subTab, setSubTab] = useState<'brand' | 'packages' | 'articles' | 'research' | 'messages'>('brand');

  // Brand / Content / Contact form
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [shortName, setShortName] = useState(settings.shortName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [heroHeadline, setHeroHeadline] = useState(settings.heroHeadline);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [aboutTitle, setAboutTitle] = useState(settings.aboutTitle);
  const [aboutSummary, setAboutSummary] = useState(settings.aboutSummary);
  const [address, setAddress] = useState(settings.contact.address);
  const [phones, setPhones] = useState(settings.contact.phones.join(', '));
  const [whatsapp, setWhatsapp] = useState(settings.contact.whatsapp);
  const [email, setEmail] = useState(settings.contact.email);
  const [openingHours, setOpeningHours] = useState(settings.contact.openingHours);
  const [mapQuery, setMapQuery] = useState(settings.contact.mapQuery);

  // Package create
  const [pkgName, setPkgName] = useState('');
  const [pkgCategory, setPkgCategory] = useState('Wellness');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgSummary, setPkgSummary] = useState('');
  const [pkgTestsText, setPkgTestsText] = useState('');
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editingPkgPrice, setEditingPkgPrice] = useState('');

  // Article create
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState<ArticleItem['category']>('Health Education');
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');

  // Research create
  const [resTitle, setResTitle] = useState('');
  const [resAuthors, setResAuthors] = useState('');
  const [resCategory, setResCategory] = useState<ResearchItem['category']>('Publication');
  const [resAbstract, setResAbstract] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/settings', {
        method: 'PUT',
        body: JSON.stringify({
          businessName,
          shortName,
          tagline,
          currencySymbol,
          heroHeadline,
          heroSubtitle,
          aboutTitle,
          aboutSummary,
          contact: {
            ...settings.contact,
            address,
            phones: phones.split(',').map((s) => s.trim()).filter(Boolean),
            whatsapp,
            email,
            openingHours,
            mapQuery,
          },
        }),
      });
      notify('Website settings and contact information saved.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleAssetUpload = async (file: File, target: 'logo' | 'heroImage' | 'aboutImage') => {
    try {
      const dataUrl = await fileToDataUrl(file);
      await apiRequest('/api/staff/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, fileName: file.name, target }),
      });
      notify(target === 'logo' ? 'Laboratory logo updated.' : 'Website image replaced.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleCreatePackage = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/packages', {
        method: 'POST',
        body: JSON.stringify({
          name: pkgName,
          category: pkgCategory,
          price: Number(pkgPrice),
          summary: pkgSummary,
          includedTestsText: pkgTestsText,
          featured: true,
          active: true,
        }),
      });
      setPkgName('');
      setPkgPrice('');
      setPkgSummary('');
      setPkgTestsText('');
      notify('Health screening package created.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const togglePackageActive = async (pkg: HealthPackage) => {
    await apiRequest(`/api/staff/packages/${pkg.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !pkg.active }),
    });
    notify(`Package "${pkg.name}" ${!pkg.active ? 'activated' : 'deactivated'}.`);
    await onRefresh();
  };

  const updatePackagePrice = async (pkg: HealthPackage, price: number) => {
    await apiRequest(`/api/staff/packages/${pkg.id}`, {
      method: 'PUT',
      body: JSON.stringify({ price }),
    });
    notify(`Updated price for "${pkg.name}".`);
    await onRefresh();
  };

  const handleCreateArticle = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/articles', {
        method: 'POST',
        body: JSON.stringify({
          title: artTitle,
          category: artCategory,
          summary: artSummary,
          content: artContent,
          status: 'published',
        }),
      });
      setArtTitle('');
      setArtSummary('');
      setArtContent('');
      notify('Article published to News & Health Education.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleCreateResearch = async (e: FormEvent) => {
    e.preventDefault();
    try {
      let documentDataUrl: string | undefined;
      let documentName: string | undefined;
      if (resFile) {
        documentDataUrl = await fileToDataUrl(resFile);
        documentName = resFile.name;
      }
      await apiRequest('/api/staff/research', {
        method: 'POST',
        body: JSON.stringify({
          title: resTitle,
          authors: resAuthors,
          category: resCategory,
          abstract: resAbstract,
          documentDataUrl,
          documentName,
          status: 'published',
        }),
      });
      setResTitle('');
      setResAuthors('');
      setResAbstract('');
      setResFile(null);
      notify('Research entry published.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B2545]">Website & Content Management</h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage logo branding, homepage content, contact details, screening packages, research, and articles.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {[
          { id: 'brand', label: 'Brand, Logo & Contact' },
          { id: 'packages', label: `Packages (${packages.length})` },
          { id: 'articles', label: `Articles (${articles.length})` },
          { id: 'research', label: `Research (${research.length})` },
          { id: 'messages', label: `Inquiries (${messages.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
              subTab === t.id ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Brand / Logo / Contact */}
      {subTab === 'brand' && (
        <div className="space-y-6">
          {/* Logo & Images */}
          <div className="p-6 rounded-lg border border-slate-200 bg-white">
            <h3 className="text-sm font-bold text-[#0B2545] mb-4">Laboratory Logo & Key Imagery</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center gap-4">
                <BrandLogo logoUrl={settings.logoUrl} size={52} />
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Official Logo</div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] rounded-md cursor-pointer hover:bg-[#0F3057]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleAssetUpload(f, 'logo');
                      }}
                    />
                  </label>
                  {settings.logoUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest('/api/staff/settings', {
                          method: 'PUT',
                          body: JSON.stringify({ logoUrl: null }),
                        });
                        notify('Reverted to default laboratory symbol.');
                        await onRefresh();
                      }}
                      className="block text-[11px] text-slate-500 hover:text-red-600"
                    >
                      Reset to default mark
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">Hero Background Image</div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] border border-slate-300 rounded-md cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  Replace Hero Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAssetUpload(f, 'heroImage');
                    }}
                  />
                </label>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">About Section Image</div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] border border-slate-300 rounded-md cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  Replace About Image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAssetUpload(f, 'aboutImage');
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="p-6 rounded-lg border border-slate-200 bg-white space-y-5"
          >
            <h3 className="text-sm font-bold text-[#0B2545]">Identity, Homepage Copy & Contact</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
                <select
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="₦">₦ (NGN)</option>
                  <option value="$">$ (USD)</option>
                  <option value="£">£ (GBP)</option>
                  <option value="€">€ (EUR)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short Header Name</label>
                <input
                  type="text"
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
              <input
                type="text"
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Supporting Text</label>
              <textarea
                rows={2}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">About Heading</label>
                <input
                  type="text"
                  value={aboutTitle}
                  onChange={(e) => setAboutTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Map Search Location</label>
                <input
                  type="text"
                  value={mapQuery}
                  onChange={(e) => setMapQuery(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">About Summary</label>
              <textarea
                rows={2}
                value={aboutSummary}
                onChange={(e) => setAboutSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Laboratory Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phones (comma separated)</label>
                <input
                  type="text"
                  value={phones}
                  onChange={(e) => setPhones(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
            >
              Save Website Settings
            </button>
          </form>
        </div>
      )}

      {/* Packages Management */}
      {subTab === 'packages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreatePackage}
            className="lg:col-span-4 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
          >
            <h3 className="text-sm font-bold text-[#0B2545]">Create Health Package</h3>
            <input
              type="text"
              required
              placeholder="Package name"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Category"
                value={pkgCategory}
                onChange={(e) => setPkgCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Price"
                value={pkgPrice}
                onChange={(e) => setPkgPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short summary"
              value={pkgSummary}
              onChange={(e) => setPkgSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <textarea
              rows={4}
              placeholder="Included tests (one per line)"
              value={pkgTestsText}
              onChange={(e) => setPkgTestsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
            >
              Add Package
            </button>
          </form>

          <div className="lg:col-span-8 border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
            {packages.map((pkg) => (
              <div key={pkg.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-[#0B2545]">{pkg.name}</div>
                  <div className="text-xs text-slate-500">
                    {pkg.category} · {pkg.includedTests.length} included tests ·{' '}
                    <span className={pkg.active ? 'text-teal-700 font-medium' : 'text-slate-400'}>
                      {pkg.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  {editingPkgId === pkg.id ? (
                    <>
                      <input
                        type="number"
                        min="0"
                        value={editingPkgPrice}
                        onChange={(e) => setEditingPkgPrice(e.target.value)}
                        className="w-28 px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const parsed = Number(editingPkgPrice);
                          if (Number.isFinite(parsed) && parsed >= 0) {
                            await updatePackagePrice(pkg, parsed);
                            setEditingPkgId(null);
                          }
                        }}
                        className="text-xs font-semibold text-white bg-[#0B2545] px-2.5 py-1 rounded"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPkgId(null)}
                        className="text-xs text-slate-500 hover:underline"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatCurrency(pkg.price, settings.currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPkgId(pkg.id);
                          setEditingPkgPrice(String(pkg.price));
                        }}
                        className="text-xs font-semibold text-[#0D9488] hover:underline"
                      >
                        Edit Price
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => togglePackageActive(pkg)}
                    className="text-xs font-semibold text-slate-600 border border-slate-300 px-2.5 py-1 rounded hover:bg-slate-50"
                  >
                    {pkg.active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Articles Management */}
      {subTab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateArticle}
            className="lg:col-span-5 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
          >
            <h3 className="text-sm font-bold text-[#0B2545]">Publish News / Health Article</h3>
            <input
              type="text"
              required
              placeholder="Article title"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <select
              value={artCategory}
              onChange={(e) => setArtCategory(e.target.value as ArticleItem['category'])}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option>Health Education</option>
              <option>Laboratory Investigations</option>
              <option>Disease Prevention</option>
              <option>Diagnostic Procedures</option>
              <option>Health Screening</option>
              <option>Infectious Diseases</option>
              <option>Sample Preparation</option>
            </select>
            <input
              type="text"
              placeholder="Summary (1–2 sentences)"
              value={artSummary}
              onChange={(e) => setArtSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <textarea
              required
              rows={6}
              placeholder="Article content..."
              value={artContent}
              onChange={(e) => setArtContent(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
            >
              Publish Article
            </button>
          </form>

          <div className="lg:col-span-7 border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
            {articles.map((a) => (
              <div key={a.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-[#0B2545] text-sm">{a.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {a.category} · {formatDate(a.publishedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/staff/articles/${a.id}`, { method: 'DELETE' });
                    notify('Article removed.');
                    await onRefresh();
                  }}
                  aria-label="Delete article"
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Research Management */}
      {subTab === 'research' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateResearch}
            className="lg:col-span-5 p-5 rounded-lg border border-slate-200 bg-white space-y-3"
          >
            <h3 className="text-sm font-bold text-[#0B2545]">Publish Research Entry</h3>
            <input
              type="text"
              required
              placeholder="Title"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <input
              type="text"
              required
              placeholder="Authors"
              value={resAuthors}
              onChange={(e) => setResAuthors(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <select
              value={resCategory}
              onChange={(e) => setResCategory(e.target.value as ResearchItem['category'])}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option>Publication</option>
              <option>Research Project</option>
              <option>Clinical Study</option>
              <option>Laboratory Innovation</option>
              <option>Collaboration</option>
            </select>
            <textarea
              required
              rows={5}
              placeholder="Abstract..."
              value={resAbstract}
              onChange={(e) => setResAbstract(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional PDF Document (max 4 MB)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setResFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
            >
              Publish Research
            </button>
          </form>

          <div className="lg:col-span-7 border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
            {research.map((r) => (
              <div key={r.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-[#0B2545] text-sm">{r.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {r.authors} · {r.category} · {formatDate(r.publicationDate)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/staff/research/${r.id}`, { method: 'DELETE' });
                    notify('Research entry removed.');
                    await onRefresh();
                  }}
                  aria-label="Delete research item"
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contact Messages */}
      {subTab === 'messages' && (
        <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
          {messages.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No contact inquiries yet.</div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-[#0B2545] text-sm">{m.subject}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {m.name} · {m.email} · {m.phone || 'No phone'} · {formatDate(m.createdAt)}
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{m.message}</p>
                </div>
                <select
                  value={m.status}
                  onChange={async (e) => {
                    await apiRequest(`/api/staff/messages/${m.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: e.target.value }),
                    });
                    notify('Inquiry status updated.');
                    await onRefresh();
                  }}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white shrink-0"
                >
                  <option value="new">New</option>
                  <option value="read">Read</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
