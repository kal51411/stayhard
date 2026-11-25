export interface GitaChapterInfo {
  chapterNumber: number;
  versesCount: number;
  sanskritName: string;
  transliteration: string;
  meaningEn: string;
  meaningHi: string;
  summaryEn: string;
}

export interface GitaVerse {
  chapter: number;
  verse: number;
  slok: string;
  transliteration: string;
  english: string;
  englishAuthor: string;
  purport?: string;
  hindi: string;
  hindiAuthor: string;
}

export interface GitaReadingProgress {
  lastChapter: number;
  lastStartVerse: number;
  bookmarks: Array<{ chapter: number; verse: number; snippet: string }>;
  chaptersCompleted: number[];
}

const GITA_PROGRESS_KEY = 'stayhard.gitaProgress.v1';
const GITA_CACHE_PREFIX = 'stayhard.gitaCache.v1.';

export const GITA_CHAPTERS: GitaChapterInfo[] = [
  {
    chapterNumber: 1,
    versesCount: 47,
    sanskritName: 'अर्जुनविषादयोग',
    transliteration: 'Arjuna Viṣāda Yoga',
    meaningEn: "Arjuna's Dilemma",
    meaningHi: 'अर्जुन विषाद योग',
    summaryEn:
      'On the battlefield of Kurukshetra, Arjuna faces emotional overwhelm and inner conflict before Krishna steps in as his guide.',
  },
  {
    chapterNumber: 2,
    versesCount: 72,
    sanskritName: 'सांख्ययोग',
    transliteration: 'Sāṅkhya Yoga',
    meaningEn: 'The Yoga of Clarity & Equanimity',
    meaningHi: 'सांख्य योग',
    summaryEn:
      'Krishna teaches Karma Yoga, detachment from fleeting impulses, and how steady self-discipline anchors a calm mind.',
  },
  {
    chapterNumber: 3,
    versesCount: 43,
    sanskritName: 'कर्मयोग',
    transliteration: 'Karma Yoga',
    meaningEn: 'Path of Disciplined Action',
    meaningHi: 'कर्म योग',
    summaryEn:
      'How right daily action without craving immediate gratification conquers restlessness and builds character.',
  },
  {
    chapterNumber: 4,
    versesCount: 42,
    sanskritName: 'ज्ञानकर्मसंन्यासयोग',
    transliteration: 'Jñāna Karma Sannyāsa Yoga',
    meaningEn: 'Wisdom in Action',
    meaningHi: 'ज्ञान कर्म संन्यास योग',
    summaryEn:
      'Transforming daily duties into mindful practice, burning impulses in the fire of awareness.',
  },
  {
    chapterNumber: 5,
    versesCount: 29,
    sanskritName: 'कर्मसंन्यासयोग',
    transliteration: 'Karma Sannyāsa Yoga',
    meaningEn: 'Renunciation of Craving',
    meaningHi: 'कर्म संन्यास योग',
    summaryEn:
      'Inner freedom comes not from escaping life, but from staying steady amidst sensory distractions.',
  },
  {
    chapterNumber: 6,
    versesCount: 47,
    sanskritName: 'आत्मसंयमयोग',
    transliteration: 'Dhyāna Yoga',
    meaningEn: 'Self-Mastery & Meditation',
    meaningHi: 'ध्यान योग',
    summaryEn:
      'The mind is your best friend when disciplined and your toughest rival when untamed—mastered through steady practice.',
  },
  {
    chapterNumber: 7,
    versesCount: 30,
    sanskritName: 'ज्ञानविज्ञानयोग',
    transliteration: 'Jñāna Vijñāna Yoga',
    meaningEn: 'Knowledge & Realization',
    meaningHi: 'ज्ञान विज्ञान योग',
    summaryEn:
      'Understanding higher purpose beyond surface habits, developing clarity and resilience.',
  },
  {
    chapterNumber: 8,
    versesCount: 28,
    sanskritName: 'अक्षरब्रह्मयोग',
    transliteration: 'Akṣara Brahma Yoga',
    meaningEn: 'Steadfast Focus',
    meaningHi: 'अक्षर ब्रह्म योग',
    summaryEn:
      'Whatever you remember consistently shapes who you become; daily repetition rewires awareness.',
  },
  {
    chapterNumber: 9,
    versesCount: 34,
    sanskritName: 'राजविद्याराजगुह्ययोग',
    transliteration: 'Rāja Vidyā Yoga',
    meaningEn: 'Sovereign Wisdom',
    meaningHi: 'राजविद्या योग',
    summaryEn:
      'Direct, accessible truth that sustains anyone who commits honestly without self-condemnation.',
  },
  {
    chapterNumber: 10,
    versesCount: 42,
    sanskritName: 'विभूतियोग',
    transliteration: 'Vibhūti Yoga',
    meaningEn: 'Excellence & Glory',
    meaningHi: 'विभूति योग',
    summaryEn:
      'Recognizing strength, willpower, patience, and stillness in every disciplined quality.',
  },
  {
    chapterNumber: 11,
    versesCount: 55,
    sanskritName: 'विश्वरूपदर्शनयोग',
    transliteration: 'Viśvarūpa Darśana Yoga',
    meaningEn: 'The Universal Vision',
    meaningHi: 'विश्वरूप दर्शन योग',
    summaryEn:
      'Stepping back from narrow personal anxiety to see the vast scale of time and courage.',
  },
  {
    chapterNumber: 12,
    versesCount: 20,
    sanskritName: 'भक्तियोग',
    transliteration: 'Bhakti Yoga',
    meaningEn: 'Devotion & Steadiness',
    meaningHi: 'भक्ति योग',
    summaryEn:
      'Qualities of a steady seeker: compassionate, non-reactive, balanced in praise and setback.',
  },
  {
    chapterNumber: 13,
    versesCount: 35,
    sanskritName: 'क्षेत्रक्षेत्रज्ञविभागयोग',
    transliteration: 'Kṣetra Kṣetrajña Vibhāga Yoga',
    meaningEn: 'The Witness & The Body',
    meaningHi: 'क्षेत्र-क्षेत्रज्ञ विभाग योग',
    summaryEn:
      'Separating momentary physical urges from the calm observer within you.',
  },
  {
    chapterNumber: 14,
    versesCount: 27,
    sanskritName: 'गुणत्रयविभागयोग',
    transliteration: 'Guṇatraya Vibhāga Yoga',
    meaningEn: 'Mastery Over Energy Modes',
    meaningHi: 'गुणत्रय विभाग योग',
    summaryEn:
      'Spotting inertia (Tamas), restless craving (Rajas), and calm clarity (Sattva) in your daily habits.',
  },
  {
    chapterNumber: 15,
    versesCount: 20,
    sanskritName: 'पुरुषोत्तमयोग',
    transliteration: 'Puruṣottama Yoga',
    meaningEn: 'Uprooting Attachment',
    meaningHi: 'पुरुषोत्तम योग',
    summaryEn:
      'Cutting the roots of compulsive attachment with the blade of detachment and clear discernment.',
  },
  {
    chapterNumber: 16,
    versesCount: 24,
    sanskritName: 'दैवासुरसम्पद्विभागयोग',
    transliteration: 'Daivāsura Sampad Vibhāga Yoga',
    meaningEn: 'Virtues vs Impulses',
    meaningHi: 'दैवासुर सम्पद् विभाग योग',
    summaryEn:
      'Guarding the three gates to self-destruction: unchecked desire, anger, and greed—cultivating fearlessness and purity.',
  },
  {
    chapterNumber: 17,
    versesCount: 28,
    sanskritName: 'श्रद्धात्रयविभागयोग',
    transliteration: 'Śraddhātraya Vibhāga Yoga',
    meaningEn: 'Discipline of Food, Speech & Habits',
    meaningHi: 'श्रद्धात्रय विभाग योग',
    summaryEn:
      'How pure nutrition, calm speech, and daily austerity strengthen mental steadiness.',
  },
  {
    chapterNumber: 18,
    versesCount: 78,
    sanskritName: 'मोक्षसंन्यासयोग',
    transliteration: 'Mokṣa Sannyāsa Yoga',
    meaningEn: 'Victory & Freedom',
    meaningHi: 'मोक्ष संन्यास योग',
    summaryEn:
      'Synthesis of self-mastery: acting from clarity rather than impulse brings lasting peace and strength.',
  },
];

// Built-in offline fallback highlights so the reader is immediately useful even without network
export const OFFLINE_SAMPLE_VERSES: GitaVerse[] = [
  {
    chapter: 2,
    verse: 47,
    slok: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन |\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ||२-४७||',
    transliteration:
      'karmaṇy-evādhikāras te mā phaleṣu kadācana .\nmā karma-phala-hetur bhūr mā te saṅgo ’stv akarmaṇi ||2-47||',
    english:
      'You have a right to perform your prescribed action alone, never to its fruits. Let not the reward of action be your motive, nor let your attachment be to inaction.',
    englishAuthor: 'Bhagavad Gita 2.47',
    hindi:
      'तुम्हारा अधिकार केवल कर्म करने में है, उसके फलों में कभी नहीं। तुम कर्मफल के हेतु मत बनो और तुम्हारी आसक्ति अकर्म में भी न हो।',
    hindiAuthor: 'Swami Tejomayananda',
  },
  {
    chapter: 2,
    verse: 62,
    slok: 'ध्यायतो विषयान्पुंसः सङ्गस्तेषूपजायते |\nसङ्गात्सञ्जायते कामः कामात्क्रोधोऽभिजायते ||२-६२||',
    transliteration:
      'dhyāyato viṣayān puṁsaḥ saṅgas teṣūpajāyate .\nsaṅgāt sañjāyate kāmaḥ kāmāt krodho ’bhijāyate ||2-62||',
    english:
      'While contemplating sense-objects, attachment to them arises; from attachment springs intense craving, and from thwarted craving arises agitation.',
    englishAuthor: 'Bhagavad Gita 2.62',
    hindi:
      'विषयों का चिन्तन करने से उनमें आसक्ति उत्पन्न होती है; आसक्ति से कामना और कामना में विघ्न पड़ने से क्रोध उत्पन्न होता है।',
    hindiAuthor: 'Swami Tejomayananda',
  },
  {
    chapter: 6,
    verse: 5,
    slok: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत् |\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः ||६-५||',
    transliteration:
      'uddhared ātmanātmānaṁ nātmānam avasādayet .\nātmaiva hy ātmano bandhur ātmaiva ripur ātmanaḥ ||6-5||',
    english:
      'Lift yourself up through your own self-discipline; never degrade yourself. Your mind alone is your truest friend, and your mind alone is your enemy.',
    englishAuthor: 'Bhagavad Gita 6.5',
    hindi:
      'मनुष्य को अपने द्वारा अपना उद्धार करना चाहिए, अपने को पतन में नहीं डालना चाहिए; क्योंकि यह मन ही अपना मित्र है और मन ही शत्रु है।',
    hindiAuthor: 'Swami Tejomayananda',
  },
];

export function loadGitaProgress(): GitaReadingProgress {
  if (typeof window === 'undefined') {
    return {
      lastChapter: 2,
      lastStartVerse: 1,
      bookmarks: [],
      chaptersCompleted: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(GITA_PROGRESS_KEY);
    if (!raw) {
      return {
        lastChapter: 2,
        lastStartVerse: 1,
        bookmarks: [],
        chaptersCompleted: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<GitaReadingProgress>;
    return {
      lastChapter: typeof parsed.lastChapter === 'number' ? parsed.lastChapter : 2,
      lastStartVerse:
        typeof parsed.lastStartVerse === 'number' ? parsed.lastStartVerse : 1,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      chaptersCompleted: Array.isArray(parsed.chaptersCompleted)
        ? parsed.chaptersCompleted
        : [],
    };
  } catch {
    return {
      lastChapter: 2,
      lastStartVerse: 1,
      bookmarks: [],
      chaptersCompleted: [],
    };
  }
}

export function saveGitaProgress(progress: GitaReadingProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GITA_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function getCachedChapterPage(
  chapter: number,
  start: number,
  limit: number
): GitaVerse[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(
      `${GITA_CACHE_PREFIX}${chapter}.${start}.${limit}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GitaVerse[]) : null;
  } catch {
    return null;
  }
}

export function setCachedChapterPage(
  chapter: number,
  start: number,
  limit: number,
  verses: GitaVerse[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${GITA_CACHE_PREFIX}${chapter}.${start}.${limit}`,
      JSON.stringify(verses)
    );
  } catch {
    // ignore storage quota errors
  }
}
