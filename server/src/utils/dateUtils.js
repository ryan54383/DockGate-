const IST_OFFSET_MS = 330 * 60 * 1000; // +05:30

/**
 * Returns UTC Date start and end for a YYYY-MM-DD calendar day in IST (Asia/Kolkata).
 * Defaults to today's date in IST.
 */
export function getUtcDayRange(dateStr) {
  let y;
  let m;
  let d;

  if (dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return null;
    }
    const parsed = new Date(`${dateStr}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    y = parsed.getUTCFullYear();
    m = parsed.getUTCMonth();
    d = parsed.getUTCDate();
  } else {
    const nowIst = new Date(Date.now() + IST_OFFSET_MS);
    y = nowIst.getUTCFullYear();
    m = nowIst.getUTCMonth();
    d = nowIst.getUTCDate();
  }

  const startMs = Date.UTC(y, m, d, 0, 0, 0, 0) - IST_OFFSET_MS;
  const endMs = startMs + 24 * 60 * 60 * 1000 - 1;
  return {
    start: new Date(startMs),
    end: new Date(endMs),
    istDateStr: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}

/**
 * Checks whether a Date aligns to an exact top-of-the-hour boundary in IST (+05:30).
 */
export function isExactHourUtc(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return false;
  }
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return (
    ist.getUTCMinutes() === 0 &&
    ist.getUTCSeconds() === 0 &&
    ist.getUTCMilliseconds() === 0
  );
}

/**
 * Returns the hour (0-23) in IST for a given Date.
 */
export function getIstHour(date) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.getUTCHours();
}

/**
 * Checks whether the IST hour of slotStart falls within [startHour, endHour).
 */
export function isWithinOperatingHours(slotStart, operatingHours) {
  const hour = getIstHour(slotStart);
  return hour >= operatingHours.startHour && hour < operatingHours.endHour;
}

/**
 * Builds the UTC Date corresponding to a given IST calendar date (YYYY-MM-DD) and IST hour (0-23).
 */
export function makeIstSlotDate(dateStr, istHour) {
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  const utcMs =
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      istHour,
      0,
      0,
      0
    ) - IST_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Strips spaces and hyphens from a vehicle plate for forgiving search matching.
 */
export function normalizePlate(plate = '') {
  return String(plate).replace(/[\s-]+/g, '').toUpperCase();
}
