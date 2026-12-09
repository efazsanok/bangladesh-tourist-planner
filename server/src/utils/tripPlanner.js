// AI Trip Autopilot, step 1: the rule-based engine that picks destinations, dates and a draft itinerary.
// It is deterministic and re-uses the formulas of the other features (costing.js, suitability.js,
// weatherClient.js). The AI (aiWriter.js) only writes and arranges the plan around these facts.
const pool = require('../config/db');
const { addDays, daysInclusive } = require('./dates');
const { estimate } = require('./costing');
const { rateDay } = require('./suitability');
const { fetchForecast } = require('./weatherClient');

const MAX_AI_DAYS = 10;
const TOP_PLANS = 3;
const DAY_POINTS = { Good: 100, Caution: 55, Avoid: 0 };
const TIERS = ['luxury', 'standard', 'budget']; // best comfort first

// One set of queries for the whole catalogue (instead of many small queries per destination).
async function loadCatalog() {
  const [dests] = await pool.query(
    `SELECT id, name, division, category, image_url, latitude, longitude, travel_tips,
            food_per_day, local_transport_per_day, activities_per_day FROM destinations`
  );
  const [transport] = await pool.query('SELECT destination_id, mode, cost_per_person FROM transport_costs');
  const [hotels] = await pool.query(
    `SELECT destination_id, category, ROUND(AVG(price_per_night)) AS price
       FROM hotels GROUP BY destination_id, category`
  );
  const [climate] = await pool.query(
    'SELECT destination_id, month, avg_temp_c, avg_rainfall_mm FROM climate_monthly'
  );
  const [attractions] = await pool.query(
    'SELECT id, destination_id, name, description, is_outdoor, est_cost FROM attractions ORDER BY id'
  );
  const group = (rows) => rows.reduce((m, r) => {
    (m[r.destination_id] = m[r.destination_id] || []).push(r);
    return m;
  }, {});
  const t = group(transport), h = group(hotels), c = group(climate), a = group(attractions);
  // "dest", "transport" and "hotels" have the same shape that costing.estimate() expects.
  return dests.map((d) => ({
    dest: d,
    transport: Object.fromEntries((t[d.id] || []).map((x) => [x.mode, x.cost_per_person])),
    hotels: Object.fromEntries((h[d.id] || []).map((x) => [x.category, Number(x.price)])),
    climate: Object.fromEntries((c[d.id] || []).map((x) => [x.month, x])),
    attractions: a[d.id] || [],
  }));
}

// Same estimate as suitability.js uses when a date is outside the 7-day forecast.
function climateWeather(row) {
  if (!row) return { tempMax: 30, rainChance: 20, rainMm: 2, wind: 10 };
  return {
    tempMax: Math.round(row.avg_temp_c + 3),
    rainChance: Math.min(95, Math.round(row.avg_rainfall_mm / 6)),
    rainMm: Math.round(row.avg_rainfall_mm / 30),
    wind: 10,
  };
}

// Rates every date of the window for one destination: live forecast first, climate average after.
async function rateWindow(entry, dates) {
  let forecast = null;
  try {
    forecast = await fetchForecast(entry.dest.latitude, entry.dest.longitude);
  } catch (err) { /* no forecast: climate averages are used */ }
  const rated = {};
  for (const date of dates) {
    const live = forecast ? forecast.daily.find((x) => x.date === date) : null;
    const weather = live || climateWeather(entry.climate[Number(date.slice(5, 7))]);
    const { rating, reasons } = rateDay(weather);
    rated[date] = {
      date, rating, reasons, source: live ? 'forecast' : 'climate',
      weather: {
        tempMax: weather.tempMax, rainChance: weather.rainChance, rainMm: weather.rainMm, wind: weather.wind,
      },
    };
  }
  return rated;
}

// 100 = the trip uses up to 90% of the budget (keeps a safety margin); spending more is penalised.
function budgetFit(ratio) {
  if (ratio > 1) return 0;
  if (ratio > 0.9) return Math.round(100 - (ratio - 0.9) * 800);
  return Math.round(40 + (ratio / 0.9) * 60);
}

// Cheapest transport; the most comfortable hotel tier that still leaves a 10% margin.
function priceTrip(entry, travelers, days, budget) {
  const modes = Object.entries(entry.transport).sort((a, b) => a[1] - b[1]);
  if (!modes.length) return null;
  const options = [];
  for (const tier of TIERS) {
    if (entry.hotels[tier] === undefined) continue;
    const cost = estimate(entry, {
      travelers, days, transportMode: modes[0][0], hotelCategory: tier, activityLevel: 'standard',
    });
    if (cost.total <= budget) options.push({ mode: modes[0][0], tier, cost });
  }
  if (!options.length) return null;
  return options.find((o) => o.cost.total <= budget * 0.9) || options[options.length - 1];
}

// Finds the best (destination, start date, length) combination inside the date range and returns the top 3.
async function findBestTrips({ travelers, budget, windowStart, windowEnd, days, preferred }) {
  const catalog = await loadCatalog();
  const windowLen = daysInclusive(windowStart, windowEnd);
  const dates = Array.from({ length: windowLen }, (_, i) => addDays(windowStart, i));
  const lengths = days ? [days] : [2, 3, 4, 5].filter((n) => n <= windowLen);
  if (!lengths.length) lengths.push(windowLen);

  const excluded = { overBudget: 0, badWeather: 0 };
  const bests = [];
  await Promise.all(catalog.map(async (entry) => {
    const rated = await rateWindow(entry, dates);
    const prefScore = preferred.length ? (preferred.includes(entry.dest.category) ? 100 : 30) : 60;
    let best = null;
    let affordable = false;
    for (const len of lengths) {
      const price = priceTrip(entry, travelers, len, budget);
      if (!price) continue;
      affordable = true;
      for (let s = 0; s + len <= dates.length; s++) {
        const slice = dates.slice(s, s + len).map((d) => rated[d]);
        if (slice.some((d) => d.rating === 'Avoid')) continue; // never plan into dangerous weather
        const weatherScore = Math.round(slice.reduce((sum, d) => sum + DAY_POINTS[d.rating], 0) / len);
        const rank = Math.round(weatherScore * 0.5 + budgetFit(price.cost.total / budget) * 0.3 + prefScore * 0.2);
        if (!best || rank > best.rank) {
          best = {
            entry, budget, days: len, start: dates[s], end: dates[s + len - 1],
            price, weatherScore, prefScore, rank, ratedDays: slice,
          };
        }
      }
    }
    if (!affordable) excluded.overBudget++;
    else if (!best) excluded.badWeather++;
    else bests.push(best);
  }));
  bests.sort((a, b) => b.rank - a.rank || a.entry.dest.name.localeCompare(b.entry.dest.name));
  return { candidates: bests.slice(0, TOP_PLANS), excluded };
}

const slotsFor = (dayNo, total) => {
  if (total > 1 && dayNo === 1) return ['14:00', '17:00']; // arrival day
  if (total > 1 && dayNo === total) return ['09:00', '11:30']; // departure day
  return ['09:30', '13:30', '17:00'];
};

const themeFor = (dayNo, total, rating) => {
  const base = rating === 'Good' ? 'outdoor sights' : 'indoor and relaxed plans';
  if (total > 1 && dayNo === 1) return `Arrival and ${base}`;
  if (total > 1 && dayNo === total) return `Last ${base} and departure`;
  return base.charAt(0).toUpperCase() + base.slice(1);
};
// Fallback itinerary (also the base the AI improves): outdoor places on Good days,
// indoor places on Caution days, every place used once, 1-3 activities per day.
function scheduleByRules(entry, ratedDays) {
  const total = ratedDays.length;
  const perDay = Math.max(1, Math.min(3, Math.ceil(entry.attractions.length / total)));
  const used = new Set();
  const nextOf = (outdoor) => entry.attractions.find((a) => !used.has(a.id) && Boolean(a.is_outdoor) === outdoor);

  return ratedDays.map((d, idx) => {
    const items = [];
    slotsFor(idx + 1, total).slice(0, perDay).forEach((time, i) => {
      const wantOutdoor = d.rating === 'Good' && i < 2;
      const a = nextOf(wantOutdoor) || (d.rating === 'Good' ? nextOf(!wantOutdoor) : null);
      if (!a) return;
      used.add(a.id);
      items.push({
        attraction_id: a.id, title: a.name, activity_type: a.is_outdoor ? 'outdoor' : 'indoor',
        start_time: time, est_cost: a.est_cost, note: a.description || '',
      });
    });
    return { day: idx + 1, date: d.date, rating: d.rating, theme: themeFor(idx + 1, total, d.rating), items };
  });
}

const money = (n) => Number(n).toLocaleString('en-US');

// Turns candidates into the public plan objects the API returns (plus the raw entries for the AI step).
function buildPlans(candidates) {
  const entries = {};
  const plans = candidates.map((c, idx) => {
    const { dest } = c.entry;
    const id = `p${idx + 1}`;
    entries[id] = c.entry;
    const good = c.ratedDays.filter((d) => d.rating === 'Good').length;
    const sources = [...new Set(c.ratedDays.map((d) => d.source))];
    const pct = Math.round((c.price.cost.total / c.budget) * 100);
    const why = [
      `${good} of ${c.days} days have good weather (weather score ${c.weatherScore}/100)`,
      `Estimated cost BDT ${money(c.price.cost.total)} (${c.price.mode}, ${c.price.tier} hotel)`
        + ` uses ${pct}% of your budget`,
    ];
    if (c.prefScore === 100) why.push(`Matches your interest in ${dest.category}`);
    return {
      id,
      title: `${c.days}-day ${dest.name} trip`,
      summary: `${dest.name} has the best mix of weather and cost for your group between ${c.start} and ${c.end}.`,
      why,
      tips: dest.travel_tips ? [String(dest.travel_tips).slice(0, 220)] : [],
      aiWritten: false,
      destination: {
        id: dest.id, name: dest.name, division: dest.division, category: dest.category, image_url: dest.image_url,
      },
      start_date: c.start, end_date: c.end, days: c.days,
      transportMode: c.price.mode, hotelCategory: c.price.tier,
      cost: c.price.cost, budgetUsedPct: pct,
      weather: { score: c.weatherScore, source: sources.length > 1 ? 'mixed' : sources[0], days: c.ratedDays },
      matchScore: c.rank,
      itinerary: scheduleByRules(c.entry, c.ratedDays),
    };
  });
  return { plans, entries };
}

module.exports = { MAX_AI_DAYS, findBestTrips, buildPlans, scheduleByRules };
