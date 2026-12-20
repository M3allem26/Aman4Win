/*
 * PrayerTimes — offline prayer time calculations (standard solar equations,
 * derived from the well-known PrayTimes.org algorithm).
 * Works in both Electron main (CommonJS) and renderer (global `PrayerTimes`).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PrayerTimes = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const METHODS = {
    MWL: { label: "Muslim World League", fajr: 18, isha: 17 },
    ISNA: { label: "Islamic Society of North America (ISNA)", fajr: 15, isha: 15 },
    Egypt: { label: "Egyptian General Authority of Survey", fajr: 19.5, isha: 17.5 },
    Makkah: { label: "Umm al-Qura University, Makkah", fajr: 18.5, ishaMinutes: 90 },
    Karachi: { label: "University of Islamic Sciences, Karachi", fajr: 18, isha: 18 },
  };

  const PRAYERS = [
    { key: "fajr", name: "Fajr", arabic: "الفجر", hint: "Dawn" },
    { key: "dhuhr", name: "Dhuhr", arabic: "الظهر", hint: "Midday" },
    { key: "asr", name: "Asr", arabic: "العصر", hint: "Afternoon" },
    { key: "maghrib", name: "Maghrib", arabic: "المغرب", hint: "Sunset" },
    { key: "isha", name: "Isha", arabic: "العشاء", hint: "Night" },
  ];

  const dtr = (d) => (d * Math.PI) / 180;
  const rtd = (r) => (r * 180) / Math.PI;
  const sin = (d) => Math.sin(dtr(d));
  const cos = (d) => Math.cos(dtr(d));
  const tan = (d) => Math.tan(dtr(d));
  const arcsin = (x) => rtd(Math.asin(x));
  const arccos = (x) => rtd(Math.acos(x));
  const arctan2 = (y, x) => rtd(Math.atan2(y, x));
  const arccot = (x) => rtd(Math.atan2(1, x));

  function fix(a, b) {
    a = a - b * Math.floor(a / b);
    return a < 0 ? a + b : a;
  }
  const fixAngle = (a) => fix(a, 360);
  const fixHour = (a) => fix(a, 24);

  function julian(year, month, day) {
    if (month <= 2) {
      year -= 1;
      month += 12;
    }
    const A = Math.floor(year / 100);
    const B = Math.floor(A / 4);
    const C = 2 - A + B;
    const D = Math.floor(365.25 * (year + 4716));
    const E = Math.floor(30.6001 * (month + 1));
    return C + D + E + day - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
    const e = 23.439 - 0.00000036 * D;
    const RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
    const eqt = q / 15 - fixHour(RA);
    const decl = arcsin(sin(e) * sin(L));
    return { decl, eqt };
  }

  function computeRaw(opts) {
    const lat = opts.lat;
    const lng = opts.lng;
    const jdBase = julian(opts.year, opts.month, opts.day) - lng / (15 * 24);

    const midDay = (t) => fixHour(12 - sunPosition(jdBase + t).eqt);

    const sunAngleTime = (angle, t, ccw) => {
      const decl = sunPosition(jdBase + t).decl;
      const noon = midDay(t);
      const cosH = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (!isFinite(cosH) || cosH > 1 || cosH < -1) return NaN;
      const T = arccos(cosH) / 15;
      return noon + (ccw ? -T : T);
    };

    const asrTime = (t) => {
      const decl = sunPosition(jdBase + t).decl;
      const angle = -arccot(opts.asrFactor + tan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t, false);
    };

    const RISE_SET = 0.833;
    let t = { fajr: 5 / 24, sunrise: 6 / 24, dhuhr: 12 / 24, asr: 13 / 24, sunset: 18 / 24, isha: 18 / 24 };
    let r;
    for (let i = 0; i < 3; i++) {
      const sunset = sunAngleTime(RISE_SET, t.sunset, false);
      r = {
        fajr: sunAngleTime(opts.fajrAngle, t.fajr, true),
        sunrise: sunAngleTime(RISE_SET, t.sunrise, true),
        dhuhr: midDay(t.dhuhr),
        asr: asrTime(t.asr),
        sunset: sunset,
        isha: opts.ishaMinutes ? sunset + opts.ishaMinutes / 60 : sunAngleTime(opts.ishaAngle, t.isha, false),
      };
      t = {
        fajr: r.fajr / 24,
        sunrise: r.sunrise / 24,
        dhuhr: r.dhuhr / 24,
        asr: r.asr / 24,
        sunset: r.sunset / 24,
        isha: r.isha / 24,
      };
    }
    return r; // UTC decimal hours
  }

  const partsCache = new Map();
  function partsInTZ(date, tz) {
    let fmt = partsCache.get(tz);
    if (!fmt) {
      fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      });
      partsCache.set(tz, fmt);
    }
    const out = {};
    for (const p of fmt.formatToParts(date)) {
      if (p.type !== "literal") out[p.type] = parseInt(p.value, 10);
    }
    return out;
  }

  function dateKey(date, tz) {
    const p = tz ? partsInTZ(date, tz) : { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
    return p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.day).padStart(2, "0");
  }

  /** Compute all prayer times for the calendar day containing `date` in the city's timezone. */
  function computeForDate(city, date, opts) {
    opts = opts || {};
    const method = METHODS[opts.method] || METHODS.MWL;
    const tz = city.tz || "UTC";
    const p = partsInTZ(date, tz);
    const year = p.year, month = p.month, day = p.day;

    const raw = computeRaw({
      lat: city.lat,
      lng: city.lng,
      year,
      month,
      day,
      fajrAngle: method.fajr,
      ishaAngle: typeof method.isha === "number" ? method.isha : null,
      ishaMinutes: method.ishaMinutes || null,
      asrFactor: opts.asr === "Hanafi" ? 2 : 1,
    });

    // High-latitude fallback: one-seventh of the night
    const night = raw.sunrise + 24 - raw.sunset;
    const ok = (v) => typeof v === "number" && isFinite(v);
    const fajr = ok(raw.fajr) ? raw.fajr : raw.sunrise - night / 7;
    const isha = ok(raw.isha) ? raw.isha : raw.sunset + night / 7;
    const asr = ok(raw.asr) ? raw.asr : raw.sunset - 1;

    // `raw` values are local solar time; convert to UTC hours, then let the
    // city's timezone (including DST) place them on the calendar clock.
    const lngShift = city.lng / 15;
    const hours = {};
    for (const k of Object.keys(raw)) hours[k] = isFinite(raw[k]) ? raw[k] - lngShift : raw[k];
    hours.maghrib = hours.sunset;
    const baseUTC = Date.UTC(year, month - 1, day);
    const times = {};
    for (const k of Object.keys(hours)) times[k] = new Date(baseUTC + hours[k] * 3600 * 1000);

    const list = [
      { key: "fajr", name: "Fajr", arabic: "الفجر", hint: "Dawn", date: times.fajr },
      { key: "sunrise", name: "Sunrise", arabic: "الشروق", hint: "Sunrise", date: times.sunrise, info: true },
      { key: "dhuhr", name: "Dhuhr", arabic: "الظهر", hint: "Midday", date: times.dhuhr },
      { key: "asr", name: "Asr", arabic: "العصر", hint: "Afternoon", date: times.asr },
      { key: "maghrib", name: "Maghrib", arabic: "المغرب", hint: "Sunset", date: times.maghrib },
      { key: "isha", name: "Isha", arabic: "العشاء", hint: "Night", date: times.isha },
    ];

    return { city: city.name, tz, year, month, day, dateKey: dateKey(date, tz), times, list };
  }

  /** What's the next prayer, how long left, and where are we now? */
  function getSchedule(city, now, opts) {
    now = now || new Date();
    const today = computeForDate(city, now, opts);
    const tomorrow = computeForDate(city, new Date(now.getTime() + 24 * 3600 * 1000), opts);
    const candidates = [];
    for (const p of today.list) {
      if (!p.info && p.date.getTime() > now.getTime()) candidates.push({ ...p, day: "today" });
    }
    const fajrTomorrow = tomorrow.list.find((p) => p.key === "fajr");
    candidates.push({ ...fajrTomorrow, day: "tomorrow" });
    candidates.sort((a, b) => a.date - b.date);
    const next = candidates[0];
    const prevList = today.list.filter((p) => !p.info && p.date.getTime() <= now.getTime());
    const current = prevList.length ? prevList[prevList.length - 1] : null;
    return {
      now,
      today,
      tomorrow,
      next,
      current,
      msLeft: next.date.getTime() - now.getTime(),
      between: prevList.length ? { prev: current, upcoming: next } : null,
    };
  }

  function formatTime(date, tz) {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(date);
    } catch (e) {
      return date.toLocaleTimeString();
    }
  }

  function hijriDate(date, tz) {
    try {
      const s = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
        timeZone: tz,
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
      return s.replace(/\s*AH$/, " AH");
    } catch (e) {
      return "";
    }
  }

  function gregorianDate(date, tz) {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date);
    } catch (e) {
      return date.toLocaleDateString();
    }
  }

  /** Update `count` every second for the next prayer. */
  function nextPrayer(city, now, opts) {
    return getSchedule(city, now, opts).next;
  }

  return {
    METHODS,
    PRAYERS,
    computeForDate,
    getSchedule,
    nextPrayer,
    formatTime,
    hijriDate,
    gregorianDate,
    dateKey,
    partsInTZ,
  };
});
