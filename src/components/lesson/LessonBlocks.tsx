import { BookOpen, Check, Lightbulb, Quote, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Block, BlockOf } from '@/content/blocks';
import { InlineMd, Paragraphs } from './InlineMd';

/** Renders lesson content. English content is marked lang="en" for screen readers / TTS. */
export function LessonBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((b, i) => (
        <LessonBlock key={i} block={b} />
      ))}
    </div>
  );
}

export function LessonBlock({ block }: { block: Block }) {
  switch (block.type) {
    case 'text':
      return (
        <div lang="en" className="flex flex-col gap-3">
          <Paragraphs text={block.md} />
        </div>
      );
    case 'rule':
      return <RuleBlock block={block} />;
    case 'examples':
      return <ExamplesBlock block={block} />;
    case 'table':
      return <TableBlock block={block} />;
    case 'mistakes':
      return <MistakesBlock block={block} />;
    case 'tip':
      return <TipBlock block={block} />;
    default:
      // guide blocks (steps, structure, phrases, sample, checklist, chart) are rendered from stage 4
      return null;
  }
}

export function RuleBlock({ block }: { block: BlockOf<'rule'> }) {
  const { t } = useTranslation();
  return (
    <section className="card border-l-4 border-l-primary p-4" aria-label={block.title ?? t('lesson.rule')}>
      <h3 className="mb-2 flex items-center gap-2 font-extrabold text-link">
        <BookOpen aria-hidden className="size-5" />
        {block.title ? <span lang="en">{block.title}</span> : t('lesson.rule')}
      </h3>
      {block.formula && (
        <p lang="en" className="mb-2 rounded-xl bg-primary-soft px-3 py-2 font-mono font-semibold text-text">
          {block.formula}
        </p>
      )}
      <div lang="en" className="flex flex-col gap-2">
        <Paragraphs text={block.body} />
      </div>
    </section>
  );
}

export function ExamplesBlock({ block }: { block: BlockOf<'examples'> }) {
  const { t } = useTranslation();
  return (
    <section className="card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-extrabold">
        <Quote aria-hidden className="size-5 text-accent-text" />
        {block.title ?? 'Examples'}
      </h3>
      <ul className="flex flex-col gap-3" aria-label={t('lesson.examples')}>
        {block.items.map((ex, i) => (
          <li key={i} className="border-l-2 border-accent pl-3">
            <p lang="en" className="reading-text !text-base">
              <InlineMd text={ex.en} />
            </p>
            {ex.note && (
              <p className="text-sm text-text-2">
                <InlineMd text={ex.note} />
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TableBlock({ block }: { block: BlockOf<'table'> }) {
  return (
    <div className="card overflow-hidden p-0">
      {/* Wrapper scrolls inside the card, the page itself never scrolls horizontally */}
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={block.caption}>
        <table lang="en" className="w-full border-collapse text-left">
          <caption className="px-4 pt-4 pb-2 text-left font-extrabold">{block.caption}</caption>
          <thead>
            <tr className="bg-surface-2">
              {block.headers.map((h) => (
                <th key={h} scope="col" className="border-y border-border px-4 py-2 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r} className="border-b border-border last:border-b-0">
                {row.map((cell, c) =>
                  c === 0 ? (
                    <th key={c} scope="row" className="px-4 py-2 align-top font-semibold">
                      <InlineMd text={cell} />
                    </th>
                  ) : (
                    <td key={c} className="px-4 py-2 align-top">
                      <InlineMd text={cell} />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MistakesBlock({ block }: { block: BlockOf<'mistakes'> }) {
  const { t } = useTranslation();
  return (
    <section className="card p-4">
      <h3 className="mb-3 font-extrabold">{t('lesson.mistakes')}</h3>
      <ul className="flex flex-col gap-3">
        {block.items.map((m, i) => (
          <li key={i} className="flex flex-col gap-1.5 rounded-xl bg-surface-2 p-3">
            <p className="flex items-start gap-2">
              <X aria-hidden className="mt-1 size-5 shrink-0 text-error" strokeWidth={3} />
              <span>
                <span className="font-bold text-error">{t('common.incorrect')}: </span>
                <s lang="en" className="decoration-error decoration-2">
                  <InlineMd text={m.wrong} />
                </s>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Check aria-hidden className="mt-1 size-5 shrink-0 text-success" strokeWidth={3} />
              <span>
                <span className="font-bold text-success">{t('common.correct')}: </span>
                <span lang="en">
                  <InlineMd text={m.right} />
                </span>
              </span>
            </p>
            {m.why && (
              <p className="pl-7 text-sm text-text-2">
                <InlineMd text={m.why} />
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TipBlock({ block }: { block: BlockOf<'tip'> }) {
  const { t } = useTranslation();
  return (
    <aside className="rounded-2xl border border-accent bg-warning-soft p-4">
      <h3 className="mb-1 flex items-center gap-2 font-extrabold text-accent-text">
        <Lightbulb aria-hidden className="size-5" />
        {block.title ?? t('lesson.tip')}
      </h3>
      <div lang="en" className="flex flex-col gap-2 text-text">
        <Paragraphs text={block.body} />
      </div>
    </aside>
  );
}
