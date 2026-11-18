import { useTranslation } from 'react-i18next';
import { Segmented, Slider, Switch } from '@/components/ui/Choice';
import { useA11y } from '@/lib/A11yProvider';
import { setLang, type Lang } from '@/i18n';

/** Interface language and colour theme. */
export function DisplaySettings() {
  const { t, i18n } = useTranslation();
  const { settings, update } = useA11y();
  return (
    <div className="flex flex-col gap-5">
      <Segmented
        legend={t('lang.label')}
        name="settings-lang"
        value={i18n.language as Lang}
        onChange={(v) => void setLang(v)}
        options={[
          { value: 'kk', label: t('lang.kk') },
          { value: 'ru', label: t('lang.ru') },
        ]}
      />
      <Segmented
        legend={t('theme.label')}
        name="settings-theme"
        value={settings.theme}
        onChange={(v) => update({ theme: v })}
        options={[
          { value: 'light', label: t('theme.light') },
          { value: 'dark', label: t('theme.dark') },
          { value: 'system', label: t('theme.system') },
        ]}
      />
    </div>
  );
}

/** Accessibility settings (applied immediately, stored locally and in the account). */
export function A11ySettingsPanel() {
  const { t } = useTranslation();
  const { settings, update } = useA11y();
  return (
    <div className="flex flex-col gap-4">
      <Slider
        label={t('a11y.textSize')}
        min={100}
        max={200}
        step={10}
        value={settings.textScale}
        onChange={(v) => update({ textScale: v })}
        format={(v) => `${v} %`}
      />
      <Segmented
        legend={t('a11y.lineHeight')}
        name="settings-lh"
        value={settings.lineHeight}
        onChange={(v) => update({ lineHeight: v })}
        options={[
          { value: 1.55, label: t('a11y.lineHeightNormal') },
          { value: 1.8, label: t('a11y.lineHeightRelaxed') },
          { value: 2.1, label: t('a11y.lineHeightLoose') },
        ]}
      />
      <p lang="en" className="reading-text rounded-xl bg-surface-2 p-3">
        {t('a11y.preview')}
      </p>
      <div className="flex flex-col divide-y divide-border">
        <Switch label={t('a11y.dyslexiaFont')} hint={t('a11y.dyslexiaFontHint')} checked={settings.dyslexiaFont} onChange={(v) => update({ dyslexiaFont: v })} />
        <Switch label={t('a11y.highContrast')} checked={settings.highContrast} onChange={(v) => update({ highContrast: v })} />
        <Switch label={t('a11y.reduceMotion')} checked={settings.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
        <Switch label={t('a11y.extraTime')} hint={t('a11y.extraTimeHint')} checked={settings.extraTime} onChange={(v) => update({ extraTime: v })} />
      </div>
      <Slider
        label={t('a11y.ttsRate')}
        min={0.75}
        max={1.25}
        step={0.05}
        value={settings.ttsRate}
        onChange={(v) => update({ ttsRate: Math.round(v * 100) / 100 })}
        format={(v) => `${v.toFixed(2)}×`}
      />
    </div>
  );
}
