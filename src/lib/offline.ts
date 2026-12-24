/**
 * Offline stub extractor.
 *
 * Used ONLY when Gemini is not configured, so the app runs end-to-end on stage
 * with no key. It is a deliberately dumb keyword/regex parser, clearly not a
 * substitute for the model — its whole job is to keep the UI demoable. Every
 * value it produces still passes through the same zod gates as the real path.
 */

import type { ExtractedDonor, ExtractedNeed } from "./schemas";
import type { Lang, NeedType } from "./types";

/** Known Karachi localities the stub can recognise from free text. */
export const KNOWN_LOCALITIES = [
  "Orangi",
  "Gulshan",
  "North Nazimabad",
  "Nazimabad",
  "Bahadurabad",
  "Saddar",
  "Korangi",
  "Malir",
  "DHA",
  "Clifton",
  "Landhi",
  "Lyari",
  "Naya Nazimabad",
  "Surjani",
  "Gadap",
];

/** Keyword map from free text to a need category. */
const NEED_KEYWORDS: Array<{ type: NeedType; words: RegExp }> = [
  { type: "ration", words: /ration|rashan|atta|chawal|daal|grocery/i },
  { type: "food", words: /khana|food|biryani|meal|bhook|hungry|dastarkhwan/i },
  { type: "water", words: /pani|paani|water|tanker|tanki/i },
  { type: "medicine", words: /dawa|medicine|dawai|clinic|hospital|ilm|tablet/i },
  { type: "shelter", words: /shelter|makan|ghar|rehne|tent/i },
];

/** Urgency cues, weighted strongest-first. */
const URGENCY_KEYWORDS: Array<{ score: number; words: RegExp }> = [
  { score: 5, words: /emergency|foran|abhi|mout|death|bacha|critical|foran/i },
  { score: 4, words: /urgent|jaldi|aaj|today|bachon|children/i },
  { score: 2, words: /kal|tomorrow|later/i },
];

/** Detect the script/language of the message. */
export function detectLang(text: string): Lang {
  if (/[\u0600-\u06ff]/.test(text)) return "ur";
  if (/karo|chahiye|roz|hal|ghar|pani|khana|foran|jaldi|bachon/i.test(text)) return "roman-ur";
  return "en";
}

/** Find the first known locality mentioned, else a generic placeholder. */
export function detectLocality(text: string): string {
  for (const loc of KNOWN_LOCALITIES) {
    if (new RegExp(loc, "i").test(text)) return loc;
  }
  const m = text.match(/in\s+([a-z\s]+)/i);
  return m ? m[1].trim() : "Unknown";
}

/** Extract an aid request from free text. */
export function offlineExtractNeed(text: string): ExtractedNeed {
  let needType: NeedType = "other";
  for (const k of NEED_KEYWORDS) {
    if (k.words.test(text)) {
      needType = k.type;
      break;
    }
  }

  let urgency = 3;
  for (const u of URGENCY_KEYWORDS) {
    if (u.words.test(text)) {
      urgency = u.score;
      break;
    }
  }

  const people = text.match(/(\d+)\s*(log|afrad|people|persons|members)/i);
  const household = people ? Math.max(1, parseInt(people[1], 10)) : 1;
  const contact = text.match(/(0\d{10}|\+92\d{10})/);

  return {
    needType,
    locality: detectLocality(text),
    urgency,
    household,
    lang: detectLang(text),
    contact: contact ? contact[0] : undefined,
  };
}

/** Food names in priority order so "plate biryani" resolves to "biryani". */
const ITEM_PRIORITY: RegExp[] = [
  /biryani/i,
  /pulao/i,
  /karahi/i,
  /nihari/i,
  /curry/i,
  /daal/i,
  /rice/i,
  /roti/i,
  /naan/i,
  /bread/i,
  /milk/i,
  /water/i,
  /ration/i,
  /fruit/i,
  /vegetable/i,
];

/** Extract a donor surplus offer from free text. */
export function offlineExtractDonor(text: string): ExtractedDonor {
  const servings =
    parseInt((text.match(/(\d+)\s*(plate|plates|log|persons|servings|meals|kg)/i) ?? ["", "1"])[1], 10) || 1;
  const hours = text.match(/(\d+)\s*(ghante|hour|hrs?|minutes?)/i);
  const readyInHours = hours
    ? /min/i.test(hours[0])
      ? parseInt(hours[1], 10) / 60
      : parseInt(hours[1], 10)
    : 1;

  let item = "cooked meal";
  for (const re of ITEM_PRIORITY) {
    const m = text.match(re);
    if (m) {
      item = m[0];
      break;
    }
  }

  return {
    item,
    servings,
    locality: detectLocality(text),
    readyInHours,
  };
}
