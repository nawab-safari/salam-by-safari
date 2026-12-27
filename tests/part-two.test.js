// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { prayerView, bindPrayer, cleanupPrayer } from '../src/prayer.js';
import { remembranceView, bindRemembrance } from '../src/remembrance.js';
import { spaceView, bindSpace, get } from '../src/space.js';
import { applyRouteMeta } from '../src/seo.js';

const coordinates = { latitude: 33.6844, longitude: 73.0479 };
const click = selector => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.click();
};
const change = (selector, value) => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.value = value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
};

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  document.head.innerHTML = '<meta name="description" content=""><meta name="robots" content="index,follow"><link rel="canonical" href="https://salam-by-safari.vercel.app/">';
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: vi.fn(success => success({ coords: coordinates })) },
  });
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vi.fn() });
  window.confirm = vi.fn(() => true);
});

afterEach(() => {
  cleanupPrayer();
  vi.restoreAllMocks();
});

describe('Prayer tools', () => {
  it('calculates times and Qibla only after location succeeds and saves settings', () => {
    document.body.innerHTML = prayerView();
    bindPrayer();
    expect(document.querySelectorAll('#prayer-times-grid > div')).toHaveLength(1);
    click('#prayer-location');
    expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledOnce();
    expect(document.querySelectorAll('#prayer-times-grid > div')).toHaveLength(6);
    expect(document.querySelector('#next-prayer-name').textContent).toMatch(/Fajr|Dhuhr|Asr|Maghrib|Isha/);
    expect(document.querySelector('#qibla-bearing').textContent).toMatch(/°/);
    change('#prayer-method', 'Karachi');
    change('#prayer-madhab', 'Hanafi');
    change('#prayer-time-format', '24');
    expect(get('prayer-method', '')).toBe('Karachi');
    expect(get('prayer-madhab', '')).toBe('Hanafi');
    expect(get('prayer-time-format', '')).toBe('24');
    click('#qibla-direction');
    expect(document.querySelector('#qibla-bearing').textContent).toContain('255.9');
  });

  it('explains denied location without calculating or requesting permission', () => {
    navigator.geolocation.getCurrentPosition.mockImplementation((success, error) => error({ code: 1 }));
    document.body.innerHTML = prayerView();
    bindPrayer();
    click('#prayer-location');
    expect(document.querySelector('#prayer-location-status').textContent).toContain('denied');
    expect(document.querySelector('#prayer-times-grid').textContent).toContain('Use your location');
    expect(document.querySelector('#qibla-bearing').textContent).toBe('Find your Qibla');
  });
});

describe('Remembrance tools', () => {
  it('shares the existing tasbih count, saves targets and rounds, and restores them', () => {
    localStorage.setItem('salam-tasbih', JSON.stringify(2));
    document.body.innerHTML = remembranceView();
    bindRemembrance();
    expect(document.querySelector('#remembrance-count strong').textContent).toBe('2');
    expect(document.querySelectorAll('#remembrance-dhikr option')).toHaveLength(6);
    click('#remembrance-count');
    expect(get('tasbih', 0)).toBe(3);
    change('#remembrance-target', '99');
    expect(get('remembrance-target', 33)).toBe(99);
    click('#remembrance-save-round');
    expect(JSON.parse(localStorage.getItem('salam-remembrance-history'))).toHaveLength(1);
    expect(document.querySelectorAll('.remembrance-history-list li')).toHaveLength(1);

    document.body.innerHTML = remembranceView();
    bindRemembrance();
    expect(document.querySelector('#remembrance-count strong').textContent).toBe('3');
    expect(document.querySelector('#remembrance-target').value).toBe('99');
    expect(document.querySelectorAll('.remembrance-history-list li')).toHaveLength(1);
  });

  it('supports custom targets, optional vibration, and history deletion', () => {
    document.body.innerHTML = remembranceView();
    bindRemembrance();
    change('#remembrance-target', 'custom');
    change('#remembrance-custom-target', '0');
    expect(document.querySelector('#remembrance-status').textContent).toContain('1 to 1,000');
    change('#remembrance-custom-target', '50');
    expect(get('remembrance-target', 33)).toBe(50);
    const vibration = document.querySelector('#remembrance-vibration');
    vibration.checked = true;
    vibration.dispatchEvent(new Event('change', { bubbles: true }));
    click('#remembrance-count');
    expect(navigator.vibrate).toHaveBeenCalledWith(15);
    click('#remembrance-save-round');
    expect(document.querySelectorAll('.remembrance-history-list li')).toHaveLength(1);
    click('[data-delete-history]');
    expect(JSON.parse(localStorage.getItem('salam-remembrance-history'))).toHaveLength(0);
  });

  it('keeps the original My Space counter synchronized', () => {
    localStorage.setItem('salam-tasbih', JSON.stringify(4));
    document.body.innerHTML = spaceView();
    bindSpace({ openVerse: vi.fn(), refresh: vi.fn(), navigate: vi.fn() });
    click('#tasbih-count');
    expect(get('tasbih', 0)).toBe(5);
    document.body.innerHTML = remembranceView();
    bindRemembrance();
    expect(document.querySelector('#remembrance-count strong').textContent).toBe('5');
  });
});

describe('Part 2 route privacy metadata', () => {
  it('indexes public Prayer but marks Remembrance noindex', () => {
    applyRouteMeta('/prayer');
    expect(document.title).toContain('Prayer Times');
    expect(document.querySelector('meta[name="robots"]').content).toBe('index,follow');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://salam-by-safari.vercel.app/prayer');
    applyRouteMeta('/remembrance');
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://salam-by-safari.vercel.app/remembrance');
  });
});
