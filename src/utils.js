// Small helpers shared by every module.
import { t } from './language.js';

export const $ = (id) => document.getElementById(id);

export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Also when it is held sideways. */
export const isPhone = innerWidth < 760 || (innerHeight < 480 && matchMedia('(pointer: coarse)').matches);

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const formatNumber = (value, digits = 0) =>
  value.toLocaleString(t('tr-TR', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => '&#' + char.charCodeAt(0) + ';');

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export const smoothstep = (t) => t * t * (3 - 2 * t);

/** For a link whose view opens without leaving the map. A new tab still gets the page that it leads to. */
export const onPlainClick = (link, action) =>
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    action();
  });
