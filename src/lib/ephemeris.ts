const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

export interface SkyBody {
  name: string;
  image: string;
  longitude: number;
  sign: string;
  degree: number;
  note: string;
}

// Mean orbital elements at J2000: mean longitude L0, period in days, eccentricity.
const BODIES: { name: string; image: string; L0: number; period: number; e: number; note: string }[] = [
  { name: "Sun", image: "sun.webp", L0: 280.46, period: 365.25, e: 0.0167, note: "Core vitality — where the day gathers its light." },
  { name: "Moon", image: "moon.webp", L0: 218.32, period: 27.32, e: 0.0549, note: "Mood and instinct, moving fastest of all." },
  { name: "Mercury", image: "mercury.webp", L0: 252.25, period: 87.97, e: 0.2056, note: "Messages, short trips and quick decisions." },
  { name: "Venus", image: "venus.webp", L0: 181.98, period: 224.7, e: 0.0068, note: "Value, beauty and attraction." },
  { name: "Mars", image: "mars.webp", L0: 355.45, period: 686.98, e: 0.0934, note: "Drive and friction — where energy gathers." },
  { name: "Jupiter", image: "jupiter.webp", L0: 34.4, period: 4332.6, e: 0.0484, note: "Expansion, teachers and luck." },
  { name: "Saturn", image: "saturn.webp", L0: 49.94, period: 10759, e: 0.0542, note: "Structure, patience and long arcs." },
  { name: "Neptune", image: "neptune.webp", L0: 304.88, period: 60190, e: 0.0086, note: "Dreams and the collective imagination." },
];

function mod360(n: number) {
  return ((n % 360) + 360) % 360;
}

/** Approximate geocentric longitudes (mean longitude + equation of centre). */
export function todaysSky(now = new Date()): SkyBody[] {
  const jd = now.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  return BODIES.map((body) => {
    const meanAnomaly = mod360((360 / body.period) * d + body.L0);
    const correction =
      2 * body.e * Math.sin((meanAnomaly * Math.PI) / 180) * (180 / Math.PI) +
      1.25 * body.e * body.e * Math.sin((2 * meanAnomaly * Math.PI) / 180) * (180 / Math.PI);
    // Sun is geocentric already; others use heliocentric mean longitude as approximation.
    const longitude = mod360(body.L0 + (360 / body.period) * d + correction);
    const tenths = Math.round(longitude * 10) % 3600;
    const signIndex = Math.floor(tenths / 300) % 12;
    return {
      name: body.name,
      image: body.image,
      longitude: tenths / 10,
      sign: SIGNS[signIndex],
      degree: (tenths % 300) / 10,
      note: body.note,
    };
  });
}
