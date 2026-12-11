import { useEffect, useMemo, useRef, useState } from "react";
import { FocusScope, View } from "@ps5-react/core";
import {
  CHROME_SIZE_PRESETS,
  FONT_SIZE_PRESETS,
  resolveGuideVisual,
  SPACING_PRESETS,
  type GuideStyleId,
  type Palette,
} from "../theme";
import type { UiStrings } from "../i18n";
import {
  formatVerseChunks,
  paginateChapter,
  type BiblePage,
  type BookInfo,
  type ChapterData,
  type PlanDayEntry,
  type TranslationInfo,
  type VerseRow,
} from "../bible-engine";
import { playCue, type ReaderSettings } from "../state";
import { BookmarkRibbon, Hairline, HintItem, PsGlyph, Sans, Serif } from "../ui-primitives";

function VerseBlock({
  verse,
  p,
  bodySize,
  lineHeight,
  isGuided,
  isSearchHighlighted,
  guideStyle,
}: {
  verse: VerseRow;
  p: Palette;
  bodySize: number;
  lineHeight: number;
  isGuided: boolean;
  isSearchHighlighted: boolean;
  guideStyle: GuideStyleId;
}) {
  const chunks = useMemo(() => formatVerseChunks(verse, 210), [verse]);
  const visual = resolveGuideVisual(guideStyle, p);

  const showGuide = isGuided && visual.mode !== "none";
  const isHighlight = showGuide && visual.mode === "highlight";
  const isUnderline = showGuide && visual.mode === "underline";

  const bgColor = isHighlight
    ? visual.bg
    : isSearchHighlighted
    ? p.accentSoft
    : "transparent";

  return (
    <View
      style={{
        paddingLeft: 8,
        paddingRight: 8,
        paddingTop: 2,
        paddingBottom: isUnderline ? 3 : 2,
        backgroundColor: bgColor,
        borderRadius: isHighlight ? 4 : 0,
        borderLeftWidth: isHighlight || isSearchHighlighted ? 3 : 0,
        borderLeftColor: isHighlight ? visual.line ?? p.accent : p.accent,
        borderBottomWidth: isUnderline ? 2 : 0,
        borderBottomColor: visual.line ?? p.accent,
      }}
    >
      {chunks.map((chunk, idx) => (
        <Serif key={idx} size={bodySize} color={p.ink} lineHeight={lineHeight}>
          {chunk}
        </Serif>
      ))}
    </View>
  );
}

function RenderedPage({
  page,
  p,
  bodySize,
  chapterNumSize,
  subtitleSize,
  lineHeight,
  width,
  guidedVerseIndex,
  guideStyle,
  highlightVerse,
}: {
  page: BiblePage;
  p: Palette;
  bodySize: number;
  chapterNumSize: number;
  subtitleSize: number;
  lineHeight: number;
  width: number;
  guidedVerseIndex: number | null;
  guideStyle: GuideStyleId;
  highlightVerse?: number | null;
}) {
  const firstVerse = page.verses[0];
  const restVerses = page.startsChapter ? page.verses.slice(1) : page.verses;

  return (
    <View style={{ width, flex: 1, paddingTop: 12 }}>
      {page.heading ? (
        <View style={{ marginBottom: 14, paddingLeft: 8 }}>
          <Serif size={subtitleSize} italic color={p.muted} lines={2}>
            {page.heading}
          </Serif>
        </View>
      ) : (
        <View style={{ height: page.startsChapter ? 10 : 4 }} />
      )}

      {page.startsChapter && firstVerse ? (
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
            <View style={{ paddingTop: 2, paddingBottom: 6, paddingLeft: 6, minWidth: chapterNumSize >= 64 ? 80 : 62 }}>
              <Serif
                size={chapterNumSize}
                color={p.ink}
                lineHeight={Math.round(chapterNumSize * 1.22)}
              >
                {String(page.chapter)}
              </Serif>
            </View>
            <View style={{ flex: 1 }}>
              <VerseBlock
                verse={firstVerse}
                p={p}
                bodySize={bodySize}
                lineHeight={lineHeight}
                isGuided={guidedVerseIndex === 0}
                isSearchHighlighted={highlightVerse === firstVerse.verse}
                guideStyle={guideStyle}
              />
            </View>
          </View>
          {restVerses.map((v, idx) => (
            <VerseBlock
              key={v.verse}
              verse={v}
              p={p}
              bodySize={bodySize}
              lineHeight={lineHeight}
              isGuided={guidedVerseIndex === idx + 1}
              isSearchHighlighted={highlightVerse === v.verse}
              guideStyle={guideStyle}
            />
          ))}
        </View>
      ) : (
        <View style={{ gap: 4 }}>
          {restVerses.map((v, idx) => (
            <VerseBlock
              key={v.verse}
              verse={v}
              p={p}
              bodySize={bodySize}
              lineHeight={lineHeight}
              isGuided={guidedVerseIndex === idx}
              isSearchHighlighted={highlightVerse === v.verse}
              guideStyle={guideStyle}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export function ReaderScreen({
  p,
  ui,
  books,
  translation,
  settings,
  chapterData,
  nextChapterData,
  pageIndex,
  highlightVerse,
  isBookmarked,
  activePlanDay,
  planChapterIndex,
  isPlanDayDone,
  onTurnPage,
  onStepChapter,
  onCompletePlanDay,
  onOpenNavigate,
  onOpenSearch,
  onOpenSettings,
  onToggleBookmark,
  onBack,
  activeScope = true,
}: {
  p: Palette;
  ui: UiStrings;
  books: BookInfo[];
  translation: TranslationInfo;
  settings: ReaderSettings;
  chapterData: ChapterData;
  nextChapterData: ChapterData | null;
  pageIndex: number;
  highlightVerse: number | null;
  isBookmarked: boolean;
  activePlanDay: PlanDayEntry | null;
  planChapterIndex: number;
  isPlanDayDone: boolean;
  onTurnPage: (delta: number) => void;
  onStepChapter: (delta: number) => void;
  onCompletePlanDay: () => void;
  onOpenNavigate: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onToggleBookmark: () => void;
  onBack: () => void;
  activeScope?: boolean;
}) {
  const fontPreset = FONT_SIZE_PRESETS[settings.fontSize] ?? FONT_SIZE_PRESETS.grande;
  const chromePreset = CHROME_SIZE_PRESETS[settings.chromeSize] ?? CHROME_SIZE_PRESETS.normal;
  const spacingPreset = SPACING_PRESETS[settings.spacing] ?? SPACING_PRESETS.confortavel;
  const isTwoPage = settings.format === "duas-paginas";
  const lineHeight = Math.round(fontPreset.body * spacingPreset.lineRatio);

  const colWidth = isTwoPage ? 804 : 1320;
  const colHeight = chromePreset.header >= 22 ? 810 : 840;

  const pages = useMemo(
    () =>
      paginateChapter(chapterData, books, {
        bodySize: fontPreset.body,
        lineRatio: spacingPreset.lineRatio,
        columnWidth: colWidth,
        columnHeight: colHeight,
      }),
    [chapterData, books, fontPreset.body, spacingPreset.lineRatio, colWidth, colHeight]
  );

  const nextPages = useMemo(() => {
    if (!isTwoPage || !nextChapterData) return [];
    return paginateChapter(nextChapterData, books, {
      bodySize: fontPreset.body,
      lineRatio: spacingPreset.lineRatio,
      columnWidth: colWidth,
      columnHeight: colHeight,
    });
  }, [isTwoPage, nextChapterData, books, fontPreset.body, spacingPreset.lineRatio, colWidth, colHeight]);

  const safeIdx = Math.max(0, Math.min(pages.length - 1, pageIndex));
  const leftPage = pages[safeIdx];
  const rightPage: BiblePage | null = isTwoPage
    ? pages[safeIdx + 1] ?? nextPages[0] ?? null
    : null;

  const leftCount = leftPage.verses.length;
  const rightCount = rightPage ? rightPage.verses.length : 0;
  const totalSpreadVerses = leftCount + rightCount;

  // Reading guide index across the spread: 0..leftCount-1 (left page), leftCount..totalSpreadVerses-1 (right page)
  const [guideIndex, setGuideIndex] = useState<number | null>(null);
  const pendingGuideEdgeRef = useRef<"first" | "last" | null>(null);

  useEffect(() => {
    if (pendingGuideEdgeRef.current === "first") {
      pendingGuideEdgeRef.current = null;
      setGuideIndex(0);
    } else if (pendingGuideEdgeRef.current === "last") {
      pendingGuideEdgeRef.current = null;
      setGuideIndex(Math.max(0, totalSpreadVerses - 1));
    } else {
      setGuideIndex(null);
    }
  }, [chapterData.book, chapterData.chapter, safeIdx, settings.format, settings.fontSize, settings.spacing]);

  const leftGuidedIdx =
    guideIndex !== null && guideIndex < leftCount ? guideIndex : null;
  const rightGuidedIdx =
    guideIndex !== null && guideIndex >= leftCount && guideIndex < totalSpreadVerses
      ? guideIndex - leftCount
      : null;

  const leftBook = books.find((b) => b.id === leftPage.book);
  const rightBook = rightPage ? books.find((b) => b.id === rightPage.book) : leftBook;

  const leftHeader = `${(leftBook?.name ?? "").toUpperCase()} ${leftPage.chapter}`;
  const rightHeader = rightPage
    ? `${(rightBook?.name ?? "").toUpperCase()} ${rightPage.chapter} · ${translation.shortName.toUpperCase()}`
    : `${(leftBook?.name ?? "").toUpperCase()} ${leftPage.chapter} · ${translation.shortName.toUpperCase()}`;

  const isAtEndOfPlanDay = useMemo(() => {
    if (!activePlanDay) return false;
    const isLastChapter = planChapterIndex >= activePlanDay.chapters.length - 1;
    if (!isLastChapter) return false;
    const step = isTwoPage ? 2 : 1;
    return safeIdx + step >= pages.length;
  }, [activePlanDay, planChapterIndex, isTwoPage, safeIdx, pages.length]);

  const allowDpad = settings.pageTurnMode !== "l1-r1";
  const guideEnabled = settings.guideStyle !== "desligado";

  const stepGuideDown = () => {
    if (!guideEnabled || totalSpreadVerses === 0) return;
    playCue("tick", settings.pageSound);
    if (guideIndex === null) {
      setGuideIndex(0);
      return;
    }
    if (guideIndex + 1 < totalSpreadVerses) {
      setGuideIndex(guideIndex + 1);
      return;
    }
    // Reached the bottom of the right page (or single page): advance to next spread and highlight verse 0!
    if (!isAtEndOfPlanDay) {
      pendingGuideEdgeRef.current = "first";
      onTurnPage(1);
    }
  };

  const stepGuideUp = () => {
    if (!guideEnabled || totalSpreadVerses === 0) return;
    playCue("tick", settings.pageSound);
    if (guideIndex === null) {
      pendingGuideEdgeRef.current = "last";
      onTurnPage(-1);
      return;
    }
    if (guideIndex > 0) {
      setGuideIndex(guideIndex - 1);
      return;
    }
    setGuideIndex(null);
  };

  return (
    <FocusScope
      autoFocus={activeScope}
      trap={activeScope}
      onBack={() => {
        if (!activeScope) return false;
        onBack();
        return true;
      }}
      onAction={(action: string) => {
        if (!activeScope) return false;
        if (action === "dpad-down") {
          stepGuideDown();
          return true;
        }
        if (action === "dpad-up") {
          stepGuideUp();
          return true;
        }
        if (action === "dpad-right") {
          if (allowDpad) {
            pendingGuideEdgeRef.current = null;
            onTurnPage(1);
          }
          return true;
        }
        if (action === "dpad-left") {
          if (allowDpad) {
            pendingGuideEdgeRef.current = null;
            onTurnPage(-1);
          }
          return true;
        }
        if (action === "l1") {
          pendingGuideEdgeRef.current = null;
          if (settings.pageTurnMode === "l1-r1") onTurnPage(-1);
          else onStepChapter(-1);
          return true;
        }
        if (action === "r1") {
          pendingGuideEdgeRef.current = null;
          if (settings.pageTurnMode === "l1-r1") onTurnPage(1);
          else onStepChapter(1);
          return true;
        }
        if (action === "square") {
          onOpenNavigate();
          return true;
        }
        if (action === "triangle") {
          onOpenSearch();
          return true;
        }
        if (action === "options") {
          onOpenSettings();
          return true;
        }
        if (action === "touchpad") {
          onToggleBookmark();
          return true;
        }
        return false;
      }}
    >
      <View
        focusable
        focusKey="reader-canvas"
        onPress={() => {
          if (isAtEndOfPlanDay) onCompletePlanDay();
        }}
        style={{
          width: 1920,
          height: 1080,
          backgroundColor: p.bg,
          paddingLeft: 80,
          paddingRight: 80,
          paddingTop: 38,
          paddingBottom: 34,
          justifyContent: "space-between",
        }}
      >
        {isBookmarked ? (
          <View style={{ position: "absolute", right: 120, top: 0 }}>
            <BookmarkRibbon color={p.accent} width={22} height={44} />
          </View>
        ) : null}

        {/* Running editorial header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Sans size={chromePreset.header} color={p.subtle}>
            {leftHeader}
          </Sans>
          <Sans size={chromePreset.header - 1} color={activePlanDay ? p.accent : p.subtle}>
            {activePlanDay
              ? `${ui.planDayProgress} · ${ui.day.toUpperCase()} ${activePlanDay.day} (${planChapterIndex + 1}/${activePlanDay.chapters.length})`
              : ui.fullscreenEdition}
          </Sans>
          <Sans size={chromePreset.header} color={p.subtle}>
            {rightHeader}
          </Sans>
        </View>

        {/* Main book spread */}
        {isTwoPage ? (
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "stretch",
              justifyContent: "space-between",
              paddingTop: 20,
              paddingBottom: 16,
            }}
          >
            <RenderedPage
              page={leftPage}
              p={p}
              bodySize={fontPreset.body}
              chapterNumSize={fontPreset.chapterNum}
              subtitleSize={fontPreset.subtitle}
              lineHeight={lineHeight}
              width={colWidth}
              guidedVerseIndex={leftGuidedIdx}
              guideStyle={settings.guideStyle}
              highlightVerse={highlightVerse}
            />

            <View style={{ width: 72, alignItems: "center", justifyContent: "center" }}>
              <Hairline vertical color={p.line} length={800} />
            </View>

            {rightPage ? (
              <RenderedPage
                page={rightPage}
                p={p}
                bodySize={fontPreset.body}
                chapterNumSize={fontPreset.chapterNum}
                subtitleSize={fontPreset.subtitle}
                lineHeight={lineHeight}
                width={colWidth}
                guidedVerseIndex={rightGuidedIdx}
                guideStyle={settings.guideStyle}
                highlightVerse={
                  rightPage.book === leftPage.book && rightPage.chapter === leftPage.chapter
                    ? highlightVerse
                    : null
                }
              />
            ) : (
              <View style={{ width: colWidth }} />
            )}
          </View>
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "flex-start",
              paddingTop: 22,
              paddingBottom: 16,
            }}
          >
            <RenderedPage
              page={leftPage}
              p={p}
              bodySize={fontPreset.body}
              chapterNumSize={fontPreset.chapterNum}
              subtitleSize={fontPreset.subtitle}
              lineHeight={lineHeight}
              width={colWidth}
              guidedVerseIndex={leftGuidedIdx}
              guideStyle={settings.guideStyle}
              highlightVerse={highlightVerse}
            />
          </View>
        )}

        {/* Bounded Reading Plan completion banner */}
        {isAtEndOfPlanDay && activePlanDay ? (
          <View
            style={{
              marginBottom: 12,
              paddingTop: 14,
              paddingBottom: 14,
              paddingLeft: 26,
              paddingRight: 26,
              backgroundColor: p.surfaceActive,
              borderLeftWidth: 5,
              borderLeftColor: p.accent,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <PsGlyph kind="check" color={p.accent} size={22} />
              <Serif size={24} bold color={p.ink}>
                {ui.planDayFinished} ({ui.day} {activePlanDay.day}: {activePlanDay.label})
              </Serif>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <PsGlyph kind="cross" color={p.accent} size={16} />
              <Sans size={18} color={p.accent}>
                {isPlanDayDone ? ui.back : ui.markDayAndReturn}
              </Sans>
            </View>
          </View>
        ) : null}

        {/* Quiet bottom page numbers + DualSense hints */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 4 }}>
          <Sans size={chromePreset.pageNum} color={p.subtle} style={{ lineHeight: chromePreset.pageNum + 10 }}>
            {String(leftPage.estimatedBookPage)}
          </Sans>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 22 }}>
            {guideEnabled ? (
              <HintItem cap="ud" label={ui.guideHint} p={p} labelSize={chromePreset.hint} />
            ) : null}
            {settings.pageTurnMode === "l1-r1" ? (
              <HintItem cap="L1 / R1" label={ui.turnPage} p={p} labelSize={chromePreset.hint} />
            ) : (
              <>
                <HintItem cap="lr" label={ui.turnPage} p={p} labelSize={chromePreset.hint} />
                <HintItem cap="L1 / R1" label={ui.chapters} p={p} labelSize={chromePreset.hint} />
              </>
            )}
            <HintItem cap="square" label={ui.booksShort} p={p} circle labelSize={chromePreset.hint} />
            <HintItem cap="triangle" label={ui.searchShort} p={p} circle labelSize={chromePreset.hint} />
            <HintItem cap="OPTIONS" label={ui.settingsShort} p={p} labelSize={chromePreset.hint} />
          </View>

          <Sans size={chromePreset.pageNum} color={p.subtle} style={{ lineHeight: chromePreset.pageNum + 10 }}>
            {String(rightPage ? rightPage.estimatedBookPage : leftPage.estimatedBookPage)}
          </Sans>
        </View>
      </View>
    </FocusScope>
  );
}
