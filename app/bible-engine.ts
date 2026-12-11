import { localizePlanSectionTitle, type UiLanguageId } from "./i18n.ts";

export interface TranslationInfo {
  code: string;
  name: string;
  shortName: string;
  license: string;
  languageCode: string;
  languageName: string;
  external: boolean;
}

export interface BookInfo {
  id: number;
  usfx: string;
  testament: "AT" | "NT";
  name: string;
  abbr: string;
  aliases: string;
  chapters: number;
}

export interface VerseRow {
  verse: number;
  text: string;
}

export interface HeadingRow {
  verse: number;
  title: string;
}

export interface ChapterData {
  book: number;
  chapter: number;
  headings: HeadingRow[];
  verses: VerseRow[];
}

export interface SearchHit {
  book: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface ParsedReference {
  book: number;
  bookName: string;
  chapter: number;
  verse: number | null;
}

export interface BiblePage {
  book: number;
  chapter: number;
  pageInChapter: number;
  totalPagesInChapter: number;
  startsChapter: boolean;
  heading: string | null;
  verses: VerseRow[];
  firstVerse: number;
  lastVerse: number;
  estimatedBookPage: number;
}

const SUPERSCRIPTS = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];

export function toSuperscript(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUPERSCRIPTS[Number(ch)] ?? ch)
    .join("");
}

export function normalizeSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseReference(query: string, books: BookInfo[]): ParsedReference | null {
  const clean = normalizeSearch(query);
  if (!clean) return null;
  // Match patterns like "jo 3:16", "sl 23", "1co 13:4", "1 corintios 13 4", "salmos 119:105"
  const m = clean.match(/^([1-3]?\s*[a-z]+)\s+(\d+)(?:[:.\s]+(\d+))?$/);
  if (!m) return null;
  const rawBook = m[1].replace(/\s+/g, "");
  const chapter = parseInt(m[2], 10);
  const verse = m[3] ? parseInt(m[3], 10) : null;
  if (!Number.isFinite(chapter) || chapter < 1) return null;

  let matched: BookInfo | undefined;
  for (const b of books) {
    const aliases = b.aliases.split(",").map((s) => s.trim());
    const normName = normalizeSearch(b.name).replace(/\s+/g, "");
    if (normName === rawBook || aliases.includes(rawBook)) {
      matched = b;
      break;
    }
  }
  if (!matched) {
    matched = books.find((b) => {
      const normName = normalizeSearch(b.name).replace(/\s+/g, "");
      return normName.startsWith(rawBook) && rawBook.length >= 2;
    });
  }
  if (!matched) return null;
  const clampedChapter = Math.max(1, Math.min(matched.chapters, chapter));
  return {
    book: matched.id,
    bookName: matched.name,
    chapter: clampedChapter,
    verse: verse && verse >= 1 ? verse : null,
  };
}

/** Split verse text into segments highlighting the accent-insensitive query match. */
export function splitHighlight(text: string, query: string): Array<{ text: string; match: boolean }> {
  const normQ = normalizeSearch(query);
  if (normQ.length < 2) return [{ text, match: false }];

  // Build mapping from normalized char index back to original string index
  const normChars: string[] = [];
  const origStarts: number[] = [];
  const origEnds: number[] = [];

  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i)!;
    const len = cp > 0xffff ? 2 : 1;
    const ch = text.slice(i, i + len);
    const n = ch
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const nc of n) {
      normChars.push(nc);
      origStarts.push(i);
      origEnds.push(i + len);
    }
    i += len;
  }

  const normText = normChars.join("");
  const out: Array<{ text: string; match: boolean }> = [];
  let cursor = 0;
  let searchFrom = 0;

  while (searchFrom < normText.length) {
    const idx = normText.indexOf(normQ, searchFrom);
    if (idx < 0) break;
    const startOrig = origStarts[idx];
    const endOrig = origEnds[idx + normQ.length - 1];
    if (startOrig > cursor) {
      out.push({ text: text.slice(cursor, startOrig), match: false });
    }
    out.push({ text: text.slice(startOrig, endOrig), match: true });
    cursor = endOrig;
    searchFrom = idx + normQ.length;
  }
  if (cursor < text.length) {
    out.push({ text: text.slice(cursor), match: false });
  }
  return out.length ? out : [{ text, match: false }];
}

/**
 * Deterministic printed-Bible page number estimate (1..~1200) across the 66 books.
 * Gives the reader a stable, authentic printed-book sense of place (e.g. Psalm 23 ~ p. 542).
 */
export function estimateBookPage(books: BookInfo[], bookId: number, chapter: number): number {
  let chaptersBefore = 0;
  for (const b of books) {
    if (b.id >= bookId) break;
    chaptersBefore += b.chapters;
  }
  return Math.max(1, Math.round((chaptersBefore + chapter) * 1.05));
}

/** Measure UTF-8 byte length (embeddedReact truncates a single <Text> node at 255 bytes). */
export function utf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

/**
 * Split a long text string into word-boundary chunks strictly <= maxBytes UTF-8 bytes
 * so embeddedReact's 255-byte ER_TEXT_MAX buffer never truncates scripture.
 */
export function splitTextByUtf8Bytes(text: string, maxBytes = 210): string[] {
  if (utf8ByteLength(text) <= maxBytes) return [text];
  const words = text.split(" ");
  const chunks: string[] = [];
  let cur = "";
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (cur && utf8ByteLength(candidate) > maxBytes) {
      chunks.push(cur);
      cur = w;
    } else {
      cur = candidate;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

/**
 * Group verses into paragraph blocks where every rendered <Text> node is guaranteed
 * <= 210 UTF-8 bytes (well below embeddedReact's 255-byte ER_TEXT_MAX limit).
 */
export function buildSafePageBlocks(verses: VerseRow[], maxBytes = 210): string[] {
  const blocks: string[] = [];
  let current = "";

  for (const v of verses) {
    const piece = `${toSuperscript(v.verse)} ${v.text}`;
    const candidate = current ? `${current} ${piece}` : piece;
    if (utf8ByteLength(candidate) <= maxBytes) {
      current = candidate;
    } else {
      if (current) {
        blocks.push(current);
        current = "";
      }
      if (utf8ByteLength(piece) <= maxBytes) {
        current = piece;
      } else {
        const sub = splitTextByUtf8Bytes(piece, maxBytes);
        for (let i = 0; i < sub.length - 1; i++) {
          blocks.push(sub[i]);
        }
        current = sub[sub.length - 1] ?? "";
      }
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

/**
 * Split a single verse ("¹ No princípio...") into <=210-byte UTF-8 chunks
 * so embeddedReact's 255-byte ER_TEXT_MAX buffer never truncates long verses.
 */
export function formatVerseChunks(v: VerseRow, maxBytes = 210): string[] {
  const full = `${toSuperscript(v.verse)} ${v.text}`;
  return splitTextByUtf8Bytes(full, maxBytes);
}

/**
 * Paginate a chapter into crisp printed-book pages where each verse is an independent
 * guided-reading unit (matching RenderedPage's per-verse layout so pages fill cleanly).
 */
export function paginateChapter(
  chapterData: ChapterData,
  books: BookInfo[],
  opts: { bodySize: number; lineRatio: number; columnWidth: number; columnHeight: number }
): BiblePage[] {
  const { bodySize, lineRatio, columnWidth, columnHeight } = opts;
  const lineHeight = Math.round(bodySize * lineRatio);
  const verseGapPx = 4;
  const charsPerLine = Math.max(24, Math.floor((columnWidth - 16) / (bodySize * 0.465)));

  const headingByVerse = new Map<number, string>();
  for (const h of chapterData.headings) {
    headingByVerse.set(h.verse, h.title);
  }

  const basePageNum = estimateBookPage(books, chapterData.book, chapterData.chapter);
  const rawPages: Array<{ startsChapter: boolean; heading: string | null; verses: VerseRow[] }> = [];

  let currentVerses: VerseRow[] = [];
  let currentHeading: string | null = headingByVerse.get(1) ?? null;
  let startsChapter = true;

  const estimatePageHeightPx = (verses: VerseRow[], hasHeading: boolean, isStart: boolean): number => {
    let px = 14 + (hasHeading ? Math.round(bodySize * 1.6) + 16 : isStart ? 12 : 6);
    for (let i = 0; i < verses.length; i++) {
      const chunks = formatVerseChunks(verses[i], 210);
      const isDropCapVerse = isStart && i === 0;
      const cpl = isDropCapVerse ? Math.max(18, charsPerLine - 6) : charsPerLine;
      let vLines = 0;
      for (const ch of chunks) {
        vLines += Math.max(1, Math.ceil((ch.length * 1.05) / cpl));
      }
      let vPx = vLines * lineHeight + 4;
      if (isDropCapVerse) {
        const minDropPx = Math.round(bodySize * 2.4);
        if (vPx < minDropPx) vPx = minDropPx;
      }
      px += vPx + (i > 0 ? verseGapPx : 0);
    }
    return px;
  };

  for (let i = 0; i < chapterData.verses.length; i++) {
    const v = chapterData.verses[i];
    const candidate = [...currentVerses, v];
    const projectedPx = estimatePageHeightPx(candidate, currentHeading !== null, startsChapter);

    if (currentVerses.length > 0 && projectedPx > columnHeight) {
      rawPages.push({
        startsChapter,
        heading: currentHeading,
        verses: currentVerses,
      });
      currentVerses = [];
      startsChapter = false;
      currentHeading = headingByVerse.get(v.verse) ?? null;
    }

    currentVerses.push(v);
  }

  if (currentVerses.length > 0 || rawPages.length === 0) {
    rawPages.push({
      startsChapter,
      heading: currentHeading,
      verses: currentVerses,
    });
  }

  return rawPages.map((p, idx) => ({
    book: chapterData.book,
    chapter: chapterData.chapter,
    pageInChapter: idx,
    totalPagesInChapter: rawPages.length,
    startsChapter: p.startsChapter,
    heading: p.heading,
    verses: p.verses,
    firstVerse: p.verses[0]?.verse ?? 1,
    lastVerse: p.verses[p.verses.length - 1]?.verse ?? 1,
    estimatedBookPage: basePageNum + idx,
  }));
}

/** Curated Evangelical Verses of the Day (all 66-book canonical references). */
const DAILY_VERSE_REFS: Array<{ book: number; chapter: number; verse: number }> = [
  { book: 19, chapter: 119, verse: 105 }, // Salmos 119:105
  { book: 19, chapter: 23, verse: 1 },    // Salmos 23:1
  { book: 43, chapter: 3, verse: 16 },    // João 3:16
  { book: 45, chapter: 8, verse: 28 },    // Romanos 8:28
  { book: 50, chapter: 4, verse: 13 },    // Filipenses 4:13
  { book: 20, chapter: 3, verse: 5 },     // Provérbios 3:5
  { book: 23, chapter: 41, verse: 10 },   // Isaías 41:10
  { book: 40, chapter: 11, verse: 28 },   // Mateus 11:28
  { book: 19, chapter: 46, verse: 1 },    // Salmos 46:1
  { book: 6, chapter: 1, verse: 9 },      // Josué 1:9
  { book: 24, chapter: 29, verse: 11 },   // Jeremias 29:11
  { book: 43, chapter: 14, verse: 6 },    // João 14:6
  { book: 19, chapter: 27, verse: 1 },    // Salmos 27:1
  { book: 58, chapter: 11, verse: 1 },    // Hebreus 11:1
  { book: 45, chapter: 12, verse: 2 },    // Romanos 12:2
  { book: 19, chapter: 91, verse: 1 },    // Salmos 91:1
];

export function getVerseOfDayRef(nowMs = Date.now()): { book: number; chapter: number; verse: number } {
  // embeddedReact exposes only Date.now() by default (no Date constructor).
  const dayIndex = Math.max(0, Math.floor(nowMs / 86400000));
  return DAILY_VERSE_REFS[dayIndex % DAILY_VERSE_REFS.length];
}

export interface PlanSectionDef {
  id: string;
  title: string;
  testament: "AT" | "NT";
  startBook: number;
  endBook: number;
}

export interface PlanChapterRef {
  book: number;
  bookName: string;
  abbr: string;
  chapter: number;
}

export interface PlanBookRange {
  book: number;
  bookName: string;
  abbr: string;
  startChapter: number;
  endChapter: number;
}

export interface PlanDayEntry {
  day: number; // 1..365
  sectionId: string;
  sectionTitle: string;
  testament: "AT" | "NT";
  chapters: PlanChapterRef[];
  ranges: PlanBookRange[];
  label: string;
}

export const PLAN_SECTIONS: PlanSectionDef[] = [
  { id: "patriarcas", title: "A Criação e os Patriarcas", testament: "AT", startBook: 1, endBook: 1 },
  { id: "exodo-lei", title: "O Êxodo e a Lei", testament: "AT", startBook: 2, endBook: 5 },
  { id: "conquista-juizes", title: "Conquista e Juízes", testament: "AT", startBook: 6, endBook: 8 },
  { id: "reino-unido", title: "Reino Unido", testament: "AT", startBook: 9, endBook: 10 },
  { id: "reino-dividido", title: "Reino Dividido e Retorno", testament: "AT", startBook: 11, endBook: 17 },
  { id: "sabedoria-louvor", title: "Sabedoria e Louvor", testament: "AT", startBook: 18, endBook: 22 },
  { id: "profetas-maiores", title: "Profetas Maiores", testament: "AT", startBook: 23, endBook: 27 },
  { id: "profetas-menores", title: "Profetas Menores", testament: "AT", startBook: 28, endBook: 39 },
  { id: "evangelhos", title: "Os Evangelhos", testament: "NT", startBook: 40, endBook: 43 },
  { id: "igreja-primitiva", title: "Igreja Primitiva", testament: "NT", startBook: 44, endBook: 44 },
  { id: "cartas-paulo", title: "Cartas de Paulo", testament: "NT", startBook: 45, endBook: 57 },
  { id: "cartas-apocalipse", title: "Cartas Gerais e Apocalipse", testament: "NT", startBook: 58, endBook: 66 },
];

export function computePlanPercent(completedDays: number[]): number {
  const unique = new Set(
    completedDays.filter((n) => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 365)
  ).size;
  if (unique <= 0) return 0;
  if (unique >= 365) return 100;
  return Math.min(99, Math.max(1, Math.floor((unique / 365) * 100)));
}

function formatPlanRanges(chapters: PlanChapterRef[]): { ranges: PlanBookRange[]; label: string } {
  const ranges: PlanBookRange[] = [];
  for (const ch of chapters) {
    const last = ranges[ranges.length - 1];
    if (last && last.book === ch.book && ch.chapter === last.endChapter + 1) {
      last.endChapter = ch.chapter;
    } else {
      ranges.push({
        book: ch.book,
        bookName: ch.bookName,
        abbr: ch.abbr,
        startChapter: ch.chapter,
        endChapter: ch.chapter,
      });
    }
  }
  const useAbbr = ranges.length >= 3;
  const label = ranges
    .map((r) => {
      const name = useAbbr ? r.abbr : r.bookName;
      return r.startChapter === r.endChapter
        ? `${name} ${r.startChapter}`
        : `${name} ${r.startChapter}–${r.endChapter}`;
    })
    .join(" · ");
  return { ranges, label };
}

/** Deterministic 365-day Evangelical Bible Reading Plan covering all 66 books / 1,189 chapters in 12 canonical phases. */
export function buildReadingPlan(books: BookInfo[], uiLanguage: UiLanguageId = "pt-BR"): PlanDayEntry[] {
  const sortedBooks = [...books].sort((a, b) => a.id - b.id);
  const buckets = PLAN_SECTIONS.map((sec) => {
    const chapters: PlanChapterRef[] = [];
    for (const b of sortedBooks) {
      if (b.id >= sec.startBook && b.id <= sec.endBook) {
        for (let c = 1; c <= b.chapters; c++) {
          chapters.push({ book: b.id, bookName: b.name, abbr: b.abbr || b.name.slice(0, 3), chapter: c });
        }
      }
    }
    return { sec, chapters };
  }).filter((b) => b.chapters.length > 0);

  if (buckets.length === 0) return [];

  const totalChapters = buckets.reduce((acc, b) => acc + b.chapters.length, 0);
  const totalDays = 365;

  const quotas = buckets.map((b) => {
    const exact = (b.chapters.length / totalChapters) * totalDays;
    const base = Math.max(1, Math.floor(exact));
    return { ...b, days: base, remainder: exact - Math.floor(exact) };
  });
  let sumDays = quotas.reduce((acc, q) => acc + q.days, 0);
  while (sumDays < totalDays) {
    let bestIdx = 0;
    for (let i = 1; i < quotas.length; i++) {
      if (quotas[i].remainder > quotas[bestIdx].remainder) bestIdx = i;
    }
    quotas[bestIdx].days += 1;
    quotas[bestIdx].remainder = -1;
    sumDays += 1;
  }
  while (sumDays > totalDays) {
    let bestIdx = -1;
    for (let i = 0; i < quotas.length; i++) {
      if (quotas[i].days > 1 && (bestIdx < 0 || quotas[i].remainder < quotas[bestIdx].remainder)) {
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    quotas[bestIdx].days -= 1;
    sumDays -= 1;
  }

  const plan: PlanDayEntry[] = [];
  let dayNum = 1;
  for (const q of quotas) {
    const S = q.chapters.length;
    const D = q.days;
    for (let i = 0; i < D; i++) {
      const start = Math.floor((i * S) / D);
      const end = Math.floor(((i + 1) * S) / D);
      const slice = end > start ? q.chapters.slice(start, end) : [q.chapters[Math.min(S - 1, start)]];
      const { ranges, label } = formatPlanRanges(slice);
      plan.push({
        day: dayNum++,
        sectionId: q.sec.id,
        sectionTitle: localizePlanSectionTitle(q.sec.id, q.sec.title, uiLanguage),
        testament: q.sec.testament,
        chapters: slice,
        ranges,
        label,
      });
    }
  }
  return plan;
}
