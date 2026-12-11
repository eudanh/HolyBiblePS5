import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "@ps5-react/core";
import {
  CHROME_SIZE_PRESETS,
  FONT_SIZE_PRESETS,
  PALETTES,
  SPACING_PRESETS,
} from "./theme";
import { getUiStrings, localizeBooks } from "./i18n";
import {
  buildReadingPlan,
  computePlanPercent,
  estimateBookPage,
  paginateChapter,
  type BookInfo,
  type ChapterData,
  type PlanDayEntry,
  type TranslationInfo,
} from "./bible-engine";
import {
  defaultTranslationForUiLanguage,
  detectSystemUiLanguage,
  getNative,
  loadPersistedState,
  playCue,
  savePersistedState,
  type Bookmark,
  type PersistedState,
  type ReaderSettings,
} from "./state";
import { HomeScreen } from "./screens/HomeScreen";
import { ReaderScreen } from "./screens/ReaderScreen";
import { NavigateScreen } from "./screens/NavigateScreen";
import { SearchScreen } from "./screens/SearchScreen";
import { SettingsOverlay } from "./screens/SettingsOverlay";
import { BookmarksScreen, PlanScreen } from "./screens/ExtrasScreens";

type ActiveScreen = "home" | "reader" | "navigate" | "search" | "bookmarks" | "plan";

const FALLBACK_TRANSLATIONS: TranslationInfo[] = [
  {
    code: "NVI",
    name: "Nova Versão Internacional",
    shortName: "NVI",
    license: "",
    languageCode: "pt",
    languageName: "Português",
    external: false,
  },
];

const FALLBACK_BOOKS: BookInfo[] = [
  {
    id: 19,
    usfx: "PSA",
    testament: "AT",
    name: "Salmos",
    abbr: "Sl",
    aliases: "salmos,sl",
    chapters: 150,
  },
];

export function App() {
  const native = getNative();

  const translations = useMemo(() => {
    const list = native?.listTranslations() ?? [];
    return list.length > 0 ? list : FALLBACK_TRANSLATIONS;
  }, [native]);

  const rawBooks = useMemo(() => {
    const list = native?.listBooks() ?? [];
    return list.length > 0 ? list : FALLBACK_BOOKS;
  }, [native]);

  const [persisted, setPersisted] = useState<PersistedState>(() => {
    const sysLang = detectSystemUiLanguage();
    const defaultTr = defaultTranslationForUiLanguage(sysLang, translations);
    return loadPersistedState(defaultTr, sysLang);
  });

  const commitPersisted = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setPersisted((prev) => {
      const next = updater(prev);
      if (next !== prev) {
        savePersistedState(next);
      }
      return next;
    });
  }, []);

  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    savePersistedState(persisted);
  }, [persisted]);

  const settings = persisted.settings;
  const books = useMemo(
    () => localizeBooks(rawBooks, settings.uiLanguage),
    [rawBooks, settings.uiLanguage]
  );
  const plan = useMemo(
    () => buildReadingPlan(books, settings.uiLanguage),
    [books, settings.uiLanguage]
  );

  // Unique launch seed so Verse of the Day automatically changes every time the app opens
  const [launchSeed] = useState<number>(() => Math.floor(Date.now() % 1000000007));

  const [screen, setScreen] = useState<ActiveScreen>("home");
  const [returnScreen, setReturnScreen] = useState<ActiveScreen>("home");
  const [readerOrigin, setReaderOrigin] = useState<ActiveScreen>("home");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [highlightVerse, setHighlightVerse] = useState<number | null>(null);

  // Preserved focus & scroll states across all screens when returning with Circle (Back)
  const [homeFocusedKey, setHomeFocusedKey] = useState<string>("home-continue");
  const [navFocusTarget, setNavFocusTarget] = useState<"book" | "chapter">("book");
  const [searchQuery, setSearchQuery] = useState<string>(() =>
    persisted.settings.uiLanguage === "pt-BR" || persisted.settings.uiLanguage === "es"
      ? "pastor"
      : "Jo 3:16"
  );
  const [searchFilterIdx, setSearchFilterIdx] = useState<number>(0);
  const [searchFocusedRow, setSearchFocusedRow] = useState<number>(0);
  const [searchScrollOffset, setSearchScrollOffset] = useState<number>(0);
  const [bookmarksOffset, setBookmarksOffset] = useState<number>(0);
  const [bookmarksFocusedIdx, setBookmarksFocusedIdx] = useState<number>(0);

  // Bounded Reading Plan session + preserved scroll position in PlanScreen
  const [activePlanDay, setActivePlanDay] = useState<PlanDayEntry | null>(null);
  const [planChapterIndex, setPlanChapterIndex] = useState(0);
  const [planOffset, setPlanOffset] = useState<number>(() => {
    const done = new Set(persisted.completedPlanDays);
    const idx = plan.findIndex((e) => !done.has(e.day));
    const target = idx >= 0 ? idx : 0;
    return Math.floor(target / 7) * 7;
  });
  const [planFocusedLocal, setPlanFocusedLocal] = useState<number>(0);

  const palette = PALETTES[settings.paper] ?? PALETTES.marfim;
  const ui = getUiStrings(settings.uiLanguage);

  const activeTranslation =
    translations.find((t) => t.code === settings.translation) ?? translations[0];

  const updateSettings = useCallback(
    (patch: Partial<ReaderSettings>) => {
      playCue("tick", settings.pageSound);
      commitPersisted((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [settings.pageSound, commitPersisted]
  );

  const currentChapterData: ChapterData = useMemo(() => {
    const data = native?.getChapter(activeTranslation.code, persisted.lastBook, persisted.lastChapter);
    if (data && data.verses.length > 0) return data;
    return {
      book: persisted.lastBook,
      chapter: persisted.lastChapter,
      headings: [{ verse: 1, title: "O Bom Pastor" }],
      verses: [{ verse: 1, text: "O Senhor é o meu pastor, nada me faltará." }],
    };
  }, [native, activeTranslation.code, persisted.lastBook, persisted.lastChapter]);

  // Bounded next/prev chapter refs when reading inside a Reading Plan day!
  const nextChapterRef = useMemo(() => {
    if (activePlanDay) {
      const next = activePlanDay.chapters[planChapterIndex + 1];
      return next ? { book: next.book, chapter: next.chapter } : null;
    }
    const bookInfo = books.find((b) => b.id === persisted.lastBook);
    if (!bookInfo) return null;
    if (persisted.lastChapter < bookInfo.chapters) {
      return { book: bookInfo.id, chapter: persisted.lastChapter + 1 };
    }
    const nextBook = books.find((b) => b.id === bookInfo.id + 1);
    return nextBook ? { book: nextBook.id, chapter: 1 } : null;
  }, [activePlanDay, planChapterIndex, books, persisted.lastBook, persisted.lastChapter]);

  const prevChapterRef = useMemo(() => {
    if (activePlanDay) {
      const prev = activePlanDay.chapters[planChapterIndex - 1];
      return prev ? { book: prev.book, chapter: prev.chapter } : null;
    }
    if (persisted.lastChapter > 1) {
      return { book: persisted.lastBook, chapter: persisted.lastChapter - 1 };
    }
    const prevBook = books.find((b) => b.id === persisted.lastBook - 1);
    return prevBook ? { book: prevBook.id, chapter: prevBook.chapters } : null;
  }, [activePlanDay, planChapterIndex, books, persisted.lastBook, persisted.lastChapter]);

  const nextChapterData = useMemo(() => {
    if (!nextChapterRef || !native) return null;
    const data = native.getChapter(activeTranslation.code, nextChapterRef.book, nextChapterRef.chapter);
    return data && data.verses.length > 0 ? data : null;
  }, [native, activeTranslation.code, nextChapterRef]);

  // Automatic fresh Verse of the Day on every launch (with localized bookName)
  const dailyVerse = useMemo(() => {
    if (!native) return null;
    const raw = native.getRandomVerse(activeTranslation.code, launchSeed);
    if (!raw) return null;
    const locName = books.find((b) => b.id === raw.book)?.name ?? raw.bookName;
    return { ...raw, bookName: locName };
  }, [native, activeTranslation.code, launchSeed, books]);

  const openChapter = useCallback(
    (
      book: number,
      chapter: number,
      verse: number | null = null,
      origin: ActiveScreen = "home",
      planEntry: PlanDayEntry | null = null,
      planChIdx = 0
    ) => {
      playCue("page", settings.pageSound);
      setHighlightVerse(verse);
      setReaderOrigin(origin);
      setActivePlanDay(planEntry);
      setPlanChapterIndex(planChIdx);
      const totalMin = Math.floor(Date.now() / 60000);
      const hh = String(((Math.floor(totalMin / 60) % 24) + 24) % 24).padStart(2, "0");
      const mm = String(((totalMin % 60) + 60) % 60).padStart(2, "0");
      commitPersisted((prev) => ({
        ...prev,
        lastBook: book,
        lastChapter: chapter,
        lastPage: 0,
        lastReadAt: `${hh}:${mm}`,
      }));
      setScreen("reader");
    },
    [settings.pageSound, commitPersisted]
  );

  // Page turning with bounded Reading Plan day enforcement
  const turnPage = useCallback(
    (delta: number) => {
      const fontPreset = FONT_SIZE_PRESETS[settings.fontSize] ?? FONT_SIZE_PRESETS.grande;
      const chromePreset = CHROME_SIZE_PRESETS[settings.chromeSize] ?? CHROME_SIZE_PRESETS.normal;
      const spacingPreset = SPACING_PRESETS[settings.spacing] ?? SPACING_PRESETS.confortavel;
      const isTwoPage = settings.format === "duas-paginas";
      const step = isTwoPage ? 2 : 1;
      const pages = paginateChapter(currentChapterData, books, {
        bodySize: fontPreset.body,
        lineRatio: spacingPreset.lineRatio,
        columnWidth: isTwoPage ? 804 : 1320,
        columnHeight: chromePreset.header >= 22 ? 810 : 840,
      });

      const target = persisted.lastPage + delta * step;
      if (target >= 0 && target < pages.length) {
        playCue("page", settings.pageSound);
        setHighlightVerse(null);
        commitPersisted((prev) => ({ ...prev, lastPage: target }));
        return;
      }
      if (delta > 0 && nextChapterRef) {
        openChapter(
          nextChapterRef.book,
          nextChapterRef.chapter,
          null,
          readerOrigin,
          activePlanDay,
          activePlanDay ? planChapterIndex + 1 : 0
        );
        return;
      }
      if (delta < 0 && prevChapterRef) {
        openChapter(
          prevChapterRef.book,
          prevChapterRef.chapter,
          null,
          readerOrigin,
          activePlanDay,
          activePlanDay ? Math.max(0, planChapterIndex - 1) : 0
        );
      }
    },
    [
      settings.fontSize,
      settings.chromeSize,
      settings.spacing,
      settings.format,
      settings.pageSound,
      currentChapterData,
      books,
      persisted.lastPage,
      nextChapterRef,
      prevChapterRef,
      readerOrigin,
      activePlanDay,
      planChapterIndex,
      openChapter,
      commitPersisted,
    ]
  );

  const stepChapter = useCallback(
    (delta: number) => {
      if (delta > 0 && nextChapterRef) {
        openChapter(
          nextChapterRef.book,
          nextChapterRef.chapter,
          null,
          readerOrigin,
          activePlanDay,
          activePlanDay ? planChapterIndex + 1 : 0
        );
      } else if (delta < 0 && prevChapterRef) {
        openChapter(
          prevChapterRef.book,
          prevChapterRef.chapter,
          null,
          readerOrigin,
          activePlanDay,
          activePlanDay ? Math.max(0, planChapterIndex - 1) : 0
        );
      }
    },
    [nextChapterRef, prevChapterRef, readerOrigin, activePlanDay, planChapterIndex, openChapter]
  );

  const currentBookInfo = books.find((b) => b.id === persisted.lastBook) ?? books[0];
  const currentBookmarkId = `${persisted.lastBook}:${persisted.lastChapter}`;
  const isCurrentBookmarked = persisted.bookmarks.some((b) => b.id === currentBookmarkId);

  const toggleBookmark = useCallback(() => {
    playCue("tick", settings.pageSound);
    commitPersisted((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === currentBookmarkId);
      if (exists) {
        return { ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== currentBookmarkId) };
      }
      const firstVerse = currentChapterData.verses[0];
      const bm: Bookmark = {
        id: currentBookmarkId,
        book: persisted.lastBook,
        bookName: currentBookInfo.name,
        chapter: persisted.lastChapter,
        verse: firstVerse?.verse ?? 1,
        excerpt: firstVerse?.text ?? "",
        translation: activeTranslation.code,
        savedAt: ui.savedOne,
      };
      return { ...prev, bookmarks: [bm, ...prev.bookmarks].slice(0, 120) };
    });
  }, [
    settings.pageSound,
    commitPersisted,
    currentBookmarkId,
    currentChapterData.verses,
    persisted.lastBook,
    persisted.lastChapter,
    currentBookInfo.name,
    activeTranslation.code,
    ui.savedOne,
  ]);

  const deleteBookmark = useCallback(
    (id: string) => {
      playCue("tick", settings.pageSound);
      commitPersisted((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((b) => b.id !== id),
      }));
    },
    [settings.pageSound, commitPersisted]
  );

  const togglePlanDay = useCallback(
    (day: number) => {
      if (!Number.isInteger(day) || day < 1 || day > 365) return;
      playCue("tick", settings.pageSound);
      commitPersisted((prev) => {
        const exists = prev.completedPlanDays.includes(day);
        const nextDays = exists
          ? prev.completedPlanDays.filter((d) => d !== day)
          : Array.from(new Set([...prev.completedPlanDays, day])).sort((a, b) => a - b);
        return { ...prev, completedPlanDays: nextDays };
      });
    },
    [settings.pageSound, commitPersisted]
  );

  const completeActivePlanDay = useCallback(() => {
    if (!activePlanDay) return;
    playCue("tick", settings.pageSound);
    const day = activePlanDay.day;
    commitPersisted((prev) => {
      if (prev.completedPlanDays.includes(day)) return prev;
      return {
        ...prev,
        completedPlanDays: Array.from(new Set([...prev.completedPlanDays, day])).sort((a, b) => a - b),
      };
    });
    setActivePlanDay(null);
    setScreen("plan");
  }, [activePlanDay, settings.pageSound, commitPersisted]);

  useEffect(() => {
    if (screen === "home") setHighlightVerse(null);
  }, [screen]);

  const lastPageNumber =
    estimateBookPage(books, persisted.lastBook, persisted.lastChapter) + persisted.lastPage;

  const lastExcerpt = currentChapterData.verses
    .slice(0, 2)
    .map((v) => v.text)
    .join(" ");

  const nextPlanDay = useMemo(() => {
    const set = new Set(persisted.completedPlanDays);
    for (let d = 1; d <= 365; d++) {
      if (!set.has(d)) return d;
    }
    return null;
  }, [persisted.completedPlanDays]);

  const planPercent = computePlanPercent(persisted.completedPlanDays);

  return (
    <View style={{ width: 1920, height: 1080, backgroundColor: palette.bg }}>
      {screen === "home" ? (
        <HomeScreen
          p={palette}
          ui={ui}
          translation={activeTranslation}
          lastBookName={currentBookInfo.name}
          lastChapter={persisted.lastChapter}
          lastHeading={currentChapterData.headings[0]?.title ?? null}
          lastExcerpt={lastExcerpt}
          lastPageNumber={lastPageNumber}
          lastReadAt={persisted.lastReadAt}
          dailyVerse={dailyVerse}
          bookmarkCount={persisted.bookmarks.length}
          planDay={nextPlanDay}
          planPercent={planPercent}
          focusedKey={homeFocusedKey}
          onFocusChange={setHomeFocusedKey}
          onContinueReading={() => {
            setActivePlanDay(null);
            setReaderOrigin("home");
            setScreen("reader");
          }}
          onOpenNavigate={() => {
            setReturnScreen("home");
            setNavFocusTarget("book");
            setScreen("navigate");
          }}
          onOpenSearch={() => {
            setReturnScreen("home");
            setScreen("search");
          }}
          onOpenBookmarks={() => setScreen("bookmarks")}
          onOpenPlan={() => setScreen("plan")}
          onOpenSettings={() => setSettingsOpen(true)}
          activeScope={!settingsOpen}
        />
      ) : null}

      {screen === "reader" ? (
        <ReaderScreen
          p={palette}
          ui={ui}
          books={books}
          translation={activeTranslation}
          settings={settings}
          chapterData={currentChapterData}
          nextChapterData={nextChapterData}
          pageIndex={persisted.lastPage}
          highlightVerse={highlightVerse}
          isBookmarked={isCurrentBookmarked}
          activePlanDay={activePlanDay}
          planChapterIndex={planChapterIndex}
          isPlanDayDone={activePlanDay ? persisted.completedPlanDays.includes(activePlanDay.day) : false}
          onTurnPage={turnPage}
          onStepChapter={stepChapter}
          onCompletePlanDay={completeActivePlanDay}
          onOpenNavigate={() => {
            setReturnScreen("reader");
            setNavFocusTarget("book");
            setScreen("navigate");
          }}
          onOpenSearch={() => {
            setReturnScreen("reader");
            setScreen("search");
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleBookmark={toggleBookmark}
          onBack={() => {
            if (readerOrigin === "navigate") {
              setNavFocusTarget("chapter");
            }
            setActivePlanDay(null);
            setScreen(readerOrigin);
          }}
          activeScope={!settingsOpen}
        />
      ) : null}

      {screen === "navigate" ? (
        <NavigateScreen
          p={palette}
          ui={ui}
          books={books}
          translation={activeTranslation}
          currentBook={persisted.lastBook}
          currentChapter={persisted.lastChapter}
          initialFocusTarget={navFocusTarget}
          onSelect={(b, c) => openChapter(b, c, null, "navigate", null, 0)}
          onClose={() => setScreen(returnScreen === "reader" ? "reader" : "home")}
        />
      ) : null}

      {screen === "search" ? (
        <SearchScreen
          p={palette}
          ui={ui}
          books={books}
          translation={activeTranslation}
          query={searchQuery}
          filterIdx={searchFilterIdx}
          focusedRow={searchFocusedRow}
          scrollOffset={searchScrollOffset}
          onQueryChange={setSearchQuery}
          onFilterIdxChange={setSearchFilterIdx}
          onFocusedRowChange={setSearchFocusedRow}
          onScrollOffsetChange={setSearchScrollOffset}
          onJumpToVerse={(b, c, v) => openChapter(b, c, v, "search", null, 0)}
          onClose={() => setScreen(returnScreen === "reader" ? "reader" : "home")}
        />
      ) : null}

      {screen === "bookmarks" ? (
        <BookmarksScreen
          p={palette}
          ui={ui}
          books={books}
          bookmarks={persisted.bookmarks}
          offset={bookmarksOffset}
          focusedIdx={bookmarksFocusedIdx}
          onOffsetChange={setBookmarksOffset}
          onFocusedIdxChange={setBookmarksFocusedIdx}
          onOpenBookmark={(bm) => openChapter(bm.book, bm.chapter, bm.verse, "bookmarks", null, 0)}
          onDeleteBookmark={deleteBookmark}
          onClose={() => setScreen("home")}
        />
      ) : null}

      {screen === "plan" ? (
        <PlanScreen
          p={palette}
          ui={ui}
          plan={plan}
          translation={activeTranslation}
          completedDays={persisted.completedPlanDays}
          offset={planOffset}
          focusedLocal={planFocusedLocal}
          onOffsetChange={setPlanOffset}
          onFocusedLocalChange={setPlanFocusedLocal}
          onToggleDay={togglePlanDay}
          onOpenPlanDay={(entry) => {
            const first = entry.chapters[0];
            if (first) openChapter(first.book, first.chapter, null, "plan", entry, 0);
          }}
          onClose={() => setScreen("home")}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsOverlay
          p={palette}
          ui={ui}
          settings={settings}
          translations={translations}
          previewBookName={currentBookInfo.name}
          previewChapter={currentChapterData}
          previewPageNumber={lastPageNumber}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </View>
  );
}
