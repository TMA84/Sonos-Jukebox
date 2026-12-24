import { THEME_ART } from './theme-art';

export interface Theme {
  id: keyof typeof THEME_ART;
  label: string;
  accent: string;
  /** Tints the dark surfaces; the accent itself if omitted */
  tint?: string;
}

export const THEMES: Theme[] = [
  { id: 'spring', label: 'Frühling', accent: '#f4a9c4' },
  { id: 'summer', label: 'Sommer', accent: '#ffd257' },
  { id: 'autumn', label: 'Herbst', accent: '#e0975a' },
  { id: 'winter', label: 'Winter', accent: '#a9d3ea' },
  { id: 'carnival', label: 'Fasching', accent: '#c9a2f2' },
  { id: 'easter', label: 'Ostern', accent: '#c6dc72' },
  { id: 'halloween', label: 'Halloween', accent: '#ff9a4d' },
  { id: 'muertos', label: 'Día de Muertos', accent: '#ff7db4' },
  { id: 'martin', label: 'Sankt Martin', accent: '#ffc163' },
  { id: 'christmas', label: 'Weihnachten', accent: '#f0736a', tint: '#4fa873' },
  { id: 'newyear', label: 'Silvester', accent: '#ecd08a' },
];

const DAY = 24 * 60 * 60 * 1000;

/** Easter Sunday in the Gregorian calendar (Gauss/Meeus), as UTC midnight */
export function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h =
    (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Holidays win over the season */
export function themeIdForDate(date: Date): Theme['id'] {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  // Compare whole days in UTC, so daylight saving cannot shift the result
  const toEaster = Math.round(
    (Date.UTC(date.getFullYear(), month - 1, day) - easterSunday(date.getFullYear())) / DAY
  );

  if ((month === 12 && day >= 30) || (month === 1 && day === 1)) return 'newyear';
  if (month === 12 && day <= 26) return 'christmas';
  if (toEaster >= -52 && toEaster <= -47) return 'carnival'; // Thursday to Shrove Tuesday
  if (toEaster >= -7 && toEaster <= 1) return 'easter'; // Palm Sunday to Easter Monday
  if (month === 10 && day >= 24) return 'halloween';
  if (month === 11 && day <= 2) return 'muertos';
  if (month === 11 && day >= 4 && day <= 11) return 'martin';

  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
