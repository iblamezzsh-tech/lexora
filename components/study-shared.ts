import type { Mode } from "../lib/model";
export const INFO: Record<Mode, [string, string, string]> = {
  flashcard: ["Classic flashcards", "Recall the meaning before revealing it.", "01"],
  reverse: ["Reverse recall", "Turn a meaning into an English word.", "02"],
  spelling: ["Spelling challenge", "Train precise spelling, letter by letter.", "03"],
  paraphrase: ["Paraphrasing", "Recall alternatives within a sentence.", "04"],
  context: ["Context completion", "Fill a gap using the right word.", "05"],
  family: ["Word families", "Recall related grammatical forms.", "06"],
  writing: ["Writing activation", "Use your vocabulary in your own sentences.", "07"],
  mixed: ["Mixed challenge", "Work on the items and modes you miss.", "08"],
};
export const ratingLabels = ["Again", "Hard", "Good", "Easy"];
export function speak(term: string, language: "en-US" | "en-GB" = "en-US") {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(term);
    utterance.lang = language;
    window.speechSynthesis.speak(utterance);
  }
}
