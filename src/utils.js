// Small helpers shared by every module.

export const $ = (i) => document.getElementById(i);

export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

export const isPhone = innerWidth < 760;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const formatNumber = (n, k = 0) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export const smoothstep = (t) => t * t * (3 - 2 * t);
