(() => {
  "use strict";

  const LEGACY_ALIASES = {
    "Asia/Calcutta": "Asia/Kolkata",
    "Asia/Saigon": "Asia/Ho_Chi_Minh",
    "Asia/Katmandu": "Asia/Kathmandu",
    "Asia/Rangoon": "Asia/Yangon",
    "Asia/Dacca": "Asia/Dhaka",
    "Asia/Chungking": "Asia/Chongqing",
    "Asia/Macao": "Asia/Macau",
    "Asia/Thimbu": "Asia/Thimphu",
    "Asia/Ulan_Bator": "Asia/Ulaanbaatar",
    "Asia/Ashkhabad": "Asia/Ashgabat",
    "Asia/Chongqing": "Asia/Shanghai",
    "Asia/Harbin": "Asia/Shanghai",
    "Asia/Kashgar": "Asia/Urumqi",
    "Europe/Kiev": "Europe/Kyiv",
    "Europe/Uzhgorod": "Europe/Kyiv",
    "Europe/Zaporozhye": "Europe/Kyiv",
    "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
    "America/Cordoba": "America/Argentina/Cordoba",
    "America/Catamarca": "America/Argentina/Catamarca",
    "America/Mendoza": "America/Argentina/Mendoza",
    "America/Godthab": "America/Nuuk",
    "America/Indianapolis": "America/Indiana/Indianapolis",
    "America/Louisville": "America/Kentucky/Louisville",
    "US/Eastern": "America/New_York",
    "US/Central": "America/Chicago",
    "US/Mountain": "America/Denver",
    "US/Pacific": "America/Los_Angeles",
    "US/Arizona": "America/Phoenix",
    "US/Hawaii": "Pacific/Honolulu",
    "US/Alaska": "America/Anchorage",
    "Canada/Eastern": "America/Toronto",
    "Canada/Central": "America/Winnipeg",
    "Canada/Mountain": "America/Edmonton",
    "Canada/Pacific": "America/Vancouver",
    "Pacific/Truk": "Pacific/Chuuk",
    "Pacific/Ponape": "Pacific/Pohnpei",
    "Africa/Asmera": "Africa/Asmara",
    "Atlantic/Faeroe": "Atlantic/Faroe",
    "Australia/ACT": "Australia/Sydney",
    "Australia/NSW": "Australia/Sydney",
    "Australia/Victoria": "Australia/Melbourne",
    "Australia/Queensland": "Australia/Brisbane",
    "Etc/UTC": "UTC",
    "Etc/GMT": "UTC",
    "GMT": "UTC"
  };

  const MAJOR_ZONES = [
    { id: "UTC", label: "UTC (Coordinated Universal Time)" },
    { id: "America/New_York", label: "New York (US Eastern)" },
    { id: "America/Chicago", label: "Chicago (US Central)" },
    { id: "America/Denver", label: "Denver (US Mountain)" },
    { id: "America/Phoenix", label: "Phoenix, Arizona (No DST)" },
    { id: "America/Los_Angeles", label: "Los Angeles (US Pacific)" },
    { id: "America/Anchorage", label: "Anchorage (US Alaska)" },
    { id: "Pacific/Honolulu", label: "Honolulu, Hawaii (No DST)" },
    { id: "America/Toronto", label: "Toronto (Canada Eastern)" },
    { id: "America/Vancouver", label: "Vancouver (Canada Pacific)" },
    { id: "America/Mexico_City", label: "Mexico City" },
    { id: "America/Bogota", label: "Bogota" },
    { id: "America/Lima", label: "Lima" },
    { id: "America/Santiago", label: "Santiago" },
    { id: "America/Sao_Paulo", label: "Sao Paulo" },
    { id: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
    { id: "Atlantic/Reykjavik", label: "Reykjavik (UTC+0, No DST)" },
    { id: "Europe/London", label: "London (UK)" },
    { id: "Europe/Dublin", label: "Dublin" },
    { id: "Europe/Lisbon", label: "Lisbon" },
    { id: "Europe/Paris", label: "Paris" },
    { id: "Europe/Berlin", label: "Berlin" },
    { id: "Europe/Madrid", label: "Madrid" },
    { id: "Europe/Rome", label: "Rome" },
    { id: "Europe/Amsterdam", label: "Amsterdam" },
    { id: "Europe/Zurich", label: "Zurich" },
    { id: "Europe/Stockholm", label: "Stockholm" },
    { id: "Europe/Warsaw", label: "Warsaw" },
    { id: "Europe/Athens", label: "Athens" },
    { id: "Europe/Kyiv", label: "Kyiv" },
    { id: "Europe/Istanbul", label: "Istanbul" },
    { id: "Africa/Cairo", label: "Cairo" },
    { id: "Africa/Johannesburg", label: "Johannesburg" },
    { id: "Africa/Lagos", label: "Lagos" },
    { id: "Africa/Nairobi", label: "Nairobi" },
    { id: "Asia/Dubai", label: "Dubai (Gulf)" },
    { id: "Asia/Riyadh", label: "Riyadh" },
    { id: "Asia/Tehran", label: "Tehran" },
    { id: "Asia/Karachi", label: "Karachi (Pakistan)" },
    { id: "Asia/Kolkata", label: "Kolkata / Mumbai / Delhi (IST)" },
    { id: "Asia/Kathmandu", label: "Kathmandu (Nepal +05:45)" },
    { id: "Asia/Dhaka", label: "Dhaka" },
    { id: "Asia/Bangkok", label: "Bangkok" },
    { id: "Asia/Ho_Chi_Minh", label: "Ho Chi Minh City" },
    { id: "Asia/Jakarta", label: "Jakarta" },
    { id: "Asia/Singapore", label: "Singapore" },
    { id: "Asia/Manila", label: "Manila (Philippines)" },
    { id: "Asia/Shanghai", label: "Beijing / Shanghai" },
    { id: "Asia/Hong_Kong", label: "Hong Kong" },
    { id: "Asia/Taipei", label: "Taipei" },
    { id: "Asia/Seoul", label: "Seoul" },
    { id: "Asia/Tokyo", label: "Tokyo (JST)" },
    { id: "Australia/Perth", label: "Perth" },
    { id: "Australia/Adelaide", label: "Adelaide" },
    { id: "Australia/Brisbane", label: "Brisbane (No DST)" },
    { id: "Australia/Sydney", label: "Sydney" },
    { id: "Pacific/Auckland", label: "Auckland (New Zealand)" }
  ];

  function pad2(n) {
    return String(Math.abs(Math.trunc(n))).padStart(2, "0");
  }

  function isValidZone(tz) {
    if (!tz) return false;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
      return true;
    } catch (_) {
      return false;
    }
  }

  function canonicalizeZone(tz) {
    const raw = String(tz || "").trim() || "UTC";
    const mapped = LEGACY_ALIASES[raw] || raw;
    if (isValidZone(mapped)) return mapped;
    if (isValidZone(raw)) return raw;
    return "UTC";
  }

  function getDetectedZone() {
    let raw = "UTC";
    try {
      raw = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch (_) {
      raw = "UTC";
    }
    const canonical = canonicalizeZone(raw);
    return {
      raw,
      canonical,
      isLegacy: raw !== canonical && Boolean(LEGACY_ALIASES[raw])
    };
  }

  const dtfCache = new Map();
  function getPartsFormatter(tz) {
    if (!dtfCache.has(tz)) {
      dtfCache.set(
        tz,
        new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          hour12: false,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        })
      );
    }
    return dtfCache.get(tz);
  }

  function extractNumericParts(tz, date) {
    const parts = getPartsFormatter(tz).formatToParts(date);
    const map = {};
    for (let i = 0; i < parts.length; i += 1) {
      map[parts[i].type] = parts[i].value;
    }
    let hour = Number(map.hour);
    if (hour === 24) hour = 0;
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour,
      minute: Number(map.minute),
      second: Number(map.second)
    };
  }

  function getOffsetMinutes(tz, date) {
    if (tz === "UTC") return 0;
    const d = date instanceof Date ? date : new Date(date);
    const p = extractNumericParts(tz, d);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const refSec = Math.floor(d.getTime() / 1000) * 1000;
    return Math.round((asUtc - refSec) / 60000);
  }

  function formatOffset(mins) {
    const sign = mins >= 0 ? "+" : "-";
    const abs = Math.abs(Math.round(mins));
    const hh = pad2(Math.floor(abs / 60));
    const mm = pad2(abs % 60);
    return `UTC${sign}${hh}:${mm}`;
  }

  function formatIsoOffset(mins) {
    if (mins === 0) return "Z";
    const sign = mins >= 0 ? "+" : "-";
    const abs = Math.abs(Math.round(mins));
    return `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
  }

  function getTzNames(tz, date) {
    const d = date instanceof Date ? date : new Date(date);
    let shortName = "";
    let longName = "";
    try {
      const pShort = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(d);
      const foundS = pShort.find((x) => x.type === "timeZoneName");
      shortName = foundS ? foundS.value : "";
    } catch (_) {}
    try {
      const pLong = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(d);
      const foundL = pLong.find((x) => x.type === "timeZoneName");
      longName = foundL ? foundL.value : "";
    } catch (_) {}
    if (!shortName && tz === "UTC") shortName = "UTC";
    return { shortName: shortName || formatOffset(getOffsetMinutes(tz, d)), longName: longName || tz };
  }

  function formatIsoWithOffset(tz, date) {
    const d = date instanceof Date ? date : new Date(date);
    const p = extractNumericParts(tz, d);
    const off = getOffsetMinutes(tz, d);
    return `${String(p.year).padStart(4, "0")}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}${formatIsoOffset(off)}`;
  }

  function formatClockDisplay(tz, date, use12h) {
    const d = date instanceof Date ? date : new Date(date);
    const p = extractNumericParts(tz, d);
    let timeStr = "";
    if (use12h) {
      const ampm = p.hour >= 12 ? "PM" : "AM";
      const h12 = p.hour % 12 || 12;
      timeStr = `${pad2(h12)}:${pad2(p.minute)}:${pad2(p.second)} ${ampm}`;
    } else {
      timeStr = `${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`;
    }
    const dateStr = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(d);
    const shortDateStr = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric"
    }).format(d);
    return { timeStr, dateStr, shortDateStr, parts: p };
  }

  function formatShortTime(tz, date, use12h) {
    const d = date instanceof Date ? date : new Date(date);
    const p = extractNumericParts(tz, d);
    if (use12h) {
      const ampm = p.hour >= 12 ? "PM" : "AM";
      const h12 = p.hour % 12 || 12;
      return `${h12}:${pad2(p.minute)} ${ampm}`;
    }
    return `${pad2(p.hour)}:${pad2(p.minute)}`;
  }

  function zonedWallToUtcDate(year, month, day, hour, minute, second, tz) {
    const approxUtc = Date.UTC(year, month - 1, day, hour, minute, second || 0);
    const off1 = getOffsetMinutes(tz, new Date(approxUtc));
    let target = new Date(approxUtc - off1 * 60000);
    const off2 = getOffsetMinutes(tz, target);
    if (off2 !== off1) {
      target = new Date(approxUtc - off2 * 60000);
    }
    return target;
  }

  function analyzeDst(tz, refDate) {
    const now = refDate instanceof Date ? refDate : new Date();
    const yr = extractNumericParts(tz, now).year;
    const samples = [
      Date.UTC(yr, 0, 1, 12, 0, 0),
      Date.UTC(yr, 3, 1, 12, 0, 0),
      Date.UTC(yr, 6, 1, 12, 0, 0),
      Date.UTC(yr, 9, 1, 12, 0, 0)
    ];
    const offsets = samples.map((ms) => getOffsetMinutes(tz, new Date(ms)));
    const minOff = Math.min.apply(null, offsets);
    const maxOff = Math.max.apply(null, offsets);
    const currentOff = getOffsetMinutes(tz, now);

    // Scan forward up to 366 days in 12h steps to detect any upcoming transition
    const STEP_MS = 12 * 3600 * 1000;
    const MAX_STEPS = 732;
    let prevT = now.getTime();
    let prevOff = currentOff;
    let nextTransitionMs = null;
    let afterTransitionOff = currentOff;

    for (let i = 1; i <= MAX_STEPS; i += 1) {
      const curT = now.getTime() + i * STEP_MS;
      const curOff = getOffsetMinutes(tz, new Date(curT));
      if (curOff !== prevOff) {
        // Binary search to exact 60-second boundary
        let lo = prevT;
        let hi = curT;
        while (hi - lo > 60000) {
          const mid = Math.floor((lo + hi) / 2);
          if (getOffsetMinutes(tz, new Date(mid)) === prevOff) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        nextTransitionMs = Math.ceil(hi / 60000) * 60000;
        afterTransitionOff = curOff;
        break;
      }
      prevT = curT;
      prevOff = curOff;
    }

    const observesDst = minOff !== maxOff || nextTransitionMs !== null;
    const isDstActive = observesDst && currentOff > minOff;
    const deltaMinutes = nextTransitionMs !== null ? afterTransitionOff - currentOff : 0;

    return {
      observesDst,
      isDstActive,
      currentOffset: currentOff,
      stdOffset: minOff,
      dstOffset: maxOff,
      nextTransitionDate: nextTransitionMs !== null ? new Date(nextTransitionMs) : null,
      afterOffset: afterTransitionOff,
      deltaMinutes
    };
  }

  function formatCountdown(ms) {
    if (ms <= 0) return "0d 0h 0m 0s";
    const totalSec = Math.floor(ms / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${d}d ${pad2(h)}h ${pad2(m)}m ${pad2(s)}s`;
  }

  function formatHourDiff(diffMins) {
    if (diffMins === 0) return "Same time (0h difference)";
    const ahead = diffMins > 0;
    const abs = Math.abs(diffMins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    const parts = [];
    if (h > 0) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
    if (m > 0) parts.push(`${m} min`);
    return `${parts.join(" ")} ${ahead ? "ahead" : "behind"}`;
  }

  const NUM_WORDS = [
    "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
    "Eighteen", "Nineteen", "Twenty", "Twenty-One", "Twenty-Two", "Twenty-Three"
  ];
  const TENS_WORDS = ["", "", "Twenty", "Thirty", "Forty", "Fifty"];

  function twoDigitWords(n, prefixZero) {
    if (n === 0) return "Hundred";
    if (n < 10) return `${prefixZero ? "Zero " : ""}${NUM_WORDS[n]}`;
    if (n < 24) return NUM_WORDS[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? TENS_WORDS[t] : `${TENS_WORDS[t]}-${NUM_WORDS[u]}`;
  }

  function formatMilitarySpoken(hour24, minute) {
    const hWord = hour24 < 10 && hour24 > 0 ? `Zero ${NUM_WORDS[hour24]}` : NUM_WORDS[hour24];
    if (minute === 0) {
      return `${hWord} Hundred Hours`;
    }
    const mWord = twoDigitWords(minute, true);
    return `${hWord} ${mWord} Hours`;
  }

  function copyText(btn, text) {
    const done = () => {
      if (!btn) return;
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = orig;
        btn.disabled = false;
      }, 1400);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
    cb();
  }

  function populateZoneSelect(selectEl, extraZoneId) {
    if (!selectEl) return;
    const seen = new Set();
    const list = [];
    if (extraZoneId && !MAJOR_ZONES.some((z) => z.id === extraZoneId)) {
      list.push({ id: extraZoneId, label: `${extraZoneId} (Your Zone)` });
    }
    MAJOR_ZONES.forEach((z) => list.push(z));
    selectEl.innerHTML = "";
    list.forEach((z) => {
      if (seen.has(z.id)) return;
      seen.add(z.id);
      const opt = document.createElement("option");
      opt.value = z.id;
      opt.textContent = z.label;
      selectEl.appendChild(opt);
    });
  }

  window.TzChrono = {
    LEGACY_ALIASES,
    MAJOR_ZONES,
    pad2,
    isValidZone,
    canonicalizeZone,
    getDetectedZone,
    getOffsetMinutes,
    formatOffset,
    formatIsoOffset,
    getTzNames,
    formatIsoWithOffset,
    formatClockDisplay,
    formatShortTime,
    zonedWallToUtcDate,
    analyzeDst,
    formatCountdown,
    formatHourDiff,
    formatMilitarySpoken,
    copyText,
    populateZoneSelect
  };
})();
