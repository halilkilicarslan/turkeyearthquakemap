// Downloads the ESHM20 hazard grid for Türkiye from the EFEHR web service (CC BY 4.0) and stores it as CSV.
// Mean peak ground acceleration on rock (vs30 = 800 m/s) with a 475 year return period.
// API reference: https://efehr-services.ethz.ch/hazard/api/docs
import { writeFileSync } from 'node:fs';

const API = 'https://efehr-services.ethz.ch/hazard/api/v1/maps/area';
const query = new URLSearchParams({
  lat_min: 35,
  lon_min: 24.9,
  lat_max: 43,
  lon_max: 45.6,
  modelid: 81, // ESHM20
  imt: 'PGA',
  poe: 0.002103, // per year, 10 % in 50 years
  timespan: 1,
  soiltype: 'rock_vs30_800ms-1',
  aggregationtype: 'arithmetic', // mean of the logic tree
  aggregationlevel: 0.5,
});

const response = await fetch(`${API}?${query}`);
if (!response.ok) throw new Error(`EFEHR answered ${response.status}`);
const { points, metadata } = await response.json();
if (metadata.model_id !== 81 || metadata.imt.trim() !== 'PGA' || metadata.aggregation_type !== 'arithmetic')
  throw new Error(`Unexpected dataset: ${JSON.stringify(metadata)}`);

const rows = points
  .sort((a, b) => b.lat - a.lat || a.lon - b.lon)
  .map(({ lon, lat, value }) => `${lon.toFixed(4)},${lat.toFixed(1)},${value.toFixed(5)}`);
writeFileSync('data/eshm20_pga_475.csv', `lon,lat,pga_g\n${rows.join('\n')}\n`);
console.log(`✓ ${rows.length} grid points`);
