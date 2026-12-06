import { getLocalDateKey } from './dailyStreak';
import {
  formatIndonesianDateFromKey,
  getDailyVerseIndex,
} from './dailyVerse';

export interface DailyDuaItem {
  id: string;
  title: string;
  theme: string;
  arabicText: string;
  transliteration: string;
  meaningId: string;
  peacefulNote: string;
  surahNumber: number;
  surahNameLatin: string;
  startAyah: number;
  endAyah: number;
  kidsSuitable: boolean;
}

export interface DailyDua extends DailyDuaItem {
  dateKey: string;
  formattedDateId: string;
  referenceLabel: string;
  kemenagUrl: string;
  index: number;
  totalCount: number;
}

/**
 * Curated authentic Quranic supplications (Doa-doa dalam Al-Qur'an)
 * designed to offer a calm, spiritually grounded start before murojaah.
 */
export const DAILY_DUA_LIST: readonly DailyDuaItem[] = [
  {
    id: 'lapang-dada-taha',
    title: 'Doa Kelapangan Dada & Kemudahan',
    theme: 'Ketenangan Hati & Kefasihan Lisan',
    arabicText:
      'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي ۝ يَفْقَهُوا قَوْلِي',
    transliteration:
      'Rabbisyrah lii shadrii, wa yassir lii amrii, wahlul ‘uqdatan min lisaanii, yafqahuu qaulii.',
    meaningId:
      'Ya Tuhanku, lapangkanlah dadaku, mudahkanlah untukku urusanku, dan lepaskanlah kekakuan dari lidahku, agar mereka mengerti perkataanku.',
    peacefulNote:
      'Doa Nabi Musa a.s. yang menenangkan hati dan melancarkan lisan sebelum membaca atau menghafal ayat-ayat Allah.',
    surahNumber: 20,
    surahNameLatin: 'Taha',
    startAyah: 25,
    endAyah: 28,
    kidsSuitable: true,
  },
  {
    id: 'tambah-ilmu-taha',
    title: 'Doa Tambahan Ilmu yang Bermanfaat',
    theme: 'Kerendahan Hati dalam Belajar',
    arabicText: 'رَبِّ زِدْنِي عِلْمًا',
    transliteration: 'Rabbi zidnii ‘ilmaa.',
    meaningId: 'Ya Tuhanku, tambahkanlah kepadaku ilmu pengetahuan.',
    peacefulNote:
      'Doa singkat namun agung agar setiap huruf yang kita baca hari ini menambah kefahaman dan cahaya di hati.',
    surahNumber: 20,
    surahNameLatin: 'Taha',
    startAyah: 114,
    endAyah: 114,
    kidsSuitable: true,
  },
  {
    id: 'sapu-jagat-baqarah',
    title: 'Doa Kebaikan Dunia & Akhirat',
    theme: 'Keseimbangan Hidup & Perlindungan',
    arabicText:
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      'Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa ‘adzaaban-naar.',
    meaningId:
      'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.',
    peacefulNote:
      'Doa yang paling sering dipanjatkan Rasulullah ﷺ untuk memohon ketenteraman hidup di dunia dan keselamatan di akhirat.',
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    startAyah: 201,
    endAyah: 201,
    kidsSuitable: true,
  },
  {
    id: 'keteguhan-hati-ali-imran',
    title: 'Doa Keteguhan Hati di Atas Hidayah',
    theme: 'Istiqamah & Curahan Rahmat',
    arabicText:
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ',
    transliteration:
      'Rabbanaa laa tuzigh quluubanaa ba‘da idz hadaitanaa wa hab lanaa min ladunka rahmatan innaka antal-wahhaab.',
    meaningId:
      'Ya Tuhan kami, janganlah Engkau condongkan hati kami kepada kesesatan setelah Engkau beri petunjuk kepada kami, dan karuniakanlah kepada kami rahmat dari sisi-Mu; sungguh Engkau Maha Pemberi.',
    peacefulNote:
      'Memohon agar hati senantiasa lembut, teguh di jalan kebenaran, dan akrab bersama Al-Qur’an.',
    surahNumber: 3,
    surahNameLatin: 'Ali ‘Imran',
    startAyah: 8,
    endAyah: 8,
    kidsSuitable: true,
  },
  {
    id: 'rahmat-petunjuk-kahf',
    title: 'Doa Rahmat & Petunjuk Jalan Lurus',
    theme: 'Bimbingan di Setiap Langkah',
    arabicText:
      'رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    transliteration:
      'Rabbanaa aatinaa min ladunka rahmatan wa hayyi’ lanaa min amrinaa rasyadaa.',
    meaningId:
      'Ya Tuhan kami, berikanlah rahmat kepada kami dari sisi-Mu dan sempurnakanlah petunjuk yang lurus bagi kami dalam urusan kami.',
    peacefulNote:
      'Doa Ashabul Kahfi untuk menghadirkan ketenangan dan kejernihan arah di tengah kesibukan hari ini.',
    surahNumber: 18,
    surahNameLatin: 'Al-Kahf',
    startAyah: 10,
    endAyah: 10,
    kidsSuitable: true,
  },
  {
    id: 'ampunan-keringanan-baqarah',
    title: 'Doa Ampunan atas Lupa & Khilaf',
    theme: 'Kelembutan Saat Murojaah',
    arabicText: 'رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا',
    transliteration:
      'Rabbanaa laa tu’aakhidznaa in nasiinaa au akhtha’naa.',
    meaningId:
      'Ya Tuhan kami, janganlah Engkau hukum kami jika kami lupa atau kami melakukan kesalahan.',
    peacefulNote:
      'Pengingat penuh kasih bahwa lupa saat menghafal adalah manusiawi; teruslah mengulang dengan hati yang tenang.',
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    startAyah: 286,
    endAyah: 286,
    kidsSuitable: true,
  },
  {
    id: 'penyejuk-hati-furqan',
    title: 'Doa Keluarga Penyejuk Hati',
    theme: 'Kasih Sayang & Keteladanan',
    arabicText:
      'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    transliteration:
      'Rabbanaa hab lanaa min azwaajinaa wa dzurriyyaatinaa qurrata a‘yunin waj‘alnaa lil-muttaqiina imaamaa.',
    meaningId:
      'Ya Tuhan kami, anugerahkanlah kepada kami pasangan kami dan keturunan kami sebagai penyenang hati kami, dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.',
    peacefulNote:
      'Menghadirkan doa kebaikan bagi keluarga tercinta agar rumah senantiasa dipenuhi keberkahan dan lantunan ayat suci.',
    surahNumber: 25,
    surahNameLatin: 'Al-Furqan',
    startAyah: 74,
    endAyah: 74,
    kidsSuitable: false,
  },
  {
    id: 'doa-orang-tua-isra',
    title: 'Doa Kasih Sayang untuk Orang Tua',
    theme: 'Birrul Walidain & Syukur',
    arabicText: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbirhamhumaa kamaa rabbayaanii shaghiiraa.',
    meaningId:
      'Ya Tuhanku, sayangilah keduanya sebagaimana mereka berdua telah mendidik aku pada waktu kecil.',
    peacefulNote:
      'Mengawali sesi belajar dengan mendoakan kedua orang tua mengundang kelapangan dan keberkahan ilmu.',
    surahNumber: 17,
    surahNameLatin: 'Al-Isra',
    startAyah: 24,
    endAyah: 24,
    kidsSuitable: true,
  },
  {
    id: 'penerimaan-amal-baqarah',
    title: 'Doa Agar Amal Diterima Allah',
    theme: 'Keikhlasan Niat',
    arabicText: 'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ',
    transliteration:
      'Rabbanaa taqabbal minnaa innaka antas-samii‘ul-‘aliim.',
    meaningId:
      'Ya Tuhan kami, terimalah (amal) dari kami. Sungguh Engkaulah Yang Maha Mendengar, Maha Mengetahui.',
    peacefulNote:
      'Doa Nabi Ibrahim dan Ismail a.s. agar setiap ayat yang kita ulang hari ini diterima sebagai amal saleh yang tulus.',
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    startAyah: 127,
    endAyah: 127,
    kidsSuitable: true,
  },
  {
    id: 'syukur-nikmat-naml',
    title: 'Doa Mensyukuri Nikmat Allah',
    theme: 'Hati yang Penuh Syukur',
    arabicText:
      'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ',
    transliteration:
      'Rabbi auzi‘nii an asykura ni‘matakallatii an‘amta ‘alayya wa ‘alaa waalidayya wa an a‘mala shaalihan tardhaah.',
    meaningId:
      'Ya Tuhanku, berilah aku ilham untuk tetap mensyukuri nikmat-Mu yang telah Engkau anugerahkan kepadaku dan kepada kedua orang tuaku, serta untuk mengerjakan amal saleh yang Engkau ridhai.',
    peacefulNote:
      'Doa Nabi Sulaiman a.s. untuk menumbuhkan rasa syukur atas nikmat waktu, kesehatan, dan kesempatan membaca Al-Qur’an.',
    surahNumber: 27,
    surahNameLatin: 'An-Naml',
    startAyah: 19,
    endAyah: 19,
    kidsSuitable: true,
  },
  {
    id: 'pendiri-shalat-ibrahim',
    title: 'Doa Istiqamah Mendirikan Shalat',
    theme: 'Kedekatan dengan Allah',
    arabicText:
      'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
    transliteration:
      'Rabbij‘alnii muqiimash-shalaati wa min dzurriyyatii rabbanaa wa taqabbal du‘aa’.',
    meaningId:
      'Ya Tuhanku, jadikanlah aku dan anak cucuku orang yang tetap melaksanakan shalat, ya Tuhan kami, perkenankanlah doaku.',
    peacefulNote:
      'Hafalan yang terjaga indah akan memperkhusyuk bacaan dalam setiap rakaat shalat kita.',
    surahNumber: 14,
    surahNameLatin: 'Ibrahim',
    startAyah: 40,
    endAyah: 40,
    kidsSuitable: true,
  },
  {
    id: 'ampunan-mukminin-ibrahim',
    title: 'Doa Ampunan untuk Diri & Sesama',
    theme: 'Kelapangan Jiwa & Persaudaraan',
    arabicText:
      'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    transliteration:
      'Rabbanaghfir lii wa liwaalidayya wa lil-mu’miniina yauma yaquumul-hisaab.',
    meaningId:
      'Ya Tuhan kami, ampunilah aku dan kedua ibu bapakku dan semua orang yang beriman pada hari diadakan perhitungan (hari Kiamat).',
    peacefulNote:
      'Mendoakan kebaikan bagi sesama mukmin melembutkan hati dan menghadirkan ketenangan batin.',
    surahNumber: 14,
    surahNameLatin: 'Ibrahim',
    startAyah: 41,
    endAyah: 41,
    kidsSuitable: true,
  },
  {
    id: 'kesabaran-keteguhan-baqarah',
    title: 'Doa Kesabaran & Keteguhan Langkah',
    theme: 'Ketenangan Menghadapi Tantangan',
    arabicText:
      'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration:
      'Rabbanaa afrigh ‘alainaa shabran wa tsabbit aqdaamanaa wanshurnaa ‘alal-qaumil-kaafiriin.',
    meaningId:
      'Ya Tuhan kami, limpahkanlah kesabaran kepada kami, kukuhkanlah langkah kami, dan tolonglah kami menghadapi orang-orang yang ingkar.',
    peacefulNote:
      'Memohon curahan kesabaran agar langkah murojaah hari ini dijalani dengan tekun, tenang, dan tidak tergesa-gesa.',
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    startAyah: 250,
    endAyah: 250,
    kidsSuitable: false,
  },
  {
    id: 'taubat-araf',
    title: 'Doa Pengakuan & Permohonan Ampun',
    theme: 'Kerendahan Hati & Rahmat',
    arabicText:
      'رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    transliteration:
      'Rabbanaa zhalamnaa anfusanaa wa in lam taghfir lanaa wa tarhamnaa lanakuunanna minal-khaasiriin.',
    meaningId:
      'Ya Tuhan kami, kami telah menzalimi diri kami sendiri. Jika Engkau tidak mengampuni kami dan memberi rahmat kepada kami, niscaya kami termasuk orang-orang yang rugi.',
    peacefulNote:
      'Doa Nabi Adam a.s. untuk membersihkan hati dan mengawali hari dengan penuh harap akan rahmat Allah.',
    surahNumber: 7,
    surahNameLatin: 'Al-A‘raf',
    startAyah: 23,
    endAyah: 23,
    kidsSuitable: true,
  },
];

export function formatDuaReference(item: DailyDuaItem): string {
  const ayahRange =
    item.startAyah === item.endAyah
      ? `${item.startAyah}`
      : `${item.startAyah}–${item.endAyah}`;
  return `QS. ${item.surahNameLatin} [${item.surahNumber}]: ${ayahRange}`;
}

export function getDuaKemenagUrl(item: DailyDuaItem): string {
  return `https://quran.kemenag.go.id/quran/per-ayat/surah/${item.surahNumber}?from=${item.startAyah}&to=${item.endAyah}`;
}

/**
 * Deterministic DST-safe daily index offset slightly from DailyVerse
 * so Doa Harian rotates smoothly each calendar day.
 */
export function getDailyDuaIndex(
  dateKey: string,
  totalCount: number = DAILY_DUA_LIST.length
): number {
  if (totalCount <= 0) return 0;
  return getDailyVerseIndex(dateKey, totalCount);
}

export function getDailyDuaCatalog(kidsOnly: boolean = false): readonly DailyDuaItem[] {
  if (!kidsOnly) return DAILY_DUA_LIST;
  const filtered = DAILY_DUA_LIST.filter((item) => item.kidsSuitable);
  return filtered.length > 0 ? filtered : DAILY_DUA_LIST;
}

export function getDailyDua(
  dateKey: string = getLocalDateKey(),
  offset: number = 0,
  kidsOnly: boolean = false
): DailyDua {
  const catalog = getDailyDuaCatalog(kidsOnly);
  const total = catalog.length;
  const baseIdx = getDailyDuaIndex(dateKey, total);
  const idx = (((baseIdx + offset) % total) + total) % total;
  const item = catalog[idx] ?? catalog[0];

  return {
    ...item,
    dateKey,
    formattedDateId: formatIndonesianDateFromKey(dateKey),
    referenceLabel: formatDuaReference(item),
    kemenagUrl: getDuaKemenagUrl(item),
    index: idx,
    totalCount: total,
  };
}
