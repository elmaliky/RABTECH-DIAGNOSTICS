import { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, FileText, Search } from 'lucide-react';
import type { ArticleItem, ResearchItem, SiteSettings } from '../types/models';
import type { AppRoute } from '../components/SiteLayout';
import { SafeImage } from '../components/SafeImage';
import { formatDate } from '../lib/api';

/* ---------- Research & Publications ---------- */
export function ResearchPage({
  research,
  settings,
  navigate,
}: {
  research: ResearchItem[];
  settings: SiteSettings;
  navigate: (r: AppRoute) => void;
}) {
  const categories = ['All', 'Publication', 'Research Project', 'Clinical Study', 'Laboratory Innovation', 'Collaboration'];
  const [filter, setFilter] = useState('All');

  const items = filter === 'All' ? research : research.filter((r) => r.category === filter);

  return (
    <div className="animate-settle">
      <section className="relative bg-[#0B2545] text-white py-20 overflow-hidden">
        <SafeImage
          src={settings.researchBannerImage}
          alt="Rabtech Diagnostics biomedical research centre"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-teal-300 font-medium mb-2">Research & Publications</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            Advancing diagnostic quality through inquiry and collaboration
          </h1>
          <p className="mt-4 text-slate-200 max-w-2xl leading-relaxed">
            Explore our laboratory research initiatives, diagnostic evaluations, technical briefings, and opportunities for collaborative clinical studies.
          </p>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === cat
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {items.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No entries published in this category yet.
            </div>
          ) : (
            items.map((item) => (
              <article key={item.id} className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-3 text-xs text-slate-500 space-y-1">
                  <div className="font-semibold text-[#0D9488]">{item.category}</div>
                  <div className="font-mono tabular-nums">{formatDate(item.publicationDate)}</div>
                  <div>{item.source}</div>
                  {item.isDemoRecord && (
                    <div className="text-slate-400 italic">Sample archive entry</div>
                  )}
                </div>
                <div className="lg:col-span-9">
                  <h2 className="text-xl font-bold text-[#0B2545] leading-snug">{item.title}</h2>
                  <p className="mt-1.5 text-sm font-medium text-slate-600">{item.authors}</p>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{item.abstract}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    {item.documentUrl ? (
                      <a
                        href={item.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#0D9488]"
                      >
                        <Download className="w-4 h-4" />
                        Download Document ({item.documentName || 'PDF'})
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <FileText className="w-3.5 h-3.5" />
                        Summary abstract published — full file uploadable via Admin Dashboard
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="mt-14 p-8 rounded-lg bg-[#F3F7FB] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="text-xl font-bold text-[#0B2545]">Research Collaboration Inquiries</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Academic departments, clinicians, and public health partners are welcome to contact our research office to discuss assay validation or collaborative study support.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'contact' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors whitespace-nowrap self-start md:self-auto"
          >
            Contact Research Office
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------- News & Health Education ---------- */
export function NewsPage({
  articles,
  navigate,
}: {
  articles: ArticleItem[];
  navigate: (r: AppRoute) => void;
}) {
  const [query, setQuery] = useState('');
  const categories = ['All', ...Array.from(new Set(articles.map((a) => a.category)))];
  const [selectedCat, setSelectedCat] = useState('All');

  const filtered = articles.filter((a) => {
    const matchesCat = selectedCat === 'All' || a.category === selectedCat;
    const matchesQuery =
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.summary.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sm text-teal-300 font-medium mb-2">News & Health Education</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Diagnostic guidance and laboratory insights
            </h1>
            <p className="mt-3 text-slate-300 max-w-2xl">
              Practical articles on test preparation, preventive screening, disease prevention, and understanding clinical laboratory procedures.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white text-slate-900 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
        </div>
      </section>

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedCat === cat
                  ? 'bg-white text-[#0B2545] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B2545]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => navigate({ page: 'article-detail', slug: art.slug })}
              className="group text-left bg-white rounded-lg border border-slate-200 overflow-hidden hover:border-[#0D9488] transition-colors flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden border-b border-slate-100">
                <SafeImage
                  src={art.imageUrl}
                  alt={art.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500">
                    <span className="text-[#0D9488] font-medium">{art.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{formatDate(art.publishedAt)}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{art.readTime}</span>
                  </div>
                  <h2 className="mt-2.5 text-lg font-bold text-[#0B2545] group-hover:text-[#0D9488] transition-colors leading-snug">
                    {art.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{art.summary}</p>
                </div>
                <div className="mt-5 text-xs font-semibold text-[#0B2545] inline-flex items-center gap-1">
                  Read Article <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- Article Detail ---------- */
export function ArticleDetailPage({
  slug,
  articles,
  navigate,
}: {
  slug: string;
  articles: ArticleItem[];
  navigate: (r: AppRoute) => void;
}) {
  const article = articles.find((a) => a.slug === slug);
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#0B2545]">Article not found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'news' })}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-md"
        >
          Back to News & Articles
        </button>
      </div>
    );
  }

  return (
    <article className="animate-settle max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <button
        type="button"
        onClick={() => navigate({ page: 'news' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:text-[#0B2545] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to News & Articles
      </button>

      <div className="text-xs text-slate-500">
        <span className="font-semibold text-[#0D9488]">{article.category}</span>
        <span aria-hidden="true"> · </span>
        <span className="tabular-nums">{formatDate(article.publishedAt)}</span>
        <span aria-hidden="true"> · </span>
        <span>{article.readTime}</span>
      </div>
      <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-[#0B2545] tracking-tight leading-tight">
        {article.title}
      </h1>
      <p className="mt-3 text-sm text-slate-500">By {article.author}</p>

      <div className="mt-8 rounded-lg overflow-hidden border border-slate-200 aspect-[16/9]">
        <SafeImage src={article.imageUrl} alt={article.title} className="w-full h-full object-cover" />
      </div>

      <div className="mt-8 space-y-5 text-base text-slate-700 leading-[1.75]">
        {article.content.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      <div className="mt-12 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-slate-500 max-w-md">
          This article is for general health education and does not replace advice from a qualified healthcare practitioner.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'book' })}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
        >
          Book a Test
        </button>
      </div>
    </article>
  );
}
