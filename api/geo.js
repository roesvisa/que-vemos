export default function handler(req, res) {
  const rawCountry = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
  const rawCityHeader = String(req.headers['x-vercel-ip-city'] || '').trim();
  let city = '';
  if (rawCityHeader) {
    try { city = decodeURIComponent(rawCityHeader).trim(); }
    catch { city = rawCityHeader; }
  }
  const country = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : '';
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ country, city: city.slice(0, 60) });
}
