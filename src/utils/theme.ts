export const THEME_LIGHT = {
  bg: '#F5F5F5',
  panel: '#FFFFFF',
  panelAlt: '#EEEEEE',
  border: '#D9D9D9',
  text: '#0A0A0A',
  textMuted: '#767676',
  primary: '#1A1A1A',
  primaryLight: '#555555',
  shadow: '0 1px 3px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.07)',
} as const;

export const THEME_DARK = {
  bg: '#0A0A0A',
  panel: '#1A1A1A',
  panelAlt: '#242424',
  border: '#333333',
  text: '#F5F5F5',
  textMuted: '#999999',
  primary: '#E0E0E0',
  primaryLight: '#BBBBBB',
  shadow: '0 1px 3px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.5)',
} as const;

export type Theme = typeof THEME_LIGHT;

export const SWATCH_PALETTE = [
  '#7C9473','#6E8FA0','#B99B72','#A97C87',
  '#8D8A5F','#8C7EA0','#6F8F86','#9C8F7A',
];

export const PAYMENT_METHODS = [
  { id: 'efectivo', name: 'Efectivo' },
  { id: 'tarjeta', name: 'Tarjeta' },
  { id: 'yape', name: 'Yape' },
] as const;

export const OVER_BUDGET_COLOR = '#B5716B';
export const VARIATION_UP_COLOR = '#B5716B';
