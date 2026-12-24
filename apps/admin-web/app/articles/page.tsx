import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import { ARTICLE_CATEGORIES } from '@/lib/database.types';
import { getCurrentSession, listPublishedArticlesForConsumer } from '@/lib/data';

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category = 'all' } = await searchParams;
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);
  const allArticles = await listPublishedArticlesForConsumer(isPro);

  const filtered =
    category === 'all'
      ? allArticles
      : allArticles.filter((a) => a.category === category);

  return (
    <ConsumerShell activeNav="articles">
      <div className="space-y-7 animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
              Evidence-Based Eye Ergonomics
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-white">
              Details of Vision
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Practical guides on focusing fatigue relief, tear-film blink science, and dynamic tracking habits.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`rounded-full px-3.5 py-1.5 border font-medium ${
                isPro
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/[0.1] bg-slate-900/70 text-slate-300'
              }`}
            >
              {isPro ? 'Pro Library Unlocked' : 'Free Tier Library'}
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

        {/* Fluid Category Filter Pills */}
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/articles"
            className={`rounded-full px-4 py-1.5 border transition-all duration-200 ${
              category === 'all'
                ? 'border-teal-400/60 bg-teal-500/20 text-white font-semibold'
                : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-white hover:border-white/20'
            }`}
          >
            All Topics ({allArticles.length})
          </Link>
          {ARTICLE_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/articles?category=${cat}`}
              className={`rounded-full px-4 py-1.5 border capitalize transition-all duration-200 ${
                category === cat
                  ? 'border-teal-400/60 bg-teal-500/20 text-white font-semibold'
                  : 'border-white/[0.08] bg-slate-900/60 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              {cat.replace('_', ' ')}
            </Link>
          ))}
        </div>

        {/* Editorial Glass Cards */}
        <div className="space-y-4">
          {filtered.map((article, idx) => (
            <article
              key={article.id}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="animate-fade-up rounded-3xl glass-card p-6 sm:p-7 space-y-4 hover:border-teal-400/30"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/[0.08] bg-slate-950/70 px-3 py-0.5 text-[11px] font-mono text-teal-300">
                    {article.category}
                  </span>
                  {article.is_pro_only && (
                    <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-[11px] font-semibold text-amber-200">
                      Pro Article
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
                      TherapiStrain Pro Content
                    </p>
                    <p className="text-xs text-slate-300/80 max-w-lg">
                      Unlock deep-dive research articles and Pro Reflex speed presets with Pro Quarterly, Pro Yearly, or Pro Lifetime.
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
                <div className="border-t border-white/[0.07] pt-4 text-sm text-slate-300/95 leading-7 whitespace-pre-line">
                  {article.body_markdown}
                </div>
              )}
            </article>
          ))}

          {filtered.length === 0 && (
            <div className="rounded-2xl glass-card p-6 text-sm text-slate-400">
              No published articles in this category yet.
            </div>
          )}
        </div>
      </div>
    </ConsumerShell>
  );
}
