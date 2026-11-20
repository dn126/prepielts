import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Display';
import { PixelIcon } from '@/components/retro/RetroBits';

type InfoTopic = 'about' | 'privacy' | 'contact';

export default function InfoPage({ topic }: { topic: InfoTopic }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t(`info.${topic}`)} back="/" />
      <Card className="flex items-start gap-3">
        <PixelIcon name={topic === 'contact' ? 'news' : topic === 'privacy' ? 'user' : 'star'} size={32} />
        <p>{t(`info.${topic}Text`)}</p>
      </Card>
    </div>
  );
}
