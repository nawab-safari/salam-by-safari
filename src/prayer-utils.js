import { Coordinates, CalculationMethod, Madhab, PrayerTimes } from 'adhan';

export const PRAYER_METHODS = [
  { id: 'MuslimWorldLeague', label: 'Muslim World League' },
  { id: 'Karachi', label: 'University of Islamic Sciences, Karachi' },
  { id: 'NorthAmerica', label: 'ISNA — North America' },
  { id: 'UmmAlQura', label: 'Umm al-Qura' },
  { id: 'Egyptian', label: 'Egyptian General Authority' },
  { id: 'Dubai', label: 'Dubai' },
  { id: 'Kuwait', label: 'Kuwait' },
  { id: 'Qatar', label: 'Qatar' },
  { id: 'Singapore', label: 'Singapore' },
  { id: 'Turkey', label: 'Diyanet — Turkey' },
  { id: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
  { id: 'Tehran', label: 'Tehran' },
];

export const PRAYER_NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const KAABA = { latitude: 21.4224779, longitude: 39.8261728 };

const validDate = value => value instanceof Date && !Number.isNaN(value.getTime());
const validCoordinates = (latitude, longitude) => Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

export function calculatePrayerTimes({ latitude, longitude, method = 'MuslimWorldLeague', madhab = 'Shafi', date = new Date() }) {
  if (!validCoordinates(latitude, longitude)) throw new Error('Valid coordinates are required.');
  const params = (CalculationMethod[method] || CalculationMethod.MuslimWorldLeague)();
  params.madhab = madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const times = new PrayerTimes(new Coordinates(latitude, longitude), date, params);
  return {
    Fajr: times.fajr,
    Sunrise: times.sunrise,
    Dhuhr: times.dhuhr,
    Asr: times.asr,
    Maghrib: times.maghrib,
    Isha: times.isha,
  };
}

export function findNextPrayer(times, tomorrowTimes, now = new Date()) {
  const upcoming = PRAYER_NAMES
    .map(name => ({ name, time: times?.[name] }))
    .filter(item => validDate(item.time) && item.time.getTime() > now.getTime())
    .sort((a, b) => a.time - b.time);
  if (upcoming.length) return upcoming[0];
  if (validDate(tomorrowTimes?.Fajr)) return { name: 'Fajr', time: tomorrowTimes.Fajr, tomorrow: true };
  return null;
}

export function formatCountdown(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = value => String(value).padStart(2, '0');
  return days ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function qiblaBearing(latitude, longitude) {
  if (!validCoordinates(latitude, longitude)) throw new Error('Valid coordinates are required.');
  const toRadians = degrees => degrees * Math.PI / 180;
  const latitude1 = toRadians(latitude);
  const latitude2 = toRadians(KAABA.latitude);
  const longitudeDelta = toRadians(KAABA.longitude - longitude);
  const y = Math.sin(longitudeDelta) * Math.cos(latitude2);
  const x = Math.cos(latitude1) * Math.sin(latitude2) - Math.sin(latitude1) * Math.cos(latitude2) * Math.cos(longitudeDelta);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  return Number(bearing.toFixed(1));
}

export function cardinalDirection(bearing) {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return directions[Math.round((((bearing % 360) + 360) % 360) / 22.5) % 16];
}

export function formatPrayerTime(value, format = '12') {
  if (!validDate(value)) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12',
    }).format(value);
  } catch {
    return value.toLocaleTimeString();
  }
}
