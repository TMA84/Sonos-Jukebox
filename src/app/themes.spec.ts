import { easterSunday, themeIdForDate, THEMES } from './themes';

describe('themeIdForDate', () => {
  const on = (day: string) => themeIdForDate(new Date(`${day}T12:00:00`));

  it('calculates Easter', () => {
    const iso = (year: number) => new Date(easterSunday(year)).toISOString().slice(0, 10);
    expect([2024, 2025, 2026, 2027, 2038].map(iso)).toEqual([
      '2024-03-31',
      '2025-04-20',
      '2026-04-05',
      '2027-03-28',
      '2038-04-25',
    ]);
  });

  it('follows the seasons', () => {
    expect(['2027-01-15', '2027-05-10', '2027-07-01', '2027-09-20'].map(on)).toEqual([
      'winter',
      'spring',
      'summer',
      'autumn',
    ]);
  });

  it('starts and ends holidays on the right day', () => {
    expect(['2026-11-30', '2026-12-01', '2026-12-26', '2026-12-27'].map(on)).toEqual([
      'autumn',
      'christmas',
      'christmas',
      'winter',
    ]);
    expect(['2026-12-29', '2026-12-30', '2027-01-01', '2027-01-02'].map(on)).toEqual([
      'winter',
      'newyear',
      'newyear',
      'winter',
    ]);
    expect(['2027-02-03', '2027-02-04', '2027-02-09', '2027-02-10'].map(on)).toEqual([
      'winter',
      'carnival',
      'carnival',
      'winter',
    ]);
    expect(['2027-03-20', '2027-03-21', '2027-03-29', '2027-03-30'].map(on)).toEqual([
      'spring',
      'easter',
      'easter',
      'spring',
    ]);
    expect(
      [
        '2027-10-31',
        '2027-11-01',
        '2027-11-02',
        '2027-11-03',
        '2027-11-04',
        '2027-11-11',
        '2027-11-12',
      ].map(on)
    ).toEqual(['halloween', 'muertos', 'muertos', 'autumn', 'martin', 'martin', 'autumn']);
  });

  it('only returns themes that exist', () => {
    const ids = THEMES.map(theme => theme.id);
    for (let day = 0; day < 366; day++) {
      expect(ids).toContain(themeIdForDate(new Date(2028, 0, 1 + day, 12)));
    }
  });
});
