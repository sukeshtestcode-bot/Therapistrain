import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import EyeAnatomyExplorer from '@/components/eye-anatomy-explorer';
import InAppVisionVideos from '@/components/in-app-vision-videos';
import { ARTICLE_CATEGORIES, type ArticleCitation } from '@/lib/database.types';
import { getCurrentSession, listPublishedArticlesForConsumer } from '@/lib/data';

function normalizeCitations(raw: unknown): ArticleCitation[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is ArticleCitation =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ArticleCitation).title === 'string'
  );
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category = 'all', q = '' } = await searchParams;
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);
  const allArticles = await listPublishedArticlesForConsumer(isPro);

  const queryLower = q.trim().toLowerCase();
  const filtered = allArticles.filter((article) => {
    const matchesCategory = category === 'all' || article.category === category;
    if (!matchesCategory) return false;
    if (!queryLower) return true;
    const citationsText = normalizeCitations(article.citations)
      .map((c) => `${c.title} ${c.authors} ${c.journal} ${c.year}`)
      .join(' ')
      .toLowerCase();
    return (
      article.title.toLowerCase().includes(queryLower) ||
      article.summary.toLowerCase().includes(queryLower) ||
      article.body_markdown.toLowerCase().includes(queryLower) ||
      citationsText.includes(queryLower)
    );
  });

  const totalCitations = allArticles.reduce(
    (sum, a) => sum + normalizeCitations(a.citations).length,
    0
  );
  const freeCount = allArticles.filter((a) => !a.is_pro_only).length;
  const proCount = allArticles.filter((a) => a.is_pro_only).length;

  return (
    <ConsumerShell activeNav="articles">
      <div className="space-y-7 animate-fade-up">
        {/* Research Library Hero */}
        <section className="rounded-3xl glass-panel p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
                Evidence-Based Vision Science &amp; Ergonomics
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Details of Vision — Research Papers &amp; Guides
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore interactive components of the human eye, watch playable in-app vision science videos, and read peer-reviewed research papers covering the 20-20-20 rule, tear-film blink science, extraocular anatomy, color vision axes, perceptual learning, and screen ergonomics.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <a
                  href="#eye-anatomy"
                  className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-1.5 font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                >
                  Interactive Eye Components
                </a>
                <a
                  href="#vision-videos"
                  className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  ▶ Watch In-App Videos (6)
                </a>
                <a
                  href="#research-papers"
                  className="rounded-full border border-white/[0.12] bg-slate-900/70 px-3.5 py-1.5 font-medium text-slate-200 hover:border-teal-400/40 transition"
                >
                  Research Papers ({allArticles.length})
                </a>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0 tabular-nums">
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
                <p className="text-[11px] text-slate-400">Documents</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {allArticles.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
                <p className="text-[11px] text-slate-400">Papers Cited</p>
                <p className="text-xl font-bold text-teal-300 mt-0.5">
                  {totalCitations}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
                <p className="text-[11px] text-slate-400">Free / Pro</p>
                <p className="text-xl font-bold text-amber-300 mt-0.5">
                  {freeCount}/{proCount}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
            <form method="GET" className="flex flex-wrap items-center gap-2">
              {category !== 'all' && (
                <input type="hidden" name="category" value={category} />
              )}
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search topics, authors, journals (e.g. Cochrane, blink, cone)..."
                className="w-72 sm:w-96 rounded-full border border-white/[0.1] bg-slate-950/80 px-4 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none transition"
              />
              <button
                type="submit"
                className="rounded-full border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
              >
                Search
              </button>
              {q && (
                <Link
                  href={category === 'all' ? '/articles' : `/articles?category=${category}`}
                  className="text-xs text-slate-400 hover:text-white px-2"
                >
                  Clear
                </Link>
              )}
            </form>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`rounded-full px-3.5 py-1.5 border font-medium ${
                  isPro
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/[0.1] bg-slate-900/70 text-slate-300'
                }`}
              >
                {isPro ? 'Full Pro Research Unlocked' : 'Free Tier Library'}
              </span>
              {session?.isSuperAdmin && (
                <Link
                  href="/admin/cms"
                  className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-sky-300 hover:bg-sky-500/20 transition"
                >
                  Manage in CMS &rarr;
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Interactive Components of the Eye Explorer */}
        <EyeAnatomyExplorer />

        {/* Playable In-App Educational Video Library */}
        <InAppVisionVideos isPro={isPro} />

        {/* Fluid Category Filter Pills with Live Counts */}
        <div id="research-papers" className="scroll-mt-24 space-y-4 pt-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
              Peer-Reviewed Documents &amp; Literature
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
              Research Papers, Eye Anatomy &amp; Ergonomics Guides
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href={q ? `/articles?q=${encodeURIComponent(q)}` : '/articles'}
            className={`rounded-full px-4 py-1.5 border transition-all duration-200 ${
              category === 'all'
                ? 'border-teal-400/60 bg-teal-500/20 text-white font-semibold'
                : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-white hover:border-white/20'
            }`}
          >
            All Topics ({allArticles.length})
          </Link>
          {ARTICLE_CATEGORIES.map((cat) => {
            const count = allArticles.filter((a) => a.category === cat).length;
            return (
              <Link
                key={cat}
                href={
                  q
                    ? `/articles?category=${cat}&q=${encodeURIComponent(q)}`
                    : `/articles?category=${cat}`
                }
                className={`rounded-full px-4 py-1.5 border capitalize transition-all duration-200 ${
                  category === cat
                    ? 'border-teal-400/60 bg-teal-500/20 text-white font-semibold'
                    : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-white hover:border-white/20'
                }`}
              >
                {cat.replace('_', ' ')} ({count})
              </Link>
            );
          })}
          </div>
        </div>

        {/* Editorial Glass Document & Research Paper Cards */}
        <div className="space-y-5">
          {filtered.map((article, idx) => {
            const citations = normalizeCitations(article.citations);
            return (
              <article
                key={article.id}
                style={{ animationDelay: `${Math.min(idx * 45, 250)}ms` }}
                className="animate-fade-up rounded-3xl glass-card p-6 sm:p-7 space-y-4 hover:border-teal-400/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-white/[0.08] bg-slate-950/70 px-3 py-0.5 text-[11px] font-mono text-teal-300">
                      {article.category.replace('_', ' ')}
                    </span>
                    {article.is_pro_only ? (
                      <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-[11px] font-semibold text-amber-200">
                        Pro Research Dossier
                      </span>
                    ) : (
                      <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-medium text-emerald-300">
                        Open Access
                      </span>
                    )}
                    {citations.length > 0 && (
                      <span className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-mono text-sky-300">
                        {citations.length}{' '}
                        {citations.length === 1 ? 'Paper' : 'Papers'} Cited
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    /{article.slug}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-bold text-white">
                    {article.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {article.summary}
                  </p>
                </div>

                {article.locked ? (
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-amber-200">
                        TherapiStrain Pro Research Dossier ({citations.length} Peer-Reviewed Citations)
                      </p>
                      <p className="text-xs text-slate-300/80 max-w-lg">
                        Unlock full clinical trial summaries, deep-dive vision research dossiers, guided coaching recordings, and all Pro games.
                      </p>
                    </div>
                    <Link
                      href="/pro"
                      className="rounded-full bg-amber-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition"
                    >
                      Compare Pro Plans &rarr;
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="border-t border-white/[0.07] pt-4 text-sm text-slate-300/95 leading-7 whitespace-pre-line">
                      {article.body_markdown}
                    </div>

                    {/* Peer-Reviewed Citations & Research Papers Box */}
                    {citations.length > 0 && (
                      <div className="rounded-2xl border border-white/[0.08] bg-slate-950/65 p-4 sm:p-5 space-y-3">
                        <p className="text-[11px] uppercase tracking-wider text-teal-400 font-semibold">
                          Peer-Reviewed Research Papers &amp; References
                        </p>
                        <ul className="space-y-2.5">
                          {citations.map((c, cIdx) => (
                            <li
                              key={`${article.id}-cite-${cIdx}`}
                              className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs border-b border-white/[0.05] last:border-b-0 pb-2.5 last:pb-0"
                            >
                              <div className="space-y-0.5">
                                <p className="font-semibold text-slate-100 leading-snug">
                                  {c.title}
                                </p>
                                <p className="text-slate-400">
                                  {c.authors} &middot;{' '}
                                  <em className="text-slate-300">{c.journal}</em>{' '}
                                  ({c.year})
                                </p>
                              </div>
                              {c.url && (
                                <a
                                  href={c.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 self-start rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20 transition"
                                >
                                  PubMed &#8599;
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="rounded-2xl glass-card p-6 text-sm text-slate-400">
              No published research documents matched your filter.
            </div>
          )}
        </div>
      </div>
    </ConsumerShell>
  );
}
