import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { randomMeme } from '@/content/memes';
import type { Lang } from '@/i18n';
import { Button } from '@/components/ui/Button';

export type PixelName =
  | 'house'
  | 'book'
  | 'pen'
  | 'abc'
  | 'user'
  | 'star'
  | 'bulb'
  | 'news'
  | 'poll'
  | 'smile'
  | 'heart'
  | 'clock';

export function PixelIcon({
  name,
  size = 24,
  motion,
  className,
}: {
  name: PixelName;
  size?: number;
  motion?: 'twinkle' | 'glow' | 'wiggle';
  className?: string;
}) {
  return (
    <img
      src={`/retro/${name}.svg`}
      alt=""
      width={size}
      height={size}
      className={cn('retro-pixel inline-block shrink-0', motion && `retro-${motion}`, className)}
    />
  );
}

export function RetroBadge({ kind, className }: { kind: 'new' | 'free' | 'hot'; className?: string }) {
  const { t } = useTranslation();
  return (
    <span lang="en" className={cn('retro-badge', className)}>
      {t(`retro.${kind}`)}
    </span>
  );
}

export function Construction({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <img
      src="/retro/construction.svg"
      alt={t('retro.construction')}
      width={176}
      height={64}
      className={cn('retro-wiggle inline-block', className)}
    />
  );
}

export function MemeCard({ headingLevel = 'h3', className }: { headingLevel?: 'h2' | 'h3'; className?: string }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === 'ru' ? 'ru' : 'kk') as Lang;
  const [meme, setMeme] = useState(() => randomMeme());
  const Heading = headingLevel;
  return (
    <section aria-label={t('retro.memeTitle')} className={cn('flex flex-col gap-2', className)}>
      <Heading lang="en" className="text-lg font-bold">
        <PixelIcon name="smile" size={20} motion="twinkle" className="mr-1.5 align-[-3px]" />
        {t('retro.memeTitle')} <RetroBadge kind="hot" />
      </Heading>
      <figure className="flex flex-col gap-1.5">
        <img
          src={meme.image}
          alt={meme.alt[lang]}
          width={320}
          height={240}
          className="h-auto w-full max-w-[320px] border-2 border-frame bg-surface"
        />
        <figcaption lang="en" className="font-bold">
          {meme.caption}
        </figcaption>
      </figure>
      <p className="text-sm">
        <span className="font-bold">{t('retro.memeRule')}: </span>
        {meme.rule[lang]}
      </p>
      <div>
        <Button variant="secondary" onClick={() => setMeme((m) => randomMeme(m.id))}>
          {t('retro.memeAnother')}
        </Button>
      </div>
    </section>
  );
}
