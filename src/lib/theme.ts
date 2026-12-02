import type { InvitationConfig } from './types';

export const DISPLAY_FONTS = ['Great Vibes', 'Pinyon Script', 'Parisienne', 'Alex Brush', 'Allura', 'Playball', 'Tangerine'];
export const SERIF_FONTS = ['Cormorant Garamond', 'Playfair Display', 'Lora', 'EB Garamond', 'Cinzel'];

// Sinhala/Tamil names still look good when the script font has no Sinhala letters
const SINHALA_FALLBACK = '"Noto Serif Sinhala", "Noto Serif Tamil"';

export const COLOR_PRESETS: { name: string; colors: InvitationConfig['colors'] }[] = [
  { name: 'Maroon & Emerald', colors: { primary: '#722F37', secondary: '#097969', gold: '#D4AF37', background: '#FAF9F6', text: '#3B1C22' } },
  { name: 'Blush & Gold', colors: { primary: '#B76E79', secondary: '#E8B4B8', gold: '#C9A96E', background: '#FFF9F7', text: '#4A2C2F' } },
  { name: 'Navy & Gold', colors: { primary: '#1F3A5F', secondary: '#4A6FA5', gold: '#C9A227', background: '#F8F9FB', text: '#14213D' } },
  { name: 'Sage Garden', colors: { primary: '#5B7553', secondary: '#9CAF88', gold: '#C8A951', background: '#F7F8F3', text: '#2F3B2B' } },
  { name: 'Royal Purple', colors: { primary: '#5B2A86', secondary: '#9A79C9', gold: '#D4AF37', background: '#FBF9FD', text: '#2E1A47' } },
  { name: 'Classic Beige', colors: { primary: '#8B6B4A', secondary: '#C9A882', gold: '#C9A96E', background: '#FBF8F3', text: '#3E2F22' } },
  { name: 'Teal & Copper', colors: { primary: '#0F5257', secondary: '#B87333', gold: '#D4A373', background: '#F6FAF9', text: '#0B2E30' } },
];

/** Everything colour-related in the templates reads these CSS variables. */
export function applyTheme(config: InvitationConfig, target: HTMLElement = document.documentElement) {
  const { colors, fonts } = config;
  const set = (name: string, value: string) => target.style.setProperty(name, value);
  set('--color-brand-beige-deep', colors.primary);
  set('--color-brand-beige', colors.secondary);
  set('--color-brand-gold', colors.gold);
  set('--color-brand-gold-light', `color-mix(in srgb, ${colors.gold} 40%, white)`);
  set('--color-brand-ivory', colors.background);
  set('--color-brand-champagne', `color-mix(in srgb, ${colors.background} 55%, white)`);
  set('--color-brand-sand', `color-mix(in srgb, ${colors.background} 80%, ${colors.gold})`);
  set('--color-brand-mocha', colors.text);
  set('--font-display', `"${fonts.display}", ${SINHALA_FALLBACK}, cursive`);
  set('--font-serif', `"${fonts.serif}", ${SINHALA_FALLBACK}, serif`);
  loadGoogleFonts([fonts.display, fonts.serif]);
}

// Which weights/styles to request per font (Google Fonts rejects variants a font doesn't have)
const FONT_AXES: Record<string, string> = {
  'Cormorant Garamond': ':ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500',
  'Playfair Display': ':ital,wght@0,400;0,500;0,600;0,700;1,400',
  'Lora': ':ital,wght@0,400;0,500;0,600;0,700;1,400',
  'EB Garamond': ':ital,wght@0,400;0,500;0,600;0,700;1,400',
  'Cinzel': ':wght@400;500;600;700',
};

const loaded = new Set<string>();
export function loadGoogleFonts(families: string[]) {
  for (const family of families) {
    if (!family || loaded.has(family)) continue;
    loaded.add(family);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}${FONT_AXES[family] ?? ''}&display=swap`;
    document.head.appendChild(link);
  }
}

export function applyCustomCss(css: string) {
  let el = document.getElementById('customer-css') as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = 'customer-css';
    document.head.appendChild(el);
  }
  el.textContent = css || '';
}
