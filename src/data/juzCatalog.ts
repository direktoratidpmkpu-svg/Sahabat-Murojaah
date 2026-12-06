export interface JuzInfo {
  juz: number;
  label: string;
  startSurah: number;
  endSurah: number;
  startPage: number;
  endPage: number;
  summary: string;
}

export const JUZ_CATALOG: JuzInfo[] = [
  { juz: 1, label: 'Al-Fatihah – Al-Baqarah', startSurah: 1, endSurah: 2, startPage: 1, endPage: 21, summary: 'Al-Fatihah 1 – Al-Baqarah 141' },
  { juz: 2, label: 'Al-Baqarah', startSurah: 2, endSurah: 2, startPage: 22, endPage: 41, summary: 'Al-Baqarah 142 – 252' },
  { juz: 3, label: 'Al-Baqarah – Ali \'Imran', startSurah: 2, endSurah: 3, startPage: 42, endPage: 61, summary: 'Al-Baqarah 253 – Ali \'Imran 92' },
  { juz: 4, label: 'Ali \'Imran – An-Nisa\'', startSurah: 3, endSurah: 4, startPage: 62, endPage: 81, summary: 'Ali \'Imran 93 – An-Nisa\' 23' },
  { juz: 5, label: 'An-Nisa\'', startSurah: 4, endSurah: 4, startPage: 82, endPage: 101, summary: 'An-Nisa\' 24 – 147' },
  { juz: 6, label: 'An-Nisa\' – Al-Ma\'idah', startSurah: 4, endSurah: 5, startPage: 102, endPage: 121, summary: 'An-Nisa\' 148 – Al-Ma\'idah 81' },
  { juz: 7, label: 'Al-Ma\'idah – Al-An\'am', startSurah: 5, endSurah: 6, startPage: 121, endPage: 141, summary: 'Al-Ma\'idah 82 – Al-An\'am 110' },
  { juz: 8, label: 'Al-An\'am – Al-A\'raf', startSurah: 6, endSurah: 7, startPage: 142, endPage: 161, summary: 'Al-An\'am 111 – Al-A\'raf 87' },
  { juz: 9, label: 'Al-A\'raf – Al-Anfal', startSurah: 7, endSurah: 8, startPage: 162, endPage: 181, summary: 'Al-A\'raf 88 – Al-Anfal 40' },
  { juz: 10, label: 'Al-Anfal – At-Taubah', startSurah: 8, endSurah: 9, startPage: 182, endPage: 201, summary: 'Al-Anfal 41 – At-Taubah 92' },
  { juz: 11, label: 'At-Taubah – Hud', startSurah: 9, endSurah: 11, startPage: 201, endPage: 221, summary: 'At-Taubah 93 – Hud 5' },
  { juz: 12, label: 'Hud – Yusuf', startSurah: 11, endSurah: 12, startPage: 222, endPage: 241, summary: 'Hud 6 – Yusuf 52' },
  { juz: 13, label: 'Yusuf – Ibrahim', startSurah: 12, endSurah: 14, startPage: 242, endPage: 261, summary: 'Yusuf 53 – Ibrahim 52' },
  { juz: 14, label: 'Al-Hijr – An-Nahl', startSurah: 15, endSurah: 16, startPage: 262, endPage: 281, summary: 'Al-Hijr 1 – An-Nahl 128' },
  { juz: 15, label: 'Al-Isra\' – Al-Kahf', startSurah: 17, endSurah: 18, startPage: 282, endPage: 301, summary: 'Al-Isra\' 1 – Al-Kahf 74' },
  { juz: 16, label: 'Al-Kahf – Taha', startSurah: 18, endSurah: 20, startPage: 302, endPage: 321, summary: 'Al-Kahf 75 – Taha 135' },
  { juz: 17, label: 'Al-Anbiya\' – Al-Hajj', startSurah: 21, endSurah: 22, startPage: 322, endPage: 341, summary: 'Al-Anbiya\' 1 – Al-Hajj 78' },
  { juz: 18, label: 'Al-Mu\'minun – Al-Furqan', startSurah: 23, endSurah: 25, startPage: 342, endPage: 361, summary: 'Al-Mu\'minun 1 – Al-Furqan 20' },
  { juz: 19, label: 'Al-Furqan – An-Naml', startSurah: 25, endSurah: 27, startPage: 362, endPage: 381, summary: 'Al-Furqan 21 – An-Naml 55' },
  { juz: 20, label: 'An-Naml – Al-\'Ankabut', startSurah: 27, endSurah: 29, startPage: 382, endPage: 401, summary: 'An-Naml 56 – Al-\'Ankabut 45' },
  { juz: 21, label: 'Al-\'Ankabut – Al-Ahzab', startSurah: 29, endSurah: 33, startPage: 402, endPage: 421, summary: 'Al-\'Ankabut 46 – Al-Ahzab 30' },
  { juz: 22, label: 'Al-Ahzab – Yasin', startSurah: 33, endSurah: 36, startPage: 422, endPage: 441, summary: 'Al-Ahzab 31 – Yasin 27' },
  { juz: 23, label: 'Yasin – Az-Zumar', startSurah: 36, endSurah: 39, startPage: 442, endPage: 461, summary: 'Yasin 28 – Az-Zumar 31' },
  { juz: 24, label: 'Az-Zumar – Fussilat', startSurah: 39, endSurah: 41, startPage: 462, endPage: 481, summary: 'Az-Zumar 32 – Fussilat 46' },
  { juz: 25, label: 'Fussilat – Al-Jasiyah', startSurah: 41, endSurah: 45, startPage: 482, endPage: 501, summary: 'Fussilat 47 – Al-Jasiyah 37' },
  { juz: 26, label: 'Al-Ahqaf – Az-Zariyat', startSurah: 46, endSurah: 51, startPage: 502, endPage: 521, summary: 'Al-Ahqaf 1 – Az-Zariyat 30' },
  { juz: 27, label: 'Az-Zariyat – Al-Hadid', startSurah: 51, endSurah: 57, startPage: 522, endPage: 541, summary: 'Az-Zariyat 31 – Al-Hadid 29' },
  { juz: 28, label: 'Al-Mujadalah – At-Tahrim', startSurah: 58, endSurah: 66, startPage: 542, endPage: 561, summary: 'Al-Mujadalah 1 – At-Tahrim 12' },
  { juz: 29, label: 'Al-Mulk – Al-Mursalat', startSurah: 67, endSurah: 77, startPage: 562, endPage: 581, summary: 'Al-Mulk 1 – Al-Mursalat 50' },
  { juz: 30, label: 'An-Naba\' – An-Nas', startSurah: 78, endSurah: 114, startPage: 582, endPage: 604, summary: 'Juz \'Amma · 37 Surat Lengkap' },
];
