import type { SiteMetadata, NavItem } from '../../../types/content';
import { socialLinks as enSocialLinks } from '../en/site';

const title = 'Daniele Moltisanti: costruisco l’AI di oggi per capire quella di domani';
const description = 'Prodotti, benchmark e analisi indipendenti su dove sta andando l’intelligenza artificiale e cosa significa per chi deve decidere.';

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
  { label: 'Segnali', href: '#segnali' },
  { label: 'Progetti', href: '#progetti' },
  { label: 'Ricerca', href: 'research/' },
  { label: 'Insights', href: 'updates/' },
  { label: 'Chi sono', href: 'about' },
];

export const socialLinks = enSocialLinks;
