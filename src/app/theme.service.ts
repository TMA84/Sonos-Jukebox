import { Injectable } from '@angular/core';
import { THEME_ART } from './theme-art';
import { Theme, THEMES, themeIdForDate } from './themes';

const STORAGE_KEY = 'themeMode';

type Rgb = [number, number, number];

const toRgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (base: string, colour: string, amount: number): string => {
  const [from, to] = [toRgb(base), toRgb(colour)];
  return (
    '#' +
    from
      .map((v, i) =>
        Math.round(v + (to[i] - v) * amount)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};

/**
 * Colours and motif for the season. `mode` is 'auto' (by date), 'none' (standard design)
 * or the id of a fixed theme.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  mode = 'auto';
  current: Theme | null = null;
  private applied: string | null = null;
  private variableNames: string[] = [];

  start() {
    // The last known mode avoids a flash of the wrong colours until the server answers
    this.setMode(localStorage.getItem(STORAGE_KEY));
    // The display runs for weeks: pick up the new day without a reload
    setInterval(() => this.apply(), 10 * 60 * 1000);
  }

  setMode(mode: string | null | undefined) {
    this.mode = mode || 'auto';
    localStorage.setItem(STORAGE_KEY, this.mode);
    this.apply();
  }

  private apply() {
    const id = this.mode === 'auto' ? themeIdForDate(new Date()) : this.mode;
    if (id === this.applied) return;
    this.applied = id;
    this.current = THEMES.find(theme => theme.id === id) || null;

    const style = document.documentElement.style;
    const values = this.current ? this.variables(this.current) : {};
    this.variableNames.forEach(name => style.removeProperty(name));
    this.variableNames = Object.keys(values);
    this.variableNames.forEach(name => style.setProperty(name, values[name]));
  }

  private variables({ id, accent, tint = accent }: Theme): Record<string, string> {
    const ink = mix('#121212', tint, 0.04);
    const cap = mix('#2b2b2b', tint, 0.09);
    return {
      '--app-bg': ink,
      '--ink': ink,
      '--surface': mix('#1d1d1d', tint, 0.06),
      '--surface-elevated': cap,
      '--cap': cap,
      '--surface-hover': mix('#383838', tint, 0.12),
      '--cap-active': mix('#484848', tint, 0.2),
      '--primary': accent,
      '--primary-light': accent,
      '--primary-dark': mix(accent, '#000000', 0.18),
      '--light': accent,
      '--accent-fill': accent,
      '--glow': mix('#121212', tint, 0.3),
      '--glow-bright': mix('#121212', tint, 0.55),
      '--ion-color-primary': accent,
      '--ion-color-primary-rgb': toRgb(accent).join(', '),
      '--ion-color-primary-shade': mix(accent, '#000000', 0.18),
      '--motif': this.image(THEME_ART[id]),
    };
  }

  private image(shapes: string): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${shapes}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }
}
