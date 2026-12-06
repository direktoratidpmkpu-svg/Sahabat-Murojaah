import type { AyahData, FeedbackEvent } from '../game/mushafEngine';
import { DAILY_VERSE_REFS } from './dailyVerse';

export const REFLECTIVE_PAUSE_SECONDS = 5;
export const REFLECTIVE_PAUSE_MS = REFLECTIVE_PAUSE_SECONDS * 1000;

export type ReflectionSourceType = 'curated' | 'contextual' | 'translation';

export interface VerseReflectionData {
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  arabicText: string;
  translationId: string;
  theme: string;
  tadabburPoint: string;
  sourceType: ReflectionSourceType;
  referenceLabel: string;
  kemenagUrl: string;
}

interface CuratedReflectionEntry {
  theme: string;
  tadabburPoint: string;
  referenceLabel: string;
}

const CURATED_VERSE_REFLECTIONS: Record<string, CuratedReflectionEntry> = {
  '1:1': {
    theme: 'Mengawali dengan Kasih Sayang Allah',
    tadabburPoint:
      'Setiap langkah baik yang diawali dengan nama Allah Ar-Rahman dan Ar-Rahim bernilai ibadah serta membawa ketenangan hati.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Fatihah: 1)',
  },
  '1:2': {
    theme: 'Segala Puji bagi Pemelihara Alam',
    tadabburPoint:
      'Rasa syukur lahir saat kita menyadari seluruh nikmat hidup bersumber dari pemeliharaan Allah atas semesta.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Fatihah: 2)',
  },
  '1:5': {
    theme: 'Ibadah dan Pertolongan Hanya kepada-Nya',
    tadabburPoint:
      'Mengakui kelemahan diri di hadapan Allah membuka pintu pertolongan-Nya dalam ibadah maupun urusan dunia.',
    referenceLabel: 'Tafsir as-Sa’di (QS. Al-Fatihah: 5)',
  },
  '1:6': {
    theme: 'Doa Terpenting Setiap Hari',
    tadabburPoint:
      'Hidayah adalah nikmat terbesar; seorang mukmin selalu memohon bimbingan agar tetap istiqamah di jalan lurus.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Fatihah: 6)',
  },
  '90:1': {
    theme: 'Kemuliaan Negeri Haram Makkah',
    tadabburPoint:
      'Allah bersumpah dengan kota Makkah yang mulia untuk menegaskan pesan penting tentang hakikat perjuangan hidup manusia.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Balad: 1)',
  },
  '90:2': {
    theme: 'Kedudukan Mulia Rasulullah ﷺ',
    tadabburPoint:
      'Kehadiran Nabi ﷺ di Makkah menambah kemuliaan kota tersebut sekaligus menjadi teladan keteguhan dalam dakwah.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Balad: 2)',
  },
  '90:3': {
    theme: 'Ikatan Generasi dan Amanah',
    tadabburPoint:
      'Sumpah dengan orang tua dan keturunannya mengingatkan bahwa setiap generasi memikul amanah iman dan kebaikan.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Balad: 3)',
  },
  '90:4': {
    theme: 'Hidup adalah Medan Perjuangan',
    tadabburPoint:
      'Lelah dan ujian adalah sunnatullah di dunia; ketenangan sejati tumbuh saat perjuangan diarahkan untuk meraih ridha Allah.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Balad: 4)',
  },
  '97:1': {
    theme: 'Kemuliaan Malam Turunnya Al-Qur’an',
    tadabburPoint:
      'Al-Qur’an diturunkan pada malam paling mulia—menjadi pengingat betapa agung nilai waktu yang diisi bersama Kalamullah.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Qadr: 1)',
  },
  '97:3': {
    theme: 'Keberkahan Lailatulqadar',
    tadabburPoint:
      'Satu malam penuh ketaatan dapat melampaui seribu bulan—Allah melimpahkan peluang pahala besar bagi hamba yang bersungguh-sungguh.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Qadr: 3)',
  },
  '103:1': {
    theme: 'Berharganya Waktu yang Terus Berjalan',
    tadabburPoint:
      'Allah bersumpah demi masa agar kita menjaga setiap detik umur dari kelalaian sebelum kesempatan berlalu.',
    referenceLabel: 'Tafsir as-Sa’di (QS. Al-Asr: 1)',
  },
  '103:2': {
    theme: 'Peringatan dari Kerugian Hidup',
    tadabburPoint:
      'Tanpa arah iman dan amal baik, waktu manusia mudah habis tanpa meninggalkan bekal abadi.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Asr: 2)',
  },
  '103:3': {
    theme: 'Empat Pilar Keselamatan',
    tadabburPoint:
      'Iman, amal saleh, saling menasihati dalam kebenaran, dan kesabaran adalah kunci agar hidup penuh berkah.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Asr: 3)',
  },
  '108:1': {
    theme: 'Nikmat yang Melimpah',
    tadabburPoint:
      'Ketika hati terasa sempit, ingatlah bahwa nikmat Allah kepada kita selalu jauh lebih luas daripada yang sanggup dihitung.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Kautsar: 1)',
  },
  '108:2': {
    theme: 'Wujud Syukur dengan Salat dan Pengorbanan',
    tadabburPoint:
      'Syukur sejati tidak berhenti di lisan, melainkan nyata dalam kekhusyukan salat dan keikhlasan berbagi.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Kautsar: 2)',
  },
  '112:1': {
    theme: 'Kemurnian Tauhid kepada Allah Yang Esa',
    tadabburPoint:
      'Keesaan Allah membebaskan hati dari ketergantungan kepada makhluk dan menenangkan jiwa dalam tawakal.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. Al-Ikhlas: 1)',
  },
  '112:2': {
    theme: 'Allah Tempat Bergantung Segala Sesuatu',
    tadabburPoint:
      'As-Samad berarti Allah Maha Sempurna dan menjadi satu-satunya tempat kembali seluruh harapan serta kebutuhan kita.',
    referenceLabel: 'Tafsir as-Sa’di (QS. Al-Ikhlas: 2)',
  },
  '113:1': {
    theme: 'Berlindung kepada Penguasa Subuh',
    tadabburPoint:
      'Sebagaimana Allah mampu membelah gelap malam dengan cahaya fajar, Dia pula yang kuasa menyingkap setiap kesulitan kita.',
    referenceLabel: 'Tafsir Ringkas Kemenag RI (QS. Al-Falaq: 1)',
  },
  '114:1': {
    theme: 'Perlindungan kepada Pemelihara Manusia',
    tadabburPoint:
      'Memohon perlindungan kepada Allah menjaga hati dari bisikan waswas dan menguatkan ketenangan batin.',
    referenceLabel: 'Tafsir Ibnu Katsir (QS. An-Nas: 1)',
  },
};

interface ContextualThemeRule {
  pattern: RegExp;
  theme: string;
  tadabburPoint: string;
}

const CONTEXTUAL_THEME_RULES: readonly ContextualThemeRule[] = [
  {
    pattern: /\b(sabar|bersabar|kesabaran|tabah)\b/i,
    theme: 'Buah Indah dari Kesabaran',
    tadabburPoint:
      'Kesabaran menjaga hati tetap tenang di tengah ujian dan menjadi sebab turunnya pertolongan Allah.',
  },
  {
    pattern: /\b(ampun|mengampuni|pengampun|taubat|bertobat|rahmat|penyayang|pengasih)\b/i,
    theme: 'Luasnya Rahmat dan Ampunan Allah',
    tadabburPoint:
      'Rahmat Allah selalu lebih luas dari kekhilafan kita—perbanyak istighfar dengan hati penuh harap.',
  },
  {
    pattern: /\b(syukur|bersyukur|nikmat|karunia|anugerah)\b/i,
    theme: 'Menjaga Hati dengan Syukur',
    tadabburPoint:
      'Mengakui nikmat Allah sekecil apa pun akan menumbuhkan rasa cukup dan mengundang tambahan keberkahan.',
  },
  {
    pattern: /\b(salat|sembahyang|sujud|rukuk|berdoa|doa|zikir|mengingat allah|bertasbih)\b/i,
    theme: 'Ketenangan dalam Ibadah & Zikir',
    tadabburPoint:
      'Menghadirkan hati saat beribadah dan berzikir menjadi sumber ketenteraman terdalam bagi jiwa.',
  },
  {
    pattern: /\b(infak|sedekah|zakat|fakir|miskin|yatim|memberi makan|dermawan|harta)\b/i,
    theme: 'Keberkahan Berbagi dan Peduli',
    tadabburPoint:
      'Kepedulian kepada sesama, terutama kaum lemah dan anak yatim, menyucikan harta sekaligus melembutkan hati.',
  },
  {
    pattern: /\b(ilmu|membaca|pena|akal|berpikir|merenung|pelajaran|tanda-tanda)\b/i,
    theme: 'Cahaya Ilmu dan Tadabbur',
    tadabburPoint:
      'Al-Qur’an mengajak kita terus belajar dan merenung agar ilmu yang dimiliki menumbuhkan rasa takut dan cinta kepada Allah.',
  },
  {
    pattern: /\b(iman|beriman|amal saleh|kebaikan|bertakwa|takwa|taat|petunjuk|hidayah)\b/i,
    theme: 'Istiqamah dalam Iman & Amal Saleh',
    tadabburPoint:
      'Iman yang kuat selalu membuahkan amal nyata; jaga konsistensi kebaikan meski dimulai dari langkah kecil.',
  },
  {
    pattern: /\b(surga|kenikmatan|ridha|beruntung|bahagia|keselamatan)\b/i,
    theme: 'Harapan akan Balasan Terbaik',
    tadabburPoint:
      'Janji balasan terbaik di sisi Allah menjadi penyemangat agar kita tidak lelah berbuat kebajikan.',
  },
  {
    pattern: /\b(neraka|azab|siksa|kiamat|hari akhir|hisab|balasan|timbangan)\b/i,
    theme: 'Muhasabah dan Kesadaran Akhirat',
    tadabburPoint:
      'Mengingat hari pertanggungjawaban mendorong kita lebih jujur, hati-hati dalam ucapan, dan segera memperbaiki diri.',
  },
  {
    pattern: /\b(demi\s+|langit|bumi|matahari|bulan|bintang|malam|siang|gunung|laut|hujan)\b/i,
    theme: 'Kebesaran Allah pada Ciptaan-Nya',
    tadabburPoint:
      'Keteraturan alam semesta adalah tanda nyata kekuasaan Allah yang patut kita renungi dengan rasa kagum dan rendah hati.',
  },
  {
    pattern: /\b(orang tua|ibu|bapak|keluarga|saudara|sesama|adil|jujur|amanah)\b/i,
    theme: 'Akhlak Mulia kepada Sesama',
    tadabburPoint:
      'Keindahan iman tercermin dari kelembutan akhlak, kejujuran, dan baktinya seseorang kepada keluarga serta sesama.',
  },
];

export function buildKemenagAyahUrl(
  surahNumber: number,
  ayahNumber: number
): string {
  return `https://quran.kemenag.go.id/quran/per-ayat/surah/${surahNumber}?from=${ayahNumber}&to=${ayahNumber}`;
}

/**
 * Determines whether a completed step should trigger the 5-second Reflective Mode pause.
 */
export function shouldTriggerReflectivePause(
  reflectiveMode: boolean,
  feedbackType: FeedbackEvent['type'] | undefined
): boolean {
  return Boolean(reflectiveMode) && feedbackType === 'ayah-complete';
}

/**
 * Resolves a brief, context-appropriate translation and tadabbur reflection
 * point for any completed verse across all 114 surahs.
 */
export function buildVerseReflection(
  surahNumber: number,
  surahNameLatin: string,
  ayah: Pick<AyahData, 'numberInSurah' | 'text' | 'translationId'>
): VerseReflectionData {
  const key = `${surahNumber}:${ayah.numberInSurah}`;
  const kemenagUrl = buildKemenagAyahUrl(surahNumber, ayah.numberInSurah);
  const cleanTranslation = (ayah.translationId ?? '').trim();

  // 1. Exact match in Daily Verse scholar-referenced tadabbur catalog
  const dailyMatch = DAILY_VERSE_REFS.find(
    (item) =>
      item.surahNumber === surahNumber && item.ayahNumber === ayah.numberInSurah
  );
  if (dailyMatch) {
    return {
      surahNumber,
      surahNameLatin,
      ayahNumber: ayah.numberInSurah,
      arabicText: ayah.text,
      translationId: cleanTranslation,
      theme: dailyMatch.tadabbur.theme,
      tadabburPoint: dailyMatch.tadabbur.reflection,
      sourceType: 'curated',
      referenceLabel: dailyMatch.tadabbur.tadabburReference,
      kemenagUrl,
    };
  }

  // 2. Exact match in curated core surah reflection dictionary
  const curatedMatch = CURATED_VERSE_REFLECTIONS[key];
  if (curatedMatch) {
    return {
      surahNumber,
      surahNameLatin,
      ayahNumber: ayah.numberInSurah,
      arabicText: ayah.text,
      translationId: cleanTranslation,
      theme: curatedMatch.theme,
      tadabburPoint: curatedMatch.tadabburPoint,
      sourceType: 'curated',
      referenceLabel: curatedMatch.referenceLabel,
      kemenagUrl,
    };
  }

  // 3. Contextual thematic reflection based on the verse's Indonesian translation
  for (const rule of CONTEXTUAL_THEME_RULES) {
    if (cleanTranslation && rule.pattern.test(cleanTranslation)) {
      return {
        surahNumber,
        surahNameLatin,
        ayahNumber: ayah.numberInSurah,
        arabicText: ayah.text,
        translationId: cleanTranslation,
        theme: rule.theme,
        tadabburPoint: rule.tadabburPoint,
        sourceType: 'contextual',
        referenceLabel: `Tadabbur QS. ${surahNameLatin}: ${ayah.numberInSurah}`,
        kemenagUrl,
      };
    }
  }

  // 4. Clean translation-first reflection fallback
  return {
    surahNumber,
    surahNameLatin,
    ayahNumber: ayah.numberInSurah,
    arabicText: ayah.text,
    translationId: cleanTranslation,
    theme: `Meresapi Makna QS. ${surahNameLatin} : ${ayah.numberInSurah}`,
    tadabburPoint:
      'Hentikan sejenak tempo bacaan Anda, resapi makna ayat ini, dan niatkan untuk mengamalkan pesannya hari ini.',
    sourceType: 'translation',
    referenceLabel: `Terjemahan Kemenag RI (QS. ${surahNameLatin}: ${ayah.numberInSurah})`,
    kemenagUrl,
  };
}
