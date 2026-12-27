import { get, set } from './space.js';
import { esc } from './utils.js';
import {
  PRAYER_METHODS,
  PRAYER_NAMES,
  calculatePrayerTimes,
  findNextPrayer,
  formatCountdown,
  formatPrayerTime,
  qiblaBearing,
  cardinalDirection,
} from './prayer-utils.js';

let coordinates = null;
let times = null;
let tomorrowTimes = null;
let calculationDay = '';
let countdownTimer = null;
let disposed = true;
let orientationHandler = null;

const methodOptions = selected => PRAYER_METHODS.map(method => `<option value="${esc(method.id)}" ${method.id === selected ? 'selected' : ''}>${esc(method.label)}</option>`).join('');

export function prayerView() {
  const method = get('prayer-method', 'MuslimWorldLeague');
  const madhab = get('prayer-madhab', 'Shafi');
  const timeFormat = get('prayer-time-format', '12');
  return `<main class="learn-page section prayer-page" id="prayer-root">
    <nav class="learn-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span aria-current="page">Prayer</span></nav>
    <section class="prayer-hero"><div><div class="eyebrow">A RHYTHM FOR YOUR DAY <span>✦</span></div><h1>Prayer, with a little <em>peace.</em></h1><p>Calculate estimated prayer times locally, follow the next prayer, and find an approximate Qibla direction—only after you choose to share your location.</p></div><div class="prayer-hero-mark" aria-hidden="true">☼</div></section>
    <div class="prayer-tool-grid">
      <section class="prayer-tool-card next-prayer-card"><div class="eyebrow">NEXT PRAYER</div><h2 id="next-prayer-name">Find your location</h2><p class="next-prayer-time" id="next-prayer-time">—</p><div class="prayer-countdown" id="prayer-countdown" role="timer">--:--:--</div><p class="prayer-tool-description">The countdown updates automatically and includes tomorrow’s Fajr when the day’s prayers have passed.</p><button type="button" class="gold-button" id="prayer-location">Use my location <span>↗</span></button><p class="prayer-tool-status" id="prayer-location-status" role="status" aria-live="polite">Location is only used on this device and is not saved.</p></section>
      <section class="prayer-tool-card qibla-card"><div class="eyebrow">QIBLA DIRECTION</div><div class="qibla-compass" aria-hidden="true"><span class="qibla-compass-north">N</span><span class="qibla-needle" id="qibla-needle">▲</span><span class="qibla-compass-kaaba">۞</span></div><h2 id="qibla-bearing">Find your Qibla</h2><p class="prayer-tool-description" id="qibla-status">Allow location and, if your device supports it, compass access for an approximate direction.</p><button type="button" class="ghost-button prayer-qibla-button" id="qibla-direction">Calculate Qibla <span>↗</span></button></section>
    </div>
    <section class="prayer-times-panel"><div class="prayer-panel-heading"><div><div class="eyebrow">TODAY’S ESTIMATES</div><h2>Your prayer <em>times.</em></h2></div><div class="prayer-settings"><label>Method<select id="prayer-method">${methodOptions(method)}</select></label><label>Asr school<select id="prayer-madhab"><option value="Shafi" ${madhab !== 'Hanafi' ? 'selected' : ''}>Standard</option><option value="Hanafi" ${madhab === 'Hanafi' ? 'selected' : ''}>Hanafi</option></select></label><label>Time format<select id="prayer-time-format"><option value="12" ${timeFormat !== '24' ? 'selected' : ''}>12 hour</option><option value="24" ${timeFormat === '24' ? 'selected' : ''}>24 hour</option></select></label></div></div><div class="prayer-times-grid" id="prayer-times-grid"><div class="prayer-times-empty">Use your location to calculate today’s times.</div></div><p class="prayer-disclaimer">Estimates use your device time zone and the selected calculation method. Verify times with your local mosque, especially at high latitudes or during extreme seasons.</p></section>
    <div class="prayer-page-links"><a href="/">← Back home</a><a href="/remembrance">Open remembrance <span>↗</span></a></div>
  </main>`;
}

export function cleanupPrayer() {
  disposed = true;
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = null;
  if (orientationHandler) {
    window.removeEventListener('deviceorientationabsolute', orientationHandler, true);
    window.removeEventListener('deviceorientation', orientationHandler, true);
  }
  orientationHandler = null;
  coordinates = null;
  times = null;
  tomorrowTimes = null;
  calculationDay = '';
}

export function bindPrayer() {
  const root = document.querySelector('#prayer-root');
  if (!root) return;
  cleanupPrayer();
  disposed = false;
  const method = root.querySelector('#prayer-method');
  const madhab = root.querySelector('#prayer-madhab');
  const timeFormat = root.querySelector('#prayer-time-format');
  const locationButton = root.querySelector('#prayer-location');
  const locationStatus = root.querySelector('#prayer-location-status');
  const qiblaButton = root.querySelector('#qibla-direction');
  const qiblaStatus = root.querySelector('#qibla-status');
  const setStatus = (element, message) => { if (element?.isConnected) element.textContent = message; };

  const renderTimes = () => {
    if (!times || !root.isConnected) return;
    const grid = root.querySelector('#prayer-times-grid');
    const format = timeFormat.value;
    const entries = [['Fajr', times.Fajr], ['Sunrise', times.Sunrise], ['Dhuhr', times.Dhuhr], ['Asr', times.Asr], ['Maghrib', times.Maghrib], ['Isha', times.Isha]];
    if (grid) grid.innerHTML = entries.map(([name, value]) => `<div data-prayer-time="${name.toLowerCase()}"><span>${name}</span><strong>${esc(formatPrayerTime(value, format))}</strong></div>`).join('');
    if (coordinates) {
      const bearing = qiblaBearing(coordinates.latitude, coordinates.longitude);
      const bearingElement = root.querySelector('#qibla-bearing');
      if (bearingElement) bearingElement.textContent = `${bearing.toFixed(1)}° ${cardinalDirection(bearing)}`;
    }
  };

  const tick = () => {
    if (disposed || !root.isConnected || !times) return;
    const now = new Date();
    if (coordinates && now.toDateString() !== calculationDay) {
      calculate();
      return;
    }
    const next = findNextPrayer(times, tomorrowTimes, now);
    const name = root.querySelector('#next-prayer-name');
    const time = root.querySelector('#next-prayer-time');
    const countdown = root.querySelector('#prayer-countdown');
    if (!next) {
      if (name) name.textContent = 'Times unavailable';
      if (time) time.textContent = '—';
      if (countdown) countdown.textContent = '--:--:--';
      return;
    }
    if (name) name.textContent = `${next.name}${next.tomorrow ? ' · tomorrow' : ''}`;
    if (time) time.textContent = formatPrayerTime(next.time, timeFormat.value);
    if (countdown) countdown.textContent = formatCountdown(next.time.getTime() - now.getTime());
  };

  function calculate() {
    if (!coordinates) return;
    try {
      const now = new Date();
      times = calculatePrayerTimes({ ...coordinates, method: method.value, madhab: madhab.value, date: now });
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrowTimes = calculatePrayerTimes({ ...coordinates, method: method.value, madhab: madhab.value, date: tomorrow });
      calculationDay = now.toDateString();
      renderTimes();
      tick();
      setStatus(locationStatus, 'Today’s estimated times are ready for this device.');
    } catch {
      times = null;
      tomorrowTimes = null;
      const name = root.querySelector('#next-prayer-name');
      const time = root.querySelector('#next-prayer-time');
      const countdown = root.querySelector('#prayer-countdown');
      if (name) name.textContent = 'Times unavailable';
      if (time) time.textContent = '—';
      if (countdown) countdown.textContent = '--:--:--';
      setStatus(locationStatus, 'Prayer times could not be calculated for this location. Please try again or verify with your local mosque.');
    }
  }

  const requestLocation = (onSuccess = () => {}) => {
    if (!navigator.geolocation) {
      setStatus(locationStatus, 'Location is not available in this browser. You can still choose a calculation method.');
      return;
    }
    setStatus(locationStatus, 'Finding your location…');
    navigator.geolocation.getCurrentPosition(position => {
      if (disposed || !root.isConnected) return;
      coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      calculate();
      onSuccess();
    }, error => {
      if (disposed || !root.isConnected) return;
      const denied = error?.code === 1;
      setStatus(locationStatus, denied ? 'Location permission was denied. Allow location in your browser settings to calculate times.' : 'Location is unavailable right now. Please try again.');
    }, { timeout: 10000 });
  };

  const onOrientation = event => {
    if (disposed || !root.isConnected || !coordinates) return;
    const heading = typeof event.webkitCompassHeading === 'number' ? event.webkitCompassHeading : typeof event.alpha === 'number' ? (360 - event.alpha) % 360 : null;
    if (heading === null || !Number.isFinite(heading)) return;
    const bearing = qiblaBearing(coordinates.latitude, coordinates.longitude);
    const difference = Math.round((((bearing - heading) % 360) + 540) % 360 - 180);
    const needle = root.querySelector('#qibla-needle');
    if (needle) needle.style.transform = `rotate(${difference}deg)`;
    setStatus(qiblaStatus, `Compass ${Math.round(heading)}° · Qibla ${bearing.toFixed(1)}° · turn approximately ${Math.abs(difference)}° ${difference >= 0 ? 'right' : 'left'}.`);
  };

  const listenForCompass = () => {
    if (typeof DeviceOrientationEvent === 'undefined') {
      setStatus(qiblaStatus, 'Compass access is not supported on this device. The calculated Qibla bearing is shown; please use a map or physical compass.');
      return;
    }
    const start = () => {
      if (disposed || orientationHandler) return;
      orientationHandler = onOrientation;
      window.addEventListener('deviceorientationabsolute', orientationHandler, true);
      window.addEventListener('deviceorientation', orientationHandler, true);
      setStatus(qiblaStatus, 'Compass listening. Move your device gently and follow the Qibla bearing.');
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        DeviceOrientationEvent.requestPermission().then(response => {
          if (response === 'granted') start();
          else setStatus(qiblaStatus, 'Compass permission was denied. The calculated Qibla bearing is still shown.');
        }).catch(() => setStatus(qiblaStatus, 'Compass permission could not be requested. The calculated Qibla bearing is still shown.'));
      } catch {
        setStatus(qiblaStatus, 'Compass permission could not be requested. The calculated Qibla bearing is still shown.');
      }
    } else start();
  };

  const calculateQibla = () => {
    if (!coordinates) {
      requestLocation(() => {
        if (!root.isConnected) return;
        const bearing = qiblaBearing(coordinates.latitude, coordinates.longitude);
        const bearingElement = root.querySelector('#qibla-bearing');
        if (bearingElement) bearingElement.textContent = `${bearing.toFixed(1)}° ${cardinalDirection(bearing)}`;
        listenForCompass();
      });
      return;
    }
    listenForCompass();
  };

  method.onchange = () => { set('prayer-method', method.value); calculate(); };
  madhab.onchange = () => { set('prayer-madhab', madhab.value); calculate(); };
  timeFormat.onchange = () => { set('prayer-time-format', timeFormat.value); renderTimes(); tick(); };
  locationButton.onclick = () => requestLocation();
  qiblaButton.onclick = calculateQibla;
  renderTimes();
  tick();
  countdownTimer = setInterval(tick, 1000);
}
