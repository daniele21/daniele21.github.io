import type { SiteMetadata, NavItem } from '../../../types/content';
import { socialLinks as enSocialLinks } from '../en/site';

const title = 'Daniele Moltisanti, AI Strategist & Builder';
const description = 'Capire dove va l’AI e scegliere cosa ha senso fare oggi. Esperienza strategica e ricerca indipendente: prodotti, benchmark su hardware consumer e tesi verificabili.';

export const siteMetadata: SiteMetadata = {
  title,
  description,
  canonical: 'https://daniele21.github.io/',
  socialTitle: title,
  socialDescription: description,
  ogImage: 'https://daniele21.github.io/social-card.png',
};

/** Primary navigation. Hash links resolve against the homepage from every route. */
export const navigation: NavItem[] = [
  { label: 'Laboratorio', href: '#laboratorio' },
  { label: 'Segnali', href: '#segnali' },
  { label: 'Progetti', href: '#progetti' },
  { label: 'Articoli', href: 'updates/' },
  { label: 'Chi sono', href: 'about' },
];

export const socialLinks = enSocialLinks;
