import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {env, pipeline} from '@huggingface/transformers';
import {CURATED_THEMES} from '../src/lib/localGeetaMatcher.ts';
import type {GitaDataset} from '../src/types/gita.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const MODEL_ID = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';

/**
 * Multi-prototype real-world emotional & indirect situations per curated theme
 * (in English and Hindi Devanagari). Embedding concrete indirect dilemmas dramatically
 * improves cosine similarity when users describe situations without explicit keywords.
 */
const THEME_EXEMPLARS: Record<string, string[]> = {
  'outcome-attachment': [
    'I worked hard for years on my exam or career and still missed by a tiny margin, I feel exhausted worrying about results',
    'I am constantly stressed about whether my hard work will pay off, promotions, grades, or recognition',
    'मैंने बहुत मेहनत की फिर भी परिणाम और सफलता की चिंता से मन व्याकुल रहता है',
    'काम और परीक्षा के नतीजे के दबाव से कैसे मुक्त होकर शांत कर्म करें',
  ],
  'anxiety-worry': [
    'My mind keeps racing about what could go wrong tomorrow and I cannot stop overthinking or panicking',
    'I feel restless, nervous, and overwhelmed by uncertainty about the future',
    'भविष्य की अनिश्चितता और अनचाही चिंताओं से मन लगातार बेचैन और घबराया रहता है',
    'अत्यधिक सोच और मानसिक तनाव को शांत कैसे करें',
  ],
  'anger-temper': [
    'I snap at my family or colleagues over small things and later regret what I said in heat of the moment',
    'I lose my temper easily, feel boiling irritation and resentment I cannot control',
    'छोटी-छोटी बातों पर बहुत जल्दी गुस्सा और क्रोध आ जाता है और बाद में पछतावा होता है',
    'आवेश, चिड़चिड़ापन और क्रोध पर संयम कैसे रखें',
  ],
  'betrayal-unfairness': [
    'People I trusted and helped sincerely spoke behind my back and treated me unfairly',
    'Someone cheated or betrayed my kindness and I feel deeply wounded and bitter',
    'जिन लोगों पर सबसे अधिक भरोसा किया उन्हीं से धोखा और अन्याय मिला, मन बहुत आहत है',
    'विश्वासघात और अपमान सहकर भी भीतर से शांत और निष्पक्ष कैसे रहें',
  ],
  'failure-setback': [
    'I tried my very best for years and still failed completely, I feel defeated and want to give up',
    'A major setback shattered my plans and I do not know how to start over after losing',
    'पूरी मेहनत के बाद भी असफल हो गया, हार मानने का मन कर रहा है और हिम्मत टूट गई है',
    'बड़ी असफलता और निराशा के बाद फिर से कैसे उठें',
  ],
  'self-doubt-confidence': [
    'I feel like an imposter who is not smart or capable enough compared to everyone around me',
    'I constantly second-guess myself, doubt my worth, and hesitate to step forward',
    'मुझे खुद पर भरोसा नहीं रहता, लगता है मैं दूसरों जितना योग्य नहीं हूँ',
    'आत्मसंदेह और हीनभावना छोड़कर आत्मविश्वास कैसे बढ़ाएँ',
  ],
  'fear-courage': [
    'I know what the right step is, yet fear of risk, change, or losing safety keeps me frozen',
    'I am terrified of taking a difficult step and need inner bravery and steadiness',
    'सही रास्ता दिखने पर भी बदलाव और नुकसान के डर से कदम नहीं बढ़ा पा रहा हूँ',
    'मन के भय से ऊपर उठकर साहस और निर्भयता कैसे लाएँ',
  ],
  'grief-loss': [
    'I lost someone I deeply loved and the grief feels unbearable, nothing feels the same anymore',
    'How do I survive bereavement, death of a loved one, and deep sorrow in my heart',
    'किसी अपने प्रियजन को खोने का गहरा शोक और वियोग सहन नहीं हो रहा है',
    'मृत्यु और अपनों के बिछोह के दुख में मन को सांत्वना और धैर्य कैसे मिले',
  ],
  'heartbreak-attachment': [
    'Someone I loved deeply walked away and I cannot stop clinging to memories and hoping they return',
    'I am heartbroken from a breakup or unrequited love and struggling to let go',
    'जिससे गहरा प्रेम और मोह था उसके दूर जाने से दिल टूट गया है, आसक्ति छूट नहीं रही',
    'प्रेम में वियोग और गहरे मोह से मन को शांत और मुक्त कैसे करें',
  ],
  'family-conflict': [
    'There are constant misunderstandings, expectations, and painful arguments between my parents, spouse, or siblings',
    'I feel torn trying to keep peace at home while staying true to my own responsibilities',
    'परिवार और रिश्तों में लगातार तनाव, बहस और अनबन से घर की शांति भंग हो रही है',
    'माता-पिता, जीवनसाथी और अपनों के बीच प्रेम, धैर्य और संतुलन कैसे बनाए रखें',
  ],
  'focus-distraction': [
    'Every time I sit down to study or work, my mind jumps to my phone and random thoughts within minutes',
    'I cannot concentrate, my attention keeps wandering and I lose hours to distractions',
    'पढ़ाई या ध्यान में मन एक जगह टिकता नहीं, बार-बार भटकता और विचलित होता रहता है',
    'चंचल मन को एकाग्र और स्थिर करने का व्यावहारिक उपाय क्या है',
  ],
  'procrastination-laziness': [
    'I know my tasks are important yet I feel heavy, unmotivated, and keep delaying until the last minute',
    'I am stuck in laziness, lethargy, and postponing my daily duties even though it stresses me',
    'जानता हूँ काम ज़रूरी है फिर भी आलस्य और टालमटोल की वजह से शुरुआत नहीं कर पाता',
    'जड़ता और आलस्य तोड़कर नियमित कर्म की आदत कैसे डालें',
  ],
  'comparison-jealousy': [
    'My colleague, friend, or younger sibling got ahead in life and I feel hollow, envious, and behind even while smiling',
    'Seeing other people succeed on social media makes me feel jealous and inadequate about my own path',
    'दूसरों की तरक्की और सफलता देखकर भीतर से ईर्ष्या, जलन और खुद के पिछड़ने का भाव आता है',
    'दूसरों से तुलना करना छोड़कर अपने स्वधर्म और संतोष में कैसे जिएँ',
  ],
  'money-contentment': [
    'No matter how much I earn, I feel financial insecurity, craving for more wealth, and never enough',
    'I am worried about money, debt, and material status and cannot feel content with what I have',
    'धन, कमाई और आर्थिक सुरक्षा की चिंता बनी रहती है, जितना भी मिले संतोष नहीं होता',
    'लोभ और धन की बेचैनी से मुक्त होकर संतोष और संतुलित जीवन कैसे जिएँ',
  ],
  'loneliness-isolation': [
    'Even when I am surrounded by people, I feel deeply alone and like nobody truly understands me',
    'I feel isolated, disconnected, and empty without close companionship',
    'सबके बीच रहकर भी भीतर से बहुत अकेलापन लगता है, कोई मुझे सच में नहीं समझता',
    'अकेलेपन में स्वयं का सच्चा मित्र बनकर भीतर से पूर्णता कैसे अनुभव करें',
  ],
  'ethical-dilemma-decision': [
    'I am standing at a difficult crossroads where both choices have painful consequences and I do not know what is right',
    'Should I speak the uncomfortable truth and stick to my principles or choose the easier compromise',
    'दो कठिन रास्तों के बीच गहरी दुविधा में हूँ, सही धर्म और उचित निर्णय कैसे चुनूँ',
    'कठिन नैतिक संकट और असमंजस में स्पष्ट विवेक कैसे प्राप्त करें',
  ],
  'burnout-balance': [
    'I have been pushing myself non-stop for months and now I feel completely drained, exhausted, and joyless',
    'Work, responsibilities, and lack of rest have burned me out and broken my daily rhythm',
    'लगातार भागदौड़ और ज़िम्मेदारियों के बोझ से पूरी तरह थक चुका हूँ, भीतर से ऊर्जा खत्म हो गई है',
    'कार्य, विश्राम, आहार और जीवन में संतुलन और मध्यम मार्ग कैसे लाएँ',
  ],
  'ego-criticism': [
    'Someone harshly criticized or insulted me and my pride is hurt, I keep replaying their words defensively',
    'I get overly affected by praise and blame and let ego ruin my peace and relationships',
    'किसी की आलोचना या अपमान से मेरा अहंकार आहत हो गया है और मन शांत नहीं हो रहा',
    'निंदा और स्तुति दोनों में समभाव रखकर विनम्रता और स्वाभिमान कैसे बनाए रखें',
  ],
  'guilt-regret': [
    'I made a serious mistake in the past that hurt someone and I cannot stop punishing myself with guilt',
    'I keep replaying old regrets and feel unworthy of moving forward or being forgiven',
    'अतीत में हुई एक बड़ी गलती का पश्चाताप और ग्लानि मुझे आगे नहीं बढ़ने दे रही',
    'पुराने अपराधबोध से उबरकर स्वयं को क्षमा कर सही मार्ग पर कैसे लौटें',
  ],
  'habits-self-control': [
    'I keep falling back into bad habits, cravings, or addictions even when I sincerely promise myself to stop',
    'My senses and impulses pull me away from discipline and I struggle with self-restraint',
    'बुरी आदतों, इंद्रियों के आकर्षण और लत से बार-बार हार जाता हूँ, संयम नहीं टिकता',
    'इंद्रिय संयम और दृढ़ आत्म-नियंत्रण का अभ्यास कैसे करें',
  ],
  'peace-sleep': [
    'When I lie down at night, heavy thoughts keep spinning in my head and I cannot find quiet rest or sleep',
    'I just want deep inner calm, quietness of heart, and freedom from constant mental noise',
    'रात को सोते समय मन में विचारों का शोर चलता रहता है, चैन और शांति की नींद नहीं आती',
    'अशांत मन को गहरी आंतरिक शांति और विश्राम कैसे मिले',
  ],
  'purpose-direction': [
    'I feel lost in life without a clear calling, direction, or understanding of why I am doing what I do',
    'How do I discover my true nature, Swadharma, and meaningful path in life',
    'जीवन में कोई स्पष्ट दिशा या उद्देश्य नहीं दिख रहा, लगता है मैं बस भटक रहा हूँ',
    'अपना स्वधर्म और जीवन का सार्थक लक्ष्य कैसे पहचानें',
  ],
  'health-patience': [
    'Dealing with ongoing illness, chronic pain, or slow recovery is testing my patience and spirit',
    'My body feels weak and I need inner strength, endurance, and calm faith during recovery',
    'लंबी बीमारी और शारीरिक कष्ट के कारण धैर्य टूट रहा है, मन निराश हो जाता है',
    'अस्वस्थता और कठिन समय में मानसिक दृढ़ता, धैर्य और सकारात्मकता कैसे रखें',
  ],
  'gratitude-devotion': [
    'How can I stay humble, deeply grateful, and connected to God in the middle of busy everyday life',
    'I want to turn my daily ordinary work into quiet devotion, service, and loving surrender',
    'व्यस्त दैनिक जीवन में ईश्वर के प्रति भक्ति, कृतज्ञता और समर्पण भाव कैसे जगाएँ',
    'साधारण कर्मों को ही पूजा और निष्काम सेवा कैसे बनाया जाए',
  ],
  'inner-emptiness': [
    'I have a good job, family, and comfort yet I still feel strangely hollow, empty, and unfulfilled inside',
    'Outwardly my life looks successful, so why is there a quiet void and lack of real joy inside me',
    'सब कुछ होते हुए भी अंदर से खालीपन और अधूरापन क्यों लगता है',
    'बाहरी सुख-सुविधाओं के बावजूद मन को सच्ची तृप्ति और पूर्णता क्यों नहीं मिलती',
  ],
};

function quantizeUnitVectorToBase64(vec: Float32Array): string {
  const bytes = new Int8Array(vec.length);
  for (let i = 0; i < vec.length; i += 1) {
    const scaled = Math.round(vec[i] * 127);
    bytes[i] = Math.max(-127, Math.min(127, scaled));
  }
  return Buffer.from(bytes.buffer).toString('base64');
}

async function main() {
  const gitaPath = path.join(ROOT, 'public/data/gita.json');
  const dataDir = path.join(ROOT, 'data');
  fs.mkdirSync(dataDir, {recursive: true});
  const outPath = path.join(dataDir, 'gita-semantic-index.json');
  const raw = JSON.parse(fs.readFileSync(gitaPath, 'utf-8')) as GitaDataset;

  env.cacheDir = path.join(ROOT, '.cache/transformers');
  console.log(`Loading embedding model: ${MODEL_ID} (q8)...`);
  const t0 = performance.now();
  const extractor = await pipeline('feature-extraction', MODEL_ID, {dtype: 'q8'});
  console.log(`Model ready in ${Math.round(performance.now() - t0)} ms.`);

  const embedText = async (text: string): Promise<Float32Array> => {
    const out = await extractor(text, {pooling: 'mean', normalize: true});
    return out.data as Float32Array;
  };

  // 1. Embed all 701 shloks (bilingual English + Hindi meaning for cross-lingual retrieval)
  const verses: Array<{id: string; chapter: number; verse: number; v: string}> = [];
  const t1 = performance.now();
  for (let i = 0; i < raw.verses.length; i += 1) {
    const verse = raw.verses[i];
    const cleanEn = verse.english.replace(/\s+/g, ' ').trim();
    const cleanHi = verse.hindi.replace(/\s+/g, ' ').trim();
    const text = `Bhagavad Geeta ${verse.chapter}.${verse.verse}: ${cleanEn} | ${cleanHi}`;
    const vec = await embedText(text);
    verses.push({
      id: verse.id,
      chapter: verse.chapter,
      verse: verse.verse,
      v: quantizeUnitVectorToBase64(vec),
    });
    if ((i + 1) % 100 === 0 || i === raw.verses.length - 1) {
      console.log(`Embedded ${i + 1}/${raw.verses.length} shloks...`);
    }
  }
  console.log(`701 shloks embedded in ${Math.round(performance.now() - t1)} ms.`);

  // 2. Embed all 25 curated life themes with multi-prototype exemplars
  const themes: Array<{id: string; vectors: string[]}> = [];
  const t2 = performance.now();
  for (const theme of CURATED_THEMES) {
    const exemplars = THEME_EXEMPLARS[theme.id] || [];
    const summaryText = `${theme.problemTitleEn}. ${theme.innerConflictConcept}. ${theme.destructuredPointsEn[0] || ''} ${theme.problemTitleHi}. ${theme.destructuredPointsHi[0] || ''}`;
    const allTexts = [summaryText, ...exemplars];
    const vectors: string[] = [];
    for (const sample of allTexts) {
      const vec = await embedText(sample);
      vectors.push(quantizeUnitVectorToBase64(vec));
    }
    themes.push({id: theme.id, vectors});
  }
  console.log(`Embedded ${themes.length} curated themes in ${Math.round(performance.now() - t2)} ms.`);

  const payload = {
    version: 1,
    model: MODEL_ID,
    dim: 384,
    generatedAt: new Date().toISOString(),
    verses,
    themes,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload));
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Wrote ${outPath} (${kb} KB).`);
}

main().catch(err => {
  console.error('Failed to build semantic index:', err);
  process.exit(1);
});
