import { useMemo, useState } from "react";
import { FocusScope, View } from "@ps5-react/core";
import type { Palette } from "../theme";
import type { UiStrings } from "../i18n";
import type { BookInfo, TranslationInfo } from "../bible-engine";
import { Hairline, HintItem, KeyCap, Sans, Serif } from "../ui-primitives";

const CHAPTER_PAGE_SIZE = 45; // 9 rows x 5 columns matching tela2_navegar.png

export function NavigateScreen({
  p,
  ui,
  books,
  translation,
  currentBook,
  currentChapter,
  initialFocusTarget = "book",
  onSelect,
  onClose,
}: {
  p: Palette;
  ui: UiStrings;
  books: BookInfo[];
  translation: TranslationInfo;
  currentBook: number;
  currentChapter: number;
  initialFocusTarget?: "book" | "chapter";
  onSelect: (book: number, chapter: number) => void;
  onClose: () => void;
}) {
  const initialBookInfo = books.find((b) => b.id === currentBook) ?? books[0];
  const [testament, setTestament] = useState<"AT" | "NT">(initialBookInfo?.testament ?? "AT");
  const [selectedBookId, setSelectedBookId] = useState<number>(currentBook);
  const [focusedId, setFocusedId] = useState<string>(
    initialFocusTarget === "chapter" ? `ch-${currentChapter}` : `book-${currentBook}`
  );
  const [chapterOffset, setChapterOffset] = useState<number>(
    Math.floor((Math.max(1, currentChapter) - 1) / CHAPTER_PAGE_SIZE) * CHAPTER_PAGE_SIZE
  );

  const testamentBooks = useMemo(
    () => books.filter((b) => b.testament === testament),
    [books, testament]
  );

  const selectedBook =
    books.find((b) => b.id === selectedBookId) ?? testamentBooks[0] ?? books[0];

  // Arrange books into 3 vertical columns (13 rows for 39 AT, 9 rows for 27 NT)
  const rowsPerCol = testament === "AT" ? 13 : 9;
  const cols = useMemo(() => {
    const out: BookInfo[][] = [[], [], []];
    testamentBooks.forEach((b, idx) => {
      const colIdx = Math.min(2, Math.floor(idx / rowsPerCol));
      out[colIdx].push(b);
    });
    return out;
  }, [testamentBooks, rowsPerCol]);

  const totalChapters = selectedBook?.chapters ?? 1;
  const visibleChapters = useMemo(() => {
    const end = Math.min(totalChapters, chapterOffset + CHAPTER_PAGE_SIZE);
    const list: number[] = [];
    for (let c = chapterOffset + 1; c <= end; c++) list.push(c);
    return list;
  }, [totalChapters, chapterOffset]);

  const switchTestament = (next: "AT" | "NT") => {
    if (next === testament) return;
    setTestament(next);
    const first = books.find((b) => b.testament === next);
    if (first) {
      setSelectedBookId(first.id);
      setFocusedId(`book-${first.id}`);
      setChapterOffset(0);
    }
  };

  const selectBook = (book: BookInfo) => {
    setSelectedBookId(book.id);
    setChapterOffset(0);
  };

  const stepChapterPage = (dir: number) => {
    if (totalChapters <= CHAPTER_PAGE_SIZE) return;
    const next = chapterOffset + dir * CHAPTER_PAGE_SIZE;
    if (next >= 0 && next < totalChapters) {
      setChapterOffset(next);
    }
  };

  return (
    <FocusScope
      autoFocus
      trap
      onBack={() => {
        onClose();
        return true;
      }}
      onAction={(action: string) => {
        if (action === "l1") {
          switchTestament("AT");
          return true;
        }
        if (action === "r1") {
          switchTestament("NT");
          return true;
        }
        if (action === "l2") {
          stepChapterPage(-1);
          return true;
        }
        if (action === "r2") {
          stepChapterPage(1);
          return true;
        }
        if (action === "dpad-down" && focusedId.startsWith("ch-")) {
          const chNum = parseInt(focusedId.slice(3), 10);
          const idx = visibleChapters.indexOf(chNum);
          if (idx >= visibleChapters.length - 5 && chapterOffset + CHAPTER_PAGE_SIZE < totalChapters) {
            stepChapterPage(1);
            return true;
          }
        }
        if (action === "dpad-up" && focusedId.startsWith("ch-")) {
          const chNum = parseInt(focusedId.slice(3), 10);
          const idx = visibleChapters.indexOf(chNum);
          if (idx >= 0 && idx < 5 && chapterOffset > 0) {
            stepChapterPage(-1);
            return true;
          }
        }
        if (action === "square") {
          onClose();
          return true;
        }
        return false;
      }}
    >
      <View style={{ width: 1920, height: 1080, backgroundColor: p.bg }}>
        {/* Top Testament Tabs */}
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 28 }}>
            <KeyCap label="L1" p={p} />
            <View
              style={{
                paddingBottom: 14,
                paddingTop: 14,
                borderBottomWidth: testament === "AT" ? 3 : 0,
                borderBottomColor: p.accent,
              }}
            >
              <Serif size={24} bold={testament === "AT"} color={testament === "AT" ? p.ink : p.subtle}>
                {ui.oldTestament}
              </Serif>
            </View>
            <View
              style={{
                paddingBottom: 14,
                paddingTop: 14,
                borderBottomWidth: testament === "NT" ? 3 : 0,
                borderBottomColor: p.accent,
              }}
            >
              <Serif size={24} bold={testament === "NT"} color={testament === "NT" ? p.ink : p.subtle}>
                {ui.newTestament}
              </Serif>
            </View>
            <KeyCap label="R1" p={p} />
          </View>

          <Sans size={17} color={p.muted}>
            {selectedBook?.name} · {ui.chapter} {currentBook === selectedBook?.id ? currentChapter : 1}
          </Sans>
        </View>
        <Hairline color={p.line} />

        {/* Body: 3-column book list + 5-column chapter grid */}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            paddingLeft: 88,
            paddingRight: 88,
            paddingTop: 36,
            paddingBottom: 24,
          }}
        >
          {/* Left: Books in 3 columns */}
          <View style={{ width: 1040, paddingRight: 48 }}>
            <Sans size={14} color={p.accent} style={{ marginBottom: 22 }}>
              {ui.booksLabel} · {testament === "AT" ? "39" : "27"}
            </Sans>

            <View style={{ flexDirection: "row", gap: 36 }}>
              {cols.map((col, colIdx) => (
                <View key={colIdx} style={{ flex: 1 }}>
                  {col.map((book, rowIdx) => {
                    const id = `book-${book.id}`;
                    const isFocused = focusedId === id;
                    const isSelected = selectedBook?.id === book.id;
                    const rightColBook = cols[colIdx + 1]?.[rowIdx];
                    const leftColBook = cols[colIdx - 1]?.[rowIdx];
                    return (
                      <View key={book.id}>
                        <View
                          focusable
                          autoFocus={initialFocusTarget === "book" && book.id === currentBook}
                          focusKey={id}
                          nextFocusRight={
                            colIdx < 2 && rightColBook
                              ? `book-${rightColBook.id}`
                              : `ch-${visibleChapters[0] ?? 1}`
                          }
                          nextFocusLeft={
                            colIdx > 0 && leftColBook ? `book-${leftColBook.id}` : id
                          }
                          onFocus={() => {
                            setFocusedId(id);
                            selectBook(book);
                          }}
                          onPress={() => onSelect(book.id, 1)}
                          style={{
                            height: 58,
                            justifyContent: "center",
                            paddingLeft: isFocused || isSelected ? 14 : 6,
                            backgroundColor: isFocused
                              ? p.surfaceActive
                              : isSelected
                              ? p.surface
                              : "transparent",
                            borderLeftWidth: isFocused || isSelected ? 4 : 0,
                            borderLeftColor: p.accent,
                          }}
                        >
                          <Serif
                            size={24}
                            bold={isFocused || isSelected}
                            color={isFocused || isSelected ? p.accent : p.ink}
                            lines={1}
                          >
                            {book.name}
                          </Serif>
                        </View>
                        <Hairline color={p.line} />
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          <Hairline vertical color={p.line} />

          {/* Right: Chapters grid */}
          <View style={{ flex: 1, paddingLeft: 56 }}>
            <Sans size={14} color={p.accent} style={{ marginBottom: 8 }}>
              {ui.chooseChapter}
            </Sans>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 24,
              }}
            >
              <Serif size={40} bold color={p.ink}>
                {selectedBook?.name}
              </Serif>
              <Sans size={16} color={p.muted}>
                {totalChapters} {totalChapters === 1 ? ui.chapter : ui.chapters}
              </Sans>
            </View>

            {/* 5-column chapter boxes */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {visibleChapters.map((ch, idx) => {
                const id = `ch-${ch}`;
                const isFocused = focusedId === id;
                const isCurrent = selectedBook?.id === currentBook && ch === currentChapter;
                const isLeftEdge = idx % 5 === 0;
                return (
                  <View
                    key={ch}
                    focusable
                    autoFocus={initialFocusTarget === "chapter" && isCurrent}
                    focusKey={id}
                    nextFocusLeft={isLeftEdge ? `book-${selectedBook.id}` : undefined}
                    onFocus={() => setFocusedId(id)}
                    onPress={() => onSelect(selectedBook.id, ch)}
                    style={{
                      width: 112,
                      height: 60,
                      backgroundColor: isFocused
                        ? p.accent
                        : isCurrent
                        ? p.surfaceActive
                        : p.surface,
                      borderWidth: 1,
                      borderColor: isFocused || isCurrent ? p.accent : p.line,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Serif
                      size={22}
                      bold={isFocused || isCurrent}
                      color={isFocused ? p.onAccent : isCurrent ? p.accent : p.ink}
                    >
                      {String(ch)}
                    </Serif>
                  </View>
                );
              })}
            </View>

            {totalChapters > CHAPTER_PAGE_SIZE ? (
              <View style={{ marginTop: 18, alignItems: "flex-end" }}>
                <Sans size={15} color={p.muted}>
                  {ui.chapters} {chapterOffset + 1}–{Math.min(totalChapters, chapterOffset + CHAPTER_PAGE_SIZE)} /{" "}
                  {totalChapters} · L2 / R2
                </Sans>
              </View>
            ) : null}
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 32 }}>
            <HintItem cap="L1 / R1" label={ui.testament} p={p} />
            <HintItem cap="D-PAD" label={ui.chooseBookOrChapter} p={p} />
            <HintItem cap="cross" label={ui.openChapter} p={p} circle />
            <HintItem cap="circle" label={ui.back} p={p} circle />
          </View>
          <Sans size={16} color={p.muted}>
            {translation.shortName}
          </Sans>
        </View>
      </View>
    </FocusScope>
  );
}
