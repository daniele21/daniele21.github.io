import sharp from 'sharp';

export function previewUrl(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return new URL(base + path, 'https://danielemoltisanti.com/').href;
}

export async function articlePreview(
  data: {slug: string; demo?: boolean; title: string} | undefined,
  cover?: string,
  alt?: string,
) {
  if (!data) return {};
  const fallback = '/og/updates/' + (data.demo ? 'demo-' : '') + data.slug + '.png';
  const size = cover ? await sharp('public' + cover).metadata() : {width: 1200, height: 630};
  return {
    ogImage: previewUrl(cover || fallback),
    ogImageAlt: alt || data.title,
    ogImageWidth: size.width,
    ogImageHeight: size.height,
  };
}
