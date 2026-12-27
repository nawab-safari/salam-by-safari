import { describe, expect, it } from 'vitest';
import remembrances from '../src/data/remembrance.json';
import {
  PRAYER_METHODS,
  calculatePrayerTimes,
  findNextPrayer,
  formatCountdown,
  formatPrayerTime,
  qiblaBearing,
  cardinalDirection,
} from '../src/prayer-utils.js';

const coordinates = { latitude: 33.6844, longitude: 73.0479 };
const date = new Date('2026-12-24T12:00:00Z');

describe('Part 2 prayer calculations', () => {
  it('calculates a complete ordered daily schedule for the selected school', () => {
    const standard = calculatePrayerTimes({ ...coordinates, date });
    const hanafi = calculatePrayerTimes({ ...coordinates, madhab: 'Hanafi', date });
    for (const times of [standard, hanafi]) {
      for (const name of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
        expect(times[name], name).toBeInstanceOf(Date);
        expect(Number.isNaN(times[name].getTime()), name).toBe(false);
      }
      expect(times.Fajr < times.Sunrise).toBe(true);
      expect(times.Sunrise < times.Dhuhr).toBe(true);
      expect(times.Dhuhr < times.Asr).toBe(true);
      expect(times.Asr < times.Maghrib).toBe(true);
      expect(times.Maghrib < times.Isha).toBe(true);
    }
    expect(hanafi.Asr.getTime()).toBeGreaterThan(standard.Asr.getTime());
    expect(PRAYER_METHODS.length).toBeGreaterThanOrEqual(12);
  });

  it('finds the next prayer and rolls over to tomorrow’s Fajr', () => {
    const at = hour => new Date(`2026-12-24T${String(hour).padStart(2, '0')}:00:00Z`);
    const times = { Fajr: at(5), Dhuhr: at(12), Asr: at(15), Maghrib: at(17), Isha: at(19) };
    expect(findNextPrayer(times, null, at(13))).toMatchObject({ name: 'Asr' });
    const tomorrow = { ...times, Fajr: new Date('2026-12-25T05:00:00Z') };
    expect(findNextPrayer(times, tomorrow, at(20))).toMatchObject({ name: 'Fajr', tomorrow: true });
    expect(findNextPrayer({}, null, at(20))).toBeNull();
  });

  it('formats countdowns and computes a great-circle Qibla bearing', () => {
    expect(formatCountdown(3661000)).toBe('01:01:01');
    expect(formatCountdown(90061000)).toBe('1d 01:01:01');
    expect(formatCountdown(-1000)).toBe('00:00:00');
    expect(qiblaBearing(coordinates.latitude, coordinates.longitude)).toBeCloseTo(255.9, 1);
    expect(cardinalDirection(255.9)).toBe('WSW');
    expect(formatPrayerTime(new Date('2026-12-24T12:05:00Z'), '24')).toMatch(/\d/);
    expect(() => calculatePrayerTimes({ latitude: 100, longitude: 0 })).toThrow();
    expect(() => qiblaBearing(100, 0)).toThrow();
  });
});

describe('Part 2 remembrance content', () => {
  it('has six unique, complete dhikr presets', () => {
    expect(remembrances).toHaveLength(6);
    expect(new Set(remembrances.map(item => item.id)).size).toBe(6);
    for (const item of remembrances) {
      expect(item.name).toBeTruthy();
      expect(item.arabic).toBeTruthy();
      expect(item.transliteration).toBeTruthy();
      expect(item.translation).toBeTruthy();
    }
  });
});
