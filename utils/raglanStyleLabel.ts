import i18n from '@/utils/translations';

/** Neckline name shown on project cards and the sample banner. */
export function raglanStyleLabel(style: string | null | undefined): string {
  if (style === 'v-neck') return i18n.t('vNeck');
  if (style === 'round-neck') return i18n.t('roundNeck');
  return i18n.t('regularCollar');
}
