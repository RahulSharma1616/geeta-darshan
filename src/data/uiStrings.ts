import type {UiLocale} from '../types/gita';

export interface HonorarySource {
  id: string;
  nameEn: string;
  nameHi: string;
  roleEn: string;
  roleHi: string;
  url?: string;
  urlLabel?: string;
}

export const HONORARY_SOURCES: HonorarySource[] = [
  {
    id: 'gita-github',
    nameEn: 'The Gita Initiative (gita/gita)',
    nameHi: 'द गीता इनिशिएटिव (gita/gita)',
    roleEn:
      'Open-source archive providing all 18 chapters, Sanskrit shloks, IAST transliteration, and word-by-word meanings.',
    roleHi:
      'सभी 18 अध्याय, संस्कृत श्लोक, उच्चारण लिप्यंतरण (IAST) तथा शब्दार्थ का ओपन-सोर्स संग्रह।',
    url: 'https://github.com/gita/gita',
    urlLabel: 'github.com/gita/gita',
  },
  {
    id: 'swami-sivananda',
    nameEn: 'Swami Sivananda',
    nameHi: 'स्वामी शिवानन्द',
    roleEn: 'Lucid, compassionate English verse translations of the Shrimad Bhagavad Geeta.',
    roleHi: 'श्रीमद्भगवद्गीता के सरल और प्रामाणिक अंग्रेज़ी अनुवाद।',
  },
  {
    id: 'swami-tejomayananda',
    nameEn: 'Swami Tejomayananda',
    nameHi: 'स्वामी तेजोमयानन्द',
    roleEn: 'Authentic, clear Hindi verse meanings (Hindi Bhavarth) across all 18 chapters.',
    roleHi: 'सभी 18 अध्यायों के प्रामाणिक एवं स्पष्ट हिन्दी भावार्थ।',
  },
  {
    id: 'holy-bg-audio',
    nameEn: 'Holy Bhagavad Gita Audio Archive',
    nameHi: 'होली भगवद्गीता ऑडियो संग्रह',
    roleEn: 'Traditional recorded human Sanskrit shlok recitations for authentic listening.',
    roleHi: 'प्रत्येक श्लोक के पारंपरिक मानवीय संस्कृत सस्वर पाठ की रिकॉर्डिंग।',
    url: 'https://www.holy-bhagavad-gita.org',
    urlLabel: 'holy-bhagavad-gita.org',
  },
  {
    id: 'gitaviswa',
    nameEn: 'GitaViśva (HimanshuMohanty-Git24)',
    nameHi: 'गीताविश्व (HimanshuMohanty-Git24)',
    roleEn: 'Open-source verse-to-recitation mapping and community scholarship reference.',
    roleHi: 'श्लोक-से-ऑडियो मानचित्रण एवं ओपन-सोर्स सामुदायिक संदर्भ।',
    url: 'https://github.com/HimanshuMohanty-Git24/gitaviswa',
    urlLabel: 'github.com/HimanshuMohanty-Git24/gitaviswa',
  },
  {
    id: 'vedicscriptures',
    nameEn: 'Vedic Scriptures Open Project',
    nameHi: 'वैदिक स्क्रिप्चर्स ओपन प्रोजेक्ट',
    roleEn: 'Community effort making Indian philosophical texts openly accessible on the web.',
    roleHi: 'भारतीय आध्यात्मिक ग्रंथों को सहज रूप से उपलब्ध कराने वाला ओपन समुदाय।',
    url: 'https://vedicscriptures.github.io',
    urlLabel: 'vedicscriptures.github.io',
  },
];

const EN = {
  brand: 'Geeta Darshan',
  nav: {
    today: 'Today',
    chapters: 'Chapters',
    ask: 'Ask Geeta',
    explore: 'Explore',
    saved: 'Saved',
  },
  header: {
    preferences: 'Preferences',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
  },
  offline: {
    banner: 'You are offline — all 18 chapters and your saved recitations are still here for you.',
    installPromptTitle: 'Keep Geeta Darshan on Your Home Screen',
    installPromptDesc:
      'Add the app to your device so you can peacefully read all 18 chapters, keep your notes, and listen anytime—even without internet.',
    installPromptCta: 'Install Offline App',
    installPromptGuideCta: 'How to Install',
    dismissPrompt: 'Dismiss install prompt',
    iosTitle: 'Install on iPhone or iPad',
    iosSubtitle: 'Add Geeta Darshan to your Home Screen for peaceful offline reading anytime.',
    iosStep1: 'Tap the Share icon in Safari’s bottom toolbar (or top-right on iPad / Chrome).',
    iosStep2: 'Scroll down in the share menu and tap Add to Home Screen.',
    iosStep3: 'Tap Add in the top-right corner to keep all 18 chapters on your Home Screen.',
    iosTip: 'Tip: If you opened this link inside WhatsApp or another app, tap “Open in Safari” first.',
    androidGuideTitle: 'Add Geeta Darshan to Your Device',
    androidStep1: 'Tap the browser menu (⋮) in the top-right corner.',
    androidStep2: 'Choose Install app or Add to Home screen.',
    androidStep3: 'Confirm to open Geeta Darshan peacefully anytime, even without internet.',
    desktopStep1: 'Click the Install icon in your browser’s address bar (or open the browser menu).',
    desktopStep2: 'Select Install Geeta Darshan.',
    desktopStep3: 'Open Geeta Darshan anytime directly from your desktop or dock.',
    iframeTitle: 'Open in Browser Tab to Install',
    iframeStep1: 'Your browser needs the app open in its own tab before it can install directly.',
    iframeStep2: 'Please open the app link directly in Chrome, Edge, or Safari, then tap Install Offline App.',
    gotIt: 'Got it',
  },
  loading: {
    archive: 'Opening all 18 chapters of the Bhagavad Geeta...',
    errorTitle: 'Unable to Open Scripture Archive',
    retry: 'Retry',
  },
  footer: {
    credits: 'Sources & Honorary Mentions',
    themeButton: 'Reading Theme & Language',
    tagline: 'Geeta Darshan · Shrimad Bhagavad Geeta',
  },
  today: {
    dayMeta: (day: number, start: number, end: number, countdown: string) =>
      `Day ${day} of 70 · Shloks ${start}–${end} Unlocked · Next batch in ${countdown || '24h'}`,
    heroTitle: 'Ten Verses of Stillness for Today',
    heroSubtitle:
      'Spend a few peaceful minutes each day with ten shloks of the Shrimad Bhagavad Geeta—read the original Sanskrit, listen to gentle chanting, and reflect on clear Hindi and English meanings.',
    continueShlok: (id: string) => `Continue Shlok ${id}`,
    beginShlok: (id: string) => `Begin Shlok ${id}`,
    askLifeQuestion: 'Ask Geeta a Life Question',
    upNext: (ch: number, name: string) => `Up Next · Chapter ${ch} · ${name}`,
    todaysProgress: 'Today’s Progress',
    shloksReadToday: 'shloks read today',
    readingStreak: 'Reading Streak',
    bestStreak: (d: number) => `Best streak ${d} days`,
    gitaCompletion: 'Geeta Completion',
    unlockAccessMode: 'Unlock Access Mode',
    modeTenPerDay: '10/Day',
    modeBrowseAll: 'Browse All',
    deckTitle: 'Today’s 10 Unlocked Shloks',
    deckSubtitle: (day: number, start: number, end: number) =>
      `Day ${day} · Verses ${start} to ${end} · Tap any shlok whenever you are ready to read and reflect.`,
    themeAndText: 'Theme & Language',
    unlockNextEarly: 'Unlock Next 10 Early',
    shlokRowMeta: (idx: number, ch: number, v: number, chName: string, isRead: boolean) =>
      `Shlok ${idx} · Chapter ${ch}, Verse ${v}${chName ? ` · ${chName}` : ''}${isRead ? ' · Read' : ''}`,
    listen: 'Listen',
    playing: 'Playing',
    midnightNotice: (countdown: string) =>
      `Your next 10 shloks will gently open at midnight (in ${countdown || 'a little while'}).`,
    advanceDay: (nextDay: number) => `Advance to Day ${nextDay} now`,
    pastDayDeckTitle: (day: number) => `Day ${day} Unlocked Shloks`,
    prevBatch: 'Prev 10',
    nextBatch: 'Next 10',
    dayOption: (day: number, start: number, end: number) => `Day ${day} · Shloks ${start}–${end}`,
    dayOptionWithProgress: (
      day: number,
      start: number,
      end: number,
      readCount: number,
      batchTotal: number,
    ) =>
      readCount >= batchTotal && batchTotal > 0
        ? `Day ${day} · ${start}–${end} · ✓ Done`
        : `Day ${day} · ${start}–${end} (${readCount}/${batchTotal} read)`,
    jumpToLatest: (day: number) => `Latest (Day ${day})`,
    viewingDayLabel: 'Choose an unlocked day',
    playAllBatch: (count: number) => `Play All ${count}`,
    pauseAllBatch: (current: number, total: number) => `Playing ${current}/${total}`,
    queueLabel: (day: number) => `Day ${day}`,
    resumeLastShlok: (id: string, ch: number) => `Resume Shlok ${id} · Ch. ${ch}`,
  },
  chapters: {
    kicker: (count: number) => `18 Adhyayas · ${count} Shloks · Ready anytime`,
    title: 'Chapters & Verse Search',
    tenPerDayOpen: (n: number) => `10/Day (${n} Open)`,
    browseAll: 'Browse All',
    searchPlaceholder:
      'Search a word in English, हिन्दी, or Sanskrit, or enter a shlok number like 2.47...',
    trySearching: 'Try searching:',
    noMatches: (q: string) => `No shloks matched "${q}"`,
    showingMatches: (n: number, capped: boolean) =>
      `Showing ${n}${capped ? '+' : ''} matching shloks`,
    backToChapters: 'Back to Chapters',
    noMatchesTitle: 'No matching verses found',
    noMatchesHint:
      'Please try a simple word like karma, peace, yoga, or mind—or a verse number such as 2.47.',
    allChapters: 'All 18 Chapters',
    chapterMeta: (num: number, count: number, read: number) =>
      `Adhyaya ${num} · ${count} Verses · ${read} Completed`,
    chapterCardHeader: (num: string, count: number) => `Chapter ${num} · ${count} Shloks`,
    readOfTotal: (r: number, t: number) => `${r} of ${t} read`,
    unlockedOfTotal: (u: number, t: number) => `${u}/${t} unlocked`,
    verseLabel: (ch: number, v: number) => `Verse ${ch}.${v}`,
    readTag: 'Read',
    unlocksOnDay: (day: number) => `Unlocks on Day ${day}`,
    scheduledDaily: 'Scheduled in your 10-shlok daily journey',
    lockedTapHint: 'Locked in 10/Day mode (tap to open & read)',
  },
  ask: {
    kicker: 'Gentle Reflection · Guided by the Geeta',
    title: 'Ask the Bhagavad Geeta',
    subtitle:
      'Share whatever is weighing on your mind—by typing or speaking in English or Hindi. We will gently look at what lies beneath it, share relevant Geeta shloks, and offer calm, practical guidance.',
    placeholder: 'Share your question by typing here, or tap Speak Question to ask in English or हिन्दी...',
    speakButton: 'Speak Question',
    stopRecording: 'Stop Recording',
    transcribing: 'Listening to your words...',
    recordingHint: (sec: number) => `Listening (${sec}s) — tap Stop when you are finished`,
    micPermissionError:
      'Please allow microphone access in your browser if you would like to ask by voice, or feel free to type your question.',
    micUnsupportedError:
      'Voice input is not available on this browser—please feel free to type your question instead.',
    offlineHint: 'You are currently offline — your saved guidance is still ready to read below.',
    savedLocallyHint: 'One new personal question per hour · Saved privately on your device.',
    submit: 'Seek Geeta Guidance',
    submitting: 'Reflecting...',
    commonDilemmas: 'Common Questions to Explore',
    rootConflict: 'Underlying Theme',
    yourQuestion: 'Your question:',
    step1: '01. Understanding Your Situation Through the Geeta',
    insightLabel: (n: number) => `Insight 0${n}`,
    step2: '02. Relevant Bhagavad Geeta Shloks',
    verseRef: (ch: number, v: number) => `Bhagavad Geeta · Chapter ${ch}, Verse ${v}`,
    readShlok: 'Read Shlok',
    step3: '03. Guidance as per the Shloks',
    contemplation: 'Quiet Contemplation',
    previousQuestions: (n: number) => `Previous Questions (${n})`,
    shortError: 'Please share a few words about what is on your mind.',
    tooLongError: 'Please keep your question within 600 characters.',
    hourLimitError: (mins: number) =>
      `You may ask one new personal question each hour so Geeta Darshan remains free for everyone. Please try again in about ${mins} ${mins === 1 ? 'minute' : 'minutes'}—in the meantime, these shloks may help.`,
    dayLimitError:
      'You have reached today’s personal question limit. Please return tomorrow—in the meantime, these shloks may bring clarity.',
    voiceLimitError: (mins: number) =>
      `Voice input is paused for about ${mins} ${mins === 1 ? 'minute' : 'minutes'} to keep the app free for everyone. You are welcome to type your question instead.`,
    busyError:
      'Many readers are reflecting with Ask Geeta right now. Please try again in a moment—here are related shloks you can read immediately.',
    offlineError:
      'Please reconnect to ask a new question—your earlier guidance and matching shloks are ready to read below.',
    fallbackHeading: 'Relevant Shloks Ready to Read Right Now',
    fallbackSubtext:
      'Selected directly from the Bhagavad Geeta on your device while you wait:',
    reflectionDisclaimer:
      'Ask Geeta offers peaceful philosophical reflection drawn from the Shrimad Bhagavad Geeta and is not a substitute for professional medical, legal, or crisis support.',
  },
  explore: {
    kicker: '8 Life Themes · Timeless Guidance',
    title: 'Mood & Life-Topic Explorer',
    subtitle:
      'Wherever your heart and mind are today, explore gentle Bhagavad Geeta verses chosen to bring comfort and clarity.',
    allTopics: 'All Moods & Life Topics',
    curatedCount: (n: number) => `${n} Curated Shloks`,
    keyVerses: 'Key verses:',
    exploreCta: 'Explore',
    shloksSuffix: 'Shloks',
  },
  saved: {
    meta: (read: number, total: number, streak: number) =>
      `${read} / ${total} Verses Read · ${streak} Day Streak`,
    title: 'Personal Library & Reminders',
    tabBookmarks: (n: number) => `Bookmarks (${n})`,
    tabNotes: (n: number) => `Notes (${n})`,
    tabQa: (n: number) => `Q&A (${n})`,
    tabReminders: 'Reminders',
    tabSources: 'Sources',
    emptyBookmarksTitle: 'No bookmarked shloks yet',
    emptyBookmarksDesc:
      'Tap the bookmark icon on any shlok to keep it close for daily reflection.',
    hasNote: 'Has reflection note',
    emptyNotesTitle: 'Your reflection journal is empty',
    emptyNotesDesc: 'Open any shlok whenever you would like to jot down a personal thought.',
    emptyQaTitle: 'No saved Geeta guidance yet',
    emptyQaDesc:
      'Whenever you ask a question in Ask Geeta, your guidance will be kept safely here for you to revisit anytime.',
    openAskGita: 'Open Ask Geeta',
    readBg: (id: string) => `Read BG ${id}`,
    reminderTitle: 'Daily Study Reminder',
    reminderDesc:
      'Choose your peaceful daily time for today’s 10 Bhagavad Geeta shloks.',
    reminderOn: 'In-App Alert On',
    enablePush: 'Turn On In-App Alert',
    preferredTime: 'Preferred Daily Time',
    testNotification: 'Send Test Alert',
    phoneAlarmTitle: 'Works Even When App Is Closed & Offline',
    phoneAlarmDesc:
      'Add a repeating daily alarm to your phone calendar—tap it anytime to return straight to today’s 10 shloks.',
    addGoogleCalendar: 'Add to Google Calendar',
    addCalendar: 'Apple / Phone Calendar (.ics)',
    inAppTitle: 'In-App Notification (While App Is Open)',
    permissionStatus: '',
    reminderNote:
      'In-app alerts appear whenever Geeta Darshan is open. For guaranteed daily alarms even when the app is closed, use Google Calendar or Apple / Phone Calendar above.',
    presets: [
      {label: 'Dawn 06:30', time: '06:30'},
      {label: 'Morning 08:00', time: '08:00'},
      {label: 'Midday 13:00', time: '13:00'},
      {label: 'Evening 21:00', time: '21:00'},
    ],
  },
  reader: {
    chapterVerse: (ch: number, v: number, name: string) =>
      `Chapter ${ch} · Verse ${v}${name ? ` · ${name}` : ''}`,
    shlokOfTotal: (idx: number, total: number, id: string) =>
      `Shlok ${idx} of ${total} · BG ${id}`,
    humanChanting: 'Traditional Sanskrit Chanting',
    recordedHuman: 'Traditional Sanskrit chanting',
    combinedChanting: (ch: number, start: number, end: number) =>
      `Combined chanting · Shloks ${ch}.${start}–${ch}.${end}`,
    savedOffline: 'Saved for offline',
    englishMeaningHeader: 'English Meaning · Swami Sivananda',
    hindiMeaningHeader: 'हिन्दी भावार्थ · स्वामी तेजोमयानन्द',
    wordGlossary: (n: number) => `Word-by-Word Meanings (${n} terms)`,
    hideGlossary: 'Hide meanings',
    showGlossary: 'Show meanings',
    reflectionNote: 'Personal Reflection Note',
    savedLocally: 'Note saved',
    noteCleared: 'Note removed',
    notePlaceholder:
      'Write a quiet thought or note on how this shlok speaks to you today...',
    storedPrivately: 'Saved privately to your library',
    saveNote: 'Save Note',
    previous: 'Previous',
    next: 'Next',
    completed: 'Completed',
    markAsRead: 'Mark as Read',
    autoMarkOnNext: 'Auto-mark read on Next',
    swipeHint: 'Swipe left or right to change shlok',
    miniPlayerLabel: (id: string) => `Sanskrit Chanting · BG ${id}`,
    miniPlayerQueueLabel: (label: string, current: number, total: number, id: string) =>
      `${label} · ${current}/${total} · BG ${id}`,
    shareWhatsApp: 'Share Card on WhatsApp',
    copyShlok: 'Copy Shlok',
    copiedShlok: 'Shlok Copied',
    shareTitle: (ch: number, v: number) => `Shrimad Bhagavad Geeta — Chapter ${ch}, Verse ${v}`,
    shareFooter: 'Shared via Geeta Darshan',
    shareCardTitle: 'Share Shlok Card',
    shareCardSubtitle: 'Preview your shlok card before sharing on WhatsApp',
    shareCardStyle: 'Card Style',
    shareCardPrimary: 'Share Card on WhatsApp',
    shareCardDownload: 'Save Card Image',
    shareCardDownloaded: 'Card Saved',
    shareCardTextWhatsApp: 'Send Text on WhatsApp',
    shareCardCaption: (ch: number, v: number, appUrl: string) =>
      `Shrimad Bhagavad Geeta — Chapter ${ch}, Verse ${v}\n\nMay this shlok bring peace and clarity to your day. You are warmly welcome to read all 18 chapters and listen to gentle Sanskrit chanting on Geeta Darshan:\n${appUrl}`,
    shareCardDesktopHint:
      'Your shlok card image is saved and the polite message with the app link has been copied—simply attach the image and paste in WhatsApp.',
    generatingCard: 'Preparing your shlok card...',
  },
  prefs: {
    title: 'Reading Preferences',
    subtitle: 'Saved privately on your device',
    appLanguage: 'App Language · ऐप की भाषा',
    readingStyle: 'Reading Style',
    themeParchment: 'Day',
    themeWarm: 'Warm',
    themeNight: 'Night',
    translationLang: 'Shlok Meaning Language',
    langBoth: 'Both',
    langEnglish: 'English',
    langHindi: 'हिन्दी',
    textSize: 'Text Size',
    studyAids: 'Reading Aids',
    translitTitle: 'Pronunciation Guide',
    translitDesc: 'Show easy-to-read English spelling beneath the Sanskrit',
    wordMeaningTitle: 'Word-by-Word Meanings',
    wordMeaningDesc: 'Keep individual word meanings open as you read',
    browseAllTitle: 'Read Any Chapter Anytime',
    browseAllDesc: 'Explore all 18 chapters freely while still keeping your daily 10-shlok pace',
    sourcesLink: 'Sources & Honorary Mentions',
    offlineNote:
      'All 18 chapters, your bookmarks, notes, and the recitations you have listened to stay safely with you on this device.',
  },
  sources: {
    title: 'Sources & Honorary Mentions',
    subtitle:
      'Gratitude to the scholars, traditional chanters, and open-source GitHub communities preserving the Shrimad Bhagavad Geeta.',
    githubNote:
      'Open-source acknowledgments are also documented in this project’s GitHub README.',
    close: 'Close',
  },
};

const HI: typeof EN = {
  brand: 'गीता दर्शन',
  nav: {
    today: 'आज',
    chapters: 'अध्याय',
    ask: 'गीता से पूछें',
    explore: 'विषय',
    saved: 'संग्रह',
  },
  header: {
    preferences: 'सेटिंग्स',
    installApp: 'ऐप इंस्टॉल करें',
    installIOS: 'iOS पर इंस्टॉल करें',
  },
  offline: {
    banner: 'आप अभी ऑफ़लाइन हैं — सभी 18 अध्याय और आपके सहेजे गए पाठ अब भी उपलब्ध हैं।',
    installPromptTitle: 'गीता दर्शन को अपने होम स्क्रीन पर रखें',
    installPromptDesc:
      'इसे अपने डिवाइस में जोड़ लें ताकि आप बिना इंटरनेट के भी सभी 18 अध्याय पढ़ सकें, अपने नोट्स संजो सकें और पाठ सुन सकें।',
    installPromptCta: 'ऑफ़लाइन ऐप इंस्टॉल करें',
    installPromptGuideCta: 'इंस्टॉल कैसे करें',
    dismissPrompt: 'सूचना बंद करें',
    iosTitle: 'iPhone या iPad पर इंस्टॉल करें',
    iosSubtitle: 'बिना इंटरनेट के भी कभी भी शांति से पढ़ने के लिए गीता दर्शन को अपने होम स्क्रीन पर जोड़ें।',
    iosStep1: 'Safari के नीचे वाले बार में (या iPad / Chrome में ऊपर दाईं ओर) Share आइकन पर टैप करें।',
    iosStep2: 'शेयर मेन्यू में नीचे स्क्रॉल करें और Add to Home Screen चुनें।',
    iosStep3: 'सभी 18 अध्यायों को अपने होम स्क्रीन पर रखने के लिए ऊपर दाईं ओर Add दबाएँ।',
    iosTip: 'सुझाव: यदि यह लिंक WhatsApp या किसी अन्य ऐप में खुला है, तो पहले “Open in Safari” चुनें।',
    androidGuideTitle: 'गीता दर्शन को अपने डिवाइस में जोड़ें',
    androidStep1: 'ब्राउज़र के ऊपर दाईं ओर मेन्यू (⋮) पर टैप करें।',
    androidStep2: 'Install app या Add to Home screen चुनें।',
    androidStep3: 'पुष्टि करें — अब आप बिना इंटरनेट के भी कभी भी गीता दर्शन खोल सकते हैं।',
    desktopStep1: 'ब्राउज़र के एड्रेस बार में Install आइकन (या ब्राउज़र मेन्यू) पर क्लिक करें।',
    desktopStep2: 'Install Geeta Darshan चुनें।',
    desktopStep3: 'अब इसे सीधे अपने डेस्कटॉप से कभी भी शांति से पढ़ें।',
    iframeTitle: 'इंस्टॉल करने के लिए ब्राउज़र टैब में खोलें',
    iframeStep1: 'सीधे इंस्टॉल करने के लिए ऐप को उसके अपने ब्राउज़र टैब में खोलना आवश्यक है।',
    iframeStep2: 'कृपया ऐप लिंक को सीधे Chrome, Edge या Safari टैब में खोलें और “ऑफ़लाइन ऐप इंस्टॉल करें” दबाएँ।',
    gotIt: 'समझ गया',
  },
  loading: {
    archive: 'श्रीमद्भगवद्गीता के सभी 18 अध्याय खुल रहे हैं...',
    errorTitle: 'ग्रंथ संग्रह लोड नहीं हो सका',
    retry: 'पुनः प्रयास करें',
  },
  footer: {
    credits: 'स्रोत एवं आभार',
    themeButton: 'पठन शैली एवं भाषा',
    tagline: 'गीता दर्शन · श्रीमद्भगवद्गीता',
  },
  today: {
    dayMeta: (day: number, start: number, end: number, countdown: string) =>
      `दिन ${day} / 70 · श्लोक ${start}–${end} खुले हैं · अगला समूह ${countdown || '24h'} में`,
    heroTitle: 'आज के १० शांत भगवद्गीता श्लोक',
    heroSubtitle:
      'प्रतिदिन कुछ शांत क्षण श्रीमद्भगवद्गीता के १० श्लोकों के साथ बिताएँ — मूल संस्कृत पढ़ें, मधुर सस्वर पाठ सुनें और सरल हिन्दी व अंग्रेज़ी भावार्थ पर चिंतन करें।',
    continueShlok: (id: string) => `श्लोक ${id} आगे पढ़ें`,
    beginShlok: (id: string) => `श्लोक ${id} से प्रारंभ करें`,
    askLifeQuestion: 'अपनी समस्या पर गीता से पूछें',
    upNext: (ch: number, name: string) => `अगला श्लोक · अध्याय ${ch} · ${name}`,
    todaysProgress: 'आज की प्रगति',
    shloksReadToday: 'आज पढ़े गए श्लोक',
    readingStreak: 'स्वाध्याय श्रृंखला',
    bestStreak: (d: number) => `सर्वश्रेष्ठ श्रृंखला ${d} दिन`,
    gitaCompletion: 'गीता पूर्णता',
    unlockAccessMode: 'अध्ययन मोड',
    modeTenPerDay: '१०/दिन',
    modeBrowseAll: 'सभी अध्याय',
    deckTitle: 'आज के १० उपलब्ध श्लोक',
    deckSubtitle: (day: number, start: number, end: number) =>
      `दिन ${day} · श्लोक ${start} से ${end} · पढ़ने, सुनने और चिंतन के लिए अपनी सुविधानुसार किसी भी श्लोक पर टैप करें।`,
    themeAndText: 'शैली व भाषा',
    unlockNextEarly: 'अगले १० श्लोक खोलें',
    shlokRowMeta: (idx: number, ch: number, v: number, chName: string, isRead: boolean) =>
      `श्लोक ${idx} · अध्याय ${ch}, श्लोक ${v}${chName ? ` · ${chName}` : ''}${isRead ? ' · पूर्ण' : ''}`,
    listen: 'सुनें',
    playing: 'चल रहा है',
    midnightNotice: (countdown: string) =>
      `आपके अगले १० श्लोक मध्यरात्रि को (${countdown || 'शीघ्र'} में) तैयार मिलेंगे।`,
    advanceDay: (nextDay: number) => `अभी दिन ${nextDay} खोलें`,
    pastDayDeckTitle: (day: number) => `दिन ${day} के उपलब्ध श्लोक`,
    prevBatch: 'पिछले १०',
    nextBatch: 'अगले १०',
    dayOption: (day: number, start: number, end: number) => `दिन ${day} · श्लोक ${start}–${end}`,
    dayOptionWithProgress: (
      day: number,
      start: number,
      end: number,
      readCount: number,
      batchTotal: number,
    ) =>
      readCount >= batchTotal && batchTotal > 0
        ? `दिन ${day} · ${start}–${end} · ✓ पूर्ण`
        : `दिन ${day} · ${start}–${end} (${readCount}/${batchTotal} पूर्ण)`,
    jumpToLatest: (day: number) => `नवीनतम (दिन ${day})`,
    viewingDayLabel: 'उपलब्ध दिन चुनें',
    playAllBatch: (count: number) => `सभी ${count} सुनें`,
    pauseAllBatch: (current: number, total: number) => `चल रहा है ${current}/${total}`,
    queueLabel: (day: number) => `दिन ${day}`,
    resumeLastShlok: (id: string, ch: number) => `श्लोक ${id} से आगे पढ़ें · अध्याय ${ch}`,
  },
  chapters: {
    kicker: (count: number) => `18 अध्याय · ${count} श्लोक · कभी भी पढ़ने के लिए उपलब्ध`,
    title: 'अध्याय एवं श्लोक खोज',
    tenPerDayOpen: (n: number) => `१०/दिन (${n} खुले)`,
    browseAll: 'सभी अध्याय',
    searchPlaceholder:
      'हिन्दी, संस्कृत या अंग्रेज़ी में कोई शब्द लिखें, या श्लोक संख्या जैसे 2.47 खोजें...',
    trySearching: 'ये शब्द खोजें:',
    noMatches: (q: string) => `"${q}" से कोई श्लोक नहीं मिला`,
    showingMatches: (n: number, capped: boolean) =>
      `${n}${capped ? '+' : ''} संबंधित श्लोक मिले`,
    backToChapters: 'अध्यायों पर लौटें',
    noMatchesTitle: 'कोई मेल खाता श्लोक नहीं मिला',
    noMatchesHint:
      'कृपया कोई सरल शब्द जैसे कर्म, शांति, योग या मन लिखें — या श्लोक संख्या 2.47 खोजें।',
    allChapters: 'सभी 18 अध्याय',
    chapterMeta: (num: number, count: number, read: number) =>
      `अध्याय ${num} · ${count} श्लोक · ${read} पढ़े गए`,
    chapterCardHeader: (num: string, count: number) => `अध्याय ${num} · ${count} श्लोक`,
    readOfTotal: (r: number, t: number) => `${t} में से ${r} पढ़े`,
    unlockedOfTotal: (u: number, t: number) => `${u}/${t} उपलब्ध`,
    verseLabel: (ch: number, v: number) => `श्लोक ${ch}.${v}`,
    readTag: 'पूर्ण',
    unlocksOnDay: (day: number) => `दिन ${day} को खुलेगा`,
    scheduledDaily: 'आपके दैनिक १०-श्लोक क्रम में निर्धारित',
    lockedTapHint: '१०/दिन मोड में बंद (पढ़ने के लिए टैप करें)',
  },
  ask: {
    kicker: 'शांत चिंतन · गीता से मार्गदर्शन',
    title: 'श्रीमद्भगवद्गीता से पूछें',
    subtitle:
      'मन की कोई भी दुविधा, चिंता या कठिन निर्णय हिन्दी या अंग्रेज़ी में लिखकर या बोलकर साझा करें। हम उसे सौम्यता से समझकर प्रासंगिक गीता श्लोकों और सरल मार्गदर्शन से उत्तर देंगे।',
    placeholder:
      'अपना प्रश्न यहाँ लिखें, या “बोलकर पूछें” दबाकर हिन्दी / अंग्रेज़ी में साझा करें...',
    speakButton: 'बोलकर पूछें',
    stopRecording: 'रिकॉर्डिंग रोकें',
    transcribing: 'आपके शब्द समझे जा रहे हैं...',
    recordingHint: (sec: number) => `सुन रहे हैं (${sec} सेकंड) — बोलने के बाद रोकें दबाएँ`,
    micPermissionError:
      'बोलकर पूछने के लिए कृपया ब्राउज़र में माइक की अनुमति दें, या आप सहजता से अपना प्रश्न लिख सकते हैं।',
    micUnsupportedError:
      'इस ब्राउज़र में वॉइस सुविधा उपलब्ध नहीं है — कृपया अपना प्रश्न यहाँ लिखें।',
    offlineHint: 'आप अभी ऑफ़लाइन हैं — नीचे सहेजे गए मार्गदर्शन अब भी पढ़े जा सकते हैं।',
    savedLocallyHint: 'प्रति घंटे एक नया व्यक्तिगत प्रश्न · आपके डिवाइस में निजी रूप से सहेजा जाता है।',
    submit: 'गीता मार्गदर्शन प्राप्त करें',
    submitting: 'चिंतन हो रहा है...',
    commonDilemmas: 'कुछ सामान्य जीवन प्रश्न',
    rootConflict: 'मूल भाव',
    yourQuestion: 'आपका प्रश्न:',
    step1: '01. गीता की दृष्टि से आपकी परिस्थिति',
    insightLabel: (n: number) => `दृष्टि 0${n}`,
    step2: '02. प्रासंगिक भगवद्गीता श्लोक',
    verseRef: (ch: number, v: number) => `भगवद्गीता · अध्याय ${ch}, श्लोक ${v}`,
    readShlok: 'पूरा श्लोक पढ़ें',
    step3: '03. श्लोकों के अनुसार व्यावहारिक मार्गदर्शन',
    contemplation: 'शांत चिंतन प्रश्न',
    previousQuestions: (n: number) => `पिछले प्रश्न (${n})`,
    shortError: 'कृपया अपने मन की बात कुछ शब्दों में साझा करें।',
    tooLongError: 'कृपया अपना प्रश्न 600 अक्षरों के भीतर रखें।',
    hourLimitError: (mins: number) =>
      `गीता दर्शन को सभी के लिए निःशुल्क बनाए रखने हेतु प्रति घंटे एक नया व्यक्तिगत प्रश्न पूछा जा सकता है। कृपया लगभग ${mins} मिनट बाद पुनः प्रयास करें — तब तक नीचे दिए श्लोक आपके लिए सहायक हो सकते हैं।`,
    dayLimitError:
      'आप आज के व्यक्तिगत प्रश्नों की सीमा पूरी कर चुके हैं। कृपया कल पुनः पधारें — तब तक नीचे दिए श्लोक पढ़ सकते हैं।',
    voiceLimitError: (mins: number) =>
      `वॉइस सुविधा लगभग ${mins} मिनट के लिए विराम पर है। आप तब तक अपना प्रश्न सहजता से यहाँ लिख सकते हैं।`,
    busyError:
      'इस समय अनेक पाठक गीता से मार्गदर्शन ले रहे हैं। कृपया कुछ क्षण बाद पुनः प्रयास करें — तब तक आप नीचे दिए संबंधित श्लोक तुरंत पढ़ सकते हैं।',
    offlineError:
      'नया प्रश्न पूछने के लिए कृपया इंटरनेट से जुड़ें — आपके पिछले मार्गदर्शन और संबंधित श्लोक नीचे उपलब्ध हैं।',
    fallbackHeading: 'अभी पढ़ने के लिए प्रासंगिक श्लोक',
    fallbackSubtext: 'आपके डिवाइस पर उपलब्ध भगवद्गीता संग्रह से सीधे चयनित:',
    reflectionDisclaimer:
      '“गीता से पूछें” श्रीमद्भगवद्गीता पर आधारित शांत आध्यात्मिक चिंतन है; यह किसी चिकित्सीय, कानूनी या आपातकालीन परामर्श का विकल्प नहीं है।',
  },
  explore: {
    kicker: '8 जीवन विषय · कालजयी मार्गदर्शन',
    title: 'मनोभाव एवं जीवन-विषय',
    subtitle:
      'आज आपका मन जिस भी भाव से गुज़र रहा हो — शांति, कर्म, चिंता, क्रोध या धैर्य — यहाँ उससे जुड़े गीता के प्रेरणादायी श्लोक पढ़ें।',
    allTopics: 'सभी मनोभाव एवं विषय',
    curatedCount: (n: number) => `${n} चयनित श्लोक`,
    keyVerses: 'प्रमुख श्लोक:',
    exploreCta: 'देखें',
    shloksSuffix: 'श्लोक',
  },
  saved: {
    meta: (read: number, total: number, streak: number) =>
      `${read} / ${total} श्लोक पढ़े · ${streak} दिन की श्रृंखला`,
    title: 'व्यक्तिगत संग्रह एवं रिमाइंडर',
    tabBookmarks: (n: number) => `बुकमार्क (${n})`,
    tabNotes: (n: number) => `नोट्स (${n})`,
    tabQa: (n: number) => `प्रश्नोत्तर (${n})`,
    tabReminders: 'रिमाइंडर',
    tabSources: 'स्रोत एवं आभार',
    emptyBookmarksTitle: 'अभी कोई बुकमार्क नहीं है',
    emptyBookmarksDesc:
      'मनपसंद श्लोकों को संजोने के लिए किसी भी श्लोक पर बुकमार्क आइकन दबाएँ।',
    hasNote: 'व्यक्तिगत नोट सहेजा गया',
    emptyNotesTitle: 'आपकी चिंतन डायरी अभी खाली है',
    emptyNotesDesc: 'जब भी मन हो, किसी भी श्लोक को खोलकर अपने विचार और नोट्स लिखें।',
    emptyQaTitle: 'अभी कोई सहेजा गया मार्गदर्शन नहीं है',
    emptyQaDesc:
      'जब भी आप ‘गीता से पूछें’ में कोई प्रश्न पूछेंगे, आपका मार्गदर्शन यहाँ सुरक्षित रहेगा जिसे आप कभी भी फिर पढ़ सकेंगे।',
    openAskGita: 'गीता से पूछें खोलें',
    readBg: (id: string) => `श्लोक ${id} पढ़ें`,
    reminderTitle: 'दैनिक स्वाध्याय रिमाइंडर',
    reminderDesc: 'आज के १० भगवद्गीता श्लोक पढ़ने के लिए अपनी पसंदीदा शांत वेला चुनें।',
    reminderOn: 'इन-ऐप सूचना चालू',
    enablePush: 'इन-ऐप सूचना चालू करें',
    preferredTime: 'दैनिक समय चुनें',
    testNotification: 'परीक्षण सूचना भेजें',
    phoneAlarmTitle: 'ऐप बंद होने व ऑफ़लाइन होने पर भी काम करता है',
    phoneAlarmDesc:
      'अपने फ़ोन कैलेंडर में दैनिक रिमाइंडर जोड़ें — सूचना पर टैप करके सीधे आज के १० श्लोकों पर लौटें।',
    addGoogleCalendar: 'Google कैलेंडर में जोड़ें',
    addCalendar: 'Apple / फ़ोन कैलेंडर (.ics)',
    inAppTitle: 'इन-ऐप सूचना (जब ऐप खुला हो)',
    permissionStatus: '',
    reminderNote:
      'इन-ऐप सूचना तब दिखाई देती है जब गीता दर्शन खुला हो। ऐप बंद होने पर भी समय पर याद दिलाने के लिए ऊपर दिए Google या फ़ोन कैलेंडर का उपयोग करें।',
    presets: [
      {label: 'प्रातः 06:30', time: '06:30'},
      {label: 'सुबह 08:00', time: '08:00'},
      {label: 'दोपहर 13:00', time: '13:00'},
      {label: 'रात्रि 21:00', time: '21:00'},
    ],
  },
  reader: {
    chapterVerse: (ch: number, v: number, name: string) =>
      `अध्याय ${ch} · श्लोक ${v}${name ? ` · ${name}` : ''}`,
    shlokOfTotal: (idx: number, total: number, id: string) =>
      `श्लोक ${idx} / ${total} · गीता ${id}`,
    humanChanting: 'पारंपरिक संस्कृत सस्वर पाठ',
    recordedHuman: 'पारंपरिक संस्कृत सस्वर पाठ',
    combinedChanting: (ch: number, start: number, end: number) =>
      `संयुक्त सस्वर पाठ · श्लोक ${ch}.${start}–${ch}.${end}`,
    savedOffline: 'ऑफ़लाइन उपलब्ध',
    englishMeaningHeader: 'English Meaning · Swami Sivananda',
    hindiMeaningHeader: 'हिन्दी भावार्थ · स्वामी तेजोमयानन्द',
    wordGlossary: (n: number) => `शब्दार्थ (${n} पद)`,
    hideGlossary: 'शब्दार्थ छिपाएँ',
    showGlossary: 'शब्दार्थ देखें',
    reflectionNote: 'व्यक्तिगत चिंतन नोट',
    savedLocally: 'नोट सहेजा गया',
    noteCleared: 'नोट हटाया गया',
    notePlaceholder: 'आज यह श्लोक आपके मन को कैसे छूता है, यहाँ एक शांत विचार लिखें...',
    storedPrivately: 'आपके व्यक्तिगत संग्रह में सुरक्षित रहता है',
    saveNote: 'नोट सहेजें',
    previous: 'पिछला',
    next: 'अगला',
    completed: 'पूर्ण हुआ',
    markAsRead: 'पढ़ा हुआ चिह्नित करें',
    autoMarkOnNext: 'अगले श्लोक पर स्वतः पूर्ण मानें',
    swipeHint: 'अगले/पिछले श्लोक के लिए बाएँ या दाएँ स्वाइप करें',
    miniPlayerLabel: (id: string) => `संस्कृत सस्वर पाठ · श्लोक ${id}`,
    miniPlayerQueueLabel: (label: string, current: number, total: number, id: string) =>
      `${label} · ${current}/${total} · श्लोक ${id}`,
    shareWhatsApp: 'WhatsApp पर कार्ड साझा करें',
    copyShlok: 'श्लोक कॉपी करें',
    copiedShlok: 'श्लोक कॉपी हो गया',
    shareTitle: (ch: number, v: number) => `श्रीमद्भगवद्गीता — अध्याय ${ch}, श्लोक ${v}`,
    shareFooter: 'गीता दर्शन से साझा किया गया',
    shareCardTitle: 'श्लोक कार्ड साझा करें',
    shareCardSubtitle: 'WhatsApp पर साझा करने से पहले अपना श्लोक कार्ड देखें',
    shareCardStyle: 'कार्ड शैली',
    shareCardPrimary: 'WhatsApp पर कार्ड साझा करें',
    shareCardDownload: 'कार्ड इमेज सहेजें',
    shareCardDownloaded: 'कार्ड सहेजा गया',
    shareCardTextWhatsApp: 'WhatsApp पर टेक्स्ट भेजें',
    shareCardCaption: (ch: number, v: number, appUrl: string) =>
      `श्रीमद्भगवद्गीता — अध्याय ${ch}, श्लोक ${v}\n\nआशा है यह श्लोक आपके दिन में शांति और स्पष्टता लाए। गीता दर्शन पर सभी 18 अध्याय पढ़ने और मधुर संस्कृत सस्वर पाठ सुनने के लिए सादर आमंत्रण:\n${appUrl}`,
    shareCardDesktopHint:
      'श्लोक कार्ड सहेजा गया है और ऐप लिंक सहित विनम्र संदेश कॉपी हो गया है — कृपया WhatsApp में इमेज जोड़कर संदेश पेस्ट करें।',
    generatingCard: 'आपका श्लोक कार्ड तैयार हो रहा है...',
  },
  prefs: {
    title: 'पठन सेटिंग्स',
    subtitle: 'आपके डिवाइस पर निजी रूप से सहेजी गई',
    appLanguage: 'ऐप की भाषा · App Language',
    readingStyle: 'पठन शैली (रंग)',
    themeParchment: 'दिन (Day)',
    themeWarm: 'सौम्य (Warm)',
    themeNight: 'रात्रि (Night)',
    translationLang: 'श्लोक अर्थ की भाषा',
    langBoth: 'दोनों',
    langEnglish: 'English',
    langHindi: 'हिन्दी',
    textSize: 'अक्षर का आकार',
    studyAids: 'पठन सहायता',
    translitTitle: 'संस्कृत उच्चारण सहायक',
    translitDesc: 'संस्कृत श्लोक के नीचे सरल उच्चारण दिखाएँ',
    wordMeaningTitle: 'शब्द-प्रति-शब्द अर्थ',
    wordMeaningDesc: 'पढ़ते समय प्रत्येक शब्द का अर्थ खुला रखें',
    browseAllTitle: 'कोई भी अध्याय कभी भी पढ़ें',
    browseAllDesc: 'अपना दैनिक १०-श्लोक क्रम बनाए रखते हुए सभी 18 अध्याय स्वतंत्र रूप से पढ़ें',
    sourcesLink: 'स्रोत एवं आभार (GitHub व ग्रंथ संदर्भ)',
    offlineNote:
      'सभी 18 अध्याय, आपके बुकमार्क, नोट्स और सुने गए पाठ आपके डिवाइस पर सुरक्षित रहते हैं।',
  },
  sources: {
    title: 'स्रोत एवं आभार',
    subtitle:
      'श्रीमद्भगवद्गीता के संरक्षण और ओपन-सोर्स वितरण में योगदान देने वाले आचार्यों, सस्वर पाठकों और GitHub समुदायों के प्रति सादर आभार।',
    githubNote: 'सभी ओपन-सोर्स स्रोतों का सम्मानपूर्वक उल्लेख इस प्रोजेक्ट की GitHub README में भी किया गया है।',
    close: 'बंद करें',
  },
};

export function getStrings(locale: UiLocale) {
  return locale === 'hi' ? HI : EN;
}
