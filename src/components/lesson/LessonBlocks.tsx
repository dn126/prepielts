import {
  BookOpen,
  Check,
  ClipboardCheck,
  FileText,
  Info,
  LayoutList,
  Lightbulb,
  ListOrdered,
  MessageSquareQuote,
  Quote,
  Square,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Block, BlockOf } from '@/content/blocks';
import { useWritingTask } from '@/data/hooks';
import { countWords } from '@/lib/text';
import { Badge, Skeleton } from '@/components/ui/Display';
import { TaskChart } from '@/components/charts/TaskChart';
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
    case 'steps':
      return <StepsBlock block={block} />;
    case 'structure':
      return <StructureBlock block={block} />;
    case 'phrases':
      return <PhrasesBlock block={block} />;
    case 'sample':
      return <SampleBlock block={block} />;
    case 'checklist':
      return <ChecklistBlock block={block} />;
    case 'chart':
      return <ChartBlock taskId={block.task_id} />;
  }
}

export function StepsBlock({ block }: { block: BlockOf<'steps'> }) {
  const { t } = useTranslation();
  return (
    <section className="card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-extrabold">
        <ListOrdered aria-hidden className="size-5 text-link" />
        {block.title ? <span lang="en">{block.title}</span> : t('lesson.steps')}
      </h3>
      <ol lang="en" className="flex flex-col gap-2">
        {block.items.map((s, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-link">
              {i + 1}
            </span>
            <span className="pt-0.5">
              <InlineMd text={s} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function StructureBlock({ block }: { block: BlockOf<'structure'> }) {
  const { t } = useTranslation();
  return (
    <section className="card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-extrabold">
        <LayoutList aria-hidden className="size-5 text-link" />
        {block.title ? <span lang="en">{block.title}</span> : t('lesson.structure')}
      </h3>
      <ol lang="en" className="flex flex-col gap-2">
        {block.items.map((s, i) => (
          <li key={i} className="rounded-xl border-l-4 border-primary bg-surface-2 px-3 py-2">
            <p className="font-bold">
              <InlineMd text={s.label} />
            </p>
            <p className="text-text-2">
              <InlineMd text={s.text} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function PhrasesBlock({ block }: { block: BlockOf<'phrases'> }) {
  return (
    <section className="card p-4">
      <h3 lang="en" className="mb-3 flex items-center gap-2 font-extrabold">
        <MessageSquareQuote aria-hidden className="size-5 text-accent-text" />
        {block.title}
      </h3>
      <ul lang="en" className="flex flex-wrap gap-2">
        {block.items.map((p, i) => (
          <li key={i} className="rounded-xl border border-border-strong px-3 py-1.5 font-semibold">
            <InlineMd text={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SampleBlock({ block }: { block: BlockOf<'sample'> }) {
  const { t } = useTranslation();
  const task = useWritingTask(block.task_id);
  return (
    <section className="card flex flex-col gap-3 p-4">
      <h3 className="flex flex-wrap items-center gap-2 font-extrabold">
        <FileText aria-hidden className="size-5 text-link" />
        {block.title ? <span lang="en">{block.title}</span> : t('lesson.sample')}
        <Badge tone="neutral" className="ml-auto">
          {t('form.words', { count: countWords(block.body) })}
        </Badge>
      </h3>
      {task.data && (
        <div className="rounded-xl bg-surface-2 p-3">
          <p className="mb-1 text-sm font-bold text-text-2">{t('lesson.task')}</p>
          <div lang="en" className="flex flex-col gap-2 italic">
            <Paragraphs text={task.data.prompt} />
          </div>
        </div>
      )}
      <div lang="en" className="reading-text flex flex-col gap-3">
        <Paragraphs text={block.body} />
      </div>
      {block.note && (
        <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-link" />
          <span lang="en">
            <InlineMd text={block.note} />
          </span>
        </p>
      )}
    </section>
  );
}

export function ChecklistBlock({ block }: { block: BlockOf<'checklist'> }) {
  const { t } = useTranslation();
  return (
    <section className="card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-extrabold">
        <ClipboardCheck aria-hidden className="size-5 text-success" />
        {block.title ? <span lang="en">{block.title}</span> : t('lesson.checklist')}
      </h3>
      <ul lang="en" className="flex flex-col gap-2">
        {block.items.map((s, i) => (
          <li key={i} className="flex items-start gap-2">
            <Square aria-hidden className="mt-1 size-4 shrink-0 text-text-2" />
            <span>
              <InlineMd text={s} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Chart of a writing task, loaded by id. */
export function ChartBlock({ taskId }: { taskId: string }) {
  const task = useWritingTask(taskId);
  if (task.isPending) return <Skeleton lines={6} />;
  if (!task.data?.chart_data) return null;
  return <TaskChart data={task.data.chart_data} />;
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
