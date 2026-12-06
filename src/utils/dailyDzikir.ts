import { getLocalDateKey } from './dailyStreak';
import {
  formatIndonesianDateFromKey,
  getDailyVerseIndex,
} from './dailyVerse';

export type DzikirTargetOption = 'free' | 3 | 7 | 10 | 33;

export const DZIKIR_TARGET_OPTIONS: readonly DzikirTargetOption[] = [
  'free',
  3,
  7,
  10,
  33,
];

export type DzikirTargetStore = Record<string, DzikirTargetOption>;

export interface DailyDzikirItem {
  id: string;
  title: string;
  arabicText: string;
  transliteration: string;
  meaningId: string;
  surahNumber: number;
  surahNameLatin: string;
  startAyah: number;
  endAyah: number;
  defaultTarget: DzikirTargetOption;
  benefitNote: string;
  kidsSuitable: boolean;
}

export interface DailyDzikir extends DailyDzikirItem {
  dateKey: string;
  formattedDateId: string;
  referenceLabel: string;
  index: number;
  totalCount: number;
}

export interface DzikirCounterStore {
  dateKey: string;
  counts: Record<string, number>;
}

const DZIKIR_COUNTER_STORAGE_KEY = 'alquran_play_dzikir_counts_v1';
const DZIKIR_TARGETS_STORAGE_KEY = 'alquran_play_dzikir_targets_v1';

/**
 * Curated Quran-based dhikr & remembrance phrases (Dzikir dari Al-Qur'an)
 * with authentic default targets ('free' where no specific count is fixed).
 */
export const DAILY_DZIKIR_LIST: readonly DailyDzikirItem[] = [
  {
    id: 'hasbunallah-ali-imran',
    title: 'Dzikir Tawakal & Kecukupan',
    arabicText: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: 'Hasbunallaahu wa ni‘mal-wakiil.',
    meaningId:
      'Cukuplah Allah (menjadi penolong) bagi kami dan Dia sebaik-baik pelindung.',
    surahNumber: 3,
    surahNameLatin: 'Ali ‘Imran',
    startAyah: 173,
    endAyah: 173,
    defaultTarget: 'free',
    benefitNote:
      'Menghadirkan ketenangan jiwa dan sandaran penuh kepada Allah saat menghadapi urusan berat.',
    kidsSuitable: true,
  },
  {
    id: 'dzikir-yunus-anbiya',
    title: 'Tasbih Nabi Yunus a.s.',
    arabicText:
      'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    transliteration:
      'Laa ilaaha illaa anta subhaanaka innii kuntu minazh-zhaalimiin.',
    meaningId:
      'Tidak ada tuhan selain Engkau, Mahasuci Engkau. Sungguh aku termasuk orang-orang yang zalim.',
    surahNumber: 21,
    surahNameLatin: 'Al-Anbiya',
    startAyah: 87,
    endAyah: 87,
    defaultTarget: 'free',
    benefitNote:
      'Dzikir pengakuan tauhid, tasbih, dan istighfar yang melapangkan kesempitan hati.',
    kidsSuitable: true,
  },
  {
    id: 'alhamdulillah-fatihah',
    title: 'Tahmid & Pujian Semesta',
    arabicText: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    transliteration: 'Alhamdu lillaahi rabbil-‘aalamiin.',
    meaningId: 'Segala puji bagi Allah, Tuhan seluruh alam.',
    surahNumber: 1,
    surahNameLatin: 'Al-Fatihah',
    startAyah: 2,
    endAyah: 2,
    defaultTarget: 33,
    benefitNote:
      'Memenuhi hati dengan rasa syukur atas nikmat iman, waktu, dan kesempatan murojaah.',
    kidsSuitable: true,
  },
  {
    id: 'tasbih-saffat',
    title: 'Tasbih Kemuliaan & Keselamatan',
    arabicText:
      'سُبْحَانَ رَبِّكَ رَبِّ الْعِزَّةِ عَمَّا يَصِفُونَ ۝ وَسَلَامٌ عَلَى الْمُرْسَلِينَ ۝ وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    transliteration:
      'Subhaana rabbika rabbil-‘izzati ‘ammaa yashifuun, wa salaamun ‘alal-mursaliin, wal-hamdu lillaahi rabbil-‘aalamiin.',
    meaningId:
      'Mahasuci Tuhanmu, Tuhan Yang Mahaperkasa dari sifat yang mereka katakan. Dan selamat sejahtera bagi para rasul. Dan segala puji bagi Allah Tuhan seluruh alam.',
    surahNumber: 37,
    surahNameLatin: 'As-Saffat',
    startAyah: 180,
    endAyah: 182,
    defaultTarget: 3,
    benefitNote:
      'Bacaan penutup majelis dzikir dan tilawah yang memadukan tasbih, salam, dan tahmid.',
    kidsSuitable: true,
  },
  {
    id: 'hasbiyallah-taubah',
    title: 'Dzikir Peneguh Hati',
    arabicText:
      'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    transliteration:
      'Hasbiyallaahu laa ilaaha illaa huwa, ‘alaihi tawakkaltu wa huwa rabbul-‘arsyil-‘azhiim.',
    meaningId:
      'Cukuplah Allah bagiku; tidak ada tuhan selain Dia. Hanya kepada-Nya aku bertawakal, dan Dia adalah Tuhan yang memiliki ‘Arsy yang agung.',
    surahNumber: 9,
    surahNameLatin: 'At-Taubah',
    startAyah: 129,
    endAyah: 129,
    defaultTarget: 7,
    benefitNote:
      'Amalan pagi dan petang (lazim dibaca 7 kali) yang menguatkan ketergantungan hati kepada Allah.',
    kidsSuitable: true,
  },
  {
    id: 'masyaallah-kahf',
    title: 'Dzikir Syukur atas Nikmat',
    arabicText: 'مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Maa syaa’allaahu laa quwwata illaa billaah.',
    meaningId:
      'Sungguh, atas kehendak Allah semua ini terwujud; tiada kekuatan melainkan dengan pertolongan Allah.',
    surahNumber: 18,
    surahNameLatin: 'Al-Kahf',
    startAyah: 39,
    endAyah: 39,
    defaultTarget: 'free',
    benefitNote:
      'Menjaga hati dari ujub dan mengingatkan bahwa setiap hafalan lancar adalah karunia Allah semata.',
    kidsSuitable: true,
  },
  {
    id: 'istirja-baqarah',
    title: 'Dzikir Kesabaran & Ridha',
    arabicText: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
    transliteration: 'Innaa lillaahi wa innaa ilaihi raaji‘uun.',
    meaningId:
      'Sesungguhnya kami milik Allah dan kepada-Nyalah kami kembali.',
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    startAyah: 156,
    endAyah: 156,
    defaultTarget: 'free',
    benefitNote:
      'Menumbuhkan kelapangan dada dan kesadaran bahwa seluruh kehidupan berada dalam penjagaan-Nya.',
    kidsSuitable: false,
  },
  {
    id: 'tasbih-isra',
    title: 'Tasbih & Kemuliaan Allah',
    arabicText: 'سُبْحَانَ رَبِّنَا إِنْ كَانَ وَعْدُ رَبِّنَا لَمَفْعُولًا',
    transliteration:
      'Subhaana rabbinaa in kaana wa‘du rabbinaa lamaf‘uulaa.',
    meaningId:
      'Mahasuci Tuhan kami; sungguh janji Tuhan kami pasti dipenuhi.',
    surahNumber: 17,
    surahNameLatin: 'Al-Isra',
    startAyah: 108,
    endAyah: 108,
    defaultTarget: 'free',
    benefitNote:
      'Ucapan orang-orang berilmu saat mendengar lantunan ayat Al-Qur’an hingga bertambah kekhusyukannya.',
    kidsSuitable: true,
  },
  {
    id: 'doa-musa-qasas',
    title: 'Dzikir Pengharapan Kebaikan',
    arabicText: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    transliteration: 'Rabbi innii limaa anzalta ilayya min khairin faqiir.',
    meaningId:
      'Ya Tuhanku, sesungguhnya aku sangat memerlukan sesuatu kebaikan yang Engkau turunkan kepadaku.',
    surahNumber: 28,
    surahNameLatin: 'Al-Qasas',
    startAyah: 24,
    endAyah: 24,
    defaultTarget: 'free',
    benefitNote:
      'Dzikir kerendahan hati Nabi Musa a.s. untuk memohon curahan kebaikan dan keberkahan rezeki.',
    kidsSuitable: true,
  },
  {
    id: 'perlindungan-muminun',
    title: 'Dzikir Perlindungan dari Bisikan Buruk',
    arabicText:
      'رَبِّ أَعُوذُ بِكَ مِنْ هَمَزَاتِ الشَّيَاطِينِ ۝ وَأَعُوذُ بِكَ رَبِّ أَنْ يَحْضُرُونِ',
    transliteration:
      'Rabbi a‘uudzu bika min hamazaatisy-syayaathiin, wa a‘uudzu bika rabbi ay-yahdhuruun.',
    meaningId:
      'Ya Tuhanku, aku berlindung kepada-Mu dari bisikan-bisikan setan, dan aku berlindung (pula) kepada-Mu ya Tuhanku agar mereka tidak mendekati aku.',
    surahNumber: 23,
    surahNameLatin: 'Al-Mu’minun',
    startAyah: 97,
    endAyah: 98,
    defaultTarget: 3,
    benefitNote:
      'Memohon kejernihan pikiran dan perlindungan dari gangguan fokus sebelum memulai murojaah.',
    kidsSuitable: true,
  },
];

export function isValidDzikirTargetOption(
  value: unknown
): value is DzikirTargetOption {
  return (
    value === 'free' ||
    value === 3 ||
    value === 7 ||
    value === 10 ||
    value === 33
  );
}

export function formatDzikirTargetLabel(target: DzikirTargetOption): string {
  return target === 'free' ? 'Bebas' : `${target}x`;
}

export function normalizeDzikirTargetStore(input: unknown): DzikirTargetStore {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  const normalized: DzikirTargetStore = {};
  for (const [id, val] of Object.entries(input as Record<string, unknown>)) {
    if (isValidDzikirTargetOption(val)) {
      normalized[id] = val;
    }
  }
  return normalized;
}

export function getEffectiveDzikirTarget(
  dzikir: Pick<DailyDzikirItem, 'id' | 'defaultTarget'>,
  targetStore: DzikirTargetStore
): DzikirTargetOption {
  const custom = targetStore[dzikir.id];
  return isValidDzikirTargetOption(custom) ? custom : dzikir.defaultTarget;
}

export function setDzikirTarget(
  targetStore: DzikirTargetStore,
  dzikirId: string,
  target: DzikirTargetOption
): DzikirTargetStore {
  return {
    ...targetStore,
    [dzikirId]: target,
  };
}

export function loadDzikirTargetStore(): DzikirTargetStore {
  try {
    const raw = localStorage.getItem(DZIKIR_TARGETS_STORAGE_KEY);
    if (!raw) return {};
    return normalizeDzikirTargetStore(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveDzikirTargetStore(store: DzikirTargetStore): void {
  try {
    localStorage.setItem(DZIKIR_TARGETS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage write errors
  }
}

export function formatDzikirReference(item: DailyDzikirItem): string {
  const ayahRange =
    item.startAyah === item.endAyah
      ? `${item.startAyah}`
      : `${item.startAyah}–${item.endAyah}`;
  return `QS. ${item.surahNameLatin} [${item.surahNumber}]: ${ayahRange}`;
}

export function getDailyDzikirCatalog(
  kidsOnly: boolean = false
): readonly DailyDzikirItem[] {
  if (!kidsOnly) return DAILY_DZIKIR_LIST;
  const filtered = DAILY_DZIKIR_LIST.filter((item) => item.kidsSuitable);
  return filtered.length > 0 ? filtered : DAILY_DZIKIR_LIST;
}

export function getDailyDzikir(
  dateKey: string = getLocalDateKey(),
  offset: number = 0,
  kidsOnly: boolean = false
): DailyDzikir {
  const catalog = getDailyDzikirCatalog(kidsOnly);
  const total = catalog.length;
  // Offset by +3 relative to daily verse index so daily items feel varied
  const baseIdx = (getDailyVerseIndex(dateKey, total) + 3) % total;
  const idx = (((baseIdx + offset) % total) + total) % total;
  const item = catalog[idx] ?? catalog[0];

  return {
    ...item,
    dateKey,
    formattedDateId: formatIndonesianDateFromKey(dateKey),
    referenceLabel: formatDzikirReference(item),
    index: idx,
    totalCount: total,
  };
}

export function formatDzikirForClipboard(dzikir: DailyDzikir): string {
  return [
    `${dzikir.title} (${dzikir.referenceLabel})`,
    '',
    dzikir.arabicText,
    dzikir.transliteration,
    `"${dzikir.meaningId}"`,
  ].join('\n');
}

export function normalizeDzikirCounterStore(
  input: unknown,
  todayKey: string = getLocalDateKey()
): DzikirCounterStore {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { dateKey: todayKey, counts: {} };
  }
  const raw = input as Partial<DzikirCounterStore>;
  if (raw.dateKey !== todayKey) {
    // Automatically start a clean daily counter on a new calendar day
    return { dateKey: todayKey, counts: {} };
  }
  const counts: Record<string, number> = {};
  if (raw.counts && typeof raw.counts === 'object' && !Array.isArray(raw.counts)) {
    for (const [id, val] of Object.entries(raw.counts)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        counts[id] = Math.min(9999, Math.floor(val));
      }
    }
  }
  return { dateKey: todayKey, counts };
}

export function incrementDzikirCount(
  store: DzikirCounterStore,
  dzikirId: string,
  todayKey: string = getLocalDateKey()
): DzikirCounterStore {
  const normalized = normalizeDzikirCounterStore(store, todayKey);
  const nextCount = Math.min(9999, (normalized.counts[dzikirId] ?? 0) + 1);
  return {
    dateKey: todayKey,
    counts: {
      ...normalized.counts,
      [dzikirId]: nextCount,
    },
  };
}

export function resetDzikirCount(
  store: DzikirCounterStore,
  dzikirId: string,
  todayKey: string = getLocalDateKey()
): DzikirCounterStore {
  const normalized = normalizeDzikirCounterStore(store, todayKey);
  const nextCounts = { ...normalized.counts };
  delete nextCounts[dzikirId];
  return {
    dateKey: todayKey,
    counts: nextCounts,
  };
}

export function loadDzikirCounterStore(
  todayKey: string = getLocalDateKey()
): DzikirCounterStore {
  try {
    const raw = localStorage.getItem(DZIKIR_COUNTER_STORAGE_KEY);
    if (!raw) return { dateKey: todayKey, counts: {} };
    return normalizeDzikirCounterStore(JSON.parse(raw), todayKey);
  } catch {
    return { dateKey: todayKey, counts: {} };
  }
}

export function saveDzikirCounterStore(store: DzikirCounterStore): void {
  try {
    localStorage.setItem(DZIKIR_COUNTER_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage write errors
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe permissions
  }

  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
