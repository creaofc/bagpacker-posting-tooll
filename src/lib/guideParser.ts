import {
  BlogDocument,
  GalleryImageSlot,
  GalleryRange,
  ParsedFaqItem,
  ParsedGuideContent,
  ParsedItineraryDay,
  ParsedReachCard,
  ParsedSnapshot,
  PostCategorySlug,
  ResearchFact,
  RouteItem,
} from "@/types/blog";

function getFactText(fact: ResearchFact): string {
  return String(
    fact.fact ?? fact.claim ?? fact.statement ?? fact.text ?? fact.summary ?? fact.detail ?? ""
  ).trim();
}

function getKeywordStrings(doc: BlogDocument): string[] {
  return (doc.seo?.keywords ?? [])
    .map((k) => (typeof k === "string" ? k : String(k?.query ?? "")))
    .filter(Boolean);
}

function stripMarkdown(input: string): string {
  return input
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .trim();
}

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function truncateSentence(input: string, maxLen = 140): string {
  const clean = normalizeWhitespace(stripMarkdown(input));
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastPeriod = cut.lastIndexOf(". ");
  if (lastPeriod > maxLen * 0.45) {
    return cut.slice(0, lastPeriod + 1);
  }
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-]+$/, "") + "…";
}

function firstSentence(input: string, maxLen = 180): string {
  const clean = normalizeWhitespace(stripMarkdown(input));
  const match = clean.match(/^(.+?[.!?])(?:\s|$)/);
  if (match && match[1].length >= 25 && match[1].length <= maxLen) {
    return match[1];
  }
  return truncateSentence(clean, maxLen);
}

export function classifyGuideCategory(doc: BlogDocument): PostCategorySlug {
  const overrideCat = doc.system2_media?.overrides?.category;
  if (
    overrideCat === "mountains" ||
    overrideCat === "beaches" ||
    overrideCat === "road-trips" ||
    overrideCat === "hidden-places"
  ) {
    return overrideCat;
  }

  const factBlob = (doc.research?.facts ?? []).map(getFactText).join(" ");
  const text = [
    doc.destination?.canonical_name,
    doc.destination?.locality,
    doc.destination?.region,
    doc.article?.title,
    doc.article?.excerpt,
    doc.seo?.meta_description,
    ...getKeywordStrings(doc),
    factBlob.slice(0, 2000),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const scores: Record<PostCategorySlug, number> = {
    mountains: 0,
    beaches: 0,
    "road-trips": 0,
    "hidden-places": 0,
  };

  const matchWeights: Array<[PostCategorySlug, RegExp, number]> = [
    [
      "beaches",
      /\b(beach|beaches|coast|coastal|cove|arabian sea|bay of bengal|island|shore|surfing|lighthouse|gokarna|varkala|goa|andaman|lakshadweep|kovalam)\b/g,
      3,
    ],
    [
      "mountains",
      /\b(hill station|mountain|mountains|peak|valley|ghat|sahyadri|western ghats|himalaya|himalayan|plateau|trek|altitude|mist|viewpoint|mahabaleshwar|lonavala|manali|shimla|spiti|ooty|munnar|coorg|darjeeling|ladakh|mussoorie)\b/g,
      3,
    ],
    [
      "road-trips",
      /\b(road trip|highway|drive|driving|circuit|expressway|scenic route|bike trip|biking|pass|ghat road|konkan|leh)\b/g,
      3,
    ],
    [
      "hidden-places",
      /\b(hidden|offbeat|lesser-known|secret|untouched|hamlet|quiet|secluded|unexplored|ruins|heritage|unesco|ancient|ziro|tirthan|hampi)\b/g,
      3,
    ],
  ];

  for (const [cat, regex, weight] of matchWeights) {
    const matches = text.match(regex);
    if (matches) {
      scores[cat] += matches.length * weight;
    }
  }

  const ordered: PostCategorySlug[] = ["beaches", "mountains", "road-trips", "hidden-places"];
  let best: PostCategorySlug = "mountains";
  let bestScore = -1;
  for (const cat of ordered) {
    if (scores[cat] > bestScore) {
      bestScore = scores[cat];
      best = cat;
    }
  }
  return bestScore > 0 ? best : "mountains";
}

interface SubSection {
  heading: string;
  body: string;
}

interface TopSection {
  heading: string;
  body: string;
  subsections: SubSection[];
}

/**
 * Splits markdown content cleanly into top-level H2 sections (keeping H1 intro separate)
 * and nests H3 subsections inside their parent H2 so FAQ/Attractions/Reach subsections stay grouped.
 */
function parseMarkdownTree(content: string): { intro: string; sections: TopSection[] } {
  const lines = content.split(/\r?\n/);
  let introLines: string[] = [];
  const sections: TopSection[] = [];
  let currentTop: TopSection | null = null;
  let currentSub: SubSection | null = null;
  let seenFirstH2 = false;

  const flushSub = () => {
    if (currentTop && currentSub) {
      currentTop.subsections.push({
        heading: currentSub.heading,
        body: currentSub.body.trim(),
      });
    }
    currentSub = null;
  };

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1 && !seenFirstH2) {
      // Skip main document H1 title
      continue;
    }

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      seenFirstH2 = true;
      flushSub();
      currentTop = {
        heading: stripMarkdown(h2[1]),
        body: "",
        subsections: [],
      };
      sections.push(currentTop);
      continue;
    }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3 && currentTop) {
      flushSub();
      currentSub = {
        heading: stripMarkdown(h3[1]),
        body: "",
      };
      continue;
    }

    if (!seenFirstH2) {
      introLines.push(line);
    } else if (currentSub) {
      currentSub.body += (currentSub.body ? "\n" : "") + line;
    } else if (currentTop) {
      currentTop.body += (currentTop.body ? "\n" : "") + line;
    }
  }
  flushSub();

  return {
    intro: introLines.join("\n").trim(),
    sections: sections.filter((s) => !/sources\s*&?\s*verification/i.test(s.heading)),
  };
}

function findSections(sections: TopSection[], pattern: RegExp): TopSection[] {
  return sections.filter((s) => pattern.test(s.heading.toLowerCase()));
}

function extractParagraphs(text: string, limit = 3): string[] {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b && !b.startsWith("-") && !b.startsWith("*") && !/^\d+\./.test(b) && !b.startsWith("#"));
  return blocks
    .map((b) => normalizeWhitespace(stripMarkdown(b)))
    .filter((b) => b.length > 35)
    .slice(0, limit);
}

function extractBullets(text: string, limit = 8): string[] {
  const lines = text.split(/\r?\n/);
  const bullets: string[] = [];
  for (const line of lines) {
    const m = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.+)$/);
    if (m) {
      const cleaned = normalizeWhitespace(stripMarkdown(m[1]));
      if (cleaned.length > 8) bullets.push(cleaned);
    }
  }
  return bullets.slice(0, limit);
}

function formatDurationMinutes(minutes: unknown): string {
  const num = Number(minutes);
  if (!Number.isFinite(num) || num <= 0) return "";
  const hrs = Math.floor(num / 60);
  const mins = Math.round(num % 60);
  if (hrs === 0) return `${mins} mins`;
  if (mins === 0) return `${hrs} hr${hrs > 1 ? "s" : ""}`;
  return `${hrs} hr${hrs > 1 ? "s" : ""} ${mins} mins`;
}

function parseSnapshot(
  doc: BlogDocument,
  sections: TopSection[],
  facts: ResearchFact[],
  routes: RouteItem[]
): ParsedSnapshot {
  const locality = doc.destination?.locality || doc.destination?.canonical_name || "Destination";
  const contentClean = doc.article?.content_clean ?? "";

  // 1. Best Time to Visit
  const seasonFacts = facts.filter((f) => f.topic === "seasonality").map(getFactText).filter(Boolean);
  let bestTime = "";
  const monthRegex =
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*(?:to|–|-|through)\s*(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)/i;
  for (const src of [
    ...findSections(sections, /best time|when to visit|season|weather/).map((s) => s.body),
    ...seasonFacts,
    contentClean,
  ]) {
    const match = src.match(monthRegex);
    if (match) {
      bestTime = normalizeWhitespace(match[0]);
      break;
    }
  }
  if (!bestTime && seasonFacts.length > 0) {
    bestTime = truncateSentence(seasonFacts[0], 48);
  }
  if (!bestTime) bestTime = "October to March";

  // 2. Nearest Transit Hub
  const transportFacts = facts.filter((f) => f.topic === "transport").map(getFactText).filter(Boolean);
  const reachText = findSections(sections, /how to reach|getting to|transport/)
    .map((s) => s.body + "\n" + s.subsections.map((sub) => sub.body).join("\n"))
    .join("\n");

  let nearestHub = "";
  const airportOrRailMatch =
    reachText.match(/(?:nearest\s+(?:airport|railway station|railhead)\s+(?:is|at)\s+)([A-Z][A-Za-z\s]{2,40}(?:\([A-Z]{3}\))?)/i) ||
    transportFacts
      .join(" ")
      .match(/(?:nearest\s+(?:airport|railway station|railhead)\s+(?:is|at)\s+)([A-Z][A-Za-z\s]{2,40}(?:\([A-Z]{3}\))?)/i);

  if (airportOrRailMatch) {
    nearestHub = normalizeWhitespace(airportOrRailMatch[1]).replace(/[.,;]+$/, "");
  } else if (routes.length > 0 && routes[0].origin) {
    const origin = titleCase(String(routes[0].origin).trim());
    const dist = routes[0].distance_km ? `${Math.round(Number(routes[0].distance_km))} km` : "";
    nearestHub = dist ? `${origin} (${dist})` : origin;
  }
  if (!nearestHub) {
    nearestHub = doc.config?.origin_city
      ? titleCase(doc.config.origin_city)
      : `${doc.destination?.region || locality} Transit Hub`;
  }

  // 3. Ideal Duration
  let idealDuration = "";
  const durMatch =
    contentClean.match(/(\d+\s*(?:to|-|–)\s*\d+\s*days?)/i) ||
    contentClean.match(/(\d+\s*days?\s*(?:and|\/)?\s*\d*\s*nights?)/i) ||
    (doc.article?.title ?? "").match(/(\d+\s*days?)/i);
  if (durMatch) {
    idealDuration = normalizeWhitespace(durMatch[1])
      .replace(/\bday\b/i, "Days")
      .replace(/\bdays\b/i, "Days");
  } else {
    const dayHeadings = contentClean.match(/^#{1,4}\s*Day\s*\d+/gim);
    if (dayHeadings && dayHeadings.length >= 2) {
      idealDuration = `${dayHeadings.length} Days / ${dayHeadings.length - 1} Nights`;
    } else {
      idealDuration = "2 to 3 Days";
    }
  }

  // 4. Est. Daily Budget
  const budgetFacts = facts
    .filter((f) => f.topic === "visitor_planning" || f.topic === "food_stay")
    .map(getFactText)
    .filter(Boolean);
  let dailyBudget = "";
  const rsRegex = /(?:Rs\.?|₹|INR)\s*([\d,]+(?:\s*(?:-|–|to)\s*(?:Rs\.?|₹|INR)?\s*[\d,]+)?)/i;
  for (const src of [...budgetFacts, contentClean]) {
    const m = src.match(rsRegex);
    if (m) {
      const cleanedRange = m[1].replace(/(?:Rs\.?|₹|INR)\s*/gi, "").trim();
      dailyBudget = `Rs. ${cleanedRange} / day`;
      break;
    }
  }
  if (!dailyBudget) {
    dailyBudget = "Rs. 2,000 – 4,500 / day";
  }

  return {
    bestTime,
    nearestHub,
    idealDuration,
    dailyBudget,
  };
}

function parseReachCards(
  doc: BlogDocument,
  sections: TopSection[],
  facts: ResearchFact[],
  routes: RouteItem[]
): { intro: string; cards: ParsedReachCard } {
  const locality = doc.destination?.locality || doc.destination?.canonical_name || "the destination";
  const reachSections = findSections(sections, /how to reach|getting to|getting there|transport/);
  const transportFacts = facts.filter((f) => f.topic === "transport").map(getFactText).filter(Boolean);
  const reachCombined = reachSections
    .map((s) => [s.body, ...s.subsections.map((sub) => `${sub.heading}\n${sub.body}`)].join("\n\n"))
    .join("\n\n");

  const introParas = extractParagraphs(
    reachSections.map((s) => s.body).join("\n\n"),
    1
  ).filter((p) => !/^by\s+(air|rail|train|road|bus)/i.test(p));

  const intro =
    introParas[0] ||
    `${locality} is well-connected by air, rail, and scenic road corridors${
      doc.destination?.region ? ` across ${doc.destination.region}` : ""
    }. Choose the route that best fits your origin city and schedule.`;

  const extractBoldMode = (modeRegex: RegExp): string => {
    const lines = reachCombined.split(/\r?\n/);
    for (const raw of lines) {
      const clean = normalizeWhitespace(stripMarkdown(raw));
      if (modeRegex.test(clean) && clean.length > 22) {
        return truncateSentence(clean.replace(/^(?:by\s+(?:air|rail|train|road|bus)\s*:?\s*)/i, ""), 210);
      }
    }
    return "";
  };

  const pickRouteSummary = (modeRegex: RegExp): string => {
    const matchingRoutes = routes.filter((r) => modeRegex.test(String(r.mode ?? "")));
    if (matchingRoutes.length > 0) {
      return matchingRoutes
        .slice(0, 2)
        .map((r) => {
          const origin = titleCase(String(r.origin || "Major Hub").trim());
          const dist = r.distance_km ? `${Math.round(Number(r.distance_km))} km` : "";
          const dur = r.duration_text
            ? String(r.duration_text).replace(/\s*\(road distance estimate\)/i, "").trim()
            : formatDurationMinutes(r.duration_minutes);
          const meta = [dist, dur].filter(Boolean).join(", ");
          return `From ${origin}${meta ? ` (~${meta})` : ""}`;
        })
        .join(". ") + ".";
    }
    return "";
  };

  const findFactOrLine = (kwRegex: RegExp, fallback: string): string => {
    const lineMatch = reachCombined
      .split(/\r?\n/)
      .map((l) => normalizeWhitespace(stripMarkdown(l)))
      .find((l) => l.length > 25 && kwRegex.test(l));
    if (lineMatch) return truncateSentence(lineMatch, 210);

    const factMatch = transportFacts.find((f) => kwRegex.test(f));
    if (factMatch) return truncateSentence(factMatch, 210);

    return fallback;
  };

  const air =
    extractBoldMode(/^by\s+air\b/i) ||
    pickRouteSummary(/air|flight|plane|airport/) ||
    findFactOrLine(
      /\b(airport|flight|fly)\b/i,
      `Fly to the nearest domestic airport serving ${doc.destination?.region || locality}, then continue by cab or state bus.`
    );

  const train =
    extractBoldMode(/^by\s+(?:rail|train)\b/i) ||
    pickRouteSummary(/train|rail|railway/) ||
    findFactOrLine(
      /\b(train|rail|railway|junction|station)\b/i,
      `Board an express train to the closest railhead, followed by a local taxi or shuttle into ${locality}.`
    );

  const roadFromBold = extractBoldMode(/^by\s+(?:road|bus|car)\b/i);
  const roadFromRoutes = pickRouteSummary(/road|bus|car|drive|driving|taxi|cab|highway/);
  const road =
    roadFromBold ||
    roadFromRoutes ||
    findFactOrLine(
      /\b(road|bus|drive|highway|nh|state transport|cab|taxi|km)\b/i,
      `Direct state buses and scenic highways connect ${
        doc.config?.origin_city ? titleCase(doc.config.origin_city) : "nearby cities"
      } smoothly to ${locality}.`
    );

  return {
    intro,
    cards: { air, train, road },
  };
}

function parseAttractions(
  doc: BlogDocument,
  sections: TopSection[],
  facts: ResearchFact[]
): { intro: string; bullets: string[]; subTitles: string[] } {
  const locality = doc.destination?.locality || doc.destination?.canonical_name || "the destination";
  const viewsSecs = findSections(
    sections,
    /attraction|scenic|places to visit|things to do|viewpoint|spots|highlight/
  );

  const introParas = extractParagraphs(viewsSecs.map((s) => s.body).join("\n\n"), 1);
  const intro =
    introParas[0] ||
    `From panoramic viewpoints to cultural landmarks, these are the essential stops to include on your ${locality} trail.`;

  const bullets: string[] = [];
  const subTitles: string[] = [];

  for (const sec of viewsSecs) {
    // Extract direct bullet lists first
    const directBullets = extractBullets(sec.body, 8);
    bullets.push(...directBullets);

    // Extract H3 subsections (System 1 often writes ### Virupaksha Temple\nParagraph...)
    for (const sub of sec.subsections) {
      subTitles.push(sub.heading);
      const subBullets = extractBullets(sub.body, 4);
      if (subBullets.length > 0) {
        bullets.push(...subBullets);
      } else if (sub.body.trim()) {
        bullets.push(`${sub.heading}: ${firstSentence(sub.body, 155)}`);
      } else {
        bullets.push(sub.heading);
      }
    }
  }

  if (bullets.length < 3) {
    const factBullets = facts
      .filter((f) => f.topic === "attractions" || f.topic === "nearby_places")
      .map(getFactText)
      .filter(Boolean);
    for (const fb of factBullets) {
      if (!bullets.some((b) => b.toLowerCase().includes(fb.slice(0, 25).toLowerCase()))) {
        bullets.push(fb);
      }
    }
  }

  if (bullets.length === 0) {
    bullets.push(
      `Main viewpoints and scenic lookouts around ${locality}`,
      `Local markets, cafes, and regional food corners`,
      `Short sunrise or sunset nature walks nearby`
    );
  }

  return {
    intro,
    bullets: bullets.slice(0, 7),
    subTitles,
  };
}

function parseItinerary(
  doc: BlogDocument,
  sections: TopSection[],
  attractionBullets: string[],
  attractionSubTitles: string[]
): ParsedItineraryDay[] {
  const contentClean = doc.article?.content_clean ?? "";
  const days: ParsedItineraryDay[] = [];

  const lines = contentClean.split(/\r?\n/);
  let currentDay: ParsedItineraryDay | null = null;
  let descBuffer: string[] = [];

  const flushDay = () => {
    if (currentDay) {
      const desc = normalizeWhitespace(stripMarkdown(descBuffer.join(" ")));
      currentDay.description =
        desc ||
        `Explore the highlights of ${
          doc.destination?.locality || "the destination"
        } at a relaxed pace with scenic stops along the way.`;
      days.push(currentDay);
    }
    currentDay = null;
    descBuffer = [];
  };

  const dayLineRegex =
    /^(?:#{1,4}\s*)?(?:\*\*)?(Day\s*\d+(?:\s*(?:-|–|to|&)\s*\d+)?)\s*(?::|—|–|-)?\s*(.+?)(?:\*\*)?$/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (
      currentDay &&
      /^#{1,3}\s*(?:faq|frequently asked|essential|travel tips|conclusion|how to reach|sources)/i.test(
        line
      )
    ) {
      flushDay();
      continue;
    }

    const match = line.match(dayLineRegex);
    if (match && match[1].length < 20) {
      flushDay();
      const rawTitle = stripMarkdown(match[2]).replace(/^[:\-–—\s]+/, "").trim();
      currentDay = {
        dayLabel: normalizeWhitespace(match[1]).replace(/\s+/g, " "),
        title: rawTitle || `${doc.destination?.locality || "Destination"} Exploration`,
        description: "",
      };
      continue;
    }

    if (currentDay) {
      if (/^#{1,3}\s+/.test(line)) {
        flushDay();
      } else {
        descBuffer.push(line);
      }
    }
  }
  flushDay();

  if (days.length > 0) {
    return days.slice(0, 7);
  }

  // Check for explicit itinerary section
  const itinSec = findSections(sections, /itinerary|day-by-day|schedule/);
  if (itinSec.length > 0) {
    const bullets = extractBullets(itinSec.map((s) => s.body).join("\n"), 5);
    if (bullets.length > 0) {
      return bullets.map((b, idx) => {
        const colonIdx = b.indexOf(":");
        if (colonIdx > 3 && colonIdx < 50) {
          return {
            dayLabel: `Day ${idx + 1}`,
            title: b.slice(0, colonIdx).trim(),
            description: b.slice(colonIdx + 1).trim(),
          };
        }
        return {
          dayLabel: `Day ${idx + 1}`,
          title: truncateSentence(b, 52),
          description: b,
        };
      });
    }
  }

  // Synthesize rich destination-specific 3-day itinerary from extracted attractions, food/stay & nearby places
  const locality = doc.destination?.locality || doc.destination?.canonical_name || "Destination";
  const nearbySecs = findSections(sections, /nearby|exploring beyond|around/);
  const nearbyText = nearbySecs
    .map((s) => [s.subsections.map((sub) => sub.heading).join(", "), firstSentence(s.body, 140)].filter(Boolean).join(" — "))
    .filter(Boolean)
    .join(" ");

  const foodSecs = findSections(sections, /food|stay|eat|accommodation|dining/);
  const foodSnippet = foodSecs.length > 0 ? firstSentence(foodSecs[0].body, 145) : "";

  const spot1 = attractionSubTitles[0] || truncateSentence(attractionBullets[0] || `Main ${locality} landmarks`, 48);
  const spot2 = attractionSubTitles[1] || truncateSentence(attractionBullets[1] || `${locality} scenic viewpoints`, 48);
  const spot3 = attractionSubTitles[2] || truncateSentence(attractionBullets[2] || `Local heritage & sunset points`, 48);

  return [
    {
      dayLabel: "Day 1",
      title: `Arrival in ${locality} & ${spot1}`,
      description: `Arrive in ${locality}, check into your stay, and spend the afternoon exploring ${spot1} before catching golden-hour views and sampling local specialties.`,
    },
    {
      dayLabel: "Day 2",
      title: `${spot2} & ${spot3}`,
      description: `Begin early to beat crowds at ${spot2}, continue through ${spot3} after lunch, and enjoy a relaxed evening.${foodSnippet ? ` ${foodSnippet}` : ""}`,
    },
    {
      dayLabel: "Day 3",
      title: `Morning Trails, Nearby Spots & Return`,
      description:
        nearbyText ||
        `Take an unhurried morning walk around ${locality}'s quieter corners, pick up regional treats from the market, and begin your return drive or train journey.`,
    },
  ];
}

function parseFaqs(
  doc: BlogDocument,
  sections: TopSection[],
  facts: ResearchFact[],
  snapshot: ParsedSnapshot
): ParsedFaqItem[] {
  const faqSections = findSections(sections, /faq|frequently asked|questions/);
  const faqs: ParsedFaqItem[] = [];

  for (const sec of faqSections) {
    // 1. Handle System 1's ### Question? subsections cleanly
    for (const sub of sec.subsections) {
      const q = sub.heading.replace(/^(?:Q\d*[:.\)]\s*)/i, "").trim();
      const a = normalizeWhitespace(stripMarkdown(sub.body))
        .replace(/^(?:A[:.\)]\s*)/i, "")
        .trim();
      if (q && a) {
        faqs.push({ question: q, answer: a });
      }
    }

    // 2. Also handle inline Q:/A: or bold **Question?** inside sec.body
    if (faqs.length === 0 && sec.body.trim()) {
      const lines = sec.body.split(/\r?\n/);
      let currentQ = "";
      let currentA: string[] = [];

      const pushCurrent = () => {
        if (currentQ && currentA.length > 0) {
          faqs.push({
            question: stripMarkdown(currentQ).replace(/^(?:Q\d*[:.\)]\s*)/i, "").trim(),
            answer: normalizeWhitespace(stripMarkdown(currentA.join(" ")))
              .replace(/^(?:A[:.\)]\s*)/i, "")
              .trim(),
          });
        }
        currentQ = "";
        currentA = [];
      };

      for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;

        const isQuestionLine =
          /^(?:\*\*|Q\d*[:.)]\s*|\d+\.\s*\*\*).+\?(\*\*)?$/i.test(line) ||
          (/^(?:Q\d*[:.)]|\*\*)\s*/i.test(line) && line.includes("?"));

        if (isQuestionLine) {
          pushCurrent();
          currentQ = line.replace(/^\d+\.\s*/, "");
        } else if (currentQ) {
          currentA.push(line);
        }
      }
      pushCurrent();
    }
  }

  if (faqs.length >= 2) {
    return faqs.slice(0, 6);
  }

  const locality = doc.destination?.locality || doc.destination?.canonical_name || "this destination";
  const seasonFact =
    facts.find((f) => f.topic === "seasonality") && getFactText(facts.find((f) => f.topic === "seasonality")!);
  const transportFact =
    facts.find((f) => f.topic === "transport") && getFactText(facts.find((f) => f.topic === "transport")!);
  const planningFact =
    facts.find((f) => f.topic === "visitor_planning") &&
    getFactText(facts.find((f) => f.topic === "visitor_planning")!);

  const generated: ParsedFaqItem[] = [
    {
      question: `What is the best time of year to visit ${locality}?`,
      answer:
        seasonFact ||
        `The most comfortable window to explore ${locality} is ${snapshot.bestTime}, when visibility is clear and outdoor trails are easily accessible.`,
    },
    {
      question: `How many days are ideal for a trip to ${locality}?`,
      answer: `Plan for ${snapshot.idealDuration} so you can cover the main viewpoints, local food stops, and nearby attractions without rushing.`,
    },
    {
      question: `What is the easiest way to reach ${locality}?`,
      answer:
        transportFact ||
        `The nearest transit hub is ${snapshot.nearestHub}, with regular road, bus, and cab connectivity directly into ${locality}.`,
    },
    {
      question: `What budget should I keep in mind per day in ${locality}?`,
      answer:
        planningFact ||
        `A typical daily budget is around ${snapshot.dailyBudget} covering mid-range stays, local meals, and sightseeing transfers.`,
    },
  ];

  return [...faqs, ...generated].slice(0, 5);
}

export function parseGuideDocument(doc: BlogDocument): ParsedGuideContent {
  const locality = doc.destination?.locality || doc.destination?.canonical_name || "Destination";
  const region = doc.destination?.region || "";
  const contentClean = doc.article?.content_clean ?? "";
  const { intro: topIntro, sections } = parseMarkdownTree(contentClean);
  const facts = doc.research?.facts ?? [];
  const routes = doc.routes ?? [];

  const slugBase =
    doc.seo?.slug ||
    doc.article?.slug ||
    locality.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const postId = `guide-${slugBase}`;

  const category = classifyGuideCategory(doc);
  const mapQuery =
    region && !locality.toLowerCase().includes(region.toLowerCase())
      ? `${locality}, ${region}`
      : doc.destination?.canonical_name || locality;

  const title = doc.article?.title || `${locality} Complete Travel Guide`;
  const excerpt =
    doc.seo?.meta_description ||
    doc.article?.excerpt ||
    `Plan your trip to ${locality} with verified routes, scenic stops, day-by-day itinerary, and practical local tips.`;

  const snapshot = parseSnapshot(doc, sections, facts, routes);

  // Overview paragraphs: prefer `## Introduction...` + top intro
  const overviewSecs = findSections(sections, /intro|overview|about|welcome|why visit/);
  let overviewParagraphs = extractParagraphs(
    [...overviewSecs.map((s) => s.body), topIntro].filter(Boolean).join("\n\n"),
    3
  );
  if (overviewParagraphs.length === 0) {
    const identityFacts = facts
      .filter((f) => f.topic === "identity")
      .map(getFactText)
      .filter(Boolean);
    overviewParagraphs =
      identityFacts.length > 0
        ? identityFacts.slice(0, 2)
        : [
            `${locality}${region ? ` in ${region}` : ""} blends memorable landscapes, accessible local routes, and authentic regional hospitality.`,
          ];
  }

  // How to Reach
  const { intro: reachIntro, cards: reachCards } = parseReachCards(doc, sections, facts, routes);

  // Top Attractions & Scenic Views
  const {
    intro: viewsIntro,
    bullets: attractionsBullets,
    subTitles: attractionSubTitles,
  } = parseAttractions(doc, sections, facts);

  // Itinerary
  const itineraryDays = parseItinerary(doc, sections, attractionsBullets, attractionSubTitles);

  // Essential Travel Tips
  const tipSecs = findSections(sections, /tip|practical|packing|advice|note|planning/);
  const tipText = tipSecs.map((s) => [s.body, ...s.subsections.map((sub) => sub.body)].join("\n")).join("\n");
  const tipBullets = extractBullets(tipText, 3);
  const tipParas = extractParagraphs(tipText, 1);
  const planningFacts = facts
    .filter((f) => f.topic === "visitor_planning" || f.topic === "food_stay")
    .map(getFactText)
    .filter(Boolean);

  const tipTitle = `Smart Traveler Tip for ${locality}`;
  const tipBody =
    tipParas[0] ||
    tipBullets.join(" • ") ||
    planningFacts.slice(0, 2).join(" ") ||
    `Start sightseeing early in the morning to beat peak-hour traffic, carry offline maps for patchy stretches, and confirm local transit timings a day ahead.`;

  // FAQs
  const faqs = parseFaqs(doc, sections, facts, snapshot);

  const base: ParsedGuideContent = {
    postId,
    category,
    mapQuery,
    title,
    excerpt,
    snapshot,
    overviewParagraphs,
    reachIntro,
    reachCards,
    viewsIntro,
    attractionsBullets,
    itineraryDays,
    tipTitle,
    tipBody,
    faqs,
  };

  const overrides = doc.system2_media?.overrides;
  if (!overrides) return base;

  return {
    ...base,
    ...overrides,
    snapshot: {
      ...base.snapshot,
      ...(overrides.snapshot ?? {}),
    },
    reachCards: {
      ...base.reachCards,
      ...(overrides.reachCards ?? {}),
    },
    overviewParagraphs:
      overrides.overviewParagraphs && overrides.overviewParagraphs.length > 0
        ? overrides.overviewParagraphs
        : base.overviewParagraphs,
    attractionsBullets:
      overrides.attractionsBullets && overrides.attractionsBullets.length > 0
        ? overrides.attractionsBullets
        : base.attractionsBullets,
    itineraryDays:
      overrides.itineraryDays && overrides.itineraryDays.length > 0
        ? overrides.itineraryDays
        : base.itineraryDays,
    faqs: overrides.faqs && overrides.faqs.length > 0 ? overrides.faqs : base.faqs,
  };
}

export function getRangeBounds(range: GalleryRange): { min: number; max: number; defaultCount: number } {
  if (range === "2-3") return { min: 2, max: 3, defaultCount: 3 };
  if (range === "3-5") return { min: 3, max: 5, defaultCount: 4 };
  return { min: 5, max: 7, defaultCount: 6 };
}

export function buildInitialMediaState(doc: BlogDocument): {
  heroImageUrl: string;
  heroMediaId: number | null;
  galleryRange: GalleryRange;
  galleryImages: GalleryImageSlot[];
} {
  const existing = doc.system2_media;
  const sysImages = [...(doc.images ?? [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const featured = sysImages.find((img) => img.is_featured) ?? sysImages[0];
  const nonFeatured = sysImages.filter((img) => img !== featured);

  const fallbackGalleryPool = nonFeatured.length > 0 ? nonFeatured : sysImages;

  const galleryRange: GalleryRange =
    existing?.gallery_range === "2-3" ||
    existing?.gallery_range === "3-5" ||
    existing?.gallery_range === "5-7"
      ? existing.gallery_range
      : "3-5";

  const { defaultCount, min, max } = getRangeBounds(galleryRange);

  let galleryImages: GalleryImageSlot[];
  if (existing?.gallery_images && existing.gallery_images.length > 0) {
    galleryImages = existing.gallery_images.slice(0, max);
    while (galleryImages.length < min) {
      const idx = galleryImages.length;
      const hint = fallbackGalleryPool[idx];
      galleryImages.push({
        url: "",
        alt: hint?.seo_alt_text || `${doc.destination?.locality || "Destination"} scenic view ${idx + 1}`,
      });
    }
  } else {
    galleryImages = Array.from({ length: defaultCount }, (_, idx) => {
      const hint = fallbackGalleryPool[idx];
      return {
        url: "",
        alt: hint?.seo_alt_text || `${doc.destination?.locality || "Destination"} scenic view ${idx + 1}`,
      };
    });
  }

  return {
    heroImageUrl: existing?.hero_image_url ?? "",
    heroMediaId: existing?.hero_media_id ?? null,
    galleryRange,
    galleryImages,
  };
}

export function buildInitialTagsState(doc: BlogDocument): string[] {
  if (Array.isArray(doc.system2_tags)) {
    return doc.system2_tags.map((t) => String(t).trim()).filter(Boolean);
  }

  const candidates: string[] = [];
  if (doc.destination?.locality) candidates.push(doc.destination.locality);
  if (doc.destination?.region) candidates.push(doc.destination.region);

  const kwStrings = getKeywordStrings(doc).slice(0, 7);
  candidates.push(...kwStrings);

  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of candidates) {
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(clean);
    if (tags.length >= 9) break;
  }
  return tags;
}
