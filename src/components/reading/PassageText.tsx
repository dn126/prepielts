import { useTranslation } from 'react-i18next';
import type { Evidence, PassageRow } from '@/content/schema';

/** Finds the evidence quote in a paragraph (case / quote marks / spaces may differ slightly). */
function locate(text: string, quote: string): [number, number] | null {
  const norm = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').toLowerCase();
  const i = norm(text).indexOf(norm(quote));
  if (i >= 0) return [i, i + quote.length];
  // spacing differences: fall back to a whitespace-tolerant search
  const re = new RegExp(norm(quote).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
  const m = re.exec(norm(text));
  return m ? [m.index, m.index + m[0].length] : null;
}

/** Reading passage with lettered paragraphs; the evidence quote (if any) is highlighted and focusable. */
export function PassageText({
  passage,
  paragraphs,
  highlight,
}: {
  passage: Pick<PassageRow, 'title'>;
  paragraphs: { label: string; text: string }[];
  highlight: Evidence | null;
}) {
  const { t, i18n } = useTranslation();
  const ui = i18n.language; // screen-reader labels inside the English text keep the interface language
  return (
    <article lang="en" className="card flex flex-col gap-4 p-4 sm:p-6">
      <h2 className="text-2xl font-extrabold">{passage.title}</h2>
      {paragraphs.map((p) => {
        const hit = highlight?.paragraph === p.label ? locate(p.text, highlight.quote) : null;
        return (
          <div key={p.label} className="flex gap-3">
            <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-sm font-bold text-text-2">
              <span className="sr-only" lang={ui}>
                {t('reading.paragraph')}{' '}
              </span>
              {p.label}
            </span>
            <p className="reading-text">
              {hit ? (
                <>
                  {p.text.slice(0, hit[0])}
                  <mark id="evidence-mark" tabIndex={-1} className="rounded bg-warning-soft px-0.5 text-text underline decoration-warning decoration-2 underline-offset-4">
                    <span className="sr-only" lang={ui}>
                      {t('reading.evidenceStart')}{' '}
                    </span>
                    {p.text.slice(hit[0], hit[1])}
                    <span className="sr-only" lang={ui}>
                      {' '}
                      {t('reading.evidenceEnd')}
                    </span>
                  </mark>
                  {p.text.slice(hit[1])}
                </>
              ) : (
                p.text
              )}
            </p>
          </div>
        );
      })}
    </article>
  );
}
