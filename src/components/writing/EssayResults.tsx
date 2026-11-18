import type { Ref } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, BookOpen, CheckCircle2, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EssayCheck } from '@/data/schema';
import { Alert } from '@/components/ui/Display';
import { useCategories, useLessonsByIds } from '@/data/hooks';
import { links } from '@/data/links';
import { cn } from '@/lib/cn';

/** Feedback list. Each item: icon + status word + explanation (never colour only) and a lesson to review. */
export function EssayResults({ checks, outdated, ref }: { checks: EssayCheck[]; outdated: boolean; ref?: Ref<HTMLHeadingElement> }) {
  const { t } = useTranslation();
  const lessonIds = [...new Set(checks.map((c) => c.lesson_id).filter((x): x is string => !!x))];
  const lessons = useLessonsByIds(lessonIds);
  const cats = useCategories();
  const passed = checks.filter((c) => c.status === 'pass').length;
  // warnings first: that is what the writer should look at
  const ordered = [...checks].sort((a, b) => (a.status === b.status ? 0 : a.status === 'warn' ? -1 : 1));

  const lessonLink = (id?: string) => {
    const l = id ? lessons.data?.find((x) => x.id === id) : undefined;
    const c = l ? cats.data?.find((x) => x.id === l.category_id) : undefined;
    return l && c ? { to: links.lesson(l, c), title: l.title } : null;
  };

  return (
    <section aria-labelledby="essay-results" className="flex flex-col gap-3">
      <h2 id="essay-results" ref={ref} tabIndex={-1} className="text-xl font-extrabold outline-none">
        {t('essay.resultsTitle')}
      </h2>
      <p className="font-semibold">{t('essay.resultsSummary', { passed, total: checks.length })}</p>
      {outdated && <Alert tone="info">{t('essay.outdated')}</Alert>}
      <p className="flex items-start gap-2 text-sm text-text-2">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        {t('essay.disclaimer')}
      </p>
      <ul className="flex flex-col gap-2">
        {ordered.map((c) => {
          const ok = c.status === 'pass';
          const link = lessonLink(c.lesson_id);
          return (
            <li key={c.id} className={cn('card flex gap-3 p-4', !ok && 'border-l-4 border-l-warning')}>
              <span aria-hidden className="mt-0.5 shrink-0 [&>svg]:size-6">
                {ok ? <CheckCircle2 className="text-success" /> : <AlertTriangle className="text-warning" />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="font-bold">
                  <span className={ok ? 'text-success' : 'text-warning'}>{ok ? t('essay.pass') : t('essay.warn')}:</span>{' '}
                  {t(`check.${c.id}.title`)}
                </p>
                <p>{t(`check.${c.id}.${c.status}`, c.params)}</p>
                {c.details.length > 0 && (
                  <ul lang="en" className="flex flex-wrap gap-1.5" aria-label={t('essay.found')}>
                    {c.details.map((d) => (
                      <li key={d} className="rounded-lg bg-surface-2 px-2 py-0.5 font-mono text-sm break-words">
                        {d}
                      </li>
                    ))}
                  </ul>
                )}
                {!ok && link && (
                  <Link to={link.to} className="inline-flex min-h-12 items-center gap-2 self-start font-semibold">
                    <BookOpen aria-hidden className="size-5 shrink-0" />
                    <span>
                      {t('essay.review')}: <span lang="en">{link.title}</span>
                    </span>
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
