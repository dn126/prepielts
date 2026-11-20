import type { Lang } from '@/i18n';

export interface Meme {
  id: string;
  image: string;
  caption: string;
  alt: Record<Lang, string>;
  rule: Record<Lang, string>;
}

export const MEMES: Meme[] = [
  {
    id: 'their-there-theyre',
    image: '/memes/their-there-theyre.svg',
    caption: "Their, there, they're: three words, one sound, zero mercy.",
    alt: {
      kk: 'Үш көрсеткіш: THEIR, THERE, THEY’RE және шатасқан сары смайлик',
      ru: 'Три указателя: THEIR, THERE, THEY’RE и растерянный жёлтый смайлик',
    },
    rule: {
      kk: 'their — «олардың» (their books), there — «сонда» және there is/are, they’re = they are.',
      ru: 'their — «их» (their books), there — «там» и there is/are, they’re = they are.',
    },
  },
  {
    id: 'i-has-a-question',
    image: '/memes/i-has-a-question.svg',
    caption: 'I has a question. Correction: I have a question.',
    alt: {
      kk: 'Сұрақ белгісі бар тақтайшаны ұстаған қызғылт сары мысық',
      ru: 'Рыжий кот рядом с табличкой с вопросительным знаком',
    },
    rule: {
      kk: 'I, you, we, they + have; he, she, it + has. Дұрысы: I have a question.',
      ru: 'I, you, we, they + have; he, she, it + has. Правильно: I have a question.',
    },
  },
  {
    id: 'criteria-criterion',
    image: '/memes/criteria-criterion.svg',
    caption: 'One criterion, two criteria. The examiner is watching.',
    alt: {
      kk: 'Бір парақ «1 criterion» және парақтар бумасы «2+ criteria»',
      ru: 'Один лист «1 criterion» и стопка листов «2+ criteria»',
    },
    rule: {
      kk: 'criterion — жекеше, criteria — көпше: this criterion, these criteria. Дәл солай phenomenon → phenomena.',
      ru: 'criterion — единственное число, criteria — множественное: this criterion, these criteria. Так же phenomenon → phenomena.',
    },
  },
  {
    id: 'affect-effect',
    image: '/memes/affect-effect.svg',
    caption: 'You affect things. The result is an effect.',
    alt: {
      kk: 'Адам белгісі «affect» күнге «effect» әсер етіп тұр',
      ru: 'Человечек с подписью «affect» воздействует на солнце с подписью «effect»',
    },
    rule: {
      kk: 'affect — етістік (Pollution affects health), effect — зат есім (a negative effect on health).',
      ru: 'affect — глагол (Pollution affects health), effect — существительное (a negative effect on health).',
    },
  },
  {
    id: 'less-fewer',
    image: '/memes/less-fewer.svg',
    caption: 'Fewer mistakes, less stress.',
    alt: {
      kk: 'Санауға болатын парақтар «fewer mistakes» және стакан «less stress»',
      ru: 'Исчисляемые листы «fewer mistakes» и стакан «less stress»',
    },
    rule: {
      kk: 'fewer — саналатын зат есіммен (fewer cars), less — саналмайтынмен (less traffic).',
      ru: 'fewer — с исчисляемыми (fewer cars), less — с неисчисляемыми (less traffic).',
    },
  },
  {
    id: 'its-its',
    image: '/memes/its-its.svg',
    caption: "It's wagging its tail.",
    alt: {
      kk: 'Құйрығын бұлғап тұрған қоңыр ит, жазуы «wagging its tail»',
      ru: 'Коричневая собака виляет хвостом, подпись «wagging its tail»',
    },
    rule: {
      kk: 'it’s = it is немесе it has; its — «оның» (its tail). Апостроф тек қысқартуда.',
      ru: 'it’s = it is или it has; its — «его/её» (its tail). Апостроф только в сокращении.',
    },
  },
];

export function randomMeme(exclude?: string): Meme {
  const pool = MEMES.filter((m) => m.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}
