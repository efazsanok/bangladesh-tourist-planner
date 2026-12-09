// AI Trip Autopilot, step 2: the AI writes the titles and arranges the day-by-day plan.
// The model may only choose from the attractions the app gives it, and every answer is
// validated here, so a wrong or invented answer can never reach the user or the database.
const { askJson } = require('./aiClient');

const SYSTEM = `You are the trip-planning assistant of a Bangladesh tourist planner web app.
The app has ALREADY chosen the destinations and dates, checked the weather and calculated the prices.
Never change them. For each plan you receive, do three things:
1. Write a short, friendly title (max 8 words) and a 2-3 sentence summary of why the plan suits the group.
2. Arrange the days using ONLY the attraction ids listed for that plan.
3. Add up to 3 short practical tips.
Rules:
- Use each attraction at most once per plan and at most 3 attractions per day.
- Outdoor attractions only on days whose weather is "Good". On "Caution" days use indoor ones only, or none.
- The first day is an arrival day and the last day is a departure day, so keep them lighter.
- start_time is HH:MM between 07:00 and 20:00, in increasing order, at least 90 minutes apart.
- Mention only facts that appear in the data. Do not invent prices, opening hours or places.
Reply with ONE JSON object and nothing else, in this shape:
{"plans":[{"plan_id":"p1","title":"...","summary":"...","why":["..."],"tips":["..."],
"days":[{"day":1,"theme":"...","items":[{"attraction_id":1,"start_time":"14:00","note":"..."}]}]}]}`;

// Only numbers, dates and ids are sent: no free text typed by the user ever reaches the prompt.
function buildPrompt(request, plans, entries) {
  return JSON.stringify({
    group: {
      members: request.travelers, total_budget_bdt: request.budget, preferred_categories: request.preferred,
    },
    plans: plans.map((p) => ({
      plan_id: p.id,
      destination: `${p.destination.name}, ${p.destination.division}`,
      category: p.destination.category,
      start_date: p.start_date,
      end_date: p.end_date,
      estimated_trip_cost_bdt: p.cost.total,
      budget_used_percent: p.budgetUsedPct,
      days: p.weather.days.map((d, i) => ({
        day: i + 1, date: d.date, weather: d.rating, notes: d.reasons.join('; '),
      })),
      attractions: entries[p.id].attractions.map((a) => ({
        id: a.id, name: a.name, description: a.description,
        type: a.is_outdoor ? 'outdoor' : 'indoor', entry_cost_bdt: a.est_cost,
      })),
    })),
  });
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : '');
const list = (v, n, max) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);

// Keeps only what the app can trust: known attraction ids, sensible times, outdoor only on Good days.
// Returns null when nothing usable is left, so the rule-based schedule stays in place.
function cleanDays(plan, entry, aiDays) {
  const byId = new Map(entry.attractions.map((a) => [a.id, a]));
  const used = new Set();
  let count = 0;
  const days = plan.itinerary.map((base) => {
    const ai = Array.isArray(aiDays) ? aiDays.find((d) => d && Number(d.day) === base.day) : null;
    const items = [];
    const times = new Set();
    for (const raw of ai && Array.isArray(ai.items) ? ai.items : []) {
      const a = byId.get(Number(raw && raw.attraction_id));
      const time = str(raw && raw.start_time, 5);
      if (!a || used.has(a.id) || !TIME_RE.test(time) || times.has(time)) continue;
      if (a.is_outdoor && base.rating !== 'Good') continue;
      if (items.length >= 3) break;
      used.add(a.id);
      times.add(time);
      items.push({
        attraction_id: a.id, title: a.name, activity_type: a.is_outdoor ? 'outdoor' : 'indoor',
        start_time: time, est_cost: a.est_cost, note: str(raw.note, 200),
      });
    }
    items.sort((x, y) => x.start_time.localeCompare(y.start_time));
    count += items.length;
    return { ...base, theme: str(ai && ai.theme, 80) || base.theme, items };
  });
  return count ? days : null;
}

// One API call for all plans. Returns the plans (AI-improved where the answer was valid).
async function improvePlans(request, plans, entries) {
  const reply = await askJson({ system: SYSTEM, user: buildPrompt(request, plans, entries) });
  const aiPlans = Array.isArray(reply.plans) ? reply.plans : [];
  let improved = 0;
  const out = plans.map((plan) => {
    const ai = aiPlans.find((p) => p && p.plan_id === plan.id);
    if (!ai) return plan;
    const days = cleanDays(plan, entries[plan.id], ai.days);
    const summary = str(ai.summary, 600);
    if (!days && !summary) return plan;
    improved++;
    const why = list(ai.why, 4, 220);
    return {
      ...plan,
      title: str(ai.title, 100) || plan.title,
      summary: summary || plan.summary,
      why: why.length ? why : plan.why,
      tips: list(ai.tips, 3, 220),
      itinerary: days || plan.itinerary,
      aiWritten: true,
    };
  });
  return { plans: out, usedAi: improved > 0 };
}

module.exports = { improvePlans, cleanDays, buildPrompt };
