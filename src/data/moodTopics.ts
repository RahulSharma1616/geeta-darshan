import type {MoodTopic} from '../types/gita';

export const MOOD_TOPICS: MoodTopic[] = [
  {
    id: 'peace',
    titleEn: 'Inner Peace & Stillness',
    titleHi: 'आंतरिक शांति और स्थिरता',
    sanskritTerm: 'Shanti · शान्ति',
    descriptionEn: 'Quieting restless desires and resting in steady equanimity amidst noise.',
    descriptionHi: 'अशांत इच्छाओं को शांत कर समत्व और स्थिरता में विश्राम।',
    verseIds: ['2.66', '2.70', '2.71', '5.29', '6.15', '12.13'],
  },
  {
    id: 'duty',
    titleEn: 'Duty & Right Action',
    titleHi: 'कर्मयोग और कर्तव्य',
    sanskritTerm: 'Karma Yoga · कर्मयोग',
    descriptionEn: 'Acting with excellence and integrity while releasing anxiety over outcomes.',
    descriptionHi: 'फल की चिंता छोड़कर निष्ठा और कौशल के साथ कर्म करना।',
    verseIds: ['2.47', '2.48', '2.50', '3.8', '3.19', '3.35', '18.45'],
  },
  {
    id: 'anxiety',
    titleEn: 'Overcoming Anxiety & Fear',
    titleHi: 'चिंता और भय से मुक्ति',
    sanskritTerm: 'Abhaya · अभय',
    descriptionEn: 'Steadying a worried mind when the future feels uncertain or overwhelming.',
    descriptionHi: 'अनिश्चित भविष्य और मानसिक व्याकुलता में धैर्य और अभय पाना।',
    verseIds: ['2.14', '2.40', '2.56', '6.35', '9.22', '18.66'],
  },
  {
    id: 'anger',
    titleEn: 'Mastering Anger & Impulse',
    titleHi: 'क्रोध और आवेग पर नियंत्रण',
    sanskritTerm: 'Akrodha · अक्रोध',
    descriptionEn: 'Understanding the chain from attachment to anger and breaking it with awareness.',
    descriptionHi: 'आसक्ति से क्रोध की श्रृंखला को समझना और विवेक से शांत करना।',
    verseIds: ['2.62', '2.63', '3.37', '5.23', '16.21', '17.15'],
  },
  {
    id: 'focus',
    titleEn: 'Focus & Self-Discipline',
    titleHi: 'एकाग्रता और आत्म-संयम',
    sanskritTerm: 'Abhyasa · अभ्यास',
    descriptionEn: 'Training a wandering mind through steady daily practice and balanced habits.',
    descriptionHi: 'निरंतर अभ्यास और संतुलित दिनचर्या से चंचल मन को साधना।',
    verseIds: ['2.41', '6.5', '6.6', '6.17', '6.26', '6.35'],
  },
  {
    id: 'detachment',
    titleEn: 'Healthy Detachment',
    titleHi: 'वैराग्य और अनासक्ति',
    sanskritTerm: 'Vairagya · वैराग्य',
    descriptionEn: 'Loving and working wholeheartedly without clinging or losing your center.',
    descriptionHi: 'पूर्ण समर्पण से जीना, परंतु किसी वस्तु या परिणाम से न बँधना।',
    verseIds: ['2.55', '4.20', '5.10', '12.18', '13.9', '18.49'],
  },
  {
    id: 'courage',
    titleEn: 'Courage in Adversity',
    titleHi: 'संकट में साहस और धैर्य',
    sanskritTerm: 'Dhriti · धृति',
    descriptionEn: 'Rising above self-doubt and hesitation when life calls for decisive strength.',
    descriptionHi: 'आत्म-संदेह और विषाद से ऊपर उठकर दृढ़ता से खड़े होना।',
    verseIds: ['2.3', '2.31', '2.38', '11.33', '18.33', '18.78'],
  },
  {
    id: 'grief',
    titleEn: 'Grief, Change & Impermanence',
    titleHi: 'शोक, परिवर्तन और नश्वरता',
    sanskritTerm: 'Atma-Jnana · आत्मज्ञान',
    descriptionEn: 'Finding enduring perspective through loss, transitions, and life’s changing seasons.',
    descriptionHi: 'हानि, वियोग और जीवन के परिवर्तनों में शाश्वत दृष्टि पाना।',
    verseIds: ['2.11', '2.13', '2.20', '2.22', '2.27', '18.61'],
  },
];

export const STARTER_PROBLEMS = [
  {
    en: 'I work hard every day, yet constant anxiety about results steals my peace.',
    hi: 'मैं रोज़ मेहनत करता हूँ, लेकिन परिणाम की चिंता मेरी शांति छीन लेती है।',
  },
  {
    en: 'I lose my temper quickly with people I care about and regret it afterward.',
    hi: 'मैं अपनों पर जल्दी क्रोधित हो जाता हूँ और बाद में पछताता हूँ।',
  },
  {
    en: 'I feel torn between my personal ambition and my responsibilities to family.',
    hi: 'मैं अपनी महत्वाकांक्षा और परिवार के प्रति कर्तव्य के बीच उलझा हूँ।',
  },
  {
    en: 'My mind keeps wandering and I struggle to stay disciplined with daily goals.',
    hi: 'मेरा मन बहुत भटकता है और मैं नियमित अनुशासन नहीं रख पाता।',
  },
];
