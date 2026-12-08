// agents/schemas.js - JSON Schema untuk structured output setiap ejen
const S = (properties, extra = {}) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
  ...extra
});
const str = { type: "string" };
const num = { type: "number" };
const bool = { type: "boolean" };
const arr = (items) => ({ type: "array", items });

// 01 Research - trend & apa orang cari
export const researchSchema = S({
  summary: str,
  trends: arr(S({ title: str, why_it_matters: str, source: str })),
  search_queries: arr(S({ query: str, intent: str })),
  competitor_moves: arr(str),
  opportunities: arr(str),
  hooks: arr(str),
  avoid: arr(str)
});

// 02 Marketing manager - pelan minggu & brief
export const planSchema = S({
  week_start: str,
  theme: str,
  goal: str,
  kpis: arr(S({ name: str, target: str })),
  pillars: arr(str),
  schedule: arr(S({ day: str, platform: str, format: str, idea: str, cta: str })),
  budget: S({ ads_rm: num, note: str }),
  big_decisions: arr(S({ title: str, detail: str, amount_rm: num, needs_owner: bool })),
  brief_for_content: str,
  brief_for_ads: str,
  manager_note: str
});

// 03 Content - kapsyen, shot list, poster
export const contentSchema = S({
  date: str,
  focus: str,
  posts: arr(S({ platform: str, format: str, hook: str, caption: str, hashtags: arr(str), cta: str, best_time: str })),
  shot_list: arr(S({ id: str, scene: str, shot_type: str, duration_s: num, props: str, talent: str, notes: str })),
  poster_briefs: arr(S({ title: str, headline: str, subheadline: str, visual_direction: str, size: str })),
  creator_tips: arr(str)
});

// 05 Ads - potongan iklan & semakan keputusan
export const adsSchema = S({
  ad_cuts: arr(S({ name: str, source_shot_ids: arr(str), length_s: num, hook: str, script: str, cta: str, platform: str, audience: str })),
  results_check: S({ summary: str, verdict: str, actions: arr(str) }),
  budget_recommendation: S({ daily_rm: num, total_rm: num, reason: str }),
  big_decisions: arr(S({ title: str, detail: str, amount_rm: num, needs_owner: bool }))
});
