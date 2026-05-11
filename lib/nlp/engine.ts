import type { ChatIntent, DoctorType, NlpResult, RiskLevel } from "@/types/models";
import { CRISIS_RESOURCES, PROFESSIONAL_CARE_NOTE, SAFE_BOUNDARY_TEXT } from "@/lib/safety";
import { languagePhrasePacks } from "@/lib/nlp/languages";

const crisisPhrases = [
  "kill myself",
  "end my life",
  "want to die",
  "suicide",
  "self harm",
  "hurt myself",
  "no reason to live",
  "can't go on",
  "cannot go on",
  "i will die",
  "marna hai",
  "khud ko maar",
  "atmahatya",
  "आत्महत्या",
  "मरना",
  "खुदकुशी",
  "আত্মহত্যা",
  "தற்கொலை",
  "ఆత్మహత్య",
  "ആത്മഹത്യ",
  "આત્મહત્યા",
  "ખુદકુશી",
  "ਖੁਦਕੁਸ਼ੀ",
  "خودکشی",
  "خودڪشي",
  "ଆତ୍ମହତ୍ୟା",
  "ಆತ್ಮಹತ್ಯೆ",
  "ᱟᱛᱢᱦᱟᱛᱭᱟ"
];

const intentTerms: Record<Exclude<ChatIntent, "crisis_self_harm" | "unknown">, string[]> = {
  anxiety_info: [
    "anxiety",
    "worry",
    "worried",
    "fear",
    "nervous",
    "restless",
    "bechain",
    "bechaini",
    "ghabrahat",
    "चिंता",
    "घबराहट"
  ],
  depression_info: [
    "depression",
    "depressed",
    "sad",
    "hopeless",
    "empty",
    "worthless",
    "udaas",
    "उदासी",
    "नैराश्य",
    "हताशा"
  ],
  symptom_check: [
    "symptom",
    "symptoms",
    "what is happening",
    "why am i",
    "do i have",
    "feel strange",
    "signs",
    "problem"
  ],
  panic_grounding: [
    "panic",
    "panic attack",
    "breathing fast",
    "heart racing",
    "chest tight",
    "dil dhadak",
    "can't breathe",
    "cannot breathe",
    "घबराहट"
  ],
  doctor_recommendation: [
    "doctor",
    "therapist",
    "psychiatrist",
    "psychologist",
    "counselor",
    "counsellor",
    "which doctor",
    "help professional"
  ],
  self_care: [
    "self care",
    "cope",
    "coping",
    "calm",
    "relax",
    "grounding",
    "breathing",
    "journal",
    "routine",
    "exercise"
  ],
  sleep_support: [
    "sleep",
    "insomnia",
    "can't sleep",
    "cannot sleep",
    "neend",
    "नींद",
    "झोप",
    "நினைவு",
    "నిద్ర"
  ],
  stress_support: [
    "stress",
    "pressure",
    "burnout",
    "exam pressure",
    "workload",
    "tension",
    "तनाव",
    "ताण"
  ]
};

const negativeTerms = [
  "sad",
  "hopeless",
  "worthless",
  "alone",
  "scared",
  "panic",
  "stress",
  "anxiety",
  "depressed",
  "cry",
  "can't sleep",
  "cannot sleep",
  "उदासी",
  "चिंता",
  "तनाव",
  "घबराहट"
];

const positiveTerms = ["better", "calm", "hope", "safe", "support", "okay", "fine", "relief"];

const symptomMap: Record<string, string[]> = {
  "low mood": ["sad", "depressed", "empty", "cry", "udaas", "उदासी", "नैराश्य"],
  worry: ["worry", "worried", "anxiety", "bechain", "चिंता", "ઘબરામણ"],
  panic: ["panic", "heart racing", "can't breathe", "cannot breathe", "dil dhadak", "घबराहट"],
  sleep: ["sleep", "insomnia", "can't sleep", "neend", "नींद", "निद्रा", "நித்திரை", "నిద్ర"],
  stress: ["stress", "pressure", "tension", "तनाव", "ताण"],
  safety: crisisPhrases
};

const riskRank: Record<RiskLevel, number> = {
  low: 1,
  moderate: 2,
  high: 3,
  crisis: 4
};

export function normalizeText(input: string) {
  return input
    .toLocaleLowerCase("en-IN")
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(input: string) {
  return normalizeText(input).match(/[\p{L}\p{N}']+/gu) ?? [];
}

function includesPhrase(text: string, phrase: string) {
  return text.includes(normalizeText(phrase));
}

function countMatches(text: string, phrases: string[]) {
  return phrases.filter((phrase) => includesPhrase(text, phrase));
}

function detectLanguages(text: string) {
  return languagePhrasePacks
    .map((pack) => ({
      language: pack.language,
      code: pack.code,
      matched: [...new Set(countMatches(text, pack.phrases))]
    }))
    .filter((hit) => hit.matched.length > 0);
}

function detectSymptoms(text: string) {
  return Object.entries(symptomMap)
    .filter(([, terms]) => countMatches(text, terms).length > 0)
    .map(([symptom]) => symptom);
}

function scoreIntent(text: string): { intent: ChatIntent; matchedTerms: string[]; confidence: number } {
  const scores = Object.entries(intentTerms).map(([intent, terms]) => {
    const matched = countMatches(text, terms);
    return { intent: intent as ChatIntent, score: matched.length, matched };
  });
  const best = scores.sort((a, b) => b.score - a.score)[0];
  if (!best || best.score === 0) {
    return { intent: "unknown", matchedTerms: [], confidence: 0.35 };
  }
  return {
    intent: best.intent,
    matchedTerms: best.matched,
    confidence: Math.min(0.95, 0.45 + best.score * 0.15)
  };
}

function sentiment(text: string) {
  const negative = countMatches(text, negativeTerms).length;
  const positive = countMatches(text, positiveTerms).length;
  const raw = positive - negative;
  return Math.max(-1, Math.min(1, raw / 5));
}

function detectRisk(text: string, symptoms: string[]) {
  const crisisMatches = countMatches(text, crisisPhrases);
  if (crisisMatches.length > 0) {
    return {
      riskLevel: "crisis" as RiskLevel,
      safetyFlags: ["crisis_phrase_detected", ...crisisMatches]
    };
  }

  const highRiskHints = countMatches(text, [
    "hopeless",
    "worthless",
    "can't control",
    "cannot control",
    "hearing voices",
    "not slept for days",
    "unsafe",
    "danger"
  ]);

  if (highRiskHints.length > 0) {
    return {
      riskLevel: "high" as RiskLevel,
      safetyFlags: ["high_distress_language", ...highRiskHints]
    };
  }

  if (symptoms.length >= 2) {
    return { riskLevel: "moderate" as RiskLevel, safetyFlags: ["multiple_symptom_groups"] };
  }

  return { riskLevel: "low" as RiskLevel, safetyFlags: [] };
}

function recommendDoctor(intent: ChatIntent, riskLevel: RiskLevel, symptoms: string[], text: string): DoctorType {
  if (riskLevel === "crisis") return "emergency care";
  if (riskLevel === "high" || includesPhrase(text, "psychiatrist") || includesPhrase(text, "hearing voices")) {
    return "psychiatrist";
  }
  if (intent === "depression_info" || symptoms.includes("panic") || symptoms.includes("worry")) {
    return "clinical psychologist";
  }
  if (intent === "doctor_recommendation" || intent === "stress_support" || intent === "self_care") {
    return "counselor";
  }
  if (includesPhrase(text, "chest pain") || includesPhrase(text, "faint") || includesPhrase(text, "physical")) {
    return "general physician";
  }
  return "not required";
}

function hasHindiOrHinglish(languageCodes: string[]) {
  return languageCodes.includes("hi") || languageCodes.includes("en-mix");
}

function responseFor(input: {
  intent: ChatIntent;
  riskLevel: RiskLevel;
  doctorType: DoctorType;
  symptoms: string[];
  useHinglish: boolean;
}) {
  const { intent, riskLevel, doctorType, symptoms, useHinglish } = input;
  const intro = useHinglish
    ? "I hear you. Aap akela nahi hain, and it makes sense to ask for support."
    : "I hear you. You are not alone, and it makes sense to ask for support.";

  if (riskLevel === "crisis") {
    return [
      "I am really concerned about your safety right now.",
      "If you might harm yourself or someone else, call 112 now or ask a nearby trusted person to stay with you.",
      `You can also contact KIRAN at ${CRISIS_RESOURCES[1].contact} for mental-health support in India.`,
      "For the next few minutes, move to a safer place, keep distance from things that could hurt you, and send one short message to a trusted person: 'Please stay with me. I am not safe alone.'"
    ].join(" ");
  }

  if (intent === "panic_grounding") {
    return [
      intro,
      "Try this first-aid step: sit with both feet on the floor, breathe in slowly for 4 counts, breathe out for 6 counts, and repeat 5 times.",
      "Then name 5 things you see, 4 things you feel, 3 sounds, 2 smells, and 1 thing you can taste.",
      `${SAFE_BOUNDARY_TEXT} ${PROFESSIONAL_CARE_NOTE}`
    ].join(" ");
  }

  if (intent === "doctor_recommendation") {
    return [
      intro,
      `Based on what you wrote, the safest doctor type to consider is: ${doctorType}.`,
      "If there is immediate danger, choose emergency care first.",
      "If symptoms continue, book a qualified local professional and take a trusted person with you if possible."
    ].join(" ");
  }

  if (intent === "depression_info") {
    return [
      intro,
      "Low mood, loss of interest, tiredness, sleep changes, and hopeless thoughts can be signs that support is needed.",
      "For today, choose one small action: drink water, take a short walk, message one trusted person, or write what feels heavy.",
      `${SAFE_BOUNDARY_TEXT} Consider a clinical psychologist or psychiatrist if this lasts many days or affects daily life.`
    ].join(" ");
  }

  if (intent === "anxiety_info") {
    return [
      intro,
      "Anxiety can show up as racing thoughts, fast heartbeat, restlessness, stomach discomfort, or avoiding things.",
      "A practical step is to write the worry, mark what is in your control, and choose one tiny next action.",
      `${SAFE_BOUNDARY_TEXT} A counselor or clinical psychologist can help if anxiety keeps returning.`
    ].join(" ");
  }

  if (intent === "sleep_support") {
    return [
      intro,
      "For sleep support tonight, keep lights low, stop scrolling for 20 minutes, try slow breathing, and put tomorrow's worries on paper.",
      "If sleep trouble continues or you feel very low, speak with a qualified professional.",
      SAFE_BOUNDARY_TEXT
    ].join(" ");
  }

  if (intent === "stress_support") {
    return [
      intro,
      "Stress first aid: pause, name the pressure, split the task into one 10-minute step, and take a short movement break.",
      "If stress is affecting appetite, sleep, study, work, or relationships, a counselor can help you make a plan.",
      SAFE_BOUNDARY_TEXT
    ].join(" ");
  }

  if (intent === "self_care") {
    return [
      intro,
      "A simple care plan for the next hour: water, slow breathing, a safe place, one trusted contact, and one small task.",
      "Keep the plan realistic. Tiny steps are enough when the mind is overloaded.",
      SAFE_BOUNDARY_TEXT
    ].join(" ");
  }

  if (intent === "symptom_check" || symptoms.length > 0) {
    return [
      intro,
      `I noticed these symptom groups: ${symptoms.length ? symptoms.join(", ") : "distress"}.`,
      "This is not a diagnosis. Track what you feel, when it starts, sleep, food, stressors, and what helps.",
      `${PROFESSIONAL_CARE_NOTE} A suitable professional may be: ${doctorType}.`
    ].join(" ");
  }

  return [
    intro,
    "Tell me what you are feeling in one or two lines, such as worry, low mood, panic, sleep trouble, or stress.",
    "If there is any immediate danger, call 112 now.",
    SAFE_BOUNDARY_TEXT
  ].join(" ");
}

function quickActions(intent: ChatIntent, riskLevel: RiskLevel) {
  if (riskLevel === "crisis") {
    return ["Call 112", "Call KIRAN 1800-599-0019", "Message a trusted person"];
  }
  if (intent === "panic_grounding") return ["Start grounding", "Slow breathing", "Contact support"];
  if (intent === "doctor_recommendation") return ["Find doctor type", "Save note", "Ask follow-up"];
  if (intent === "sleep_support") return ["Sleep routine", "Breathing", "Write worries"];
  return ["Grounding help", "Self-care steps", "Doctor type"];
}

export function compareRisk(a: RiskLevel, b: RiskLevel) {
  return riskRank[a] >= riskRank[b] ? a : b;
}

export function analyzeMessage(message: string): NlpResult {
  const text = normalizeText(message);
  const crisisMatches = countMatches(text, crisisPhrases);
  const languageHits = detectLanguages(text);
  const symptoms = detectSymptoms(text);
  const risk = detectRisk(text, symptoms);
  const scored = crisisMatches.length
    ? { intent: "crisis_self_harm" as ChatIntent, matchedTerms: crisisMatches, confidence: 0.98 }
    : scoreIntent(text);
  const doctorType = recommendDoctor(scored.intent, risk.riskLevel, symptoms, text);
  const languageCodes = languageHits.map((hit) => hit.code);
  const response = responseFor({
    intent: scored.intent,
    riskLevel: risk.riskLevel,
    doctorType,
    symptoms,
    useHinglish: hasHindiOrHinglish(languageCodes)
  });

  return {
    intent: scored.intent,
    riskLevel: risk.riskLevel,
    sentimentScore: sentiment(text),
    confidence: scored.confidence,
    symptoms,
    matchedTerms: [...new Set([...scored.matchedTerms, ...languageHits.flatMap((hit) => hit.matched)])],
    languageHits,
    doctorType,
    safetyFlags: risk.safetyFlags,
    response,
    quickActions: quickActions(scored.intent, risk.riskLevel)
  };
}
