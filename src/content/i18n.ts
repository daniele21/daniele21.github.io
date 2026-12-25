import type { Locale, RootContent } from '../types/content';

import { siteMetadata as siteEn, navigation as navEn, socialLinks as socialEn } from './locales/en/site';
import { homeContent as homeEn } from './locales/en/home';
import { commonContent as commonEn } from './locales/en/common';
import { pillars as pillarsEn } from './locales/en/pillars';
import { applications as appsEn } from './locales/en/applications';
import { principles as principlesEn, enablements as enablementsEn, journeyLinks as journeyEn } from './locales/en/principles';
import { credibilityProofs as credibilityEn } from './locales/en/credibility';
import { siteMetadata as siteIt, navigation as navIt, socialLinks as socialIt } from './locales/it/site';
import { commonContent as commonIt } from './locales/it/common';

/** Italian is the editorial source language; English is an optional future edition. */
export const DEFAULT_LOCALE: Locale = 'it';

const dictionaries: Record<Locale, RootContent> = {
  en: {
    site: siteEn,
    navigation: navEn,
    socialLinks: socialEn,
    home: homeEn,
    common: commonEn,
    pillars: pillarsEn,
    applications: appsEn,
    principles: principlesEn,
    journeyLinks: journeyEn,
    enablements: enablementsEn,
    credibilityProofs: credibilityEn,
  },
  // Italian shared chrome. Legacy section dictionaries fall back to English
  // until each inner page migrates.
  it: {
    site: siteIt,
    navigation: navIt,
    socialLinks: socialIt,
    home: homeEn,
    common: commonIt,
    pillars: pillarsEn,
    applications: appsEn,
    principles: principlesEn,
    journeyLinks: journeyEn,
    enablements: enablementsEn,
    credibilityProofs: credibilityEn,
  },
};

/**
 * Resolves the complete strongly-typed root content dictionary for the requested locale.
 * Defaults to DEFAULT_LOCALE if not specified or unavailable.
 */
export function getContent(locale: Locale = DEFAULT_LOCALE): RootContent {
  return dictionaries[locale] || dictionaries[DEFAULT_LOCALE];
}
