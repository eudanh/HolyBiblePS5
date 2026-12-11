import { useMemo, useState } from "react";
import { FocusScope, Text, View } from "@ps5-react/core";
import { FONTS, type Palette } from "../theme";
import type { UiStrings } from "../i18n";
import {
  estimateBookPage,
  normalizeSearch,
  parseReference,
  splitHighlight,
  type BookInfo,
  type SearchHit,
  type TranslationInfo,
} from "../bible-engine";
import { getNative } from "../state";
import {
  EditorialKeyboard,
  Hairline,
  HintItem,
  KeyCap,
  Sans,
  SearchIcon,
  Serif,
} from "../ui-primitives";

const PAGE_VISIBLE = 6;

export function SearchScreen({
  p,
  ui,
  books,
  translation,
  query,
  filterIdx,
  focusedRow,
  scrollOffset,
  onQueryChange,
  onFilterIdxChange,
  onFocusedRowChange,
  onScrollOffsetChange,
  onJumpToVerse,
  onClose,
}: {
  p: Palette;
  ui: UiStrings;
  books: BookInfo[];
  translation: TranslationInfo;
  query: string;
  filterIdx: number;
  focusedRow: number;
  scrollOffset: number;
  onQueryChange: (next: string) => void;
  onFilterIdxChange: (next: number) => void;
  onFocusedRowChange: (next: number) => void;
  onScrollOffsetChange: (next: number) => void;
  onJumpToVerse: (book: number, chapter: number, verse: number) => void;
  onClose: () => void;
}) {
  const FILTERS = useMemo(
    () => [
      { id: "all", label: ui.allBible },
      { id: "at", label: ui.oldTestament },
      { id: "nt", label: ui.newTestament },
      { id: "salmos", label: ui.psalms },
      { id: "evangelhos", label: ui.gospels },
    ],
    [ui]
  );
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const safeFilterIdx = Math.max(0, Math.min(FILTERS.length - 1, filterIdx));
  const activeFilter = FILTERS[safeFilterIdx];

  const parsedRef = useMemo(() => parseReference(query, books), [query, books]);

  const searchData = useMemo(() => {
    const native = getNative();
    if (!native) return { total: 0, results: [] as SearchHit[] };
    if (parsedRef) {
      const hit = native.getVerse(
        translation.code,
        parsedRef.book,
        parsedRef.chapter,
        parsedRef.verse ?? 1
      );
      return hit ? { total: 1, results: [hit] } : { total: 0, results: [] };
    }
    const norm = normalizeSearch(query);
    if (norm.length < 2) return { total: 0, results: [] };
    return native.search(translation.code, norm, activeFilter.id, PAGE_VISIBLE, scrollOffset);
  }, [query, parsedRef, translation.code, activeFilter.id, scrollOffset]);

  const visibleHits = searchData.results;
  const totalPages = Math.max(1, Math.ceil(searchData.total / PAGE_VISIBLE));
  const currentPage = Math.floor(scrollOffset / PAGE_VISIBLE) + 1;

  const stepFilter = (delta: number) => {
    onFilterIdxChange((safeFilterIdx + delta + FILTERS.length) % FILTERS.length);
    onScrollOffsetChange(0);
    onFocusedRowChange(0);
  };

  const handleRowFocus = (localIdx: number) => {
    onFocusedRowChange(localIdx);
  };

  return (
    <View style={{ width: 1920, height: 1080, backgroundColor: p.bg }}>
      <FocusScope
        autoFocus={!keyboardOpen}
        trap={!keyboardOpen}
        onBack={() => {
          onClose();
          return true;
        }}
        onAction={(action: string) => {
          if (keyboardOpen) return false;
          if (action === "square") {
            setKeyboardOpen(true);
            return true;
          }
          if (action === "l1") {
            stepFilter(-1);
            return true;
          }
          if (action === "r1") {
            stepFilter(1);
            return true;
          }
          if (action === "dpad-down" && focusedRow === visibleHits.length - 1) {
            if (scrollOffset + PAGE_VISIBLE < searchData.total) {
              onScrollOffsetChange(Math.min(Math.max(0, searchData.total - PAGE_VISIBLE), scrollOffset + 1));
            }
            return true;
          }
          if (action === "dpad-up" && focusedRow === 0 && scrollOffset > 0) {
            onScrollOffsetChange(Math.max(0, scrollOffset - 1));
            return true;
          }
          if (action === "r2") {
            if (scrollOffset + PAGE_VISIBLE < searchData.total) {
              onScrollOffsetChange(Math.min(Math.max(0, searchData.total - PAGE_VISIBLE), scrollOffset + PAGE_VISIBLE));
            }
            return true;
          }
          if (action === "l2") {
            if (scrollOffset > 0) {
              onScrollOffsetChange(Math.max(0, scrollOffset - PAGE_VISIBLE));
            }
            return true;
          }
          return false;
        }}
      >
        <View style={{ flex: 1 }}>
          {/* Top editorial bar */}
          <View
            style={{
              height: 84,
              paddingLeft: 88,
              paddingRight: 88,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Serif size={20} bold color={p.ink}>
              {ui.searchVerse.toUpperCase()}
            </Serif>
            <Sans size={17} color={p.muted}>
              {ui.concordance} · {translation.shortName}
            </Sans>
          </View>
          <Hairline color={p.line} />

          {/* Main search container */}
          <View style={{ flex: 1, paddingLeft: 120, paddingRight: 120, paddingTop: 48 }}>
            {/* Search input row */}
            <View
              focusable
              autoFocus={focusedRow === -1 || visibleHits.length === 0}
              focusKey="search-bar"
              onFocus={() => onFocusedRowChange(-1)}
              onPress={() => setKeyboardOpen(true)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 10,
                paddingBottom: 18,
                paddingLeft: 12,
                paddingRight: 12,
                backgroundColor: focusedRow === -1 ? p.surface : "transparent",
                borderBottomWidth: 2,
                borderBottomColor: focusedRow === -1 ? p.accent : p.ink,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
                <SearchIcon color={p.muted} size={32} />
                <Serif size={44} color={query ? p.ink : p.subtle}>
                  {query || ui.searchPlaceholder}
                </Serif>
                <View style={{ width: 2, height: 42, backgroundColor: p.accent }} />
              </View>

              <Sans size={18} color={p.muted}>
                {parsedRef
                  ? `${ui.directRef}: ${parsedRef.bookName} ${parsedRef.chapter}${
                      parsedRef.verse ? `:${parsedRef.verse}` : ""
                    }`
                  : searchData.total > PAGE_VISIBLE
                  ? `${scrollOffset + 1}–${Math.min(searchData.total, scrollOffset + visibleHits.length)} / ${searchData.total} (${ui.pageAbbr} ${currentPage}/${totalPages})`
                  : `${searchData.total} ${
                      searchData.total === 1 ? ui.verseFound : ui.versesFound
                    }`}
              </Sans>
            </View>

            {/* Filter tabs + Open keyboard hint */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 22,
                paddingBottom: 30,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 26 }}>
                <KeyCap label="L1" p={p} />
                {FILTERS.map((f, idx) => {
                  const active = idx === safeFilterIdx;
                  return (
                    <View
                      key={f.id}
                      style={{
                        paddingBottom: 8,
                        borderBottomWidth: active ? 2 : 0,
                        borderBottomColor: p.accent,
                      }}
                    >
                      <Sans size={18} color={active ? p.accent : p.muted}>
                        {f.label}
                      </Sans>
                    </View>
                  );
                })}
                <KeyCap label="R1" p={p} />
              </View>

              <HintItem cap="square" label={ui.openKeyboard} p={p} circle />
            </View>

            {/* Concordance results */}
            <View style={{ flex: 1 }}>
              {visibleHits.length === 0 ? (
                <View style={{ paddingTop: 64, alignItems: "center", gap: 16 }}>
                  <Serif size={28} italic color={p.muted}>
                    {ui.noResultsFor} “{query}”.
                  </Serif>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                    <HintItem cap="square" label={ui.openKeyboard} p={p} circle />
                    <Sans size={16} color={p.subtle}>
                      {ui.searchTip}
                    </Sans>
                  </View>
                </View>
              ) : (
                visibleHits.map((hit, idx) => {
                  const active = focusedRow === idx;
                  const pageNum = estimateBookPage(books, hit.book, hit.chapter);
                  const hitBookName = books.find((b) => b.id === hit.book)?.name ?? hit.bookName;
                  const spans = parsedRef
                    ? [{ text: hit.text, match: false }]
                    : splitHighlight(hit.text, query);

                  return (
                    <View key={`${hit.book}-${hit.chapter}-${hit.verse}`}>
                      <View
                        focusable
                        autoFocus={active}
                        focusKey={`res-${idx}`}
                        onFocus={() => handleRowFocus(idx)}
                        onPress={() => onJumpToVerse(hit.book, hit.chapter, hit.verse)}
                        style={{
                          height: 98,
                          flexDirection: "row",
                          alignItems: "center",
                          paddingLeft: 24,
                          paddingRight: 24,
                          backgroundColor: active ? p.surface : "transparent",
                          borderLeftWidth: active ? 4 : 0,
                          borderLeftColor: p.accent,
                        }}
                      >
                        <View style={{ width: 230 }}>
                          <Serif size={24} bold color={p.accent} lines={1}>
                            {hitBookName} {hit.chapter}:{hit.verse}
                          </Serif>
                        </View>

                        <View style={{ flex: 1, paddingRight: 28 }}>
                          <Text
                            numberOfLines={2}
                            style={{
                              fontFamily: FONTS.serif,
                              fontSize: 24,
                              lineHeight: 34,
                              color: p.ink,
                            }}
                          >
                            “
                            {spans.map((seg, sIdx) =>
                              seg.match ? (
                                <Text
                                  key={sIdx}
                                  style={{
                                    fontFamily: FONTS.serifBold,
                                    color: p.accent,
                                  }}
                                >
                                  {seg.text}
                                </Text>
                              ) : (
                                seg.text
                              )
                            )}
                            ”
                          </Text>
                        </View>

                        <View style={{ width: 150, alignItems: "flex-end" }}>
                          {active ? (
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                              <KeyCap label="×" p={p} circle />
                              <Sans size={15} color={p.accent}>
                                {ui.page} {pageNum}
                              </Sans>
                            </View>
                          ) : (
                            <Sans size={15} color={p.subtle}>
                              {ui.pageAbbr} {pageNum}
                            </Sans>
                          )}
                        </View>
                      </View>
                      <Hairline color={p.line} />
                    </View>
                  );
                })
              )}
            </View>
          </View>

          {/* Bottom footer */}
          <Hairline color={p.line} />
          <View
            style={{
              height: 76,
              paddingLeft: 88,
              paddingRight: 88,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 28 }}>
              <HintItem cap="cross" label={ui.goToVerse} p={p} circle />
              <HintItem cap="square" label={ui.typeSearch} p={p} circle />
              <HintItem cap="L1 / R1" label={ui.filter} p={p} />
              <HintItem cap="L2 / R2" label={ui.page} p={p} />
              <HintItem cap="circle" label={ui.back} p={p} circle />
            </View>
            <Sans size={16} color={p.muted}>
              {ui.searchTip}
            </Sans>
          </View>
        </View>
      </FocusScope>

      {keyboardOpen ? (
        <EditorialKeyboard
          p={p}
          ui={ui}
          initial={query}
          onSubmit={(next) => {
            onQueryChange(next);
            onScrollOffsetChange(0);
            onFocusedRowChange(0);
            setKeyboardOpen(false);
          }}
          onClose={() => setKeyboardOpen(false)}
        />
      ) : null}
    </View>
  );
}
