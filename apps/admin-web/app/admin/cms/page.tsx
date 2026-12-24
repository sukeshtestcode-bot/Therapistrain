import Link from 'next/link';
import { ARTICLE_CATEGORIES } from '@/lib/database.types';
import { listAllArticlesAdmin, requireSuperAdminPage } from '@/lib/data';
import { deleteVisionArticle, saveVisionArticle } from '../actions';

export default async function AdminCmsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; status?: string; error?: string }>;
}) {
  await requireSuperAdminPage();
  const { edit, status, error } = await searchParams;
  const articles = await listAllArticlesAdmin();
  const editing = edit ? articles.find((a) => a.id === edit) : undefined;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {status && (
        <div className="rounded-lg border border-emerald-800/70 bg-emerald-950/50 p-3 text-sm text-emerald-300">
          {status}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left: Article List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Details of Vision CMS</h2>
            {editing && (
              <Link
                href="/admin/cms"
                className="text-xs text-emerald-400 hover:underline"
              >
                + New Article
              </Link>
            )}
          </div>

          <div className="space-y-3">
            {articles.map((article) => (
              <div
                key={article.id}
                className={`rounded-xl border p-4 space-y-2 transition ${
                  editing?.id === article.id
                    ? 'border-emerald-500/70 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-sm">{article.title}</h3>
                    <p className="text-xs text-slate-400 font-mono">
                      /{article.slug} &middot; {article.category}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    #{article.sort_order}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <div className="flex gap-2">
                    <span
                      className={`rounded px-2 py-0.5 ${
                        article.is_published
                          ? 'bg-emerald-950 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {article.is_published ? 'Published' : 'Draft'}
                    </span>
                    {article.is_pro_only && (
                      <span className="rounded bg-amber-950 px-2 py-0.5 text-amber-300">
                        Pro Only
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      href={`/admin/cms?edit=${article.id}`}
                      className="text-sky-400 hover:underline"
                    >
                      Edit
                    </Link>
                    <form action={deleteVisionArticle}>
                      <input type="hidden" name="id" value={article.id} />
                      <input type="hidden" name="slug" value={article.slug} />
                      <button
                        type="submit"
                        className="text-red-400 hover:underline"
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Create / Edit Form */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
            <h3 className="text-lg font-bold mb-1">
              {editing ? `Edit: ${editing.title}` : 'Create Vision Article'}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Wellness compliance reminder: focus on dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits. Avoid medical or corrective claims.
            </p>

            <form
              key={editing?.id ?? 'new'}
              action={saveVisionArticle}
              className="space-y-4 text-sm"
            >
              <input type="hidden" name="id" value={editing?.id ?? ''} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    defaultValue={editing?.title ?? ''}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    name="slug"
                    required
                    defaultValue={editing?.slug ?? ''}
                    placeholder="e.g. ciliary-focus-basics"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    name="category"
                    defaultValue={editing?.category ?? 'ergonomics'}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                  >
                    {ARTICLE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    name="sort_order"
                    defaultValue={editing?.sort_order ?? 10}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Summary
                </label>
                <input
                  type="text"
                  name="summary"
                  required
                  defaultValue={editing?.summary ?? ''}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Body (Markdown — wellness-compliant copy only)
                </label>
                <textarea
                  name="body_markdown"
                  rows={8}
                  required
                  defaultValue={editing?.body_markdown ?? ''}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    name="is_pro_only"
                    defaultChecked={editing?.is_pro_only ?? false}
                  />
                  Pro Only (gated in PostgreSQL RLS)
                </label>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    name="is_published"
                    defaultChecked={editing?.is_published ?? true}
                  />
                  Published
                </label>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-500 transition"
              >
                {editing ? 'Update Article' : 'Publish Article'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
