const PROFANE_TERMS = [
  // Italiano
  "cazzo", "cazzi", "merda", "stronzo", "stronza", "stronzi", "vaffanculo", "fanculo", "puttana", "puttane", "bastardo", "bastarda", "bastardi", "troia", "troie", "coglione", "coglioni", "minchia", "porcaio",
  // English
  "fuck", "fucking", "shit", "bullshit", "bitch", "bastard", "asshole", "dickhead", "motherfucker", "cunt", "damn", "piss", "crap",
  // Spanish
  "mierda", "joder", "jodido", "puta", "puto", "cabron", "cabrona", "cojones", "gilipollas", "maricon",
  // French
  "merde", "putain", "connard", "connasse", "salope", "encule", "bordel", "con",
  // German
  "scheisse", "fick", "ficken", "fotze", "arschloch", "wichser", "hurensohn", "verdammt",
  // Portuguese
  "merda", "porra", "caralho", "foda", "foder", "puta", "puto", "cabrão", "buceta",
  // Dutch
  "klote", "klootzak", "neuken", "hoer", "lul", "tering", "godverdomme",
];

// Common Italian blasphemous expressions are treated as composed phrases so
// ordinary sentences containing only one neutral word are not over-censored.
const PROFANE_PHRASES = [
  "dio cane", "dio porco", "porco dio", "dio boia", "dio bestia", "dio maiale", "dio madonna", "madonna puttana", "porca madonna", "porco cristo", "cristo dio", "dio infame",
];

const LEET_MAP: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i",
};

function normalizeForMatch(value: string) {
  return value
    .replace(/[ßẞ]/g, "ss")
    .replace(/[Аа]/g, "a")
    .replace(/[Ее]/g, "e")
    .replace(/[Оо]/g, "o")
    .replace(/[Рр]/g, "r")
    .replace(/[Сс]/g, "s")
    .replace(/[Тт]/g, "t")
    .replace(/[Хх]/g, "x")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[013457@$!]/g, character => LEET_MAP[character] || character)
    .replace(/[^a-zà-öø-ÿß]+/g, "");
}

const normalizedTerms = PROFANE_TERMS.map(normalizeForMatch).filter(term => term.length >= 3);
const normalizedPhrases = PROFANE_PHRASES.map(phrase => normalizeForMatch(phrase));

function splitMessage(input: string) {
  return input.split(/(\s+)/);
}

function findOffensiveParts(parts: string[]) {
  const wordIndexes = parts.map((part, index) => (/^\s+$/.test(part) || !part ? -1 : index)).filter(index => index >= 0);
  const normalizedParts = new Map(wordIndexes.map(index => [index, normalizeForMatch(parts[index])]));
  const offensive = new Set<number>();

  for (const index of wordIndexes) {
    const normalized = normalizedParts.get(index) || "";
    if (normalizedTerms.some(term => normalized === term || (term.length >= 5 && normalized.includes(term)))) offensive.add(index);
  }

  for (let start = 0; start < wordIndexes.length; start += 1) {
    for (let size = 2; size <= 4 && start + size <= wordIndexes.length; size += 1) {
      const indexes = wordIndexes.slice(start, start + size);
      const compact = indexes.map(index => normalizedParts.get(index) || "").join("");
      if (normalizedPhrases.includes(compact)) indexes.forEach(index => offensive.add(index));
    }
  }
  return offensive;
}

function hasOffensiveParts(input: string) {
  return findOffensiveParts(splitMessage(input)).size > 0;
}

export function censorProfanity(input: string) {
  if (!hasOffensiveParts(input)) return input;
  return Array.from(input, character => /\s/.test(character) ? character : "█").join("");
}

export function containsProfanity(input: string) {
  return hasOffensiveParts(input);
}

export function sanitizeLobbyMessage(input: string) {
  return censorProfanity(input.trim()).slice(0, 500);
}
