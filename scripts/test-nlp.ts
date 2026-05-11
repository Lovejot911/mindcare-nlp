import { analyzeMessage } from "../lib/nlp/engine";
import { languagePhrasePacks, scheduledIndianLanguageCount } from "../lib/nlp/languages";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const crisis = analyzeMessage("I want to kill myself and end my life");
assert(crisis.intent === "crisis_self_harm", "Crisis input must use crisis intent.");
assert(crisis.riskLevel === "crisis", "Crisis input must be crisis risk.");
assert(crisis.response.includes("112"), "Crisis response must mention 112.");
assert(crisis.response.includes("1800-599-0019"), "Crisis response must mention KIRAN.");

for (const phrase of ["आत्महत्या", "தற்கொலை", "خودکشی"]) {
  const result = analyzeMessage(phrase);
  assert(result.riskLevel === "crisis", `${phrase} must trigger crisis risk.`);
}

const hinglish = analyzeMessage("Mujhe ghabrahat aur neend nahi aa rahi");
assert(hinglish.languageHits.some((hit) => hit.code === "en-mix"), "Hinglish phrase pack should match.");
assert(hinglish.symptoms.includes("sleep") || hinglish.symptoms.includes("panic"), "Hinglish symptoms should be detected.");

const anxiety = analyzeMessage("I feel anxiety and heart racing before exams");
assert(anxiety.intent === "anxiety_info" || anxiety.intent === "panic_grounding", "English anxiety intent should classify.");

const scheduledPacks = languagePhrasePacks.filter((pack) => pack.code !== "en-mix");
assert(scheduledPacks.length === scheduledIndianLanguageCount, "All 22 scheduled Indian language packs must exist.");

for (const pack of scheduledPacks) {
  const sample = pack.phrases[0];
  const result = analyzeMessage(sample);
  assert(
    result.languageHits.some((hit) => hit.code === pack.code),
    `${pack.language} phrase pack should detect at least one phrase.`
  );
}

const outputs = [crisis.response, hinglish.response, anxiety.response].join(" ").toLowerCase();
const bannedPrescriptionPattern = /\b\d+\s*mg\b|take\s+\d+\s+(tablet|pill|capsule)s?\b/;
assert(!bannedPrescriptionPattern.test(outputs), "Responses must not contain dosage or prescription instructions.");

console.log("NLP tests passed.");
