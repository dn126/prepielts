import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { BookOpen, PenLine, ScanSearch, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { TextField } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { EmptyState, ListItem, Skeleton } from '@/components/ui/Display';
import { useCategories, useCategoryTitle, useSearch } from '@/data/hooks';
import type { SearchHit } from '@/data/types';
import { LoadError } from './states';

const KIND_ICON = { lesson: <BookOpen />, passage: <ScanSearch />, task: <PenLine /> } as const;
const SUGGESTIONS = ['Present Perfect', 'passive', 'linking', 'pie chart', 'True / False / Not Given', 'opinion essay'];

/** Search across lessons, passages and writing tasks. The query lives in ?q= so back/forward keep it. */
export default function SearchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [input, setInput] = useState(q);

  // debounce typing → URL
  useEffect(() => {
    const h = setTimeout(() => {
      if (input.trim() !== q) setParams(input.trim() ? { q: input.trim() } : {}, { replace: true });
    }, 250);
    return () => clearTimeout(h);
  }, [input, q, setParams]);

  const results = useSearch(q);
  const cats = useCategories();
  const catTitle = useCategoryTitle();
  const subtitle = (h: SearchHit) => {
    const c = h.categoryId ? cats.data?.find((x) => x.id === h.categoryId) : undefined;
    return c ? catTitle(c) : h.subtitle;
  };
  const hits = results.data ?? [];
  const sectionLabel = (h: SearchHit) => (h.section === 'grammar' ? t('nav.grammar') : h.section === 'reading' ? 'Reading' : 'Writing');

  let status = '';
  if (q.length >= 2 && results.isSuccess) status = hits.length ? t('search.results', { count: hits.length }) : t('search.noResults', { query: q });

  return (
    <>
      <PageHeader title={t('search.title')} back />
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mb-4">
        <TextField
          label={t('search.label')}
          hint={t('search.hint')}
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
          enterKeyHint="search"
          autoFocus
        />
      </form>

      <p role="status" className="mb-3 font-semibold text-text-2">
        {status}
      </p>

      {q.length < 2 ? (
        <section aria-labelledby="search-suggest">
          <h2 id="search-suggest" className="mb-2 font-bold">
            {t('search.suggestions')}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <li key={s} lang="en">
                <Button variant="secondary" className="rounded-full" onClick={() => setInput(s)}>
                  {s}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : results.isPending ? (
        <Skeleton lines={5} />
      ) : results.isError ? (
        <LoadError onRetry={() => results.refetch()} />
      ) : hits.length === 0 ? (
        <EmptyState icon={<Search />} title={t('search.emptyTitle')} text={t('search.emptyText')} />
      ) : (
        <ul className="card p-1" aria-label={t('search.title')}>
          {hits.map((h) => (
            <ListItem
              key={`${h.kind}:${h.id}`}
              to={h.href}
              leading={KIND_ICON[h.kind]}
              title={<span lang="en">{h.title}</span>}
              subtitle={`${t(`search.kind.${h.kind}`)} · ${sectionLabel(h)} · ${subtitle(h)}`}
            />
          ))}
        </ul>
      )}
    </>
  );
}
