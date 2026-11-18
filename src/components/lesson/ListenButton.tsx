import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useA11y } from '@/lib/A11yProvider';

/**
 * Text-to-speech for English lesson content (accessibility feature, not a Listening section).
 * Hidden when the browser has no speechSynthesis. Speed comes from the a11y settings.
 */
export function ListenButton({ text, className }: { text: string; className?: string }) {
  const { t } = useTranslation();
  const { settings } = useA11y();
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // stop speaking when leaving the page
  useEffect(() => () => void (supported && window.speechSynthesis.cancel()), [supported]);

  if (!supported) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = settings.ttsRate;
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <Button
      variant="secondary"
      className={className}
      onClick={toggle}
      leftIcon={speaking ? <Square aria-hidden className="size-5" /> : <Volume2 aria-hidden className="size-5" />}
    >
      {speaking ? t('common.stop') : t('common.listen')}
    </Button>
  );
}
