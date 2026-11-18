import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ListChecks, Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { WritingTaskRow } from '@/content/schema';
import type { Essay, EssayCheck, EssayInput } from '@/data/schema';
import { useSaveEssay } from '@/data/hooks';
import { uuid } from '@/data/user-local';
import { useA11y } from '@/lib/A11yProvider';
import { withExtraTime } from '@/lib/a11y';
import { checkEssay } from '@/lib/essay-check';
import { countWords } from '@/lib/text';
import { Paragraphs } from '@/components/lesson/InlineMd';
import { TaskChart } from '@/components/charts/TaskChart';
import { Button } from '@/components/ui/Button';
import { Alert, ProgressBar } from '@/components/ui/Display';
import { TextArea } from '@/components/ui/Field';
import { TimerDisplay } from '@/components/ui/Quiz';
import { EssayResults } from './EssayResults';

const AUTOSAVE_MS = 1000;

/**
 * Essay editor: prompt (+ chart), timer (20 / 40 min, +25 % with the a11y setting), word count,
 * autosave of drafts and rule-based feedback. Spell-check is off, as in the computer-delivered test.
 */
export function EssayEditor({ task, initial }: { task: WritingTaskRow; initial: Essay | null }) {
  const { t, i18n } = useTranslation();
  const { settings } = useA11y();
  const { mutate: saveEssay, isError: saveFailed } = useSaveEssay();

  const [id] = useState(() => initial?.id ?? uuid());
  const [text, setText] = useState(initial?.text ?? '');
  // elapsed = time saved before + time since the timer was (re)started; measured from timestamps
  const [baseElapsed, setBaseElapsed] = useState(initial?.duration_sec ?? 0);
  const [runStart, setRunStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const running = runStart !== null;
  const elapsed = baseElapsed + (runStart !== null ? Math.max(0, Math.floor((now - runStart) / 1000)) : 0);
  const [checks, setChecks] = useState<EssayCheck[] | null>(initial?.checks ?? null);
  const [checkedText, setCheckedText] = useState<string | null>(initial?.status === 'checked' ? initial.text : null);
  const [savedAt, setSavedAt] = useState<Date | null>(initial ? new Date(initial.updated_at) : null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const wc = countWords(text);
  const limit = withExtraTime((task.task === 'task1' ? 20 : 40) * 60, settings);
  const left = Math.max(0, limit - elapsed);
  const outdated = !!checks && text !== checkedText;

  // latest values for saves triggered by timers / unmount
  const latest = useRef({ text, elapsed, checks, checkedText, dirty: false });
  useEffect(() => {
    latest.current = { ...latest.current, text, elapsed, checks, checkedText };
  });

  const persist = useCallback(
    (over: Partial<EssayInput> = {}) => {
      const l = latest.current;
      if (!l.dirty && !over.status) return;
      if (!l.text.trim() && !initial) return; // never store empty new essays
      const checked = !!l.checks && l.text === l.checkedText;
      latest.current.dirty = false;
      saveEssay(
        {
          id,
          task_id: task.id,
          text: l.text,
          word_count: countWords(l.text),
          duration_sec: l.elapsed,
          checks: l.checks,
          status: checked ? 'checked' : 'draft',
          ...over,
        },
        { onSuccess: () => setSavedAt(new Date()) },
      );
    },
    [saveEssay, id, task.id, initial],
  );

  // timer
  useEffect(() => {
    if (!running) return;
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, [running]);

  const start = () => {
    const t = Date.now();
    setNow(t);
    setRunStart(t);
  };
  const stop = () => {
    setBaseElapsed(elapsed);
    setRunStart(null);
  };

  // autosave shortly after typing stops
  useEffect(() => {
    const h = setTimeout(() => persist(), AUTOSAVE_MS);
    return () => clearTimeout(h);
  }, [text, persist]);

  // save when leaving the page
  useEffect(() => () => persist(), [persist]);

  const onChange = (value: string) => {
    latest.current.dirty = true;
    setText(value);
    if (!running && elapsed === 0) start();
  };

  const toggleTimer = () => {
    if (running) {
      latest.current.dirty = true;
      persist();
      stop();
    } else start();
  };

  const onCheck = () => {
    const result = checkEssay(text, task);
    setChecks(result);
    setCheckedText(text);
    if (running) stop();
    latest.current = { ...latest.current, checks: result, checkedText: text, dirty: true };
    persist({ checks: result, status: 'checked' });
    // results are rendered by now (discrete event updates flush synchronously)
    requestAnimationFrame(() => resultsRef.current?.focus());
  };

  const timeFmt = new Intl.DateTimeFormat(i18n.language === 'ru' ? 'ru-RU' : 'kk-KZ', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-5">
      <details open className="card group p-4">
        <summary className="flex min-h-12 cursor-pointer items-center font-bold">{t('lesson.task')}</summary>
        <div className="mt-2 flex flex-col gap-3">
          <div lang="en" className="reading-text flex flex-col gap-2">
            <Paragraphs text={task.prompt} />
            <p className="text-sm font-semibold text-text-2">Write at least {task.min_words} words.</p>
          </div>
          {task.chart_data && <TaskChart data={task.chart_data} />}
        </div>
      </details>

      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border bg-bg px-4 py-2">
        <TimerDisplay secondsLeft={left} />
        <p className="font-bold tabular-nums">{t('essay.words', { count: wc, min: task.min_words })}</p>
        <p className="ml-auto text-sm text-text-2">{savedAt ? t('essay.saved', { time: timeFmt.format(savedAt) }) : t('essay.notSaved')}</p>
      </div>

      {left === 0 && (
        <Alert tone="warning" title={t('timer.timeUp')}>
          {t('essay.timeUpText')}
        </Alert>
      )}
      {saveFailed && <Alert tone="error">{t('errors.saveText')}</Alert>}

      <TextArea
        label={t('essay.answer')}
        hint={t('essay.spellHint')}
        lang="en"
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        rows={14}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        footer={<ProgressBar value={Math.min(wc, task.min_words)} max={task.min_words} label={t('essay.wordGoal', { min: task.min_words })} />}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" leftIcon={<ListChecks aria-hidden className="size-5" />} onClick={onCheck}>
          {t('essay.check')}
        </Button>
        <Button variant="secondary" size="lg" leftIcon={running ? <Pause aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />} onClick={toggleTimer}>
          {running ? t('essay.pause') : elapsed > 0 ? t('essay.resume') : t('essay.startTimer')}
        </Button>
        <Link to="/writing/essays" className="inline-flex min-h-12 items-center justify-center px-3 font-semibold sm:ml-auto">
          {t('essay.myEssays')}
        </Link>
      </div>

      {checks && <EssayResults ref={resultsRef} checks={checks} outdated={outdated} />}
    </div>
  );
}
