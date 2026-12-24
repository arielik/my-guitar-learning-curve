import { useI18n } from '../i18n';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="py-24">
      <h1 className="plate text-4xl">{t('notFound.title')}</h1>
      <p className="text-ash mt-4">{t('notFound.text')}</p>
      <a href="#/" className="btn-main mt-8">{t('notFound.home')}</a>
    </div>
  );
}
