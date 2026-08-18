// Loads quiz content from a published Google Sheet (File -> Share -> Publish to web -> CSV).
// Replace CSV_URL with your sheet's published CSV link. See README.md for setup steps.
export const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQqcqeAaef-9-Ka1ywPpjTsaC0mgtI6Yj1h8C5252Q33u70kNyADnp8l6p5QlrpNEJrODvClsG-co6c/pub?gid=0&single=true&output=csv";

const OPTION_KEYS = ["A", "B", "C", "D"];

// Groups sheet rows into { [topic]: [{ question, options, correct, explanation }] }.
// Rows missing a topic/question/option/valid CorrectOption are silently skipped so one
// bad row in the sheet can never break the whole quiz for everyone else.
export async function loadQuestionBank(csvUrl = CSV_URL) {
  const response = await fetch(csvUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(
      `Could not load quiz content (HTTP ${response.status}). Check that the Google Sheet CSV link in js/data.js is correct and still published.`
    );
  }

  const csvText = await response.text();
  const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
  if (parsed.errors && parsed.errors.length) {
    console.warn("Quiz CSV parse warnings:", parsed.errors);
  }

  const bank = {};
  for (const row of parsed.data) {
    const topic = (row.Topic || "").trim();
    const question = (row.Question || "").trim();
    if (!topic || !question) continue;

    const options = {
      A: (row.OptionA || "").trim(),
      B: (row.OptionB || "").trim(),
      C: (row.OptionC || "").trim(),
      D: (row.OptionD || "").trim(),
    };
    const correct = (row.CorrectOption || "").trim().toUpperCase();

    const hasAllOptions = OPTION_KEYS.every((key) => options[key]);
    if (!hasAllOptions || !OPTION_KEYS.includes(correct)) continue;

    if (!bank[topic]) bank[topic] = [];
    bank[topic].push({
      question,
      options,
      correct,
      explanation: (row.Explanation || "").trim(),
    });
  }

  return bank;
}
