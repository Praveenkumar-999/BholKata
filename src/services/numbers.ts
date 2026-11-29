const WORD_NUMBERS: Record<string, number> = {
  // English
  zero: 0, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  half: 0.5, quarter: 0.25,
  // Telugu transliterated & script
  oka: 1, okati: 1, ఒకటి: 1, ఒక: 1,
  rendu: 2, రెండు: 2,
  moodu: 3, మూడు: 3,
  nalugu: 4, నాలుగు: 4,
  aidu: 5, ఐదు: 5,
  aaru: 6, ఆరు: 6,
  edu: 7, ఏడు: 7,
  enimidi: 8, ఎనిమిది: 8,
  tommidi: 9, తొమ్మిది: 9,
  padi: 10, పది: 10,
  iravai: 20, irwai: 20, ఇరవై: 20,
  muppai: 30, ముప్పై: 30,
  nalabhai: 40, నలభై: 40,
  yaabhai: 50, యాభై: 50,
  aravai: 60, అరవై: 60,
  debbai: 70, డెబ్బై: 70,
  enabhai: 80, ఎనభై: 80,
  tombhai: 90, తొంభై: 90,
  ardha: 0.5, అర: 0.5, paavu: 0.25, పావు: 0.25,
  // Hindi transliterated & script
  ek: 1, एक: 1,
  do: 2, दो: 2,
  teen: 3, तीन: 3,
  chaar: 4, char: 4, चार: 4,
  paanch: 5, panch: 5, पाँच: 5,
  chhe: 6, che: 6, छह: 6,
  saat: 7, सात: 7,
  aath: 8, आठ: 8,
  nau: 9, नौ: 9,
  das: 10, दस: 10,
  bees: 20, बीस: 20,
  tees: 30, तीस: 30,
  chalis: 40, चालीस: 40,
  pachas: 50, pachaas: 50, पचास: 50,
  saath: 60, साठ: 60,
  sattar: 70, सत्तर: 70,
  assi: 80, अस्सी: 80,
  nabbe: 90, नब्बे: 90,
  aadha: 0.5, आधा: 0.5, paav: 0.25,
};

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  vandha: 100,
  vanda: 100,
  వంద: 100,
  sau: 100,
  सौ: 100,
  thousand: 1000,
  veyyi: 1000,
  velu: 1000,
  వెయ్యి: 1000,
  hazaar: 1000,
  hazar: 1000,
  हज़ार: 1000,
  हजार: 1000,
};

/**
 * Converts spoken Telugu, Hindi, and English number phrases in text into digits.
 * Examples:
 * - "irwai" -> "20"
 * - "do sau rupaye" -> "₹200"
 * - "rendu kg" -> "2 kg"
 */
export function convertSpokenNumbers(input: string): string {
  // Handle currency phrases first, e.g. "do sau rupaye", "five hundred rupees"
  const tokens = input.split(/(\s+|[.,!?]+)/);
  const out: string[] = [];
  let i = 0;

  while (i < tokens.length) {
    const raw = tokens[i];
    const clean = raw.toLowerCase().replace(/[.,!?]/g, '');

    if (clean && (clean in WORD_NUMBERS || clean in MULTIPLIERS)) {
      let total = 0;
      let current = 0;
      let consumedEnd = i;
      let j = i;

      while (j < tokens.length) {
        const t = tokens[j];
        if (/^\s+$/.test(t)) {
          j++;
          continue;
        }
        const c = t.toLowerCase().replace(/[.,!?]/g, '');
        if (c in WORD_NUMBERS) {
          current += WORD_NUMBERS[c];
          consumedEnd = j;
          j++;
        } else if (c in MULTIPLIERS) {
          const mult = MULTIPLIERS[c];
          current = (current === 0 ? 1 : current) * mult;
          if (mult >= 1000) {
            total += current;
            current = 0;
          }
          consumedEnd = j;
          j++;
        } else {
          break;
        }
      }

      const value = total + current;
      // Check if followed by currency word (rupaye, rupees, rs, rupaayilu, రూపాయలు, रुपये)
      let nextIdx = consumedEnd + 1;
      while (nextIdx < tokens.length && /^\s+$/.test(tokens[nextIdx])) nextIdx++;
      const nextWord = (tokens[nextIdx] ?? '').toLowerCase().replace(/[.,!?]/g, '');
      const isCurrency = ['rupaye', 'rupees', 'rupee', 'rs', 'rupaayilu', 'rupayalu', 'రూపాయలు', 'रुपये'].includes(nextWord);

      if (isCurrency) {
        out.push(`₹${value}`);
        i = nextIdx + 1;
      } else {
        out.push(String(value));
        i = consumedEnd + 1;
      }
      continue;
    }

    out.push(raw);
    i++;
  }

  return out
    .join('')
    .replace(/\b(\d+(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rupaayilu|rupayalu|రూపాయలు|रुपये)\b/gi, '₹$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
