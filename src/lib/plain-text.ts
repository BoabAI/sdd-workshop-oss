export const PLAIN_WRITING = `Write in ASD-STE100 Simplified Technical English: short sentences (20 words or fewer), common words with one meaning, active voice, present tense, no contractions, no idioms. Never use em dashes, en dashes or semicolons.`;

export function plainDashes(text: string) {
  return text
    .replace(/(\d)\s*[–—]\s*(\d)/g, "$1 to $2")
    .replace(/\s*[—–]\s*/g, ", ");
}
