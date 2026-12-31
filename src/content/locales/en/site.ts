import { personalBrand } from './personal-brand';
import type { SiteMetadata, NavItem } from '../../../types/content';

export const siteMetadata: SiteMetadata = {
  title: personalBrand.title,
  description: personalBrand.intro,
  canonical: 'https://daniele21.github.io/',
  socialTitle: personalBrand.title,
  socialDescription: personalBrand.intro,
  ogImage: 'https://danielemoltisanti.com/social-card-661c888e.png',
};

export const navigation: NavItem[] = [
  { label: 'Updates', href: 'updates/' },
  { label: 'Projects', href: '#projects' },
  { label: 'Research', href: 'research/' },
  { label: 'About', href: 'about' },
];

export const socialLinks = {
  github: 'https://github.com/daniele21',
  linkedin: 'https://www.linkedin.com/in/daniele-moltisanti/',
  staituned: 'https://staituned.com',
  email: 'danielemoltisanti@gmail.com',
};

