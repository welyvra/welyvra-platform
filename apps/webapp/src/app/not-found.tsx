import { EmptyState } from '@/components/ui/EmptyState';
import { getTranslations } from '@/services/locale';
export default async function NotFound() {
  const { t } = await getTranslations();
  return (
    <EmptyState
      title={t('Not found')}
      description={t('This item does not exist or belongs to another organization.')}
    />
  );
}
