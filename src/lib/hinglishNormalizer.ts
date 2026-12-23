/**
 * Lightweight Romanized Hindi (Hinglish) -> English + Hindi Devanagari gloss enricher.
 * Bridges the gap for multilingual embedding models (trained on English + Hindi Devanagari)
 * so everyday Indian Hinglish queries map accurately into the same semantic neighborhood.
 */

const HINGLISH_GLOSS_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(gussa|gussaa|krodh|chidchidapan|aavesh|aaveg)\b/gi, 'anger क्रोध गुस्सा'],
  [/\b(chinta|tanav|tanaav|ghabrahat|bechaini|tension|pareshan|pareshani|vyakul)\b/gi, 'anxiety worry stress चिंता तनाव'],
  [/\b(shanti|shaanti|shaant|shant|sukoon|chain)\b/gi, 'peace calm stillness शांति सुकून'],
  [/\b(mann|man|dil|hriday|chitta)\b/gi, 'mind heart मन हृदय'],
  [/\b(darr|dar|bhay|bhaya|khauf)\b/gi, 'fear courage डर भय'],
  [/\b(dukh|dukhhi|dukhi|dard|shok|udaas|udaasi|udas|rona|toot|tuta)\b/gi, 'grief sorrow sadness दुख शोक'],
  [/\b(haar|har|asafal|asafalta|nakam|nakami|fail)\b/gi, 'failure setback असफलता हार'],
  [/\b(safal|safalta|kaamyabi|kamyabi|jeet)\b/gi, 'success achievement सफलता'],
  [/\b(pariksha|imtehan|exam|marks|natija|nateeja|phal|fal|parinam|parinaam)\b/gi, 'exam result outcome परीक्षा परिणाम फल'],
  [/\b(naukri|kaam|kam|vyapar|mehnat|kartavya|karma)\b/gi, 'work career duty hard work कर्म कर्तव्य नौकरी'],
  [/\b(akela|akelapan|akelepan|tanha|tanhai)\b/gi, 'loneliness alone अकेलापन'],
  [/\b(pyar|pyaar|prem|mohabbat|dil toota|breakup|judai|viyog)\b/gi, 'love heartbreak attachment प्रेम वियोग'],
  [/\b(dhokha|dhoka|vishwasghat|anyay|anyaay|bura)\b/gi, 'betrayal unfairness hurt धोखा अन्याय'],
  [/\b(jalan|irshya|eershya|tulna)\b/gi, 'jealousy envy comparison ईर्ष्या तुलना'],
  [/\b(parivar|ghar|mata|pita|bhai|behen|pati|patni|rishta|rishte|rishtedar)\b/gi, 'family relationship conflict परिवार रिश्ते'],
  [/\b(aalas|alasya|taalna|talna|mann nahi lagta|man nahi lagta)\b/gi, 'procrastination laziness inertia आलस्य टालमटोल'],
  [/\b(dhyan|ekagrata|focus|bhatak|bhatakta|bhatakna)\b/gi, 'focus distraction concentration ध्यान एकाग्रता'],
  [/\b(duvidha|samasya|nirnay|faisla|uljhan|sammoha)\b/gi, 'dilemma confusion decision दुविधा निर्णय'],
  [/\b(pachtawa|pachhtawa|glani|galti|apradh|sharm)\b/gi, 'guilt regret mistake पश्चाताप ग्लानि'],
  [/\b(maaf|maafi|kshama)\b/gi, 'forgiveness compassion क्षमा'],
  [/\b(paisa|paise|dhan|daulat|garibi|karz|lobh|lalach)\b/gi, 'money wealth contentment greed धन संतोष'],
  [/\b(neend|nind|so nahi|thakan|thakaan|kamzori)\b/gi, 'sleep exhaustion burnout rest नींद थकान'],
  [/\b(khalipan|khali|adhoorapan|adhura|soonapan)\b/gi, 'emptiness hollow unfulfilled खालीपन अधूरापन'],
  [/\b(ahankar|ghamand|abhimani|izzat|apman|apmaan|aalochana)\b/gi, 'ego pride criticism insult अहंकार आलोचना'],
  [/\b(bharosa|vishwas|shraddha|bhakti|ishwar|bhagwan|krishna|prarthana)\b/gi, 'faith devotion trust surrender भक्ति विश्वास'],
  [/\b(uddeshya|lakshya|rasta|disha|jeevan ka arth|zindagi)\b/gi, 'purpose direction meaning of life उद्देश्य दिशा'],
  [/\b(bimari|beemari|swasthya|rog|sehat|ilaj)\b/gi, 'illness health patience healing स्वास्थ्य धैर्य'],
  [/\b(aadat|lat|vyasan|sanyam|niyantran|control)\b/gi, 'habit addiction self-control restraint संयम आदत'],
  [/\b(aatmavishwas|himmat|sahas|dar lagta|khud par shaq)\b/gi, 'self-doubt confidence courage आत्मविश्वास साहस'],
];

/**
 * Appends compact bilingual semantic cues only when Romanized Hinglish words are present,
 * leaving pure English and Devanagari Hindi queries clean and untouched.
 */
export function enrichQueryForEmbedding(rawQuery: string): string {
  const cleaned = rawQuery.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  const hints: string[] = [];
  for (const [pattern, gloss] of HINGLISH_GLOSS_MAP) {
    if (pattern.test(cleaned)) {
      hints.push(gloss);
    }
  }

  if (hints.length === 0) {
    return cleaned;
  }

  // Keep gloss compact so it reinforces the user's meaning without drowning it
  return `${cleaned} — ${hints.slice(0, 6).join(', ')}`;
}
