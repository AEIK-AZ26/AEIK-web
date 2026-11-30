export type TeamStatus = 'published' | 'draft';

/** Komanda üzvü — `/komanda` səhifəsindəki "Layihələri idarə edən komanda" kartları. */
export interface TeamMember {
  id: string;
  /** URL slug-ı — /komanda/<slug> (məs: gulchin-mirzeyeva). */
  slug: string;
  name: string;
  role: string;
  project: string;
  text: string;
  image: string;
  email?: string;
  order: number;
  status: TeamStatus;
  ts: number;
}

const NAME_SLUG_MAP: Record<string, string> = {
  ə: 'e',
  ı: 'i',
  ş: 'sh',
  ç: 'ch',
  ö: 'o',
  ü: 'u',
  ğ: 'g',
};

/** Ad-soyaddan URL slug-ı: "Gülçin Mirzayeva" → "gulchin-mirzeyeva". */
export function teamSlugValue(name: string): string {
  return String(name || '')
    .toLowerCase()
    // “İ” kiçik hərfə çevriləndə i + birləşdirici nöqtə (U+0307) yaranır.
    .replace(/\u0307/g, '')
    .replace(/[əışçöüğ]/g, (char) => NAME_SLUG_MAP[char] || char)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Komanda slug-ı üçün eyni format qaydası. */
export function isValidTeamSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length >= 2 && value.length <= 80;
}

export const DEFAULT_TEAM: TeamMember[] = [
  {
    id: 'team-nerhiz',
    slug: 'nerhiz-hacilli',
    name: 'Nərhiz Hacıllı',
    role: 'Layihə rəhbəri',
    project: 'Bakı və region gənclərinin II Elmi Konfransı',
    image: '/assets/team/nerhiz-hacilli.jpg',
    text: 'Konfransın ümumi planını, tərəfdaşlarla əlaqəni və komandalar arasında koordinasiyanı idarə edir.',
    email: '',
    order: 1,
    status: 'published',
    ts: 1,
  },
  {
    id: 'team-gulcin',
    slug: 'gulchin-mirzeyeva',
    name: 'Gülçin Mirzayeva',
    role: 'Kimya Forumu üzrə rəhbər',
    project: 'Kimya Forumu',
    image: '/assets/team/gulcin-mirzayeva.jpg',
    text: 'Kimya və biotexnologiya istiqamətində forum proqramını, spikerləri və iştirakçı seçimini idarə edir.',
    email: '',
    order: 2,
    status: 'published',
    ts: 2,
  },
  {
    id: 'team-cavid',
    slug: 'cavid-quluyev',
    name: 'Cavid Quluyev',
    role: 'DNT Günü üzrə rəhbər',
    project: 'DNT Günü',
    image: '/assets/team/cavid-quluyev.jpg',
    text: 'Beynəlxalq DNT Günü çərçivəsində tədbir proqramını və genetika üzrə mütəxəssislərlə əlaqəni koordinasiya edir.',
    email: '',
    order: 3,
    status: 'published',
    ts: 3,
  },
  {
    id: 'team-nergiz',
    slug: 'nergiz-ismayilova',
    name: 'Nərgiz İsmayılova',
    role: 'DNT Günü üzrə koordinator',
    project: 'DNT Günü',
    image: '/assets/team/nergiz-ismayilova.jpg',
    text: 'Laboratoriya turları, könüllü komandası və iştirakçı qeydiyyatı prosesinə cavabdehdir.',
    email: '',
    order: 4,
    status: 'published',
    ts: 4,
  },
];
