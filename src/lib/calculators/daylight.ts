/** Offline NOAA/Meeus solar equations: https://gml.noaa.gov/grad/solcalc/main.js. */
const RADIANS_PER_DEGREE = Math.PI / 180;
const MINUTES_PER_DEGREE = 4;
const SOLAR_NOON_MINUTES = 720;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const SUNRISE_ZENITH_DEGREES = 90.833;
const CIVIL_ZENITH_DEGREES = 96;
const JULIAN_UNIX_EPOCH_DAYS = 2440587.5;
const JULIAN_J2000_DAYS = 2451545;
const DAYS_PER_JULIAN_CENTURY = 36525;
const MINUTES_PER_DAY = 1440;
const ARCSECONDS_PER_DEGREE = 3600;
const ARCMINUTES_PER_DEGREE = 60;

// Coefficients below are the NOAA/Meeus polynomial and harmonic coefficients, not app defaults.
function solarTerms(julianDay: number) {
  const t = (julianDay - JULIAN_J2000_DAYS) / DAYS_PER_JULIAN_CENTURY;
  const meanLongitude = (280.46646 + t * (36000.76983 + t * 0.0003032)) * RADIANS_PER_DEGREE;
  const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RADIANS_PER_DEGREE;
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const centerDegrees = Math.sin(anomaly) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * RADIANS_PER_DEGREE;
  const apparentLongitude = meanLongitude + (centerDegrees - 0.00569 - 0.00478 * Math.sin(omega)) * RADIANS_PER_DEGREE;
  const obliquitySeconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813));
  const obliquity = (23 + 26 / ARCMINUTES_PER_DEGREE + obliquitySeconds / ARCSECONDS_PER_DEGREE + 0.00256 * Math.cos(omega)) * RADIANS_PER_DEGREE;
  const y = Math.tan(obliquity / 2) ** 2;
  const equationMinutes = MINUTES_PER_DEGREE / RADIANS_PER_DEGREE * (y * Math.sin(2 * meanLongitude) - 2 * eccentricity * Math.sin(anomaly)
    + 4 * eccentricity * y * Math.sin(anomaly) * Math.cos(2 * meanLongitude) - 0.5 * y * y * Math.sin(4 * meanLongitude)
    - 1.25 * eccentricity * eccentricity * Math.sin(2 * anomaly));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLongitude));
  return { equationMinutes, declination };
}

function hourAngleDegrees(lat: number, declination: number, zenithDegrees: number): number {
  const latitude = lat * RADIANS_PER_DEGREE;
  const cosine = Math.cos(zenithDegrees * RADIANS_PER_DEGREE) / (Math.cos(latitude) * Math.cos(declination))
    - Math.tan(latitude) * Math.tan(declination);
  if (Math.abs(cosine) > 1) throw new RangeError("A requested solar event does not occur on this date at this latitude");
  return Math.acos(cosine) / RADIANS_PER_DEGREE;
}

function eventMinutes(julianDay: number, lat: number, lng: number, zenithDegrees: number, direction: -1 | 1): number {
  const { equationMinutes, declination } = solarTerms(julianDay);
  return SOLAR_NOON_MINUTES - MINUTES_PER_DEGREE * lng - equationMinutes
    + direction * MINUTES_PER_DEGREE * hourAngleDegrees(lat, declination, zenithDegrees);
}

/**
 * Local calendar date YYYY-MM-DD, latitude/longitude in degrees (north/east positive).
 * Returns UTC ISO instants; UTC dates may cross midnight at the date line. No host time zone is used.
 * Planning approximation at sea level, not observed light or terrain. Invalid input and absent polar
 * events throw RangeError: the existing DaylightProvider requires actual sunrise and sunset instants.
 */
export function getDaylight(dateIso: string, lat: number, lng: number): { sunrise: string; sunset: string; civilDusk: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) throw new RangeError("Expected a calendar date YYYY-MM-DD");
  const midnightMs = Date.parse(`${dateIso}T00:00:00Z`);
  if (!Number.isFinite(midnightMs) || new Date(midnightMs).toISOString().slice(0, 10) !== dateIso) throw new RangeError("Invalid calendar date");
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) throw new RangeError("Latitude must be within -90 to 90 degrees");
  if (!Number.isFinite(lng) || Math.abs(lng) > 180) throw new RangeError("Longitude must be within -180 to 180 degrees");
  const julianDay = midnightMs / MS_PER_DAY + JULIAN_UNIX_EPOCH_DAYS;
  const utc = (zenithDegrees: number, direction: -1 | 1): string => {
    const firstMinutes = eventMinutes(julianDay, lat, lng, zenithDegrees, direction);
    const refinedMinutes = eventMinutes(julianDay + firstMinutes / MINUTES_PER_DAY, lat, lng, zenithDegrees, direction);
    return new Date(midnightMs + refinedMinutes * MS_PER_MINUTE).toISOString();
  };
  return { sunrise: utc(SUNRISE_ZENITH_DEGREES, -1), sunset: utc(SUNRISE_ZENITH_DEGREES, 1), civilDusk: utc(CIVIL_ZENITH_DEGREES, 1) };
}
