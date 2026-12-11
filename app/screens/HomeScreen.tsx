import { FocusScope, View } from "@ps5-react/core";
import type { Palette } from "../theme";
import type { UiStrings } from "../i18n";
import type { SearchHit, TranslationInfo } from "../bible-engine";
import { BookmarkRibbon, Hairline, HintItem, PsGlyph, Sans, Serif } from "../ui-primitives";

export function HomeScreen({
  p,
  ui,
  translation,
  lastBookName,
  lastChapter,
  lastHeading,
  lastExcerpt,
  lastPageNumber,
  lastReadAt,
  dailyVerse,
  bookmarkCount,
  planDay,
  planPercent,
  onContinueReading,
  onOpenNavigate,
  onOpenSearch,
  onOpenBookmarks,
  onOpenPlan,
  onOpenSettings,
  focusedKey,
  onFocusChange,
  activeScope = true,
}: {
  p: Palette;
  ui: UiStrings;
  translation: TranslationInfo;
  lastBookName: string;
  lastChapter: number;
  lastHeading: string | null;
  lastExcerpt: string;
  lastPageNumber: number;
  lastReadAt: string;
  dailyVerse: SearchHit | null;
  bookmarkCount: number;
  planDay: number | null;
  planPercent: number;
  onContinueReading: () => void;
  onOpenNavigate: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenPlan: () => void;
  onOpenSettings: () => void;
  focusedKey: string;
  onFocusChange: (key: string) => void;
  activeScope?: boolean;
}) {
  const focused = focusedKey;

  const menuItems = [
    {
      id: "home-books",
      title: ui.booksAndChapters,
      subtitle: ui.oldAndNewTestament,
      meta: ui.booksCount,
      onPress: onOpenNavigate,
    },
    {
      id: "home-search",
      title: ui.searchVerse,
      subtitle: ui.searchSubtitle,
      meta: "",
      metaGlyph: "triangle" as const,
      onPress: onOpenSearch,
    },
    {
      id: "home-bookmarks",
      title: ui.bookmarksAndFavorites,
      subtitle: ui.bookmarksSubtitle,
      meta: `${bookmarkCount} ${bookmarkCount === 1 ? ui.savedOne : ui.savedMany}`,
      onPress: onOpenBookmarks,
    },
    {
      id: "home-plan",
      title: ui.readingPlan,
      subtitle: planDay ? `${ui.bibleInOneYear} · ${ui.day} ${planDay}` : `${ui.bibleInOneYear} · ${ui.completed}`,
      meta: `${planPercent}%`,
      onPress: onOpenPlan,
    },
    {
      id: "home-settings",
      title: ui.settings,
      subtitle: ui.settingsSubtitle,
      meta: "Options",
      onPress: onOpenSettings,
    },
  ];

  const continueFocused = focused === "home-continue";

  return (
    <FocusScope
      autoFocus={activeScope}
      trap={activeScope}
      onAction={(action: string) => {
        if (!activeScope) return false;
        if (action === "triangle") {
          onOpenSearch();
          return true;
        }
        if (action === "square") {
          onOpenNavigate();
          return true;
        }
        if (action === "options") {
          onOpenSettings();
          return true;
        }
        return false;
      }}
    >
      <View style={{ width: 1920, height: 1080, backgroundColor: p.bg }}>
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
            {ui.appTitle}
          </Serif>
          <Serif size={18} color={p.muted}>
            {translation.name} · {ui.readingEdition}
          </Serif>
        </View>
        <Hairline color={p.line} />

        {/* Two-column editorial body */}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            paddingLeft: 88,
            paddingRight: 88,
            paddingTop: 58,
            paddingBottom: 42,
          }}
        >
          {/* Left column: Continue Reading card + Verse of the Day */}
          <View style={{ width: 860, justifyContent: "space-between", paddingRight: 64 }}>
            <View
              focusable
              autoFocus={focused === "home-continue"}
              focusKey="home-continue"
              nextFocusRight="home-books"
              onFocus={() => onFocusChange("home-continue")}
              onPress={onContinueReading}
              style={{
                backgroundColor: continueFocused ? p.surfaceActive : p.surface,
                borderWidth: 1,
                borderColor: continueFocused ? p.accent : p.line,
                borderLeftWidth: 6,
                borderLeftColor: p.accent,
                paddingLeft: 46,
                paddingRight: 46,
                paddingTop: 42,
                paddingBottom: 42,
                gap: 18,
              }}
            >
              <View style={{ position: "absolute", right: 44, top: 0 }}>
                <BookmarkRibbon color={p.accent} width={26} height={54} />
              </View>

              <Sans size={14} color={p.accent}>
                {ui.continueReading}
              </Sans>

              <Serif size={52} bold color={p.ink} lineHeight={58}>
                {lastBookName} {lastChapter}
              </Serif>

              <Serif size={22} italic color={p.muted} lines={1}>
                {lastHeading ? `${lastHeading} · ${ui.page} ${lastPageNumber}` : `${ui.page} ${lastPageNumber}`}
              </Serif>

              <View style={{ marginTop: 8, marginBottom: 14 }}>
                <Serif size={24} color={p.ink} lineHeight={38} lines={3}>
                  “{lastExcerpt}”
                </Serif>
              </View>

              <View
                style={{
                  alignSelf: "flex-start",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingLeft: 20,
                  paddingRight: 24,
                  paddingTop: 12,
                  paddingBottom: 12,
                  borderWidth: 1,
                  borderColor: p.accent,
                  backgroundColor: continueFocused ? p.accent : "transparent",
                }}
              >
                <PsGlyph kind="cross" color={continueFocused ? p.onAccent : p.accent} size={14} />
                <Serif size={20} color={continueFocused ? p.onAccent : p.accent}>
                  {ui.openPage} {lastPageNumber}
                </Serif>
              </View>
            </View>

            {/* Verse of the Day */}
            <View style={{ gap: 16, paddingTop: 28 }}>
              <Hairline color={p.line} />
              <View style={{ paddingTop: 18, gap: 14 }}>
                <Sans size={14} color={p.accent}>
                  {ui.verseOfDay}
                </Sans>
                <Serif size={28} color={p.ink} lineHeight={42} lines={3}>
                  “{dailyVerse?.text ?? "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho."}”
                </Serif>
                <Serif size={20} italic color={p.muted}>
                  — {dailyVerse ? `${dailyVerse.bookName} ${dailyVerse.chapter}:${dailyVerse.verse}` : "Salmos 119:105"}
                </Serif>
              </View>
            </View>
          </View>

          {/* Center vertical hairline */}
          <Hairline vertical color={p.line} />

          {/* Right column: Editorial Index */}
          <View style={{ flex: 1, paddingLeft: 72, justifyContent: "flex-start", paddingTop: 12 }}>
            <Sans size={14} color={p.accent} style={{ marginBottom: 20 }}>
              {ui.index}
            </Sans>
            <Hairline color={p.line} />

            {menuItems.map((item, idx) => {
              const active = focused === item.id;
              return (
                <View key={item.id}>
                  <View
                    focusable
                    autoFocus={focused === item.id}
                    focusKey={item.id}
                    nextFocusLeft="home-continue"
                    nextFocusUp={idx > 0 ? menuItems[idx - 1].id : item.id}
                    nextFocusDown={idx < menuItems.length - 1 ? menuItems[idx + 1].id : item.id}
                    onFocus={() => onFocusChange(item.id)}
                    onPress={item.onPress}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: 26,
                      paddingBottom: 26,
                      paddingLeft: active ? 22 : 6,
                      paddingRight: 18,
                      backgroundColor: active ? p.surface : "transparent",
                      borderLeftWidth: active ? 4 : 0,
                      borderLeftColor: p.accent,
                    }}
                  >
                    <View style={{ gap: 6 }}>
                      <Serif size={32} color={active ? p.accent : p.ink}>
                        {item.title}
                      </Serif>
                      <Sans size={16} color={p.muted}>
                        {item.subtitle}
                      </Sans>
                    </View>
                    {"metaGlyph" in item && item.metaGlyph ? (
                      <PsGlyph kind={item.metaGlyph} color={active ? p.accent : p.subtle} size={15} />
                    ) : (
                      <Sans size={16} color={active ? p.accent : p.subtle}>
                        {item.meta}
                      </Sans>
                    )}
                  </View>
                  <Hairline color={p.line} />
                </View>
              );
            })}
          </View>
        </View>

        {/* Bottom DualSense footer */}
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 34 }}>
            <HintItem cap="D-PAD" label={ui.navigate} p={p} />
            <HintItem cap="cross" label={ui.open} p={p} circle />
            <HintItem cap="triangle" label={ui.search} p={p} circle />
            <HintItem cap="OPTIONS" label={ui.settings} p={p} />
          </View>
          <Sans size={16} color={p.muted}>
            {ui.lastRead}: {lastReadAt}
          </Sans>
        </View>
      </View>
    </FocusScope>
  );
}
