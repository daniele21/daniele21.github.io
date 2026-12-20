import { personalBrand } from './personal-brand';
import type { CommonContent } from '../../../types/content';

export const commonContent: CommonContent = {
  header: {
    brandName: 'Daniele Moltisanti',
    brandRole: personalBrand.role,
    brandAltLight: 'Daniele Moltisanti signature',
    brandAltDark: 'Daniele Moltisanti signature',
    themeToggleAriaLabel: 'Toggle color theme',
    menuToggleAriaLabel: 'Open navigation',
    backToPortfolioLabel: '← Portfolio',
  },
  footer: {
    brandName: 'Daniele Moltisanti',
    brandAltLight: 'Daniele Moltisanti signature',
    brandAltDark: 'Daniele Moltisanti signature',
    copyrightTemplate: '© {year}',
  },
  pillarCard: {
    problemLabel: 'PROBLEM',
    solutionLabel: 'SOLUTION',
    exploreSummary: 'Explore the pillar',
    pageBtnLabel: 'Explore Harness Page →',
    repoLinkLabel: 'View repository ↗',
  },
  applicationCard: {
    provesBadgeLabel: 'PROVES',
    disclosureSummary: 'What it validates',
    deepDiveBtnLabel: 'Read Deep-Dive →',
    repoLinkLabel: 'View repository ↗',
  },
  imageZoomModal: {
    zoomInTitle: 'Zoom In',
    zoomOutTitle: 'Zoom Out',
    resetTitle: 'Reset Zoom',
    closeTitle: 'Close (Esc)',
    openOriginalText: 'Open original image in new tab ↗',
  },
};

