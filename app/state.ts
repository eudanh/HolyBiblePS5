import {
  CHROME_SIZE_PRESETS,
  FONT_SIZE_PRESETS,
  GUIDE_STYLE_ORDER,
  LAYOUT_FORMAT_LABELS,
  PAGE_TURN_LABELS,
  PALETTES,
  SPACING_PRESETS,
  type ChromeSizeId,
  type FontSizeId,
  type GuideStyleId,
  type LayoutFormatId,
  type PageTurnModeId,
  type PaperThemeId,
  type SpacingId,
} from "./theme.ts";
import { UI_LANGUAGE_LABELS, type UiLanguageId } from "./i18n.ts";
import type { BookInfo, ChapterData, SearchHit, TranslationInfo } from "./bible-engine.ts";

export interface Bookmark {
  id: string;
  book: number;
  bookName: string;
  chapter: number;
  verse: number;
  excerpt: string;
  translation: string;
  savedAt: string;
}

export interface ReaderSettings {
  uiLanguage: UiLanguageId;
  translation: string;
  fontSize: FontSizeId;
  chromeSize: ChromeSizeId;
  guideStyle: GuideStyleId;
  paper: PaperThemeId;
  format: LayoutFormatId;
  spacing: SpacingId;
  pageTurnMode: PageTurnModeId;
  pageSound: boolean;
}

export interface PersistedState {
  lastBook: number;
  lastChapter: number;
  lastPage: number;
  lastReadAt: string;
  settings: ReaderSettings;
  bookmarks: Bookmark[];
  completedPlanDays: number[];
}

export interface BibliaNativeBridge {
  listTranslations(): TranslationInfo[];
  listBooks(): BookInfo[];
  getChapter(translation: string, book: number, chapter: number): ChapterData;
  search(
    translation: string,
    queryNorm: string,
    filter: string,
    limit: number,
    offset?: number
  ): { total: number; results: SearchHit[] };
  getVerse(translation: string, book: number, chapter: number, verse: number): SearchHit | null;
  getRandomVerse(translation: string, seed: number): SearchHit | null;
  loadState(): string;
  saveState(json: string): boolean;
  playSound(name: "page" | "tick"): boolean;
}

export function getNative(): BibliaNativeBridge | null {
  return (globalThis as unknown as { __bibliaNative?: BibliaNativeBridge }).__bibliaNative ?? null;
}

export function detectSystemUiLanguage(): UiLanguageId {
  const raw = (globalThis as unknown as { __ps5ReactNative?: { language?: string } })
    .__ps5ReactNative?.language;
  if (raw && raw in UI_LANGUAGE_LABELS) {
    return raw as UiLanguageId;
  }
  return "en";
}

export function defaultTranslationForUiLanguage(
  uiLang: UiLanguageId,
  translations: TranslationInfo[]
): string {
  const preferredByLang: Record<UiLanguageId, string[]> = {
    "pt-BR": ["NVI", "ACF", "ARA", "BLIVRE"],
    en: ["EN_NIV", "EN_ESV", "EN_KJV"],
    es: ["ES_RVR60"],
    fr: ["FR_APEE"],
    de: ["DE_SCH51"],
    it: ["IT_IRB"],
  };
  const candidates = preferredByLang[uiLang] ?? preferredByLang.en;
  for (const code of candidates) {
    if (translations.some((t) => t.code === code)) return code;
  }
  const byLangCode = translations.find((t) =>
    uiLang.toLowerCase().startsWith((t.languageCode || "").toLowerCase())
  );
  if (byLangCode) return byLangCode.code;
  const fallbackEn = translations.find((t) => t.languageCode === "en");
  return fallbackEn?.code ?? translations[0]?.code ?? "EN_NIV";
}

export function defaultState(
  defaultTranslation = "EN_NIV",
  defaultUiLanguage: UiLanguageId = detectSystemUiLanguage()
): PersistedState {
  return {
    lastBook: 19, // Psalms 23
    lastChapter: 23,
    lastPage: 0,
    lastReadAt: "—",
    settings: {
      uiLanguage: defaultUiLanguage,
      translation: defaultTranslation,
      fontSize: "grande",
      chromeSize: "normal",
      guideStyle: "linha-vinho",
      paper: "marfim",
      format: "duas-paginas",
      spacing: "confortavel",
      pageTurnMode: "dpad",
      pageSound: true,
    },
    bookmarks: [],
    completedPlanDays: [],
  };
}

export function loadPersistedState(
  defaultTranslation = "EN_NIV",
  defaultUiLanguage: UiLanguageId = detectSystemUiLanguage()
): PersistedState {
  const base = defaultState(defaultTranslation, defaultUiLanguage);
  try {
    const raw = getNative()?.loadState();
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const ps = (parsed.settings ?? {}) as Partial<ReaderSettings>;
    const validDays = Array.isArray(parsed.completedPlanDays)
      ? Array.from(
          new Set(
            parsed.completedPlanDays.filter(
              (n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 365
            )
          )
        ).sort((a, b) => a - b)
      : [];

    const lastBook =
      typeof parsed.lastBook === "number" && Number.isInteger(parsed.lastBook) && parsed.lastBook >= 1 && parsed.lastBook <= 66
        ? parsed.lastBook
        : base.lastBook;
    const lastChapter =
      typeof parsed.lastChapter === "number" && Number.isInteger(parsed.lastChapter) && parsed.lastChapter >= 1
        ? parsed.lastChapter
        : base.lastChapter;
    const lastPage =
      typeof parsed.lastPage === "number" && Number.isInteger(parsed.lastPage) && parsed.lastPage >= 0
        ? parsed.lastPage
        : base.lastPage;

    return {
      lastBook,
      lastChapter,
      lastPage,
      lastReadAt: typeof parsed.lastReadAt === "string" && parsed.lastReadAt ? parsed.lastReadAt : base.lastReadAt,
      settings: {
        uiLanguage: ps.uiLanguage && ps.uiLanguage in UI_LANGUAGE_LABELS ? ps.uiLanguage : base.settings.uiLanguage,
        translation: typeof ps.translation === "string" && ps.translation ? ps.translation : base.settings.translation,
        fontSize: ps.fontSize && ps.fontSize in FONT_SIZE_PRESETS ? ps.fontSize : base.settings.fontSize,
        chromeSize: ps.chromeSize && ps.chromeSize in CHROME_SIZE_PRESETS ? ps.chromeSize : base.settings.chromeSize,
        guideStyle:
          ps.guideStyle && (GUIDE_STYLE_ORDER as readonly string[]).includes(ps.guideStyle)
            ? ps.guideStyle
            : base.settings.guideStyle,
        paper: ps.paper && ps.paper in PALETTES ? ps.paper : base.settings.paper,
        format: ps.format && ps.format in LAYOUT_FORMAT_LABELS ? ps.format : base.settings.format,
        spacing: ps.spacing && ps.spacing in SPACING_PRESETS ? ps.spacing : base.settings.spacing,
        pageTurnMode: ps.pageTurnMode && ps.pageTurnMode in PAGE_TURN_LABELS ? ps.pageTurnMode : base.settings.pageTurnMode,
        pageSound: typeof ps.pageSound === "boolean" ? ps.pageSound : base.settings.pageSound,
      },
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.slice(0, 120) : [],
      completedPlanDays: validDays,
    };
  } catch {
    return base;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    getNative()?.saveState(JSON.stringify(state));
  } catch {
    // Ignore storage failures safely in sandbox fallback
  }
}

export function playCue(kind: "page" | "tick", enabled: boolean): void {
  if (!enabled) return;
  try {
    getNative()?.playSound(kind);
  } catch {
    // Ignore
  }
}
