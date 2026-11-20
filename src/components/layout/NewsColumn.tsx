import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useWordLists } from '@/data/hooks';
import { MemeCard, PixelIcon, RetroBadge } from '@/components/retro/RetroBits';

const TIPS = ['tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6'] as const;
const POLL_OPTIONS = ['reading', 'writing', 'grammar'] as const;
type PollOption = (typeof POLL_OPTIONS)[number];
const POLL_KEY = 'rw.poll';

function dayIndex(length: number) {
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);
  return length > 0 ? day % length : 0;
}

function readVote(): PollOption | null {
  try {
    const v = localStorage.getItem(POLL_KEY);
    return POLL_OPTIONS.includes(v as PollOption) ? (v as PollOption) : null;
  } catch {
    return null;
  }
}

function WordOfDay() {
  const { t } = useTranslation();
  const lists = useWordLists();
  const synonyms = lists.data?.find((l) => l.kind === 'synonyms');
  if (!synonyms || synonyms.kind !== 'synonyms' || synonyms.data.length === 0) return null;
  const item = synonyms.data[dayIndex(synonyms.data.length)];
  return (
    <section aria-labelledby="news-word" className="flex flex-col gap-1">
      <h3 id="news-word" className="flex items-center gap-1.5 text-base font-bold">
        <PixelIcon name="book" size={18} />
        {t('retro.wordTitle')}
        <RetroBadge kind="new" />
      </h3>
      <p lang="en" className="text-lg font-bold">
        {item.word}
      </p>
      <p className="text-sm">
        {t('retro.wordSynonyms')}: <span lang="en">{item.synonyms.join(', ')}</span>
      </p>
    </section>
  );
}

function Poll() {
  const { t } = useTranslation();
  const [vote, setVote] = useState<PollOption | null>(readVote);
  const [choice, setChoice] = useState<PollOption | null>(vote);
  const [error, setError] = useState(false);
  const label = (o: PollOption) => t(`nav.${o}`);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!choice) {
      setError(true);
      return;
    }
    setError(false);
    setVote(choice);
    try {
      localStorage.setItem(POLL_KEY, choice);
    } catch {
      return;
    }
  }

  return (
    <section aria-labelledby="news-poll" className="flex flex-col gap-2">
      <h3 id="news-poll" className="flex items-center gap-1.5 text-xl font-bold">
        <PixelIcon name="poll" size={22} />
        {t('retro.pollTitle')}
      </h3>
      <div aria-live="polite">
        {vote && (
          <p className="font-bold">
            {t('retro.pollThanks', { answer: label(vote) })}
          </p>
        )}
      </div>
      {vote ? (
        <div>
          <button type="button" className="retro-btn min-h-12 cursor-pointer px-3" onClick={() => setVote(null)}>
            {t('retro.pollChange')}
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-1">
          <fieldset aria-describedby={error ? 'news-poll-error' : undefined}>
            <legend className="mb-1 text-sm">{t('retro.pollQuestion')}</legend>
            {POLL_OPTIONS.map((o) => (
              <label key={o} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="news-poll"
                  value={o}
                  checked={choice === o}
                  onChange={() => setChoice(o)}
                  className="size-4 accent-[var(--primary)]"
                />
                {label(o)}
              </label>
            ))}
          </fieldset>
          {error && (
            <p id="news-poll-error" role="alert" className="text-sm font-bold text-error">
              {t('retro.pollPick')}
            </p>
          )}
          <div className="flex justify-center">
            <button type="submit" className="retro-btn min-h-12 cursor-pointer px-4 font-bold">
              {t('retro.pollVote')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function NewsColumn() {
  const { t } = useTranslation();
  const tip = TIPS[dayIndex(TIPS.length)];
  const today = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
  return (
    <aside
      aria-labelledby="news-title"
      className="flex flex-col gap-3 border-[3px] border-frame bg-news p-3 text-sm rounded-tl-[28px] rounded-bl-[28px] retro:rounded-bl-none"
    >
      <h2 id="news-title" className="flex items-center gap-2 break-words text-2xl font-bold">
        <PixelIcon name="news" size={28} motion="wiggle" />
        {t('retro.news')}
      </h2>
      <p className="font-bold">{today}</p>
      <section aria-labelledby="news-tip" className="flex flex-col gap-1">
        <h3 id="news-tip" className="flex items-center gap-1.5 text-base font-bold">
          <PixelIcon name="bulb" size={18} motion="glow" />
          {t('retro.tipTitle')}
        </h3>
        <p>{t(`retro.${tip}`)}</p>
      </section>
      <hr className="border-frame" />
      <WordOfDay />
      <hr className="border-frame" />
      <MemeCard />
      <hr className="border-frame" />
      <Poll />
    </aside>
  );
}
