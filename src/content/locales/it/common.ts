import type { CommonContent } from '../../../types/content';
import { commonContent as en } from '../en/common';

/**
 * Italian shared chrome. Project-card and zoom labels still fall back to the
 * English dictionary until the inner pages migrate to Italian.
 */
export const commonContent: CommonContent = {
  ...en,
  header: {
    brandName: 'Daniele Moltisanti',
    brandRole: 'AI Strategist & Builder',
    brandAltLight: 'Firma di Daniele Moltisanti',
    brandAltDark: 'Firma di Daniele Moltisanti',
    themeToggleAriaLabel: 'Cambia tema chiaro o scuro',
    menuToggleAriaLabel: 'Apri la navigazione',
    backToPortfolioLabel: '← Home',
    cta: { label: 'Scrivimi', href: '#contatti', ariaLabel: 'Vai ai contatti' },
  },
  footer: {
    brandName: 'Daniele Moltisanti',
    brandAltLight: 'Firma di Daniele Moltisanti',
    brandAltDark: 'Firma di Daniele Moltisanti',
    copyrightTemplate: '© {year}',
    insightsLabel: 'Articoli',
    privacyLabel: 'Privacy e termini',
    linksAriaLabel: 'Link del footer e profili social',
    signature: 'Building AI. Exploring what’s next.',
    disclaimer: 'Progetti e opinioni personali, non del mio datore di lavoro.',
  },
};
