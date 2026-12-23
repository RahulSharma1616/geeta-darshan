import type {AskGitaEntry, AskGitaMatchedVerse, GitaVerse} from '../types/gita';

export interface CuratedTheme {
  id: string;
  /** Weighted English, Hindi (Devanagari), and Hinglish keywords/phrases */
  keywords: string[];
  strongKeywords?: string[];
  problemTitleEn: string;
  problemTitleHi: string;
  innerConflictConcept: string;
  destructuredPointsEn: string[];
  destructuredPointsHi: string[];
  verses: AskGitaMatchedVerse[];
  guidanceEn: string;
  guidanceHi: string;
  contemplationEn: string;
  contemplationHi: string;
}

const STOP_WORDS: ReadonlySet<string> = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when', 'where',
  'how', 'why', 'who', 'can', 'could', 'should', 'would', 'will', 'about', 'into', 'your',
  'you', 'they', 'them', 'their', 'there', 'here', 'been', 'being', 'more', 'some', 'very',
  'just', 'only', 'also', 'even', 'much', 'feel', 'feeling', 'always', 'never', 'really',
  'want', 'need', 'make', 'getting', 'keep', 'keeps', 'going', 'does', 'dont', 'cannot',
  'cant', 'myself', 'someone', 'people', 'person', 'life', 'time', 'things', 'thing',
  'मुझे', 'मेरा', 'मेरी', 'मेरे', 'कैसे', 'क्या', 'क्यों', 'बहुत', 'और', 'लिए', 'साथ',
  'करना', 'करें', 'करूं', 'करूँ', 'रहा', 'रही', 'रहे', 'हूं', 'हूँ', 'हैं', 'नहीं', 'जब', 'तब',
  'अपने', 'अपनी', 'अपना', 'होता', 'होती', 'कब', 'कौन', 'इस', 'उस', 'यह', 'वह', 'को', 'से',
  'mein', 'mera', 'meri', 'kaise', 'kya', 'kyun', 'bahut', 'nahi', 'nahin', 'karu', 'karun',
  'kare', 'raha', 'rahi', 'apne', 'apna', 'apni', 'liye', 'saath', 'hota', 'hoti',
]);

export const CURATED_THEMES: CuratedTheme[] = [
  {
    id: 'outcome-attachment',
    strongKeywords: [
      'result', 'results', 'outcome', 'outcomes', 'exam', 'exams', 'marks', 'interview',
      'promotion', 'expectation', 'expectations', 'credit', 'recognition', 'परिणाम', 'फल',
      'परीक्षा', 'अपेक्षा', 'नतीजा', 'नतीजे', 'phal', 'pariksha', 'natija',
    ],
    keywords: [
      'work', 'career', 'job', 'effort', 'reward', 'pressure', 'performance', 'future',
      'success', 'hard work', 'karma', 'कर्म', 'नौकरी', 'मेहनत', 'सफलता', 'दबाव', 'naukri',
      'mehnat', 'safalta',
    ],
    problemTitleEn: 'Steadiness Beyond Outcomes & Pressure',
    problemTitleHi: 'परिणाम की चिंता से परे शांत कर्म',
    innerConflictConcept: 'Phala-Asakti — Attachment to Outcomes',
    destructuredPointsEn: [
      'Exhaustion often grows not from the work itself, but from trying to control the outcome before it arrives.',
      'When self-worth is tied tightly to a single result, fear quietly replaces clarity and focus.',
      'The Bhagavad Geeta invites you to place your full sincerity into the present effort while releasing anxious clinging to the fruit.',
    ],
    destructuredPointsHi: [
      'थकान अक्सर परिश्रम से नहीं, बल्कि परिणाम को पहले से नियंत्रित करने की चिंता से बढ़ती है।',
      'जब आत्मसम्मान केवल एक नतीजे से बँध जाता है, तब एकाग्रता की जगह भय ले लेता है।',
      'भगवद्गीता हमें पूरी निष्ठा से वर्तमान कर्म करने और फल की व्याकुल आसक्ति छोड़ने का मार्गदर्शन देती है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 47,
        relevanceEn: 'Reminds you that your true power lies in wholehearted action today, never in worrying over the outcome.',
        relevanceHi: 'यह श्लोक स्मरण कराता है कि आपका वास्तविक अधिकार निष्ठापूर्वक कर्म करने में है, फल की चिंता में नहीं।',
      },
      {
        chapter: 2,
        verse: 48,
        relevanceEn: 'Teaches equanimity in success and setback alike—this inner balance is the essence of true Yoga.',
        relevanceHi: 'सफलता और असफलता दोनों में समभाव बनाए रखना ही सच्चे योग और मानसिक शांति का आधार है।',
      },
      {
        chapter: 3,
        verse: 19,
        relevanceEn: 'Encourages steady, unattached duty so your mind remains clear and unburdened by external validation.',
        relevanceHi: 'अनासक्त भाव से निरंतर कर्तव्य करने से मन शांत रहता है और बाहरी अपेक्षाओं का बोझ घटता है।',
      },
    ],
    guidanceEn:
      'Step back from measuring today solely by tomorrow’s outcome. Break your responsibility into one honest step right in front of you and give it your calm, undivided attention. When you work with sincerity rather than anxiety over results, both your peace and the quality of your effort naturally deepen.',
    guidanceHi:
      'आज के प्रयास को केवल कल के परिणाम से तौलना छोड़ दें। अपने सामने मौजूद सबसे आवश्यक एक कदम को चुनें और उसे पूरे शांत मन व निष्ठा से पूरा करें। जब कर्म भय से नहीं बल्कि समर्पण से होता है, तब शांति और गुणवत्ता दोनों स्वतः बढ़ती हैं।',
    contemplationEn: 'If the outcome were already taken care of, how calmly and honestly would I do today’s work?',
    contemplationHi: 'यदि परिणाम की चिंता न हो, तो मैं आज का कार्य कितनी शांति और निष्ठा से करूँगा?',
  },
  {
    id: 'anxiety-worry',
    strongKeywords: [
      'anxiety', 'anxious', 'worry', 'worried', 'worrying', 'panic', 'overthink', 'overthinking',
      'stress', 'stressed', 'nervous', 'uncertain', 'uncertainty', 'चिंता', 'घबराहट', 'तनाव',
      'व्याकुल', 'बेचैनी', 'chinta', 'tanav', 'ghabrahat', 'bechaini',
    ],
    keywords: [
      'restless', 'mind', 'racing', 'scared', 'what if', 'future', 'overwhelmed', 'tense',
      'मन', 'भविष्य', 'अशांत', 'डर', 'ashant', 'dar',
    ],
    problemTitleEn: 'Calming a Worried and Overthinking Mind',
    problemTitleHi: 'चिंता और अत्यधिक सोच में मन की शांति',
    innerConflictConcept: 'Chinta & Chanchalata — Restlessness of Mind',
    destructuredPointsEn: [
      'Anxiety pulls the mind into imagined futures where you have no hands to act, leaving you drained in the present.',
      'Pleasant and difficult seasons arrive and pass like summer and winter; neither defines you permanently.',
      'The Geeta treats steadiness of mind not as a sudden miracle, but as a gentle daily practice of returning to the present.',
    ],
    destructuredPointsHi: [
      'चिंता मन को उस कल्पित भविष्य में खींच ले जाती है जहाँ हम अभी कुछ कर नहीं सकते, जिससे वर्तमान में थकान होती है।',
      'सुख और कठिन परिस्थितियाँ सर्दी-गर्मी के मौसम की तरह आती और जाती हैं; कोई भी अवस्था स्थायी नहीं होती।',
      'भगवद्गीता के अनुसार मन की स्थिरता किसी चमत्कार से नहीं, बल्कि बार-बार शांत वर्तमान में लौटने के अभ्यास से आती है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 14,
        relevanceEn: 'Assures you that waves of distress are temporary sensory seasons—endure them steadily without losing your center.',
        relevanceHi: 'यह श्लोक आश्वस्त करता है कि कठिन परिस्थितियाँ अस्थायी हैं; धैर्यपूर्वक उन्हें सहने से भीतर स्थिरता आती है।',
      },
      {
        chapter: 6,
        verse: 35,
        relevanceEn: 'Acknowledges kindly that the mind is restless, yet confirms it can be steadied through patient practice and letting go.',
        relevanceHi: 'श्रीकृष्ण स्वीकार करते हैं कि मन चंचल है, परंतु धैर्यपूर्ण अभ्यास और वैराग्य से उसे शांत किया जा सकता है।',
      },
      {
        chapter: 18,
        verse: 66,
        relevanceEn: 'Offers deep reassurance to release the heavy burden of solitary worry and rest in trust and surrender.',
        relevanceHi: 'अकेले सारी चिंता का बोझ ढोने के बजाय ईश्वर व धर्म पर विश्वास रखकर निर्भय होने का आश्वासन देता है।',
      },
    ],
    guidanceEn:
      'First, do not fight yourself for feeling anxious—even Arjuna felt his mind tremble. Slow your breathing, name one small practical action you can take today, and gently set aside every imagined scenario beyond today. Return your attention patiently each time worry wanders.',
    guidanceHi:
      'सबसे पहले चिंता महसूस होने पर स्वयं से संघर्ष न करें—स्वयं अर्जुन का मन भी विचलित हुआ था। गहरी शांत श्वास लें, आज करने योग्य केवल एक छोटा व्यावहारिक कदम तय करें और भविष्य की अनावश्यक कल्पनाओं को धीरे-धीरे छोड़ दें।',
    contemplationEn: 'Which worry in my mind right now is an imagined future rather than something asking for action today?',
    contemplationHi: 'मेरे मन की कौन-सी चिंता वास्तविक वर्तमान के बजाय केवल भविष्य की कल्पना है?',
  },
  {
    id: 'anger-temper',
    strongKeywords: [
      'anger', 'angry', 'temper', 'rage', 'furious', 'irritated', 'irritation', 'frustrated',
      'frustration', 'shout', 'yell', 'resentment', 'क्रोध', 'गुस्सा', 'चिड़चिड़ापन', 'आवेश',
      'आवेग', 'krodh', 'gussa', 'chidchidapan',
    ],
    keywords: [
      'react', 'fight', 'argue', 'argument', 'patience', 'calm', 'control', 'annoyed',
      'झगड़ा', 'बहस', 'धैर्य', 'संयम', 'jhagda', 'sanyam',
    ],
    problemTitleEn: 'Transforming Anger into Clear Restraint',
    problemTitleHi: 'क्रोध और आवेश को शांति में बदलना',
    innerConflictConcept: 'Krodha — Clouding of Discernment Through Anger',
    destructuredPointsEn: [
      'The Geeta traces anger back to an unmet expectation or blocked desire rather than the other person alone.',
      'In the heat of anger, memory of our values fades and we speak or act in ways that wound our own peace afterward.',
      'Creating even a brief silent pause before responding breaks the chain between irritation and regret.',
    ],
    destructuredPointsHi: [
      'भगवद्गीता बताती है कि क्रोध की जड़ अक्सर हमारी किसी अधूरी अपेक्षा या इच्छा में बाधक स्थिति से जुड़ी होती है।',
      'क्रोध के आवेश में विवेक धुँधला पड़ जाता है और बाद में हमें अपने ही शब्दों या व्यवहार पर पश्चाताप होता है।',
      'प्रतिक्रिया देने से पहले कुछ क्षणों का मौन विराम क्रोध और पश्चाताप की श्रृंखला को तोड़ देता है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 62,
        relevanceEn: 'Maps the exact inner chain: dwelling intently on expectations breeds craving, and thwarted craving ignites anger.',
        relevanceHi: 'यह श्लोक बताता है कि अपेक्षाओं का अत्यधिक चिंतन आसक्ति पैदा करता है और बाधा आने पर वही क्रोध बन जाता है।',
      },
      {
        chapter: 2,
        verse: 63,
        relevanceEn: 'Shows clearly how anger clouds judgment and wisdom—reminding you to protect your clarity before speaking.',
        relevanceHi: 'क्रोध से मोह और विवेक का नाश होता है—यह श्लोक बोलने से पहले अपनी स्पष्टता की रक्षा करने की सीख देता है।',
      },
      {
        chapter: 16,
        verse: 21,
        relevanceEn: 'Names anger among the three gates that disturb the self, encouraging us to step away from it consciously.',
        relevanceHi: 'क्रोध को आत्म-शांति भंग करने वाले तीन द्वारों में गिना गया है, जिससे सजग होकर दूर रहना कल्याणकारी है।',
      },
    ],
    guidanceEn:
      'When anger rises, pause physically—take three slow breaths, drink water, or step away for five minutes before replying. Ask yourself what unmet expectation underneath is hurting you. Responding calmly after the storm settles protects both your dignity and your relationships.',
    guidanceHi:
      'जब क्रोध उठे, तो तुरंत प्रतिक्रिया न दें—तीन गहरी श्वास लें, थोड़ा जल पिएँ या पाँच मिनट के लिए शांत स्थान पर चले जाएँ। भीतर झाँकें कि कौन-सी अधूरी अपेक्षा आपको आहत कर रही है। आवेश शांत होने के बाद दिया गया उत्तर आपकी गरिमा और संबंध दोनों की रक्षा करता है।',
    contemplationEn: 'What quiet expectation beneath my anger is truly asking to be understood?',
    contemplationHi: 'मेरे क्रोध के पीछे मेरी कौन-सी अपेक्षा है जो वास्तव में समझे जाने की प्रतीक्षा कर रही है?',
  },
  {
    id: 'betrayal-unfairness',
    strongKeywords: [
      'betray', 'betrayed', 'betrayal', 'cheat', 'cheated', 'unfair', 'unfairness', 'credit',
      'coworker', 'colleague', 'backstab', 'lied', 'trust', 'forgive', 'forgiveness', 'politics',
      'धोखा', 'विश्वासघात', 'अन्याय', 'क्षमा', 'माफ', 'माफ़', 'dhokha', 'vishwasghat', 'maaf', 'kshama',
    ],
    keywords: [
      'hurt', 'boss', 'office', 'taken advantage', 'used', 'dishonest', 'revenge', 'bitter',
      'बदला', 'ऑफिस', 'सहकर्मी', 'आहत', 'badla',
    ],
    problemTitleEn: 'Grace, Boundaries & Steadiness After Unfairness',
    problemTitleHi: 'अन्याय या विश्वासघात के बाद धैर्य और विवेक',
    innerConflictConcept: 'Advesha & Kshama — Freedom from Bitterness',
    destructuredPointsEn: [
      'Being treated unfairly hurts deeply, yet carrying ongoing bitterness harms your own peace far more than the other person.',
      'The Geeta never asks you to be naive—clarity and firm boundaries can coexist with a heart free of hatred.',
      'Integrity and steady competence endure long after office politics or deceit fade.',
    ],
    destructuredPointsHi: [
      'अन्याय या विश्वासघात गहरी पीड़ा देता है, परंतु मन में दीर्घकालीन द्वेष रखने से सबसे अधिक क्षति हमारी अपनी शांति की होती है।',
      'भगवद्गीता निर्बल बनने को नहीं कहती—स्पष्ट सीमाएँ और विवेकपूर्ण कदम, द्वेष-रहित हृदय के साथ भी चल सकते हैं।',
      'ईमानदारी और स्थिर कर्मठता राजनीति और छल से कहीं अधिक टिकाऊ होती है।',
    ],
    verses: [
      {
        chapter: 12,
        verse: 13,
        relevanceEn: 'Praises a heart free of ill-will, compassionate and forgiving—keeping your inner character untainted by another’s wrong.',
        relevanceHi: 'द्वेष-रहित, क्षमाशील और शांत स्वभाव को श्रेष्ठ बताया गया है—दूसरों के अनुचित व्यवहार से अपना चरित्र मलिन न होने दें।',
      },
      {
        chapter: 12,
        verse: 18,
        relevanceEn: 'Encourages inner steadiness whether met with praise or blame, friend or opponent.',
        relevanceHi: 'निंदा और प्रशंसा, मित्र और विरोधी—सभी परिस्थितियों में भीतर से स्थिर और शांत रहने की प्रेरणा देता है।',
      },
      {
        chapter: 3,
        verse: 19,
        relevanceEn: 'Calls you back to clean, honest action so your dignity stays anchored in your own conduct.',
        relevanceHi: 'अपने शुद्ध और ईमानदार कर्तव्य पर टिके रहने की सीख देता है ताकि आपका आत्मसम्मान सुरक्षित रहे।',
      },
    ],
    guidanceEn:
      'Acknowledge the hurt honestly and take any calm, factual steps needed to protect your work or boundaries (such as documenting contributions or speaking plainly). At the same time, refuse to let resentment take permanent residence in your mind. True strength is acting with clarity without becoming bitter.',
    guidanceHi:
      'अपनी पीड़ा को स्वीकार करें और अपनी रक्षा के लिए जो भी शांत व तथ्यात्मक कदम आवश्यक हों (जैसे अपने कार्य का स्पष्ट विवरण रखना या विनम्रता से बात रखना), उन्हें उठाएँ। साथ ही, मन में कड़वाहट को स्थायी घर न बनाने दें—यही सच्ची मानसिक शक्ति है।',
    contemplationEn: 'How can I protect my boundaries with wisdom while refusing to let bitterness enter my heart?',
    contemplationHi: 'मैं विवेक से अपनी सीमाओं की रक्षा करते हुए अपने हृदय को कड़वाहट से कैसे मुक्त रख सकता हूँ?',
  },
  {
    id: 'failure-setback',
    strongKeywords: [
      'fail', 'failed', 'failure', 'failing', 'setback', 'rejected', 'rejection', 'defeat',
      'lost', 'hopeless', 'give up', 'giving up', 'try again', 'असफल', 'असफलता', 'हार',
      'निराश', 'निराशा', 'asafal', 'asafalta', 'haar', 'nirasha',
    ],
    keywords: [
      'disappointed', 'broken', 'start over', 'restart', 'attempt', 'effort wasted',
      'टूटना', 'दोबारा', 'प्रयास', 'प्रयत्न',
    ],
    problemTitleEn: 'Rising Gently After a Setback or Failure',
    problemTitleHi: 'असफलता के बाद पुनः साहस और स्थिरता',
    innerConflictConcept: 'Samatva — Unshaken Balance in Setback',
    destructuredPointsEn: [
      'In the vision of the Bhagavad Geeta, no sincere effort made with integrity is ever wasted—it quietly strengthens your character.',
      'A setback is an event in time, never a final verdict on your worth or your path.',
      'When you separate learning from self-blame, each fall becomes quiet preparation for steadier growth.',
    ],
    destructuredPointsHi: [
      'भगवद्गीता की दृष्टि में सच्ची निष्ठा से किया गया कोई भी प्रयास कभी व्यर्थ नहीं जाता—वह भीतर से हमें सुदृढ़ बनाता है।',
      'असफलता जीवन की एक घटना है, आपके मूल्य या भविष्य का अंतिम निर्णय नहीं।',
      'जब आप आत्म-निंदा छोड़कर अनुभव से सीखते हैं, तो हर ठोकर आगे की मजबूती बन जाती है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 40,
        relevanceEn: 'Offers the timeless promise that sincere righteous effort never goes to waste and carries no lasting loss.',
        relevanceHi: 'यह श्लोक आश्वस्त करता है कि सद्भाव से किए गए प्रयास का कभी नाश नहीं होता; हर छोटा कदम सार्थक है।',
      },
      {
        chapter: 2,
        verse: 48,
        relevanceEn: 'Guides you to meet both success and failure with steady poise rather than collapsing into despair.',
        relevanceHi: 'सिद्धि और असिद्धि दोनों में समभाव रखकर पुनः कर्म में प्रवृत्त होने की शक्ति देता है।',
      },
      {
        chapter: 6,
        verse: 40,
        relevanceEn: 'Reassures that no one who strives sincerely for good ever comes to a bad end.',
        relevanceHi: 'श्रीकृष्ण आश्वासन देते हैं कि कल्याणकारी मार्ग पर ईमानदार प्रयास करने वाले का कभी अहित नहीं होता।',
      },
    ],
    guidanceEn:
      'Allow yourself a quiet moment to feel the disappointment without turning it into harsh self-judgment. Then look gently at what this experience taught you, keep what was useful, and take one fresh, manageable step forward. Your sincere effort has already built resilience inside you.',
    guidanceHi:
      'निराशा को बिना स्वयं को कोसे शांत भाव से स्वीकार करें। फिर यह देखें कि इस अनुभव ने आपको क्या सिखाया, उपयोगी सीख को सहेजें और आगे एक छोटा, नया कदम बढ़ाएँ। आपकी सच्ची मेहनत ने भीतर जो धैर्य और अनुभव गढ़ा है, वह कभी व्यर्थ नहीं जाएगा।',
    contemplationEn: 'What quiet strength or lesson did this setback leave me with that I can carry forward?',
    contemplationHi: 'इस असफलता ने मुझे कौन-सी महत्वपूर्ण सीख या भीतरी शक्ति दी है जिसे मैं आगे ले जा सकता हूँ?',
  },
  {
    id: 'self-doubt-confidence',
    strongKeywords: [
      'confidence', 'self-doubt', 'doubt', 'inadequate', 'worthless', 'insecure', 'imposter',
      'inferior', 'not good enough', 'believe in myself', 'आत्मविश्वास', 'संदेह', 'हीनभावना',
      'खुद पर भरोसा', 'aatmavishwas', 'sandeh', 'kamzor',
    ],
    keywords: [
      'weak', 'weakness', 'capable', 'afraid', 'shy', 'hesitate', 'self-worth', 'strength',
      'कमजोर', 'कमज़ोर', 'क्षमता', 'ताकत',
    ],
    problemTitleEn: 'Becoming Your Own Steadfast Friend',
    problemTitleHi: 'आत्म-संदेह से आत्म-मित्रता की ओर',
    innerConflictConcept: 'Atma-Uddhara — Uplifting Oneself by Oneself',
    destructuredPointsEn: [
      'Self-doubt becomes heaviest when our inner voice turns into a harsh critic rather than a steady ally.',
      'The Bhagavad Geeta reminds us that the mind can either lift us up or pull us down depending on how we train it.',
      'Confidence grows through small kept promises to yourself, not waiting until fear disappears completely.',
    ],
    destructuredPointsHi: [
      'आत्म-संदेह तब सबसे भारी हो जाता है जब हमारा अपना मन मित्र बनने के बजाय कठोर आलोचक बन जाता है।',
      'भगवद्गीता सिखाती है कि मनुष्य स्वयं ही अपना सबसे बड़ा मित्र है और स्वयं ही अपना उद्धार कर सकता है।',
      'आत्मविश्वास बड़े दावों से नहीं, बल्कि स्वयं से किए छोटे-छोटे संकल्पों को निभाने से धीरे-धीरे बढ़ता है।',
    ],
    verses: [
      {
        chapter: 6,
        verse: 5,
        relevanceEn: 'Encourages you to uplift yourself through your own steady mind and never degrade or belittle yourself.',
        relevanceHi: 'स्वयं के द्वारा अपना उद्धार करने और कभी भी स्वयं को हीन या कमजोर न समझने का आह्वान करता है।',
      },
      {
        chapter: 6,
        verse: 6,
        relevanceEn: 'Explains how a disciplined, kind mind becomes your truest friend and supporter in every challenge.',
        relevanceHi: 'जिसने अपने मन को शांत और संयमित कर लिया है, उसका मन ही उसका सबसे सच्चा मित्र बन जाता है।',
      },
      {
        chapter: 18,
        verse: 47,
        relevanceEn: 'Affirms that walking your own authentic path imperfectly is far nobler than imitating someone else.',
        relevanceHi: 'दूसरों की नकल करने के बजाय अपने स्वधर्म और स्वाभाविक प्रतिभा को ईमानदारी से जीना श्रेष्ठ है।',
      },
    ],
    guidanceEn:
      'Speak to yourself today with the same patience you would offer a dear friend. Stop comparing your private struggles to others’ polished results, and choose one small task you can finish well today. Every sincere act of follow-through quietly rebuilds self-trust.',
    guidanceHi:
      'आज स्वयं से उसी धैर्य और स्नेह से बात करें जैसे आप किसी प्रिय मित्र से करते हैं। दूसरों से तुलना छोड़कर आज का एक छोटा कार्य पूरी ईमानदारी से पूरा करें—हर पूरा किया गया छोटा संकल्प आपके आत्मविश्वास की नींव मजबूत करेगा।',
    contemplationEn: 'How would I encourage a close friend who was facing this exact moment of self-doubt?',
    contemplationHi: 'यदि मेरा कोई प्रिय मित्र इसी आत्म-संदेह से गुज़र रहा होता, तो मैं उसे क्या कहकर ढांढस बंधाता?',
  },
  {
    id: 'fear-courage',
    strongKeywords: [
      'fear', 'afraid', 'scared', 'courage', 'brave', 'bravery', 'terrified', 'phobia',
      'timid', 'bold', 'भय', 'डर', 'साहस', 'निडर', 'निर्भय', 'dar', 'bhay', 'sahas', 'himmat',
    ],
    keywords: [
      'risk', 'unknown', 'tough', 'hard', 'crisis', 'challenge', 'stand up', 'hesitation',
      'संकट', 'चुनौती', 'कठिन', 'हिम्मत',
    ],
    problemTitleEn: 'Awakening Inner Courage in Moments of Fear',
    problemTitleHi: 'भय के क्षणों में भीतरी साहस का जागरण',
    innerConflictConcept: 'Abhaya — Fearlessness Rooted in Dharma',
    destructuredPointsEn: [
      'Fear is a natural human signal, yet letting weakness govern our choices shrinks our life unnecessarily.',
      'The very first quality Krishna lists among noble virtues in Chapter 16 is Abhaya—fearlessness born of inner clarity.',
      'Courage does not mean feeling zero fear; it means choosing your rightful duty even while your knees feel unsteady.',
    ],
    destructuredPointsHi: [
      'भय आना स्वाभाविक है, परंतु हृदय की दुर्बलता को अपने निर्णय सौंप देने से हमारा पथ संकुचित हो जाता है।',
      'भगवद्गीता के सोलहवें अध्याय में श्रीकृष्ण दैवी गुणों में सबसे पहला स्थान ‘अभय’ (निर्भयता) को देते हैं।',
      'साहस का अर्थ भय का पूर्ण अभाव नहीं, बल्कि भय के बावजूद अपने उचित कर्तव्य के पक्ष में खड़े होना है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 3,
        relevanceEn: 'Gently urges Arjuna to shake off faint-heartedness and rise to his inner strength.',
        relevanceHi: 'हृदय की दुर्बलता को त्यागकर अपने भीतर छिपी शक्ति और साहस के साथ उठ खड़े होने का संदेश देता है।',
      },
      {
        chapter: 16,
        verse: 3,
        relevanceEn: 'Celebrates fortitude, steadiness, and fearlessness as quiet strengths anyone can cultivate.',
        relevanceHi: 'तेज, क्षमा, धैर्य और निर्भयता को ऐसे सद्गुण बताता है जिन्हें हर साधक अपने भीतर विकसित कर सकता है।',
      },
      {
        chapter: 2,
        verse: 31,
        relevanceEn: 'Calls you to look at your true duty without trembling, finding steadiness in what is right.',
        relevanceHi: 'अपने धर्म और कर्तव्य को देखकर विचलित न होने और स्थिरता से आगे बढ़ने की प्रेरणा देता है।',
      },
    ],
    guidanceEn:
      'Name clearly what you are afraid of—vague fear always feels ten times larger than a named challenge. Separate what is genuinely in your hands from what is not, and take the first honest step with steady breath. Courage grows the moment action begins.',
    guidanceHi:
      'जिस बात का भय है उसे स्पष्ट रूप से पहचानें—अस्पष्ट डर हमेशा वास्तविकता से कई गुना बड़ा लगता है। जो आपके वश में है उस पर ध्यान दें और शांत मन से पहला कदम बढ़ाएँ; कर्म शुरू होते ही भय स्वतः कम होने लगता है।',
    contemplationEn: 'What small brave step would feel right to take today even if a little fear still sits beside me?',
    contemplationHi: 'थोड़े भय के बावजूद आज मैं कौन-सा एक छोटा और साहसी कदम उठा सकता हूँ?',
  },
  {
    id: 'grief-loss',
    strongKeywords: [
      'grief', 'grieving', 'loss', 'death', 'died', 'passed away', 'mourning', 'bereavement',
      'funeral', 'loved one', 'शोक', 'मृत्यु', 'वियोग', 'निधन', 'खो दिया', 'shok', 'mrityu', 'dukh',
    ],
    keywords: [
      'sad', 'sadness', 'cry', 'crying', 'pain', 'miss', 'missing', 'gone', 'departed',
      'दुख', 'दुःख', 'रो', 'याद', 'पीड़ा', 'dard', 'yaad',
    ],
    problemTitleEn: 'Gentle Solace in Grief and Loss',
    problemTitleHi: 'शोक और वियोग में गीता की सांत्वना',
    innerConflictConcept: 'Shoka & Atma-Nityata — Eternal Continuity Beyond Loss',
    destructuredPointsEn: [
      'Grief is the natural expression of deep love; the Geeta meets sorrow with tenderness rather than cold dismissal.',
      'Across Chapter 2, Krishna lifts our gaze from the fragile body to the imperishable soul that is never destroyed.',
      'Healing does not mean forgetting someone you love—it means carrying their love forward with quiet gratitude.',
    ],
    destructuredPointsHi: [
      'शोक गहरे प्रेम का ही स्वाभाविक रूप है; भगवद्गीता दुःख को कठोरता से नहीं, बल्कि गहरी करुणा और सत्य के प्रकाश से स्पर्श करती है।',
      'द्वितीय अध्याय में श्रीकृष्ण हमारी दृष्टि नश्वर शरीर से उठाकर उस अविनाशी आत्मा की ओर ले जाते हैं जिसका कभी अंत नहीं होता।',
      'सांत्वना का अर्थ प्रियजन को भूलना नहीं, बल्कि उनके स्नेह और स्मृतियों को कृतज्ञता के साथ जीवन में आगे ले जाना है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 11,
        relevanceEn: 'Begins Krishna’s compassionate counsel by distinguishing passing forms from the eternal spirit.',
        relevanceHi: 'श्रीकृष्ण करुणापूर्वक नश्वर रूप और अविनाशी आत्मा के भेद को समझाकर शोक से ऊपर उठने का मार्ग दिखाते हैं।',
      },
      {
        chapter: 2,
        verse: 13,
        relevanceEn: 'Compares life’s transitions—childhood, youth, old age, and beyond—to a quiet natural journey of the soul.',
        relevanceHi: 'जैसे शरीर में बाल्यावस्था, युवावस्था और वृद्धावस्था आती है, वैसे ही आत्मा की यात्रा सहज रूप से आगे बढ़ती है।',
      },
      {
        chapter: 2,
        verse: 22,
        relevanceEn: 'Offers the timeless image of changing worn garments for new ones, comforting the grieving heart.',
        relevanceHi: 'पुराने वस्त्र त्यागकर नए वस्त्र धारण करने के शांत दृष्टांत द्वारा शोकसंतप्त हृदय को गहरा धैर्य देता है।',
      },
    ],
    guidanceEn:
      'Give yourself unhurried space to grieve and remember with love. You do not need to rush into feeling strong—allow tears, rest, and simple daily routines to hold you. Let the Geeta’s quiet vision remind you that love and spirit endure far beyond physical parting.',
    guidanceHi:
      'स्वयं को शोक और स्मृति के लिए पूरा समय दें—जल्दबाज़ी में कठोर बनने की आवश्यकता नहीं है। सरल दिनचर्या, अपनों का साथ और गीता के द्वितीय अध्याय का शांत मनन आपके हृदय को धीरे-धीरे संबल देगा।',
    contemplationEn: 'What loving memory or blessing from this person can I honor gently through my own kindness today?',
    contemplationHi: 'अपने प्रियजन की कौन-सी सुंदर स्मृति या सीख को मैं आज अपने अच्छे कर्मों से सम्मान दे सकता हूँ?',
  },
  {
    id: 'heartbreak-attachment',
    strongKeywords: [
      'heartbreak', 'breakup', 'ex', 'love', 'relationship', 'attachment', 'cling', 'clinging',
      'let go', 'letting go', 'move on', 'divorce', 'separated', 'मोह', 'आसक्ति', 'प्रेम',
      'रिश्ता', 'ब्रेकअप', 'दिल टूटा', 'moh', 'pyar', 'rishta', 'rishte',
    ],
    keywords: [
      'partner', 'husband', 'wife', 'girlfriend', 'boyfriend', 'expect', 'hurt', 'rejection',
      'संबंध', 'साथी', 'त्याग', 'छोड़ना',
    ],
    problemTitleEn: 'Healing Attachment and Letting Go with Peace',
    problemTitleHi: 'मोह, संबंध की पीड़ा और शांति से आगे बढ़ना',
    innerConflictConcept: 'Raga-Moha — Clinging and Emotional Attachment',
    destructuredPointsEn: [
      'Suffering in love intensifies when affection turns into clinging that tries to hold what is changing.',
      'The Geeta distinguishes true care (which wishes well) from attachment (which demands possession for our peace).',
      'Inner wholeness is already within you; releasing what cannot stay opens space for quiet renewal.',
    ],
    destructuredPointsHi: [
      'जब स्नेह और प्रेम मोह व अधिकार की जकड़न बन जाते हैं, तब वियोग या परिवर्तन असह्य पीड़ा देता है।',
      'भगवद्गीता सच्चे प्रेम (जो कल्याण चाहता है) और आसक्ति (जो अपने सुख के लिए बाँधना चाहती है) के अंतर को स्पष्ट करती है।',
      'आपकी भीतरी पूर्णता आपके भीतर ही है; जो ठहर नहीं सकता उसे सम्मानपूर्वक छोड़ने से ही नई शांति मिलती है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 70,
        relevanceEn: 'Offers the image of the ocean remaining full and calm as rivers enter it—reminding you of your own deep steadiness.',
        relevanceHi: 'जैसे नदियों के मिलने पर भी समुद्र शांत और पूर्ण रहता है, वैसे ही संतुष्ट मन भीतर से अडिग रहता है।',
      },
      {
        chapter: 5,
        verse: 22,
        relevanceEn: 'Notes gently that pleasures depending purely on external clinging have a beginning and an end, inviting deeper inner joy.',
        relevanceHi: 'बाहरी आसक्ति से मिलने वाले सुख क्षणिक होते हैं; विवेकी व्यक्ति भीतर के स्थायी आनंद की ओर मुड़ता है।',
      },
      {
        chapter: 2,
        verse: 62,
        relevanceEn: 'Helps you see how replaying memories constantly feeds longing, so you can gently redirect your thoughts.',
        relevanceHi: 'बार-बार एक ही विषय का चिंतन करने से आसक्ति गहरी होती है—इसे समझकर मन को धीरे-धीरे नई दिशा दें।',
      },
    ],
    guidanceEn:
      'Be gentle with your heart while refusing to replay the same painful conversations on loop. Redirect even small pockets of energy toward nourishing habits—study, walking, family, or selfless service. Letting go with dignity is an act of self-compassion, not defeat.',
    guidanceHi:
      'अपने हृदय के प्रति कोमल रहें, पर उन्हीं पीड़ादायक स्मृतियों को बार-बार दोहराने से बचें। अपनी ऊर्जा को धीरे-धीरे स्वाध्याय, स्वास्थ्य, परिवार और सार्थक कार्यों की ओर मोड़ें। सम्मानपूर्वक आगे बढ़ना हार नहीं, बल्कि आत्म-करुणा है।',
    contemplationEn: 'What simple daily practice can help nourish my own peace today without depending on someone else?',
    contemplationHi: 'आज ऐसा कौन-सा सरल कार्य है जो किसी और पर निर्भर हुए बिना मेरे मन को शांति दे सकता है?',
  },
  {
    id: 'family-conflict',
    strongKeywords: [
      'family', 'parents', 'mother', 'father', 'brother', 'sister', 'in-laws', 'spouse', 'home',
      'relatives', 'marriage', 'children', 'परिवार', 'माता', 'पिता', 'घर', 'मतभेद', 'रिश्तेदार',
      'parivar', 'ghar', 'mata', 'pita',
    ],
    keywords: [
      'disagreement', 'conflict', 'misunderstanding', 'expectations', 'respect', 'harmony', 'peace at home',
      'झगड़ा', 'कलह', 'धैर्य', 'प्रेम', 'समझौता',
    ],
    problemTitleEn: 'Patience, Gentle Speech & Harmony in Family',
    problemTitleHi: 'पारिवारिक मतभेदों में धैर्य, प्रेम और सद्भाव',
    innerConflictConcept: 'Vangmaya Tapas & Maitri — Gentle Speech and Goodwill',
    destructuredPointsEn: [
      'Family tensions often arise when everyone cares deeply, yet expresses love through different expectations.',
      'Harsh words spoken to win an argument rarely heal a home; truthful, gentle speech lowers defensiveness.',
      'Doing your duty with warmth—while calmly accepting that you cannot change everyone—brings quiet harmony.',
    ],
    destructuredPointsHi: [
      'पारिवारिक मतभेद अक्सर तब बढ़ते हैं जब सबका स्नेह सच्चा होता है, पर अपेक्षाएँ और दृष्टिकोण अलग होते हैं।',
      'बहस जीतने के लिए कहे गए कठोर शब्द घर को शांत नहीं करते; सत्य और मधुर वाणी तनाव को पिघलाती है।',
      'सबको बदलने का प्रयास छोड़कर अपना कर्तव्य प्रेमपूर्वक निभाने से घर में सहज शांति आती है।',
    ],
    verses: [
      {
        chapter: 17,
        verse: 15,
        relevanceEn: 'Teaches the austerity of speech: words that cause no distress, are truthful, gentle, and genuinely helpful.',
        relevanceHi: 'वाणी के तप का उपदेश देता है—ऐसे शब्द बोलें जो किसी को उद्विग्न न करें, सत्य, प्रिय और हितकारी हों।',
      },
      {
        chapter: 12,
        verse: 13,
        relevanceEn: 'Encourages friendliness, compassion, and freedom from rigid possessiveness inside close relationships.',
        relevanceHi: 'अपनों के बीच मैत्री, करुणा और अहंकार-रहित व्यवहार अपनाने की प्रेरणा देता है।',
      },
      {
        chapter: 12,
        verse: 14,
        relevanceEn: 'Celebrates quiet contentment and self-restraint that keep the atmosphere of the home steady.',
        relevanceHi: 'संतोष और आत्म-संयम का अभ्यास घर के वातावरण को शांत और स्नेहपूर्ण बनाए रखता है।',
      },
    ],
    guidanceEn:
      'Choose harmony over having the last word. Listen first to understand what your family member is truly worried about, and speak your own truth softly and clearly. Even one calm, respectful voice in a family gradually softens the whole room.',
    guidanceHi:
      'अंतिम शब्द कहने की ज़िद के बजाय संबंध की शांति को चुनें। पहले ध्यान से सुनें कि सामने वाले के मन में क्या चिंता है, फिर अपनी बात विनम्रता और स्पष्टता से रखें। परिवार में एक भी शांत व्यक्ति पूरे वातावरण को सौम्य बना देता है।',
    contemplationEn: 'How can I express my truth gently today without adding heat to the conversation?',
    contemplationHi: 'आज मैं बिना तनाव बढ़ाए अपनी बात प्रेम और स्पष्टता से कैसे रख सकता हूँ?',
  },
  {
    id: 'focus-distraction',
    strongKeywords: [
      'focus', 'concentrate', 'concentration', 'distract', 'distracted', 'distraction', 'wandering',
      'study', 'studying', 'phone', 'scroll', 'scrolling', 'attention', 'meditation', 'एकाग्र',
      'एकाग्रता', 'ध्यान', 'पढ़ाई', 'भटक', 'भटकता', 'ekagrata', 'dhyan', 'padhai', 'man bhatakta',
    ],
    keywords: [
      'mind', 'thoughts', 'discipline', 'student', 'learning', 'forget', 'scattered',
      'मन', 'विचार', 'अनुशासन',
    ],
    problemTitleEn: 'Steadying a Wandering Mind for Deep Focus',
    problemTitleHi: 'भटकते मन को एकाग्र और स्थिर बनाना',
    innerConflictConcept: 'Abhyasa — Patient Practice of Returning',
    destructuredPointsEn: [
      'A wandering mind is not a flaw—even Arjuna told Krishna that the mind feels as unruly as the wind.',
      'Forceful frustration makes distraction louder; gentle, repeated return to the task trains focus naturally.',
      'Balanced sleep, simple food, and removing small triggers make concentration far easier than willpower alone.',
    ],
    destructuredPointsHi: [
      'मन का भटकना कोई दोष नहीं—स्वयं अर्जुन ने श्रीकृष्ण से कहा था कि मन वायु के समान चंचल है।',
      'स्वयं पर झुँझलाने से भटकाव और बढ़ता है; इसके बजाय बार-बार शांति से कार्य पर लौटने से एकाग्रता सधती है।',
      'संतुलित नींद, आहार और छोटे व्यवधानों को दूर रखने से ध्यान लगाना कहीं अधिक सहज हो जाता है।',
    ],
    verses: [
      {
        chapter: 6,
        verse: 26,
        relevanceEn: 'Gives the exact method: whenever the restless mind wanders away, gently draw it back—again and again.',
        relevanceHi: 'सटीक विधि बताता है: चंचल मन जहाँ-जहाँ भटके, वहाँ से उसे शांत भाव से बार-बार अपने लक्ष्य पर वापस लाएँ।',
      },
      {
        chapter: 6,
        verse: 35,
        relevanceEn: 'Confirms that steady practice (Abhyasa) and letting go of distractions gradually tame even the most restless mind.',
        relevanceHi: 'निरंतर अभ्यास और व्यर्थ विकर्षणों के त्याग से सबसे चंचल मन भी धीरे-धीरे वश में हो जाता है।',
      },
      {
        chapter: 6,
        verse: 17,
        relevanceEn: 'Connects clear focus directly to balanced daily habits—moderation in eating, rest, work, and recreation.',
        relevanceHi: 'स्पष्ट एकाग्रता के लिए संतुलित आहार, विश्राम और नियमित दिनचर्या के महत्व को रेखांकित करता है।',
      },
    ],
    guidanceEn:
      'Set aside distractions for one short block of 25 minutes—place your phone out of reach and focus on a single task. Each time your thoughts drift, simply notice it without guilt and return gently to the page. Focus is built through calm repetition, not harshness.',
    guidanceHi:
      'फ़ोन और अन्य व्यवधानों को कुछ देर के लिए दूर रखकर केवल 25 मिनट एक ही कार्य पर ध्यान लगाएँ। जब भी मन भटके, स्वयं पर नाराज़ हुए बिना उसे प्रेम से वापस अपने विषय पर ले आएँ। यही शांत पुनरावृत्ति गहरी एकाग्रता बनाती है।',
    contemplationEn: 'What single distraction can I quietly set aside for the next 25 minutes to honor my work?',
    contemplationHi: 'अगले 25 मिनट तक मैं कौन-सा एक व्यवधान दूर रखकर अपने कार्य को पूरा ध्यान दे सकता हूँ?',
  },
  {
    id: 'procrastination-laziness',
    strongKeywords: [
      'procrastinate', 'procrastination', 'lazy', 'laziness', 'delay', 'delaying', 'motivation',
      'unmotivated', 'postpone', 'inertia', 'sloth', 'habit', 'habits', 'discipline', 'आलस्य',
      'टालमटोल', 'प्रेरणा', 'आदत', 'अनुशासन', 'alas', 'alasya', 'talmatol',
    ],
    keywords: [
      'consistent', 'consistency', 'routine', 'start', 'stuck', 'bored', 'tamas', 'action',
      'शुरू', 'नियमित', 'दिनचर्या', 'कर्म',
    ],
    problemTitleEn: 'Moving Past Inertia Through Small Right Action',
    problemTitleHi: 'आलस्य और टालमटोल से सजग कर्म की ओर',
    innerConflictConcept: 'Tamas to Sattva — Overcoming Inertia',
    destructuredPointsEn: [
      'Procrastination rarely means you do not care; it usually means the task feels too heavy or perfection feels intimidating.',
      'The Geeta teaches that clarity and energy arrive *after* right action begins, rarely before.',
      'Small, consistent daily action breaks Tamas (heaviness) far more reliably than waiting for sudden bursts of motivation.',
    ],
    destructuredPointsHi: [
      'टालमटोल का अर्थ यह नहीं कि आप लापरवाह हैं; अक्सर कार्य बहुत बड़ा या कठिन लगने के कारण मन रुक जाता है।',
      'भगवद्गीता सिखाती है कि ऊर्जा और स्पष्टता प्रतीक्षा करने से नहीं, बल्कि उचित कर्म आरंभ करने के बाद आती है।',
      'अचानक प्रेरणा का इंतज़ार करने के बजाय छोटा-सा नियमित कर्म आलस्य (तमोगुण) को सहजता से तोड़ देता है।',
    ],
    verses: [
      {
        chapter: 3,
        verse: 8,
        relevanceEn: 'Encourages choosing steady prescribed action over idleness, reminding you that action sustains life itself.',
        relevanceHi: 'निष्क्रियता के बजाय अपने नियत कर्तव्य को करने की प्रेरणा देता है, क्योंकि कर्म से ही जीवन और ऊर्जा प्रवाहित होती है।',
      },
      {
        chapter: 3,
        verse: 4,
        relevanceEn: 'Points out that avoiding action never brings real freedom or inner fulfillment.',
        relevanceHi: 'केवल कार्य से भागने या कर्म न करने से न शांति मिलती है और न सिद्धि।',
      },
      {
        chapter: 18,
        verse: 28,
        relevanceEn: 'Highlights procrastination as a subtle pull of inertia so you can spot it early and step out of it gently.',
        relevanceHi: 'दीर्घसूत्रता (टालमटोल) को तामसी प्रवृत्ति के रूप में पहचानकर उससे सजगता से बाहर निकलने का संकेत देता है।',
      },
    ],
    guidanceEn:
      'Shrink the task until it feels almost too easy—just five minutes, one paragraph, or opening the notebook. Do not wait to "feel motivated"; let the small action create the momentum. Keep one tiny daily promise and let consistency do the heavy lifting.',
    guidanceHi:
      'अपने कार्य को इतना छोटा कर लें कि शुरू करने में कोई बोझ न लगे—केवल पाँच मिनट या पहला एक कदम। प्रेरणा आने की प्रतीक्षा न करें; छोटा कदम उठाते ही गति और उत्साह अपने आप बनने लगेंगे।',
    contemplationEn: 'What tiny five-minute step can I complete right now without waiting to feel ready?',
    contemplationHi: 'तैयार महसूस करने की प्रतीक्षा किए बिना मैं अभी कौन-सा 5 मिनट का छोटा कदम पूरा कर सकता हूँ?',
  },
  {
    id: 'comparison-jealousy',
    strongKeywords: [
      'compare', 'comparing', 'comparison', 'jealous', 'jealousy', 'envy', 'envious',
      'social media', 'others', 'behind', 'falling behind', 'ईर्ष्या', 'तुलना', 'जलन',
      'irshya', 'tulna', 'jalan',
    ],
    keywords: [
      'everyone else', 'successful', 'better than me', 'peer', 'peers', 'status', 'show off',
      'दूसरों', 'मुकाबला',
    ],
    problemTitleEn: 'Freedom from Comparison and Walking Your Own Path',
    problemTitleHi: 'तुलना और ईर्ष्या से मुक्त होकर अपना पथ चलना',
    innerConflictConcept: 'Svadharma — Honoring Your Own Authentic Path',
    destructuredPointsEn: [
      'Comparison steals peace because we measure our quiet inner reality against someone else’s visible highlight reel.',
      'The Bhagavad Geeta teaches Svadharma—each person has a distinct nature, season, and calling.',
      'Admiring another’s growth without shrinking your own turns envy into quiet inspiration.',
    ],
    destructuredPointsHi: [
      'तुलना हमारी शांति इसलिए छीन लेती है क्योंकि हम अपने भीतर के संघर्ष को दूसरों के बाहरी प्रदर्शन से मापते हैं।',
      'भगवद्गीता ‘स्वधर्म’ सिखाती है—प्रत्येक व्यक्ति का स्वभाव, समय और जीवन-मार्ग अद्वितीय होता है।',
      'दूसरों की उन्नति से आहत हुए बिना अपने मार्ग पर निष्ठा से चलना ही सच्चा संतोष देता है।',
    ],
    verses: [
      {
        chapter: 3,
        verse: 35,
        relevanceEn: 'Declares that living your own authentic duty—even imperfectly—is far better than imitating another’s path.',
        relevanceHi: 'दूसरों के मार्ग की नकल करने से कहीं अधिक श्रेष्ठ अपना स्वधर्म है, चाहे वह अभी अपूर्ण ही क्यों न दिखे।',
      },
      {
        chapter: 12,
        verse: 13,
        relevanceEn: 'Celebrates a heart free of envy and ill-will, grounded in warmth and inner contentment.',
        relevanceHi: 'ईर्ष्या और द्वेष से मुक्त, शांत व संतुष्ट हृदय को ईश्वर का प्रिय बताया गया है।',
      },
      {
        chapter: 18,
        verse: 47,
        relevanceEn: 'Reaffirms that peace comes from tending your own calling sincerely rather than coveting another’s role.',
        relevanceHi: 'अपने स्वाभाविक कर्तव्य को पूरी निष्ठा से निभाने से ही भीतर सच्ची शांति और पूर्णता आती है।',
      },
    ],
    guidanceEn:
      'Step back from feeds or spaces that quietly trigger comparison. List three blessings or skills already growing in your own life today, and measure your progress only against who you were a few months ago. Your path is meant to be lived sincerely, not raced against anyone else.',
    guidanceHi:
      'उन माध्यमों से थोड़ा विराम लें जो अनावश्यक तुलना जगाते हैं। आज अपने जीवन की तीन सुंदर बातों या योग्यताओं के प्रति कृतज्ञ हों और अपनी प्रगति केवल अपने बीते हुए कल से मापें। आपका जीवन किसी दौड़ के लिए नहीं, सार्थक यात्रा के लिए है।',
    contemplationEn: 'What part of my own journey deserves my gratitude and care today instead of comparison?',
    contemplationHi: 'तुलना करने के बजाय आज मेरी अपनी यात्रा का कौन-सा पक्ष मेरे स्नेह और ध्यान का अधिकारी है?',
  },
  {
    id: 'money-contentment',
    strongKeywords: [
      'money', 'financial', 'finance', 'debt', 'loan', 'salary', 'income', 'wealth', 'greed',
      'poor', 'expensive', 'bills', 'पैसा', 'पैसे', 'धन', 'कर्ज', 'कर्ज़', 'आर्थिक', 'लोभ',
      'paisa', 'paise', 'dhan', 'karz', 'lobh',
    ],
    keywords: [
      'afford', 'savings', 'business', 'loss', 'profit', 'rich', 'enough', 'contentment',
      'व्यापार', 'बचत', 'संतोष',
    ],
    problemTitleEn: 'Practical Steadiness & Contentment Amid Financial Stress',
    problemTitleHi: 'आर्थिक चिंता में विवेक, धैर्य और संतोष',
    innerConflictConcept: 'Santosha & Aparigraha — Steady Contentment',
    destructuredPointsEn: [
      'Financial strain creates real practical pressure, yet constant panic narrows our ability to think clearly and plan.',
      'The Geeta honors honest livelihood and diligent effort while warning against letting greed or fear of scarcity own our mind.',
      'True security grows from pairing disciplined, practical action with a calm, uncluttered lifestyle.',
    ],
    destructuredPointsHi: [
      'आर्थिक दबाव वास्तविक होता है, परंतु अत्यधिक घबराहट सही योजना बनाने और विवेक से निर्णय लेने की क्षमता को कम कर देती है।',
      'भगवद्गीता ईमानदार परिश्रम और आजीविका का सम्मान करती है, साथ ही लोभ और अभाव के भय से मुक्त रहने की सीख देती है।',
      'अनुशासित व्यावहारिक प्रयास और सरल, संतुष्ट जीवनशैली मिलकर सच्ची सुरक्षा देते हैं।',
    ],
    verses: [
      {
        chapter: 4,
        verse: 22,
        relevanceEn: 'Honors quiet contentment with what honest effort brings, free from envy and anxiety in gain or loss.',
        relevanceHi: 'ईमानदार कर्म से जो प्राप्त हो उसमें संतुष्ट रहने तथा लाभ-हानि में संतुलन बनाए रखने की सीख देता है।',
      },
      {
        chapter: 2,
        verse: 70,
        relevanceEn: 'Reminds you that lasting peace belongs to the one who is steady amidst desires, not the one chasing endless accumulation.',
        relevanceHi: 'स्थायी शांति अनंत तृष्णा के पीछे भागने से नहीं, बल्कि भीतर संतोष और स्थिरता रखने से मिलती है।',
      },
      {
        chapter: 16,
        verse: 21,
        relevanceEn: 'Warns gently against greed and anxious craving that disturb clarity and peace of mind.',
        relevanceHi: 'लोभ को मन की शांति भंग करने वाले द्वार के रूप में पहचानकर संयम और विवेक अपनाने का संदेश देता है।',
      },
    ],
    guidanceEn:
      'Bring clarity to the numbers calmly—write down essentials, trim unnecessary outflows, and plan one concrete step to strengthen your livelihood. Avoid letting financial stress steal your sleep or dignity; honest effort paired with simplicity steadily turns difficult seasons around.',
    guidanceHi:
      'घबराहट के बजाय शांत मन से अपनी आय-व्यय की स्पष्ट सूची बनाएँ, अनावश्यक खर्च कम करें और आजीविका सुदृढ़ करने का एक ठोस कदम तय करें। ईमानदार परिश्रम और सरल जीवन धीरे-धीरे कठिन समय को संतुलित कर देता है।',
    contemplationEn: 'What one calm, practical step can I take this week to bring clarity to my finances without panic?',
    contemplationHi: 'बिना घबराए अपनी आर्थिक स्थिति को व्यवस्थित करने के लिए मैं इस सप्ताह कौन-सा एक ठोस कदम उठा सकता हूँ?',
  },
  {
    id: 'loneliness-isolation',
    strongKeywords: [
      'lonely', 'loneliness', 'alone', 'isolated', 'isolation', 'no friends', 'misunderstood',
      'unwanted', 'empty', 'अकेला', 'अकेलापन', 'एकाकी', 'कोई नहीं', 'akela', 'akelapan',
    ],
    keywords: [
      'new city', 'far from home', 'abandoned', 'quiet', 'connection', 'belong', 'support',
      'अजनबी', 'साथ', 'मित्र',
    ],
    problemTitleEn: 'Finding Inner Companionship in Loneliness',
    problemTitleHi: 'अकेलेपन में भीतर के सान्निध्य और शांति का अनुभव',
    innerConflictConcept: 'Antaryami — The Quiet Presence Within',
    destructuredPointsEn: [
      'Loneliness aches deeply when we feel unseen, yet solitude need not mean abandonment.',
      'The Bhagavad Geeta reveals that the Divine dwells equally in every heart as a quiet, ever-present companion.',
      'When you feel grounded within yourself, reaching out to others with warmth and service becomes natural rather than desperate.',
    ],
    destructuredPointsHi: [
      'जब हमें लगता है कि कोई हमें समझता नहीं, तब अकेलापन बहुत खलता है—परंतु एकांत का अर्थ असहायता नहीं है।',
      'भगवद्गीता बताती है कि परमात्मा प्रत्येक हृदय में समान रूप से और सदैव हमारे साथ विद्यमान हैं।',
      'जब हम भीतर से जुड़ाव महसूस करते हैं, तो दूसरों के प्रति स्नेह और सेवा से नए सच्चे संबंध स्वतः बनने लगते हैं।',
    ],
    verses: [
      {
        chapter: 6,
        verse: 30,
        relevanceEn: 'Offers the comforting assurance that the one who sees the Divine everywhere is never truly separated or alone.',
        relevanceHi: 'यह सुंदर आश्वासन देता है कि जो सर्वत्र ईश्वर को देखता है, वह कभी अकेला या वियुक्त नहीं होता।',
      },
      {
        chapter: 9,
        verse: 29,
        relevanceEn: 'Reminds you that the Divine is impartial to all and dwells intimately in those who turn inward with love.',
        relevanceHi: 'परमात्मा सबके प्रति समदर्शी हैं और प्रेमपूर्वक स्मरण करने वाले के हृदय में सदैव निवास करते हैं।',
      },
      {
        chapter: 13,
        verse: 16,
        relevanceEn: 'Points to the quiet unity connecting all beings—reminding you that you belong to a living whole.',
        relevanceHi: 'समस्त प्राणियों में व्याप्त एक ही चेतना का बोध कराकर गहरे अपनेपन का अनुभव दिलाता है।',
      },
    ],
    guidanceEn:
      'Turn moments of quiet solitude into gentle nourishment—read a few shloks, take a walk in daylight, or call one person just to ask how they are doing. Offering small kindness to someone else often dissolves loneliness faster than waiting to be noticed.',
    guidanceHi:
      'एकांत के क्षणों को शांत स्वाध्याय, टहलने या किसी परिचित का हालचाल पूछने में लगाएँ। किसी अन्य के प्रति किया गया छोटा-सा स्नेह या सेवा-भाव अकेलेपन को बहुत जल्दी हल्का कर देता है।',
    contemplationEn: 'Who is one person I can check in on warmly today, or what quiet routine makes solitude feel peaceful?',
    contemplationHi: 'आज मैं किस एक व्यक्ति का स्नेहपूर्वक हालचाल पूछ सकता हूँ, या कौन-सा शांत अभ्यास एकांत को सुखद बना सकता है?',
  },
  {
    id: 'ethical-dilemma-decision',
    strongKeywords: [
      'decide', 'decision', 'dilemma', 'confused', 'confusion', 'choice', 'choices', 'crossroads',
      'right or wrong', 'ethical', 'moral', 'duty', 'dharma', 'दुविधा', 'निर्णय', 'भ्रम', 'धर्म',
      'कर्तव्य', 'कन्फ्यूज', 'duvidha', 'nirnay', 'bhram', 'faisla',
    ],
    keywords: [
      'path', 'two options', 'which way', 'unclear', 'guidance', 'clarity', 'honest', 'truth',
      'रास्ता', 'विकल्प', 'सही', 'गलत', 'सत्य',
    ],
    problemTitleEn: 'Clarity at a Crossroads of Duty and Choice',
    problemTitleHi: 'दुविधा और कठिन निर्णय में धर्म व स्पष्टता',
    innerConflictConcept: 'Dharma-Sammoha — Clarity of Discernment (Buddhi)',
    destructuredPointsEn: [
      'The entire Bhagavad Geeta begins at a moment of deep confusion when Arjuna honestly admits he cannot see the right path.',
      'Confusion eases when we stop asking only "What is easiest?" and ask "What is truthful, kind, and responsible?"',
      'Sattvic discernment (Buddhi) clearly distinguishes what truly serves long-term well-being from short-term fear or comfort.',
    ],
    destructuredPointsHi: [
      'पूरी भगवद्गीता का आरंभ ही अर्जुन की गहरी दुविधा से होता है, जब वे विनम्रता से स्पष्ट मार्गदर्शन माँगते हैं।',
      'जब हम केवल "क्या आसान है?" के बजाय "क्या सत्य, न्यायसंगत और कल्याणकारी है?" पूछते हैं, तब भ्रम छँटने लगता है।',
      'सात्विक बुद्धि हमें तात्कालिक सुविधा और दीर्घकालीन कल्याण के बीच स्पष्ट अंतर दिखाती है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 7,
        relevanceEn: 'Echoes Arjuna’s honest humility in admitting confusion and seeking clear, principled guidance.',
        relevanceHi: 'अर्जुन की तरह विनम्रता से दुविधा स्वीकार कर स्पष्ट धर्म-मार्ग खोजने की प्रेरणा देता है।',
      },
      {
        chapter: 18,
        verse: 30,
        relevanceEn: 'Defines clear Sattvic intellect: knowing what ought to be done and what ought to be avoided, what brings fear and what brings freedom.',
        relevanceHi: 'सात्विक बुद्धि का लक्षण बताता है—कर्तव्य-अकर्तव्य, भय और अभय के बीच स्पष्ट विवेक होना।',
      },
      {
        chapter: 3,
        verse: 21,
        relevanceEn: 'Invites you to choose the path that sets a clean, noble example you can look back on with peace.',
        relevanceHi: 'ऐसा मार्ग चुनने की सीख देता है जो आदर्श प्रस्तुत करे और जिस पर बाद में शांत संतोष हो।',
      },
    ],
    guidanceEn:
      'Write both choices side by side and test each against two quiet questions: does it stay true to my integrity, and which choice will let me sleep peacefully a year from now? Once you choose with honesty, walk forward wholeheartedly without endlessly looking back.',
    guidanceHi:
      'दोनों विकल्पों को शांत मन से लिखें और स्वयं से दो प्रश्न पूछें—कौन-सा विकल्प मेरे सत्य और मूल्यों के अनुकूल है, और एक वर्ष बाद किस निर्णय से मुझे भीतरी शांति रहेगी? ईमानदारी से निर्णय लेकर फिर स्थिरता से उस पर आगे बढ़ें।',
    contemplationEn: 'Which choice aligns with my long-term integrity rather than short-term fear or convenience?',
    contemplationHi: 'तात्कालिक भय या सुविधा के बजाय कौन-सा विकल्प मेरे दीर्घकालीन सत्य और मूल्यों के अनुरूप है?',
  },
  {
    id: 'burnout-balance',
    strongKeywords: [
      'burnout', 'exhausted', 'exhaustion', 'tired', 'overworked', 'balance', 'work-life',
      'overwhelmed', 'drain', 'drained', 'fatigue', 'थकान', 'थका', 'संतुलन', 'बोझ', 'thakan', 'santulan',
    ],
    keywords: [
      'rest', 'sleep', 'busy', 'too much', 'break', 'energy', 'sustainable',
      'आराम', 'विश्राम', 'नींद', 'व्यस्त',
    ],
    problemTitleEn: 'Restoring Balance and Sustainable Rhythm',
    problemTitleHi: 'थकान से संतुलन और शांत लय की ओर',
    innerConflictConcept: 'Yukta-Vihara — Harmony & Moderation in Living',
    destructuredPointsEn: [
      'The Bhagavad Geeta explicitly rejects extremes—neither relentless overwork nor total neglect leads to wisdom or peace.',
      'Skill in action (Yoga) means acting with calm efficiency rather than burning yourself out in frantic haste.',
      'Rest and moderation are not laziness; they are what keep your mind steady enough to serve well.',
    ],
    destructuredPointsHi: [
      'भगवद्गीता हर प्रकार की अति से बचने का उपदेश देती है—न अत्यधिक भागदौड़ और न पूर्ण निष्क्रियता शांति देती है।',
      '‘योगः कर्मसु कौशलम्’ का अर्थ केवल अधिक काम करना नहीं, बल्कि शांत विवेक और संतुलन से कर्म करना है।',
      'उचित विश्राम आलस्य नहीं है; यही आपके मन को दीर्घकालीन सेवा और कर्म के योग्य बनाए रखता है।',
    ],
    verses: [
      {
        chapter: 6,
        verse: 16,
        relevanceEn: 'Clearly cautions that Yoga and peace are not for the one who lives in extremes of work, eating, or sleeplessness.',
        relevanceHi: 'स्पष्ट करता है कि अत्यधिक अति—चाहे वह श्रम, भोजन या जागरण की हो—शांति और योग में बाधक है।',
      },
      {
        chapter: 6,
        verse: 17,
        relevanceEn: 'Promises that moderation in eating, recreation, effort, and sleep quietly heals sorrow and fatigue.',
        relevanceHi: 'संतुलित आहार, विश्राम, कर्म और निद्रा से दुःख और थकान स्वतः शांत होते हैं।',
      },
      {
        chapter: 2,
        verse: 50,
        relevanceEn: 'Defines true skill in action as calm poise—doing what matters cleanly without anxious exhaustion.',
        relevanceHi: 'शांत समत्व के साथ किया गया कर्म ही सच्ची कुशलता है, जो थकान के बजाय संतोष देता है।',
      },
    ],
    guidanceEn:
      'Give yourself permission to pause and restore your basic rhythm—proper sleep, unhurried meals, and saying a polite no to non-essential demands this week. Sustainable steadiness serves everyone far better than hurried burnout.',
    guidanceHi:
      'स्वयं को थोड़ा विराम देने की अनुमति दें—पर्याप्त नींद, शांत भोजन और इस सप्ताह अनावश्यक कामों को विनम्रता से टालना आवश्यक है। निरंतर संतुलित गति, थका देने वाली जल्दबाज़ी से कहीं अधिक सार्थक होती है।',
    contemplationEn: 'What one excess commitment can I gently release this week to protect my peace and energy?',
    contemplationHi: 'अपनी ऊर्जा और शांति की रक्षा के लिए इस सप्ताह मैं कौन-सा एक अनावश्यक बोझ कम कर सकता हूँ?',
  },
  {
    id: 'ego-criticism',
    strongKeywords: [
      'ego', 'pride', 'criticism', 'criticized', 'insult', 'insulted', 'praise', 'humility',
      'humble', 'judged', 'judgment', 'opinion', 'opinions', 'अहंकार', 'निंदा', 'अपमान',
      'प्रशंसा', 'विनम्रता', 'ahankar', 'apman', 'ninda',
    ],
    keywords: [
      'what people say', 'log kya kahenge', 'respect', 'disrespect', 'arrogant', 'offended',
      'लोग क्या कहेंगे', 'सम्मान',
    ],
    problemTitleEn: 'Staying Unshaken by Praise, Criticism & Ego',
    problemTitleHi: 'निंदा, प्रशंसा और अहंकार से ऊपर स्थिरता',
    innerConflictConcept: 'Amanitva — Quiet Humility & Steadiness',
    destructuredPointsEn: [
      'When our peace rises with praise and collapses with criticism, we hand the remote control of our mind to everyone around us.',
      'The Geeta describes the steady sage as one who stays calm and grounded through both applause and blame.',
      'Humility is not thinking less of yourself—it is being so rooted in truth that you do not need constant applause.',
    ],
    destructuredPointsHi: [
      'जब हमारी खुशी प्रशंसा से बढ़ती और निंदा से टूट जाती है, तब हमारे मन का नियंत्रण दूसरों के हाथ में चला जाता है।',
      'भगवद्गीता स्थितप्रज्ञ व्यक्ति को वह बताती है जो सम्मान और अपमान दोनों में भीतर से शांत रहता है।',
      'विनम्रता का अर्थ स्वयं को छोटा समझना नहीं, बल्कि सत्य में इतना स्थिर होना है कि बाहरी ताली या निंदा आपको डिगा न सके।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 56,
        relevanceEn: 'Portrays the person of steady wisdom—neither shaken by adversity nor overly elated by flattery.',
        relevanceHi: 'दुःख में उद्विग्न न होने और सुख व प्रशंसा में मोहित न होने वाले स्थितप्रज्ञ मन का आदर्श प्रस्तुत करता है।',
      },
      {
        chapter: 12,
        verse: 18,
        relevanceEn: 'Celebrates quiet balance in honor and dishonor, praise and blame—keeping your inner center undisturbed.',
        relevanceHi: 'मान-अपमान और निंदा-स्तुति में समभाव रखकर मन को अचल बनाए रखने की सीख देता है।',
      },
      {
        chapter: 13,
        verse: 8,
        relevanceEn: 'Lists humility and simplicity first among the marks of true wisdom.',
        relevanceHi: 'अमानित्व (विनम्रता) और सरलता को सच्चे ज्ञान के प्रमुख लक्षणों में सबसे पहले स्थान देता है।',
      },
    ],
    guidanceEn:
      'When criticism arrives, pause and gently filter it: if there is a useful grain of truth, learn from it calmly; if it is merely noise or harshness, let it pass like wind. Your worth rests on your sincerity, not on shifting opinions.',
    guidanceHi:
      'जब कोई आलोचना मिले, तो शांत मन से परखें—यदि उसमें सुधार का कोई उपयोगी बिंदु है तो विनम्रता से सीख लें, और यदि वह केवल कटुता है तो उसे हवा की तरह गुजर जाने दें। आपका मूल्य आपकी ईमानदारी में है, बदलती रायों में नहीं।',
    contemplationEn: 'If I stopped seeking approval or fearing criticism today, what honest step would feel clearest?',
    contemplationHi: 'यदि आज मैं प्रशंसा की चाह और आलोचना का भय छोड़ दूँ, तो मेरे लिए सबसे स्पष्ट और सच्चा कदम क्या होगा?',
  },
  {
    id: 'guilt-regret',
    strongKeywords: [
      'guilt', 'guilty', 'regret', 'mistake', 'mistakes', 'past', 'sin', 'forgive myself',
      'shame', 'ashamed', 'wrong', 'पश्चाताप', 'ग्लानि', 'गलती', 'अतीत', 'प्रायश्चित',
      'pashchatap', 'glani', 'galti',
    ],
    keywords: [
      'sorry', 'messed up', 'cannot undo', 'ruined', 'redemption', 'change', 'second chance',
      'सुधार', 'क्षमा',
    ],
    problemTitleEn: 'Releasing Guilt and Turning Toward Renewal',
    problemTitleHi: 'ग्लानि और अतीत की भूलों से सुधार की ओर',
    innerConflictConcept: 'Kshama & Navajeevana — Compassionate Renewal',
    destructuredPointsEn: [
      'Healthy remorse teaches us to do better; endless self-punishment keeps us trapped in the very past we wish to heal.',
      'The Bhagavad Geeta holds out extraordinary compassion: the moment a person sincerely resolves to walk rightly, renewal begins.',
      'Making honest amends where possible and living cleanly from today onward is the truest form of atonement.',
    ],
    destructuredPointsHi: [
      'सच्चा पश्चाताप हमें बेहतर बनने की सीख देता है, परंतु निरंतर आत्म-ग्लानि हमें उसी अतीत में बाँधे रखती है।',
      'भगवद्गीता अत्यंत करुणामय आश्वासन देती है—जिस क्षण व्यक्ति सच्चे हृदय से सही मार्ग का संकल्प लेता है, उसी क्षण उसका नवजीवन आरंभ हो जाता है।',
      'जहाँ संभव हो वहाँ ईमानदारी से सुधार करना और आज से शुद्ध आचरण अपनाना ही सच्चा प्रायश्चित है।',
    ],
    verses: [
      {
        chapter: 4,
        verse: 36,
        relevanceEn: 'Offers the uplifting assurance that the boat of wisdom carries even the heaviest past across to peace.',
        relevanceHi: 'आश्वस्त करता है कि ज्ञान और विवेक की नौका गहरे से गहरे अतीत के बोझ को पार करा देती है।',
      },
      {
        chapter: 9,
        verse: 30,
        relevanceEn: 'Declares with profound grace that sincere resolution toward good immediately transforms one’s path.',
        relevanceHi: 'असीम करुणा के साथ बताता है कि सच्चे संकल्प से सही मार्ग पर लौटते ही व्यक्ति साधु-भाव को प्राप्त होता है।',
      },
      {
        chapter: 18,
        verse: 66,
        relevanceEn: 'Invites you to lay down paralyzing sorrow and step forward in trust and renewed dharma.',
        relevanceHi: 'शोक और आत्म-ग्लानि का भार त्यागकर विश्वासपूर्वक नए सद्मार्ग पर आगे बढ़ने का आश्वासन देता है।',
      },
    ],
    guidanceEn:
      'If a simple apology or practical repair is possible, offer it cleanly without over-explaining. If the past cannot be undone, accept the lesson with humility and honor it through kinder, wiser choices today. You are defined by your sincere direction now, not only by where you stumbled.',
    guidanceHi:
      'जहाँ विनम्र क्षमा या सुधार संभव हो, वहाँ सहजता से वह कदम उठाएँ। और जो अतीत अब बदला नहीं जा सकता, उसकी सीख को स्वीकार कर आज के शुद्ध व करुणामय आचरण से उसे सार्थक बनाएँ। आपकी पहचान आज के सच्चे संकल्प से है, केवल पुरानी भूल से नहीं।',
    contemplationEn: 'What one honest act of kindness or integrity today can mark a fresh beginning?',
    contemplationHi: 'आज कौन-सा एक ईमानदार और करुणामय कार्य मेरे नए आरंभ का प्रतीक बन सकता है?',
  },
  {
    id: 'habits-self-control',
    strongKeywords: [
      'addiction', 'addicted', 'temptation', 'craving', 'desire', 'desires', 'lust', 'bad habit',
      'self-control', 'control senses', 'willpower', 'impulse', 'वासना', 'लालसा', 'इच्छा',
      'लत', 'संयम', 'इंद्रिय', 'lat', 'sanyam', 'ichha', 'vasna',
    ],
    keywords: [
      'quit', 'stop', 'urge', 'urges', 'weakness', 'senses', 'distracting', 'pleasure',
      'छोड़ना', 'बुरी आदत', 'नियंत्रण',
    ],
    problemTitleEn: 'Gentle Mastery Over Cravings and Habits',
    problemTitleHi: 'इच्छाओं, आदतों और इंद्रियों पर शांत संयम',
    innerConflictConcept: 'Indriya-Sanyama — Mindful Self-Mastery',
    destructuredPointsEn: [
      'Unexamined impulses feel urgent in the moment, yet leave restlessness right after they pass.',
      'The Geeta compares wise self-restraint to a tortoise gently drawing its limbs inward—calm boundary-setting, not violent self-hatred.',
      'Replacing an unhealthy craving with a genuinely nourishing routine works far better than sheer suppression alone.',
    ],
    destructuredPointsHi: [
      'अविवेकी आवेग क्षणभर के लिए प्रबल लगते हैं, परंतु उनके गुजरने के बाद मन में और अधिक अशांति छोड़ जाते हैं।',
      'भगवद्गीता संयम की तुलना कछुए द्वारा सहज रूप से अपने अंग समेटने से करती है—यह शांत सजगता है, कठोर आत्म-दंड नहीं।',
      'किसी अस्वस्थ आदत को केवल दबाने के बजाय उसकी जगह एक सार्थक और सुखद दिनचर्या अपनाना कहीं अधिक प्रभावी होता है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 58,
        relevanceEn: 'Offers the calm tortoise analogy: calmly stepping back from triggers whenever they pull at your peace.',
        relevanceHi: 'कछुए के शांत दृष्टांत द्वारा सिखाता है कि जब बाहरी विषय मन को खींचें, तो सहजता से भीतर की ओर लौट आएँ।',
      },
      {
        chapter: 3,
        verse: 37,
        relevanceEn: 'Identifies unchecked craving as the force that pushes us against our own better judgment—awareness is half the victory.',
        relevanceHi: 'असंयमित कामना को उस शक्ति के रूप में पहचानता है जो हमें हमारे ही विवेक के विरुद्ध ले जाती है।',
      },
      {
        chapter: 6,
        verse: 5,
        relevanceEn: 'Reminds you that patient self-mastery lifts your whole life step by step.',
        relevanceHi: 'धैर्यपूर्ण आत्म-संयम द्वारा स्वयं को धीरे-धीरे ऊँचा उठाने की प्रेरणा देता है।',
      },
    ],
    guidanceEn:
      'Make the unhelpful habit slightly harder to reach and a healthy habit easy to reach—environment shapes discipline quietly. When an urge arises, pause for ten minutes and switch to a walk, water, or a few verses; most impulses fade when not fed immediately.',
    guidanceHi:
      'अस्वस्थ आदत के संकेतों से थोड़ी दूरी बनाएँ और किसी अच्छे अभ्यास को सहज बनाएँ। जब भी आवेग उठे, केवल दस मिनट रुकें—थोड़ा टहलें, जल पिएँ या दो श्लोक पढ़ें; तुरंत पोषण न मिलने पर अधिकतर आवेग स्वतः शांत हो जाते हैं।',
    contemplationEn: 'What healthy daily joy can I invite into my routine to gently crowd out this old habit?',
    contemplationHi: 'इस पुरानी आदत के स्थान पर मैं अपने दिन में कौन-सा स्वस्थ और आनंददायी अभ्यास जोड़ सकता हूँ?',
  },
  {
    id: 'peace-sleep',
    strongKeywords: [
      'peace', 'inner peace', 'calm', 'stillness', 'sleep', 'insomnia', 'sleepless', 'night',
      'peaceful', 'tranquil', 'शांति', 'सुकून', 'नींद', 'अशांति', 'shanti', 'sukoon', 'neend',
    ],
    keywords: [
      'heavy heart', 'noise', 'chaos', 'quiet', 'mind', 'harmony', 'breathe', 'serene',
      'मन की शांति', 'चैन', 'chain',
    ],
    problemTitleEn: 'Returning to Deep Inner Peace and Stillness',
    problemTitleHi: 'भीतरी शांति और सुकून की ओर लौटना',
    innerConflictConcept: 'Prasada — Serenity of a Settled Mind',
    destructuredPointsEn: [
      'Lasting peace is not found by arranging every external circumstance perfectly—it emerges when inner resistance softens.',
      'The Bhagavad Geeta links peace directly to letting go of constant grasping and resting in a quiet, grateful heart.',
      'Even five quiet minutes of mindful reading or listening to chanting can reset a noisy evening.',
    ],
    destructuredPointsHi: [
      'स्थायी शांति हर बाहरी परिस्थिति को पूर्णतः नियंत्रित करने से नहीं, बल्कि भीतर की उथल-पुथल शांत होने से मिलती है।',
      'भगवद्गीता के अनुसार व्यर्थ की तृष्णा और अहं का आग्रह छूटते ही मन में सहज प्रसन्नता और शांति उतरती है।',
      'दिन के अंत में कुछ शांत मिनट श्लोक-पाठ सुनने या मनन करने से मन को गहरा सुकून मिलता है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 66,
        relevanceEn: 'Gently asks: without quiet steadiness of mind, how can lasting peace or happiness arise?',
        relevanceHi: 'सौम्यता से बोध कराता है कि अस्थिर और व्यग्र मन में सच्ची शांति व सुख नहीं ठहरते—इसलिए चित्त की स्थिरता अमूल्य है।',
      },
      {
        chapter: 2,
        verse: 70,
        relevanceEn: 'Shows that peace belongs to the steady, ocean-like heart that stays serene amidst passing desires.',
        relevanceHi: 'समुद्र के समान गहरे और संतुष्ट मन को ही वास्तविक शांति प्राप्त होती है।',
      },
      {
        chapter: 5,
        verse: 29,
        relevanceEn: 'Offers the serene remembrance of the Divine as the quiet well-wisher of all beings—bringing deep rest to the heart.',
        relevanceHi: 'ईश्वर को समस्त प्राणियों का परम सुहृद् (हितैषी मित्र) जानकर हृदय को गहरी शांति प्राप्त होती है।',
      },
    ],
    guidanceEn:
      'Create a gentle boundary at the end of your day: dim screens, listen to one or two Sanskrit shloks slowly, and release unfinished tasks until morning. Remember that you do not have to carry the whole world tonight.',
    guidanceHi:
      'दिन के अंत में एक शांत विराम बनाएँ—स्क्रीन से दूरी रखें, एक-दो संस्कृत श्लोकों का सस्वर पाठ सुनें और अधूरे कार्यों की चिंता सुबह तक के लिए छोड़ दें। आज की रात विश्राम के लिए है।',
    contemplationEn: 'What can I lovingly lay down tonight so my mind can rest in quiet trust?',
    contemplationHi: 'आज रात मन को शांत विश्राम देने के लिए मैं कौन-सी चिंता प्रेमपूर्वक छोड़ सकता हूँ?',
  },
  {
    id: 'purpose-direction',
    strongKeywords: [
      'purpose', 'meaning', 'direction', 'lost in life', 'calling', 'passion', 'career path',
      'why am i here', 'aimless', 'उद्देश्य', 'लक्ष्य', 'दिशा', 'जीवन का अर्थ', 'lakshya', 'disha',
    ],
    keywords: [
      'fulfillment', 'meaningful', 'serve', 'service', 'contribution', 'future', 'life',
      'सार्थक', 'सेवा', 'जीवन',
    ],
    problemTitleEn: 'Discovering Purpose Through Wholehearted Service',
    problemTitleHi: 'निष्ठा और सेवा के माध्यम से जीवन का उद्देश्य',
    innerConflictConcept: 'Svakarma-Puja — Work Offered as Worship',
    destructuredPointsEn: [
      'Purpose rarely appears as a single dramatic lightning bolt; it reveals itself gradually through honest engagement.',
      'The Bhagavad Geeta teaches that any rightful work done with care, skill, and a spirit of service becomes sacred.',
      'Look at where your natural strengths meet a real need around you—that quiet intersection is your Svadharma.',
    ],
    destructuredPointsHi: [
      'जीवन का उद्देश्य अचानक किसी चमत्कार की तरह नहीं, बल्कि निष्ठापूर्ण कर्म और अनुभव के साथ धीरे-धीरे स्पष्ट होता है।',
      'भगवद्गीता सिखाती है कि सेवा और समर्पण के भाव से किया गया प्रत्येक उचित कार्य ही ईश्वर की पूजा बन जाता है।',
      'जहाँ आपकी स्वाभाविक योग्यता और समाज या परिवार की वास्तविक आवश्यकता मिलती है, वहीं आपका स्वधर्म प्रकट होता है।',
    ],
    verses: [
      {
        chapter: 18,
        verse: 45,
        relevanceEn: 'Affirms that by devoting oneself wholeheartedly to one’s own fitting work, one attains true fulfillment.',
        relevanceHi: 'अपने स्वाभाविक कर्म में निष्ठापूर्वक लीन रहने से ही मनुष्य जीवन की परम सार्थकता प्राप्त करता है।',
      },
      {
        chapter: 18,
        verse: 46,
        relevanceEn: 'Reveals that offering your daily work with devotion turns ordinary duty into spiritual worship.',
        relevanceHi: 'अपने दैनिक कर्तव्य को समर्पण भाव से करने पर सामान्य कर्म भी श्रेष्ठ आराधना बन जाता है।',
      },
      {
        chapter: 3,
        verse: 19,
        relevanceEn: 'Encourages steady service without selfish clinging as the surest way to clarity and inner growth.',
        relevanceHi: 'निःस्वार्थ और स्थिर सेवा-भाव को ही भीतरी स्पष्टता व उत्कर्ष का सीधा मार्ग बताता है।',
      },
    ],
    guidanceEn:
      'Instead of waiting to find one grand lifelong label, ask how you can be genuinely useful right where you stand this month. Notice which responsibilities bring quiet absorption and help others—purpose grows organically out of sincere service.',
    guidanceHi:
      'किसी एक बड़े नाम या चमत्कारी संकेत की प्रतीक्षा करने के बजाय यह देखें कि आप आज जहाँ हैं, वहाँ सबसे सार्थक योगदान कैसे दे सकते हैं। जो कार्य दूसरों के लिए उपयोगी हो और आपको भीतर से संतोष दे, उसी में आपका मार्ग खुलता जाएगा।',
    contemplationEn: 'Where do my natural strengths meet a quiet need right around me today?',
    contemplationHi: 'आज मेरे आसपास मेरी स्वाभाविक योग्यता किस वास्तविक आवश्यकता की सेवा कर सकती है?',
  },
  {
    id: 'health-patience',
    strongKeywords: [
      'health', 'sick', 'illness', 'disease', 'pain', 'recovery', 'hospital', 'body', 'healing',
      'chronic', 'स्वास्थ्य', 'बीमारी', 'दर्द', 'पीड़ा', 'रोग', 'bimari', 'dard', 'sehat',
    ],
    keywords: [
      'patient', 'patience', 'endure', 'suffering', 'healing', 'medicine', 'care',
      'धैर्य', 'उपचार', 'शरीर',
    ],
    problemTitleEn: 'Patience, Gentle Care & Fortitude in Physical Struggle',
    problemTitleHi: 'शारीरिक कष्ट और स्वास्थ्य संघर्ष में धैर्य व संबल',
    innerConflictConcept: 'Titiksha — Patient Endurance with Inner Calm',
    destructuredPointsEn: [
      'When the body is in pain or slow to heal, frustration often adds a second layer of mental distress on top of physical discomfort.',
      'The Geeta honors balanced care of the body while reminding us that our deepest self remains whole and unbroken.',
      'Meeting recovery one patient day at a time preserves your inner strength and supports healing.',
    ],
    destructuredPointsHi: [
      'जब शरीर अस्वस्थ या पीड़ा में हो, तब अधीरता शारीरिक कष्ट के ऊपर मानसिक तनाव की एक और परत जोड़ देती है।',
      'भगवद्गीता शरीर की संतुलित देखभाल का समर्थन करती है और साथ ही याद दिलाती है कि भीतर की आत्मा सदैव अखंड है।',
      'एक-एक दिन धैर्यपूर्वक उपचार और विश्राम पर ध्यान देने से मन को गहरा संबल मिलता है।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 14,
        relevanceEn: 'Reminds you gently that physical sensations of discomfort come and pass; patient endurance steadies the heart.',
        relevanceHi: 'कष्ट की संवेदनाएँ आने-जाने वाली हैं; धैर्यपूर्वक उनका सामना करने से मन अडिग बना रहता है।',
      },
      {
        chapter: 2,
        verse: 15,
        relevanceEn: 'Honors the calm fortitude that refuses to be overwhelmed by fluctuating comfort and discomfort.',
        relevanceHi: 'सुख-दुःख के उतार-चढ़ाव में धीर और स्थिर रहने वाले व्यक्ति की भीतरी शक्ति को नमन करता है।',
      },
      {
        chapter: 6,
        verse: 17,
        relevanceEn: 'Encourages gentle moderation in rest, nourishment, and daily rhythm to support well-being.',
        relevanceHi: 'स्वास्थ्य व शांति के लिए संतुलित आहार, विश्राम और संयमित दिनचर्या का महत्व बताता है।',
      },
    ],
    guidanceEn:
      'Follow proper medical guidance diligently and treat rest as a sincere responsibility rather than wasted time. Pair gentle physical care with calm listening to a verse or quiet breathing whenever worry about recovery rises.',
    guidanceHi:
      'उचित चिकित्सीय सलाह का पूरी निष्ठा से पालन करें और विश्राम को समय की बर्बादी नहीं बल्कि उपचार का आवश्यक अंग मानें। जब मन अधीर हो, तो शांत श्वास के साथ गीता के श्लोक सुनकर धैर्य संजोएँ।',
    contemplationEn: 'How can I offer my body patient, unhurried care today without fighting the pace of healing?',
    contemplationHi: 'आज मैं बिना अधीर हुए अपने शरीर को धैर्यपूर्ण और सौम्य देखभाल कैसे दे सकता हूँ?',
  },
  {
    id: 'gratitude-devotion',
    strongKeywords: [
      'gratitude', 'grateful', 'thankful', 'devotion', 'bhakti', 'prayer', 'pray', 'god',
      'krishna', 'spiritual', 'faith', 'surrender', 'भक्ति', 'प्रार्थना', 'ईश्वर', 'कृष्ण',
      'श्रद्धा', 'कृतज्ञता', 'आभार', 'bhakti', 'prarthana', 'ishwar', 'shraddha',
    ],
    keywords: [
      'worship', 'offering', 'blessing', 'peaceful', 'grace', 'divine', 'soul',
      'पूजा', 'कृपा', 'आत्मा', 'समर्पण',
    ],
    problemTitleEn: 'Simple Devotion, Gratitude & Offering Every Act',
    problemTitleHi: 'सरल भक्ति, कृतज्ञता और जीवन का समर्पण',
    innerConflictConcept: 'Bhakti & Arpana — Love Offered in Simplicity',
    destructuredPointsEn: [
      'The Bhagavad Geeta teaches that devotion does not demand elaborate rituals—sincerity of heart is everything.',
      'Even the humblest offering made with love and gratitude is received with immense grace.',
      'When everyday work, meals, and kindness are offered with quiet remembrance, ordinary life becomes peaceful worship.',
    ],
    destructuredPointsHi: [
      'भगवद्गीता बताती है कि सच्ची भक्ति के लिए बड़े आडंबर की नहीं, केवल निर्मल और निष्कपट हृदय की आवश्यकता होती है।',
      'प्रेम और कृतज्ञता के साथ अर्पित किया गया सबसे छोटा भाव भी अत्यंत मूल्यवान होता है।',
      'जब दैनिक कर्म, भोजन और करुणा को शांत स्मरण के साथ किया जाए, तब संपूर्ण जीवन ही शांत साधना बन जाता है।',
    ],
    verses: [
      {
        chapter: 9,
        verse: 26,
        relevanceEn: 'Offers the beloved promise that even a leaf, a flower, a fruit, or water offered with devotion is joyfully accepted.',
        relevanceHi: 'प्रेमपूर्वक अर्पित एक पत्र, पुष्प, फल या जल भी ईश्वर सहर्ष स्वीकार करते हैं—भाव ही सबसे बड़ा है।',
      },
      {
        chapter: 9,
        verse: 27,
        relevanceEn: 'Invites you to offer whatever you do, eat, give, or practice as a quiet, loving dedication.',
        relevanceHi: 'आप जो भी कर्म करें, जो ग्रहण करें या दान करें, उसे शांत समर्पण भाव से अर्पित करने की सीख देता है।',
      },
      {
        chapter: 12,
        verse: 14,
        relevanceEn: 'Celebrates the ever-contented, steadfast heart anchored in quiet faith and warmth.',
        relevanceHi: 'सदैव संतुष्ट, शांत और दृढ़ श्रद्धा से युक्त भक्त के सुंदर जीवन का चित्रण करता है।',
      },
    ],
    guidanceEn:
      'Keep your spiritual practice wonderfully simple and consistent: five unhurried minutes in the morning to read a shlok, offer gratitude for what is already present, and dedicate the day’s honest work to the good of all.',
    guidanceHi:
      'अपनी साधना को सरल और नियमित रखें—प्रतिदिन प्रातः पाँच शांत मिनट एक-दो श्लोक पढ़ें, जीवन में जो प्राप्त है उसके लिए कृतज्ञता व्यक्त करें और दिन के प्रत्येक शुभ कर्म को समर्पण भाव से करें।',
    contemplationEn: 'What ordinary task today can I perform slowly and lovingly as a quiet offering?',
    contemplationHi: 'आज का कौन-सा सामान्य कार्य मैं पूरे स्नेह और शांत समर्पण भाव से कर सकता हूँ?',
  },
  {
    id: 'inner-emptiness',
    strongKeywords: [
      'empty', 'emptiness', 'hollow', 'unfulfilled', 'void', 'numb', 'meaningless',
      'खालीपन', 'अधूरापन', 'सूनापन', 'खोखला', 'khalipan', 'adhoorapan', 'soonapan',
    ],
    keywords: [
      'have everything', 'still unhappy', 'not happy', 'satisfaction', 'missing something',
      'contentment', 'सब कुछ होते हुए', 'संतुष्टि', 'असंतोष', 'सुकून नहीं',
    ],
    problemTitleEn: 'Finding Fullness When Outer Achievements Feel Empty',
    problemTitleHi: 'बाहरी सफलता के बाद भी भीतर के खालीपन से पूर्णता की ओर',
    innerConflictConcept: 'Atma-Tripti — Fulfillment Within the Self',
    destructuredPointsEn: [
      'Feeling hollow even when life looks fine from the outside is a quiet signal that outer milestones cannot permanently feed the inner self.',
      'The Bhagavad Geeta explains that contentment built only on possessions, praise, or comfort always leaves a subtle hunger behind.',
      'True fullness (Atma-Tripti) arises when we shift from chasing external validation to living with inner stillness, kindness, and selfless contribution.',
    ],
    destructuredPointsHi: [
      'बाहर से सब कुछ ठीक दिखने पर भी भीतर खालीपन महसूस होना यह संकेत है कि बाहरी उपलब्धियाँ आत्मा को स्थायी तृप्ति नहीं दे सकतीं।',
      'भगवद्गीता बताती है कि केवल वस्तुओं, प्रशंसा या सुविधाओं पर टिकी खुशी के पीछे हमेशा एक सूक्ष्म अधूरापन बना रहता है।',
      'सच्ची आत्म-तृप्ति तब मिलती है जब हम बाहरी स्वीकृति की दौड़ छोड़कर भीतर की शांति, करुणा और निष्काम सेवा से जुड़ते हैं।',
    ],
    verses: [
      {
        chapter: 2,
        verse: 55,
        relevanceEn: 'Describes the serene fullness of a person who lets go of restless cravings and finds deep contentment within the Self.',
        relevanceHi: 'उस शांत पूर्णता का वर्णन करता है जब मनुष्य मन की बेचैन कामनाओं को छोड़कर अपने भीतर ही संतोष पाता है।',
      },
      {
        chapter: 5,
        verse: 24,
        relevanceEn: 'Points to the lasting joy and inner light discovered by those whose happiness, peace, and illumination dwell within.',
        relevanceHi: 'उस स्थायी आनंद और प्रकाश की ओर संकेत करता है जो भीतर से ही शांत और तृप्त रहने वाले व्यक्ति को मिलता है।',
      },
      {
        chapter: 2,
        verse: 70,
        relevanceEn: 'Uses the image of the ocean remaining full and calm as rivers enter it—showing that peace belongs to the ungrasping heart.',
        relevanceHi: 'समुद्र के उदाहरण से समझाता है कि नदियों के मिलने पर भी जो स्थिर रहता है, उसी अनासक्त हृदय को सच्ची शांति मिलती है।',
      },
    ],
    guidanceEn:
      'Do not dismiss this quiet emptiness as ingratitude—treat it as an invitation to turn inward. Spend ten unhurried minutes daily away from screens and expectations, and look for one small way each day to serve someone without seeking recognition. Meaning returns naturally when life shifts from “what else can I acquire?” to “what can I offer peacefully?”',
    guidanceHi:
      'इस भीतरी खालीपन को अकृतज्ञता न समझें—इसे भीतर मुड़ने के एक सौम्य आमंत्रण के रूप में देखें। प्रतिदिन दस शांत मिनट बिना किसी अपेक्षा के स्वयं के साथ बिताएँ, और बिना किसी श्रेय की इच्छा के किसी की छोटी-सी मदद करें। जब जीवन “और क्या पाऊँ?” से “क्या शांत योगदान दे सकता हूँ?” की ओर मुड़ता है, तब पूर्णता स्वतः लौट आती है।',
    contemplationEn: 'Where in my life am I hoping an outer achievement will heal an inner hunger for peace?',
    contemplationHi: 'अपने जीवन में मैं कहाँ किसी बाहरी उपलब्धि से अपने भीतरी सुकून की प्यास बुझाने की आशा कर रहा हूँ?',
  },
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,।|"'`~()[\]{}:;/\\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .filter(token => token.length >= 2 && !STOP_WORDS.has(token));
}

function scoreTheme(normalizedQuery: string, tokens: string[], theme: CuratedTheme): number {
  let score = 0;

  for (const kw of theme.strongKeywords || []) {
    const clean = kw.toLowerCase();
    if (clean.includes(' ')) {
      if (normalizedQuery.includes(clean)) score += 7;
    } else if (tokens.includes(clean)) {
      score += 6;
    } else if (clean.length >= 4 && normalizedQuery.includes(clean)) {
      score += 4;
    }
  }

  for (const kw of theme.keywords) {
    const clean = kw.toLowerCase();
    if (clean.includes(' ')) {
      if (normalizedQuery.includes(clean)) score += 3.5;
    } else if (tokens.includes(clean)) {
      score += 2.5;
    } else if (clean.length >= 4 && normalizedQuery.includes(clean)) {
      score += 1.5;
    }
  }

  return score;
}

function scoreVersesAcrossArchive(
  tokens: string[],
  versesById: Map<string, GitaVerse>,
  excludeIds: Set<string>,
): {verse: GitaVerse; score: number}[] {
  if (tokens.length === 0) return [];
  const scored: {verse: GitaVerse; score: number}[] = [];

  for (const verse of versesById.values()) {
    if (excludeIds.has(verse.id)) continue;
    const en = verse.english.toLowerCase();
    const hi = verse.hindi.toLowerCase();
    const tr = verse.transliteration.toLowerCase();
    const wm = verse.word_meanings.toLowerCase();

    let score = 0;
    let distinctHits = 0;
    for (const token of tokens) {
      let hit = false;
      if (en.includes(token)) {
        score += token.length >= 5 ? 3 : 2;
        hit = true;
      }
      if (hi.includes(token)) {
        score += 3.5;
        hit = true;
      }
      if (wm.includes(token)) {
        score += 1.5;
        hit = true;
      }
      if (tr.includes(token)) {
        score += 1.5;
        hit = true;
      }
      if (hit) distinctHits += 1;
    }

    if (score > 0) {
      // Bonus for matching multiple distinct query terms in the same shlok
      scored.push({verse, score: score + distinctHits * 1.5});
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3);
}

/**
 * 100% local, zero-API, unlimited Bhagavad Geeta reflection engine.
 * Combines 17 rich bilingual life-theme frameworks with real-time lexical scoring across
 * all 700 authentic shloks in the bundled archive—guaranteeing verified canonical verses.
 */
export function buildLocalGeetaGuidance(
  question: string,
  versesById: Map<string, GitaVerse>,
): AskGitaEntry {
  const normalized = normalizeText(question);
  const tokens = tokenize(question);

  let bestTheme = CURATED_THEMES[0];
  let bestScore = 0;

  for (const theme of CURATED_THEMES) {
    const score = scoreTheme(normalized, tokens, theme);
    if (score > bestScore) {
      bestScore = score;
      bestTheme = theme;
    }
  }

  // Verify every curated verse exists in the loaded 700-shlok archive
  const matchedVerses: AskGitaMatchedVerse[] = bestTheme.verses.filter(v =>
    versesById.has(`${v.chapter}.${v.verse}`),
  );
  const usedIds = new Set(matchedVerses.map(v => `${v.chapter}.${v.verse}`));

  // Scan all 700 shloks for direct lexical matches to the user's specific wording
  const archiveMatches = scoreVersesAcrossArchive(tokens, versesById, usedIds);

  if (bestScore === 0 && archiveMatches.length > 0) {
    // Question did not match a standard curated theme strongly—surface direct 700-shlok matches
    const directMatched: AskGitaMatchedVerse[] = archiveMatches.slice(0, 3).map(({verse}) => ({
      chapter: verse.chapter,
      verse: verse.verse,
      relevanceEn: `Matched directly from Chapter ${verse.chapter} of the Bhagavad Geeta for the themes in your question.`,
      relevanceHi: `आपके प्रश्न के मुख्य भावों के आधार पर भगवद्गीता के अध्याय ${verse.chapter} से सीधे चयनित श्लोक।`,
    }));

    return {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      question: question.trim(),
      createdAt: new Date().toISOString(),
      problemTitleEn: 'Timeless Shloks for Your Question',
      problemTitleHi: 'आपके प्रश्न के लिए भगवद्गीता के प्रासंगिक श्लोक',
      innerConflictConcept: 'Swadhyaya & Viveka — Reflection Through the Geeta',
      destructuredPointsEn: [
        'Every sincere question invites us to step back from immediate noise and look with calm discernment.',
        'The verses below were matched directly across all 700 shloks of the Bhagavad Geeta using the key ideas in your question.',
        'Read each shlok slowly or listen to its Sanskrit recitation to notice which insight speaks most clearly to your moment.',
      ],
      destructuredPointsHi: [
        'हर सच्चा प्रश्न हमें तात्कालिक कोलाहल से थोड़ा पीछे हटकर शांत विवेक से देखने का अवसर देता है।',
        'नीचे दिए गए श्लोक आपके प्रश्न के मुख्य शब्दों के आधार पर संपूर्ण ७०० श्लोकों के संग्रह से सीधे चुने गए हैं।',
        'प्रत्येक श्लोक को शांति से पढ़ें या उसका सस्वर पाठ सुनें और देखें कि कौन-सा संदेश आपके हृदय को स्पर्श करता है।',
      ],
      matchedVerses: directMatched,
      guidanceEn:
        'Spend a few unhurried minutes with these verses from the Bhagavad Geeta. Rather than rushing for an immediate fix, notice the underlying quality they invite—steadiness, clarity, compassion, or honest duty—and apply one small step of that quality today.',
      guidanceHi:
        'भगवद्गीता के इन श्लोकों के साथ कुछ शांत मिनट बिताएँ। तुरंत समाधान की जल्दबाज़ी के बजाय देखें कि ये श्लोक किस गुण—स्थिरता, स्पष्टता, करुणा या निष्ठापूर्ण कर्तव्य—की ओर संकेत कर रहे हैं, और आज उसका एक छोटा-सा अभ्यास करें।',
      contemplationEn: 'Which phrase from these shloks feels most directly meant for my situation right now?',
      contemplationHi: 'इन श्लोकों का कौन-सा संदेश अभी मेरी परिस्थिति से सबसे अधिक जुड़ता है?',
    };
  }

  // If a curated theme matched AND an archive shlok has an exceptionally strong direct word match,
  // include it as the 3rd verse so the user gets both curated wisdom and specific 700-shlok matching
  const finalVerses = [...matchedVerses];
  if (archiveMatches.length > 0 && archiveMatches[0].score >= 8) {
    const topArchive = archiveMatches[0].verse;
    const bonusVerse: AskGitaMatchedVerse = {
      chapter: topArchive.chapter,
      verse: topArchive.verse,
      relevanceEn: `Directly matched from Chapter ${topArchive.chapter} across the 700-shlok archive for your specific wording.`,
      relevanceHi: `आपके प्रश्न के विशिष्ट शब्दों के आधार पर ७०० श्लोकों के संग्रह के अध्याय ${topArchive.chapter} से सीधे चयनित।`,
    };
    if (finalVerses.length >= 3) {
      finalVerses[2] = bonusVerse;
    } else {
      finalVerses.push(bonusVerse);
    }
  }

  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    question: question.trim(),
    createdAt: new Date().toISOString(),
    problemTitleEn: bestTheme.problemTitleEn,
    problemTitleHi: bestTheme.problemTitleHi,
    innerConflictConcept: bestTheme.innerConflictConcept,
    destructuredPointsEn: bestTheme.destructuredPointsEn,
    destructuredPointsHi: bestTheme.destructuredPointsHi,
    matchedVerses: finalVerses.slice(0, 3),
    guidanceEn: bestTheme.guidanceEn,
    guidanceHi: bestTheme.guidanceHi,
    contemplationEn: bestTheme.contemplationEn,
    contemplationHi: bestTheme.contemplationHi,
  };
}
