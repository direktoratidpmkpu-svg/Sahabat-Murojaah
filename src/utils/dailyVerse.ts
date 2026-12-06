import bundledSurahsJson from '../data/bundledSurahs.json';
import {
  stripBasmalah,
  toArabicDigits,
  type SurahData,
} from '../game/mushafEngine';
import { getLocalDateKey } from './dailyStreak';

export interface ScholarlyLink {
  label: string;
  url: string;
}

export interface DailyTadabbur {
  theme: string;
  reflection: string;
  tadabburReference: string;
  tadabburLinks: readonly ScholarlyLink[];
  actionPrompt: string;
  renunganReference: string;
  renunganLinks: readonly ScholarlyLink[];
}

export interface DailyVerseRef {
  surahNumber: number;
  ayahNumber: number;
  tadabbur: DailyTadabbur;
}

export interface DailyVerse {
  dateKey: string;
  formattedDateId: string;
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  ayahNumber: number;
  ayahNumberArabic: string;
  arabicText: string;
  translationId: string;
  tadabbur: DailyTadabbur;
  page: number;
  juz: number;
}

function kemenagLink(
  surah: number,
  fromAyah: number,
  toAyah: number = fromAyah,
  label: string = 'Tafsir Kemenag RI'
): ScholarlyLink {
  return {
    label,
    url: `https://quran.kemenag.go.id/quran/per-ayat/surah/${surah}?from=${fromAyah}&to=${toAyah}`,
  };
}

function ibnKathirLink(
  surah: number,
  ayah: number,
  label: string = 'Tafsir Ibnu Katsir'
): ScholarlyLink {
  return {
    label,
    url: `https://quran.com/id/${surah}:${ayah}/tafsirs/en-tafisr-ibn-kathir`,
  };
}

function haditsLink(
  collection: 'bukhari' | 'muslim',
  number: number
): ScholarlyLink {
  const prefix =
    collection === 'bukhari' ? 'HR. al-Bukhari' : 'HR. Muslim';
  return {
    label: `${prefix} no. ${number}`,
    url: `https://www.hadits.id/hadits/${collection}/${number}`,
  };
}

/**
 * Curated inspirational verses verified directly against bundledSurahs.json
 * paired with grounded Indonesian Tadabbur reflections and verified scholarly
 * references + clickable authoritative links (Kemenag RI, Quran.com, Hadits.id).
 */
export const DAILY_VERSE_REFS: readonly DailyVerseRef[] = [
  {
    surahNumber: 94,
    ayahNumber: 5,
    tadabbur: {
      theme: 'Kemudahan Bersama Kesulitan',
      reflection:
        'Al-Qur’an menggunakan kata "ma‘a" (bersama), bukan sekadar sesudah—menegaskan bahwa kemudahan sudah Allah sisipkan beriringan dengan ujian yang sedang kita jalani. Satu kesulitan tidak akan pernah mengalahkan dua kemudahan yang Allah janjikan.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Insyirah: 5–6)',
      tadabburLinks: [kemenagLink(94, 5, 6), ibnKathirLink(94, 5)],
      actionPrompt:
        'Tenangkan hati hari ini dan temukan satu nikmat kecil yang tetap hadir di tengah kesibukan Anda.',
      renunganReference: 'syukur dan sabar seorang mukmin',
      renunganLinks: [haditsLink('muslim', 2999)],
    },
  },
  {
    surahNumber: 93,
    ayahNumber: 5,
    tadabbur: {
      theme: 'Janji Karunia yang Menenangkan',
      reflection:
        'Allah menjanjikan pemberian yang bukan hanya cukup, melainkan sampai hati kita benar-benar ridha dan lapang. Apa yang terasa tertunda hari ini sering kali sedang dipersiapkan dalam bentuk yang jauh lebih indah.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Ad-Dhuha: 5)',
      tadabburLinks: [kemenagLink(93, 5), ibnKathirLink(93, 5)],
      actionPrompt:
        'Sampaikan doa terbaik Anda dengan penuh husnuzan bahwa Allah mendengar setiap harapan Anda.',
      renunganReference: 'husnuzan kepada Allah',
      renunganLinks: [
        haditsLink('bukhari', 7405),
        haditsLink('muslim', 2675),
      ],
    },
  },
  {
    surahNumber: 99,
    ayahNumber: 7,
    tadabbur: {
      theme: 'Tiada Kebaikan yang Sia-Sia',
      reflection:
        'Sekecil apa pun kebaikan—senyum tulus, satu ayat yang dimurojaah, atau menahan amarah—semuanya tercatat utuh di sisi Allah. Konsistensi pada amal kecil sering kali lebih dicintai daripada amal besar yang jarang dilakukan.',
      tadabburReference:
        'Tafsir al-Muyassar & Tafsir Ibnu Katsir (QS. Az-Zalzalah: 7–8)',
      tadabburLinks: [kemenagLink(99, 7, 8), ibnKathirLink(99, 7)],
      actionPrompt:
        'Lakukan satu kebaikan sederhana hari ini tanpa menunda, meski terasa kecil.',
      renunganReference: 'jangan remehkan kebaikan kecil dan amal rutin',
      renunganLinks: [
        haditsLink('muslim', 2626),
        haditsLink('bukhari', 6464),
      ],
    },
  },
  {
    surahNumber: 67,
    ayahNumber: 2,
    tadabbur: {
      theme: 'Kualitas Amal di Atas Kuantitas',
      reflection:
        'Allah menyebut "ahsanu ‘amala" (yang paling baik amalnya), bukan sekadar yang paling banyak. Keikhlasan niat dan kesungguhan menjaga adab menjadikan setiap aktivitas harian bernilai ibadah tinggi.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Al-Mulk: 2)',
      tadabburLinks: [kemenagLink(67, 2), ibnKathirLink(67, 2)],
      actionPrompt:
        'Perbaiki niat sebelum memulai tugas utama Anda agar bernilai ibadah di sisi Allah.',
      renunganReference: 'setiap amal bergantung pada niatnya',
      renunganLinks: [haditsLink('bukhari', 1), haditsLink('muslim', 1907)],
    },
  },
  {
    surahNumber: 1,
    ayahNumber: 5,
    tadabbur: {
      theme: 'Ibadah dan Bersandar Penuh',
      reflection:
        'Ayat ini memadukan dua pilar jiwa seorang mukmin: ketulusan beribadah hanya kepada Allah dan kesadaran bahwa kita lemah tanpa pertolongan-Nya. Menggabungkan ikhtiar maksimal dengan tawakal melahirkan ketenangan sejati.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Fatihah: 5)',
      tadabburLinks: [kemenagLink(1, 5), ibnKathirLink(1, 5)],
      actionPrompt:
        'Awali langkah penting Anda hari ini dengan memohon pertolongan Allah sebelum mengandalkan kekuatan sendiri.',
      renunganReference: 'semangat ikhtiar dan memohon pertolongan Allah',
      renunganLinks: [haditsLink('muslim', 2664)],
    },
  },
  {
    surahNumber: 94,
    ayahNumber: 7,
    tadabbur: {
      theme: 'Kesungguhan Tanpa Henti',
      reflection:
        'Seorang mukmin tidak berhenti bertumbuh ketika satu urusan selesai; ia beristirahat sejenak lalu beralih kepada kebaikan berikutnya. Mengisi waktu luang dengan murojaah dan dzikir menjaga hati tetap hidup dan terarah.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Al-Insyirah: 7)',
      tadabburLinks: [kemenagLink(94, 7), ibnKathirLink(94, 7)],
      actionPrompt:
        'Saat jeda di sela aktivitas hari ini, luangkan 3 menit untuk murojaah satu surat pendek.',
      renunganReference: 'anjuran rutin menjaga murojaah Al-Qur’an',
      renunganLinks: [
        haditsLink('bukhari', 5033),
        haditsLink('muslim', 791),
      ],
    },
  },
  {
    surahNumber: 93,
    ayahNumber: 3,
    tadabbur: {
      theme: 'Allah Tidak Pernah Meninggalkan Hamba-Nya',
      reflection:
        'Ayat ini turun sebagai pelipur lara ketika wahyu sempat terhenti dan hati terasa sunyi. Saat hidup terasa berat atau doa belum tampak jawabannya, yakinlah bahwa kasih sayang Allah tidak pernah surut.',
      tadabburReference:
        'Tafsir ath-Thabari & Tafsir Ibnu Katsir (QS. Ad-Dhuha: 3)',
      tadabburLinks: [kemenagLink(93, 3), ibnKathirLink(93, 3)],
      actionPrompt:
        'Ganti rasa cemas hari ini dengan dzikir tenang dan keyakinan bahwa Allah selalu dekat.',
      renunganReference: 'kedekatan Allah dan luasnya rahmat-Nya',
      renunganLinks: [
        kemenagLink(2, 186, 186, 'QS. Al-Baqarah [2]: 186'),
        haditsLink('bukhari', 7405),
      ],
    },
  },
  {
    surahNumber: 96,
    ayahNumber: 1,
    tadabbur: {
      theme: 'Membaca dengan Nama Rabb-mu',
      reflection:
        'Wahyu pertama memerintahkan membaca sekaligus menautkannya pada nama Allah Sang Pencipta. Ilmu yang disertai iman akan melahirkan kerendahan hati, kejernihan berpikir, dan manfaat luas bagi sesama.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Al-‘Alaq: 1–5)',
      tadabburLinks: [kemenagLink(96, 1, 5), ibnKathirLink(96, 1)],
      actionPrompt:
        'Bacalah beberapa ayat Al-Qur’an beserta maknanya hari ini dengan niat mencari petunjuk.',
      renunganReference: 'keutamaan mempelajari Al-Qur’an dan ilmu',
      renunganLinks: [
        haditsLink('bukhari', 5027),
        haditsLink('muslim', 2699),
      ],
    },
  },
  {
    surahNumber: 85,
    ayahNumber: 14,
    tadabbur: {
      theme: 'Maha Pengampun lagi Maha Pengasih',
      reflection:
        'Allah memadukan sifat Al-Ghafur (Maha Pengampun) dengan Al-Wadud (Maha Mencintai)—bukan hanya menghapus kesalahan hamba yang bertaubat, tetapi juga tetap melimpahkan cinta-Nya. Tidak ada kata terlambat untuk kembali mendekat.',
      tadabburReference:
        'Tafsir as-Sa’di & Tafsir Ibnu Katsir (QS. Al-Buruj: 14)',
      tadabburLinks: [kemenagLink(85, 14), ibnKathirLink(85, 14)],
      actionPrompt:
        'Perbanyak istighfar hari ini dengan hati yang optimis akan luasnya rahmat Allah.',
      renunganReference: 'teladan istighfar harian Rasulullah ﷺ',
      renunganLinks: [haditsLink('muslim', 2702)],
    },
  },
  {
    surahNumber: 95,
    ayahNumber: 4,
    tadabbur: {
      theme: 'Kemuliaan Penciptaan Manusia',
      reflection:
        'Allah memuliakan manusia dengan rupa, akal, dan potensi ruhani dalam bentuk terbaik. Menjaga kehormatan diri dengan iman dan amal saleh adalah wujud syukur tertinggi atas kemuliaan tersebut.',
      tadabburReference:
        'Tafsir al-Qurtubi & Tafsir Ringkas Kemenag RI (QS. At-Tin: 4–6)',
      tadabburLinks: [kemenagLink(95, 4, 6), ibnKathirLink(95, 4)],
      actionPrompt:
        'Syukuri kesehatan dan akal Anda hari ini dengan menggunakannya untuk hal yang bermanfaat.',
      renunganReference: 'mensyukuri nikmat kesehatan dan waktu luang',
      renunganLinks: [haditsLink('bukhari', 6412)],
    },
  },
  {
    surahNumber: 87,
    ayahNumber: 14,
    tadabbur: {
      theme: 'Keberuntungan Jiwa yang Bersih',
      reflection:
        'Keberhasilan hakiki dimulai dari tazkiyatun nafs—membersihkan hati dari iri, sombong, dan lalai. Semakin jernih hati seorang hamba, semakin mudah cahaya ayat Al-Qur’an menetap dalam ingatannya.',
      tadabburReference:
        'Tafsir as-Sa’di & Tafsir al-Muyassar (QS. Al-A’la: 14–15)',
      tadabburLinks: [kemenagLink(87, 14, 15), ibnKathirLink(87, 14)],
      actionPrompt:
        'Maafkan satu kekeliruan orang lain hari ini agar hati Anda lebih ringan dan lapang.',
      renunganReference: 'sikap pemaaf menambah kemuliaan hamba',
      renunganLinks: [haditsLink('muslim', 2588)],
    },
  },
  {
    surahNumber: 67,
    ayahNumber: 1,
    tadabbur: {
      theme: 'Segala Urusan di Tangan Allah',
      reflection:
        'Seluruh kekuasaan langit dan bumi berada dalam genggaman Allah Yang Maha Kuasa atas segala sesuatu. Menyadari hal ini membebaskan hati dari rasa takut berlebihan terhadap masa depan.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir al-Muyassar (QS. Al-Mulk: 1)',
      tadabburLinks: [kemenagLink(67, 1), ibnKathirLink(67, 1)],
      actionPrompt:
        'Serahkan kekhawatiran terbesar Anda kepada Allah setelah Anda berikhtiar sebaik mungkin.',
      renunganReference: 'tawakal penuh setelah berikhtiar',
      renunganLinks: [
        kemenagLink(65, 3, 3, 'QS. Ath-Thalaq [65]: 3'),
        haditsLink('muslim', 2664),
      ],
    },
  },
  {
    surahNumber: 93,
    ayahNumber: 4,
    tadabbur: {
      theme: 'Akhir yang Jauh Lebih Baik',
      reflection:
        'Bagi orang beriman, setiap hari yang dijalani dalam ketaatan membawa langkah lebih dekat kepada kebaikan abadi di akhirat. Kesulitan dunia hanyalah persinggahan singkat menuju ketenteraman yang kekal.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Ad-Dhuha: 4)',
      tadabburLinks: [kemenagLink(93, 4), ibnKathirLink(93, 4)],
      actionPrompt:
        'Prioritaskan satu amalan yang manfaatnya tetap mengalir hingga akhirat kelak.',
      renunganReference: 'amal jariyah dan ilmu yang bermanfaat',
      renunganLinks: [haditsLink('muslim', 1631)],
    },
  },
  {
    surahNumber: 94,
    ayahNumber: 8,
    tadabbur: {
      theme: 'Menambatkan Harapan pada Allah',
      reflection:
        'Menggantungkan harapan kepada manusia mudah berujung kecewa, sedangkan berharap penuh kepada Allah selalu berbuah ketenangan. Jadikan setiap rasa butuh sebagai jembatan munajat kepada-Nya.',
      tadabburReference:
        'Tafsir as-Sa’di & Tafsir Ringkas Kemenag RI (QS. Al-Insyirah: 8)',
      tadabburLinks: [kemenagLink(94, 8), ibnKathirLink(94, 8)],
      actionPrompt:
        'Sebutkan satu hajat Anda dalam doa hari ini dan serahkan hasil terbaiknya kepada Allah.',
      renunganReference: 'perintah berdoa dan berharap kepada Allah',
      renunganLinks: [
        kemenagLink(40, 60, 60, 'QS. Ghafir [40]: 60'),
        haditsLink('muslim', 2675),
      ],
    },
  },
  {
    surahNumber: 89,
    ayahNumber: 27,
    tadabbur: {
      theme: 'Panggilan untuk Jiwa yang Tenang',
      reflection:
        'An-nafsul muthma’innah adalah jiwa yang menemukan ketenteraman melalui dzikir, ketaatan, dan ridha terhadap ketetapan Allah. Ketenangan itu dilatih setiap hari lewat kedekatan dengan Al-Qur’an.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Fajr: 27)',
      tadabburLinks: [kemenagLink(89, 27), ibnKathirLink(89, 27)],
      actionPrompt:
        'Berhentilah sejenak dari kebisingan hari ini untuk berdzikir dan menenangkan hati.',
      renunganReference: 'ketenangan dan hidupnya hati dengan dzikir',
      renunganLinks: [
        kemenagLink(13, 28, 28, 'QS. Ar-Ra’d [13]: 28'),
        haditsLink('bukhari', 6407),
      ],
    },
  },
  {
    surahNumber: 91,
    ayahNumber: 9,
    tadabbur: {
      theme: 'Merawat Kebersihan Hati',
      reflection:
        'Menyucikan jiwa adalah proses harian yang menuntut kesadaran—memilih jujur, menjaga lisan, dan membiasakan amal baik. Setiap langkah kecil memperbaiki diri adalah kemenangan yang bermakna.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Asy-Syams: 9–10)',
      tadabburLinks: [kemenagLink(91, 9, 10), ibnKathirLink(91, 9)],
      actionPrompt:
        'Jaga lisan dan tulisan Anda hari ini agar senantiasa menyampaikan hal yang baik dan meneduhkan.',
      renunganReference: 'adab berkata baik atau diam',
      renunganLinks: [haditsLink('bukhari', 6018), haditsLink('muslim', 47)],
    },
  },
  {
    surahNumber: 1,
    ayahNumber: 2,
    tadabbur: {
      theme: 'Pujian yang Mengundang Keberkahan',
      reflection:
        'Segala puji hanyalah milik Allah, Pemelihara seluruh alam semesta yang mengurus hidup kita bahkan pada hal yang tidak kita sadari. Mengawali hari dengan hamdalah membuka mata hati untuk melihat limpahan nikmat.',
      tadabburReference:
        'Tafsir ath-Thabari & Tafsir Ibnu Katsir (QS. Al-Fatihah: 2)',
      tadabburLinks: [kemenagLink(1, 2), ibnKathirLink(1, 2)],
      actionPrompt:
        'Ucapkan "Alhamdulillah" dengan penuh penghayatan atas tiga nikmat yang Anda rasakan pagi ini.',
      renunganReference: 'ucapan Alhamdulillah memenuhi timbangan amal',
      renunganLinks: [haditsLink('muslim', 223)],
    },
  },
  {
    surahNumber: 93,
    ayahNumber: 11,
    tadabbur: {
      theme: 'Mensyukuri dan Berbagi Nikmat',
      reflection:
        'Menyebut nikmat Allah dengan rendah hati—bukan untuk berbangga, melainkan sebagai rasa syukur—menumbuhkan optimisme dan menginspirasi kebaikan. Berbagi manfaat ilmu dan rezeki adalah bentuk syukur paling nyata.',
      tadabburReference:
        'Tafsir al-Qurtubi & Tafsir Ringkas Kemenag RI (QS. Ad-Dhuha: 11)',
      tadabburLinks: [kemenagLink(93, 11), ibnKathirLink(93, 11)],
      actionPrompt:
        'Bagikan satu kebaikan, ucapan terima kasih, atau ayat inspiratif kepada orang terdekat Anda.',
      renunganReference: 'setiap kebaikan bernilai sedekah',
      renunganLinks: [haditsLink('bukhari', 6021)],
    },
  },
  {
    surahNumber: 97,
    ayahNumber: 3,
    tadabbur: {
      theme: 'Keberkahan Waktu dalam Ketaatan',
      reflection:
        'Allah mampu melipatgandakan nilai satu malam hingga melampaui seribu bulan—bukti bahwa keberkahan waktu tidak semata diukur dari lamanya jam, melainkan dari kehadiran hati saat beribadah.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir Ringkas Kemenag RI (QS. Al-Qadr: 3)',
      tadabburLinks: [kemenagLink(97, 3), ibnKathirLink(97, 3)],
      actionPrompt:
        'Hadirkan kekhusyukan penuh saat shalat dan murojaah hari ini meski hanya beberapa menit.',
      renunganReference: 'kekhusyukan shalat dan istiqamah beramal',
      renunganLinks: [
        kemenagLink(23, 1, 2, 'QS. Al-Mu’minun [23]: 1–2'),
        haditsLink('bukhari', 6464),
      ],
    },
  },
  {
    surahNumber: 108,
    ayahNumber: 1,
    tadabbur: {
      theme: 'Nikmat yang Melimpah Ruah',
      reflection:
        'Al-Kautsar mengingatkan bahwa karunia Allah sangat luas—mencakup iman, Al-Qur’an, kesehatan, keluarga, dan keberkahan hidup. Hati yang fokus pada syukur akan selalu merasa kaya dan cukup.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Kautsar: 1–2)',
      tadabburLinks: [kemenagLink(108, 1, 2), ibnKathirLink(108, 1)],
      actionPrompt:
        'Renungkan satu nikmat besar dalam hidup Anda hari ini lalu wujudkan dengan ketaatan.',
      renunganReference: 'janji tambahan nikmat bagi hamba yang bersyukur',
      renunganLinks: [
        kemenagLink(14, 7, 7, 'QS. Ibrahim [14]: 7'),
        kemenagLink(108, 1, 2, 'QS. Al-Kautsar [108]: 1–2'),
      ],
    },
  },
  {
    surahNumber: 67,
    ayahNumber: 15,
    tadabbur: {
      theme: 'Ikhtiar di Bumi dan Ingat Kembali',
      reflection:
        'Allah memudahkan bumi agar kita bergerak aktif, bekerja, dan menjemput rezeki halal, namun tetap menutup ayat dengan pengingat bahwa kepada-Nya kita akan kembali. Semangat berkarya dan kesadaran akhirat berjalan seiring.',
      tadabburReference:
        'Tafsir al-Muyassar & Tafsir Ringkas Kemenag RI (QS. Al-Mulk: 15)',
      tadabburLinks: [kemenagLink(67, 15), ibnKathirLink(67, 15)],
      actionPrompt:
        'Jalani pekerjaan atau proses belajar Anda hari ini dengan giat, jujur, dan niat mencari rezeki berkah.',
      renunganReference: 'kemuliaan bekerja dari hasil usaha sendiri',
      renunganLinks: [haditsLink('bukhari', 2072)],
    },
  },
  {
    surahNumber: 89,
    ayahNumber: 28,
    tadabbur: {
      theme: 'Ridha dan Diridhai',
      reflection:
        'Puncak kedamaian seorang hamba adalah ketika ia ridha menerima ketetapan Allah, dan Allah pun ridha kepadanya. Latihan ridha dimulai dari menerima hal-hal kecil hari ini tanpa mengeluh berlebihan.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Fajr: 28)',
      tadabburLinks: [kemenagLink(89, 28), ibnKathirLink(89, 28)],
      actionPrompt:
        'Hadapi satu hal yang tidak sesuai rencana Anda hari ini dengan sabar dan lapang dada.',
      renunganReference: 'sabar dan ridha dalam menghadapi ujian',
      renunganLinks: [
        haditsLink('muslim', 2999),
        kemenagLink(2, 155, 156, 'QS. Al-Baqarah [2]: 155–156'),
      ],
    },
  },
  {
    surahNumber: 95,
    ayahNumber: 8,
    tadabbur: {
      theme: 'Keadilan Allah yang Sempurna',
      reflection:
        'Allah adalah Hakim yang paling adil; tidak ada kezaliman yang luput dan tidak ada kesabaran yang terbuang percuma. Keyakinan ini menumbuhkan keteguhan untuk tetap berbuat adil dan jujur di mana pun berada.',
      tadabburReference:
        'Tafsir al-Muyassar & Tafsir Ringkas Kemenag RI (QS. At-Tin: 8)',
      tadabburLinks: [kemenagLink(95, 8), ibnKathirLink(95, 8)],
      actionPrompt:
        'Bersikaplah adil dan amanah dalam keputusan kecil maupun besar yang Anda ambil hari ini.',
      renunganReference: 'keutamaan orang-orang yang berlaku adil',
      renunganLinks: [haditsLink('muslim', 1827)],
    },
  },
  {
    surahNumber: 1,
    ayahNumber: 6,
    tadabbur: {
      theme: 'Memohon Petunjuk Jalan Lurus',
      reflection:
        'Doa terpenting yang kita ulang minimal tujuh belas kali sehari adalah memohon hidayah agar tetap berada di jalan yang lurus. Hidayah bukan hanya untuk ditemukan sekali, melainkan dijaga setiap hari.',
      tadabburReference:
        'Tafsir Ibnu Katsir & Tafsir as-Sa’di (QS. Al-Fatihah: 6)',
      tadabburLinks: [kemenagLink(1, 6), ibnKathirLink(1, 6)],
      actionPrompt:
        'Hayati ayat ini dalam setiap rakaat shalat Anda hari ini sebagai permohonan tulus kepada Allah.',
      renunganReference: 'dialog hamba dan Allah dalam surah Al-Fatihah',
      renunganLinks: [haditsLink('muslim', 395)],
    },
  },
];

const BUNDLED_SURAH_MAP = new Map<number, SurahData>(
  (bundledSurahsJson as SurahData[]).map((s) => [s.number, s])
);

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function parseDateKeyParts(
  dateKey: string
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatIndonesianDateFromKey(dateKey: string): string {
  const parts = parseDateKeyParts(dateKey);
  if (!parts) return dateKey;
  const utcDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const dayName = DAYS_ID[utcDate.getUTCDay()];
  const monthName = MONTHS_ID[utcDate.getUTCMonth()];
  return `${dayName}, ${parts.day} ${monthName} ${parts.year}`;
}

/**
 * Deterministic DST-safe day index that advances cleanly by +1 every calendar day.
 */
export function getDailyVerseIndex(
  dateKey: string,
  totalCount: number = DAILY_VERSE_REFS.length
): number {
  if (totalCount <= 0) return 0;
  const parts = parseDateKeyParts(dateKey);
  if (!parts) return 0;
  const dayNumber = Math.floor(
    Date.UTC(parts.year, parts.month - 1, parts.day) / 86_400_000
  );
  return ((dayNumber % totalCount) + totalCount) % totalCount;
}

export function getDailyVerse(
  dateKey: string = getLocalDateKey()
): DailyVerse {
  const idx = getDailyVerseIndex(dateKey, DAILY_VERSE_REFS.length);
  const ref = DAILY_VERSE_REFS[idx] ?? DAILY_VERSE_REFS[0];
  const surah =
    BUNDLED_SURAH_MAP.get(ref.surahNumber) ?? BUNDLED_SURAH_MAP.get(94)!;
  const ayah =
    surah.ayahs.find((a) => a.numberInSurah === ref.ayahNumber) ??
    surah.ayahs[0];

  const arabicText = stripBasmalah(
    ayah.text,
    surah.number,
    ayah.numberInSurah
  ).trim();

  return {
    dateKey,
    formattedDateId: formatIndonesianDateFromKey(dateKey),
    surahNumber: surah.number,
    surahNameLatin: surah.nameLatin,
    surahNameArabic: surah.nameArabic,
    ayahNumber: ayah.numberInSurah,
    ayahNumberArabic: toArabicDigits(ayah.numberInSurah),
    arabicText,
    translationId: ayah.translationId.trim(),
    tadabbur: ref.tadabbur,
    page: ayah.page,
    juz: ayah.juz,
  };
}

export function getMsUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1,
    0
  );
  return Math.max(1_000, nextMidnight.getTime() - now.getTime());
}
