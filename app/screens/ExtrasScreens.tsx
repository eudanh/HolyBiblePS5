import { useMemo } from "react";
import { FocusScope, View } from "@ps5-react/core";
import type { Palette } from "../theme";
import type { UiStrings } from "../i18n";
import {
  computePlanPercent,
  type PlanDayEntry,
  type TranslationInfo,
} from "../bible-engine";
import type { Bookmark } from "../state";
import { BookmarkRibbon, Hairline, HintItem, PsGlyph, Sans, Serif } from "../ui-primitives";

const BM_PAGE = 7;

export function BookmarksScreen({
  p,
  ui,
  books,
  bookmarks,
  offset,
  focusedIdx,
  onOffsetChange,
  onFocusedIdxChange,
  onOpenBookmark,
  onDeleteBookmark,
  onClose,
}: {
  p: Palette;
  ui: UiStrings;
  books?: ReadonlyArray<{ id: number; name: string }>;
  bookmarks: Bookmark[];
  offset: number;
  focusedIdx: number;
  onOffsetChange: (next: number) => void;
  onFocusedIdxChange: (next: number) => void;
  onOpenBookmark: (b: Bookmark) => void;
  onDeleteBookmark: (id: string) => void;
  onClose: () => void;
}) {
  const safeOffset = Math.max(0, Math.min(Math.max(0, bookmarks.length - BM_PAGE), offset));
  const visible = bookmarks.slice(safeOffset, safeOffset + BM_PAGE);
  const safeFocused = Math.max(0, Math.min(Math.max(0, visible.length - 1), focusedIdx));

  return (
    <FocusScope
      autoFocus
      trap
      onBack={() => {
        onClose();
        return true;
      }}
      onAction={(action: string) => {
        if (action === "square" && visible[safeFocused]) {
          onDeleteBookmark(visible[safeFocused].id);
          onFocusedIdxChange(Math.max(0, Math.min(safeFocused, visible.length - 2)));
          return true;
        }
        if (action === "dpad-down" && safeFocused === visible.length - 1 && safeOffset + BM_PAGE < bookmarks.length) {
          onOffsetChange(safeOffset + 1);
          return true;
        }
        if (action === "dpad-up" && safeFocused === 0 && safeOffset > 0) {
          onOffsetChange(Math.max(0, safeOffset - 1));
          return true;
        }
        if (action === "r1" || action === "r2") {
          onOffsetChange(Math.min(Math.max(0, bookmarks.length - BM_PAGE), safeOffset + BM_PAGE));
          return true;
        }
        if (action === "l1" || action === "l2") {
          onOffsetChange(Math.max(0, safeOffset - BM_PAGE));
          return true;
        }
        return false;
      }}
    >
      <View style={{ width: 1920, height: 1080, backgroundColor: p.bg }}>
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
            {ui.bookmarksAndFavorites.toUpperCase()}
          </Serif>
          <Sans size={17} color={p.muted}>
            {bookmarks.length} {bookmarks.length === 1 ? ui.savedOne : ui.savedMany}
          </Sans>
        </View>
        <Hairline color={p.line} />

        <View style={{ flex: 1, paddingLeft: 120, paddingRight: 120, paddingTop: 44 }}>
          {visible.length === 0 ? (
            <View style={{ paddingTop: 110, alignItems: "center", gap: 22 }}>
              <BookmarkRibbon color={p.accent} width={28} height={54} />
              <Serif size={32} color={p.ink}>
                {ui.noBookmarks}
              </Serif>
              <Sans size={18} color={p.muted}>
                {ui.noBookmarksHint}
              </Sans>
              <View
                focusable
                focusKey="bm-empty-back"
                onPress={onClose}
                style={{
                  marginTop: 16,
                  paddingLeft: 28,
                  paddingRight: 28,
                  paddingTop: 14,
                  paddingBottom: 14,
                  backgroundColor: p.accent,
                }}
              >
                <Serif size={20} color={p.onAccent}>
                  {ui.backHome}
                </Serif>
              </View>
            </View>
          ) : (
            visible.map((bm, idx) => {
              const active = safeFocused === idx;
              return (
                <View key={bm.id}>
                  <View
                    focusable
                    autoFocus={active}
                    focusKey={`bm-${idx}`}
                    onFocus={() => onFocusedIdxChange(idx)}
                    onPress={() => onOpenBookmark(bm)}
                    style={{
                      height: 104,
                      flexDirection: "row",
                      alignItems: "center",
                      paddingLeft: 24,
                      paddingRight: 24,
                      backgroundColor: active ? p.surface : "transparent",
                      borderLeftWidth: active ? 4 : 0,
                      borderLeftColor: p.accent,
                    }}
                  >
                    <View style={{ width: 250, gap: 4 }}>
                      <Serif size={24} bold color={p.accent}>
                        {books?.find((b) => b.id === bm.book)?.name ?? bm.bookName} {bm.chapter}:{bm.verse}
                      </Serif>
                      <Sans size={14} color={p.subtle}>
                        {bm.translation} · {bm.savedAt}
                      </Sans>
                    </View>
                    <View style={{ flex: 1, paddingRight: 24 }}>
                      <Serif size={22} color={p.ink} lines={2}>
                        “{bm.excerpt}”
                      </Serif>
                    </View>
                  </View>
                  <Hairline color={p.line} />
                </View>
              );
            })
          )}
        </View>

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
            <HintItem cap="cross" label={ui.openPassage} p={p} circle />
            <HintItem cap="square" label={ui.removeBookmark} p={p} circle />
            <HintItem cap="circle" label={ui.back} p={p} circle />
          </View>
          <Sans size={16} color={p.muted}>
            {ui.touchpadBookmarkHint}
          </Sans>
        </View>
      </View>
    </FocusScope>
  );
}

const PLAN_PAGE = 7;

export function PlanScreen({
  p,
  ui,
  plan,
  translation,
  completedDays,
  offset,
  focusedLocal,
  onOffsetChange,
  onFocusedLocalChange,
  onToggleDay,
  onOpenPlanDay,
  onClose,
}: {
  p: Palette;
  ui: UiStrings;
  plan: PlanDayEntry[];
  translation: TranslationInfo;
  completedDays: number[];
  offset: number;
  focusedLocal: number;
  onOffsetChange: (next: number) => void;
  onFocusedLocalChange: (next: number) => void;
  onToggleDay: (day: number) => void;
  onOpenPlanDay: (entry: PlanDayEntry) => void;
  onClose: () => void;
}) {
  const completedSet = useMemo(() => new Set(completedDays), [completedDays]);

  const nextUnreadIdx = useMemo(() => {
    const idx = plan.findIndex((entry) => !completedSet.has(entry.day));
    return idx >= 0 ? idx : null;
  }, [plan, completedSet]);

  const maxOffset = Math.max(0, plan.length - PLAN_PAGE);
  const safeOffset = Math.max(0, Math.min(maxOffset, offset));
  const visible = plan.slice(safeOffset, safeOffset + PLAN_PAGE);
  const safeFocused = Math.max(0, Math.min(Math.max(0, visible.length - 1), focusedLocal));
  const focusedEntry = visible[safeFocused] ?? visible[0] ?? null;

  const pct = computePlanPercent(completedDays);
  const currentWeek = focusedEntry ? Math.floor((focusedEntry.day - 1) / 7) + 1 : 1;
  const totalWeeks = Math.max(1, Math.ceil(plan.length / 7));

  return (
    <FocusScope
      autoFocus
      trap
      onBack={() => {
        onClose();
        return true;
      }}
      onAction={(action: string) => {
        if (action === "triangle" && focusedEntry) {
          onToggleDay(focusedEntry.day);
          return true;
        }
        if (action === "square" && nextUnreadIdx !== null) {
          // Place next unread day directly under the currently focused row so X and Triangle stay in sync!
          const targetOffset = Math.max(0, Math.min(maxOffset, nextUnreadIdx - safeFocused));
          onOffsetChange(targetOffset);
          return true;
        }
        if (action === "dpad-down" && safeFocused === visible.length - 1 && safeOffset < maxOffset) {
          onOffsetChange(Math.min(maxOffset, safeOffset + 1));
          return true;
        }
        if (action === "dpad-up" && safeFocused === 0 && safeOffset > 0) {
          onOffsetChange(Math.max(0, safeOffset - 1));
          return true;
        }
        if (action === "r1") {
          onOffsetChange(Math.min(maxOffset, safeOffset + PLAN_PAGE));
          return true;
        }
        if (action === "l1") {
          onOffsetChange(Math.max(0, safeOffset - PLAN_PAGE));
          return true;
        }
        if (action === "r2") {
          onOffsetChange(Math.min(maxOffset, safeOffset + 30));
          return true;
        }
        if (action === "l2") {
          onOffsetChange(Math.max(0, safeOffset - 30));
          return true;
        }
        return false;
      }}
    >
      <View style={{ width: 1920, height: 1080, backgroundColor: p.bg }}>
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
            {ui.readingPlan.toUpperCase()} · {ui.bibleInOneYear.toUpperCase()}
          </Serif>
          <Sans size={18} color={p.accent}>
            {completedDays.length} {ui.daysCompleted} ({pct}%) · {translation.shortName}
          </Sans>
        </View>
        <Hairline color={p.line} />

        {/* Editorial progress + canonical phase strip */}
        <View
          style={{
            paddingLeft: 120,
            paddingRight: 120,
            paddingTop: 22,
            paddingBottom: 16,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Sans size={15} color={p.accent}>
              {ui.weekOf} {currentWeek} / {totalWeeks}
              {focusedEntry ? ` · ${focusedEntry.sectionTitle.toUpperCase()}` : ""}
            </Sans>
            <Sans size={15} color={p.muted}>
              {nextUnreadIdx !== null && plan[nextUnreadIdx]
                ? `${ui.nextPending}: ${ui.day} ${plan[nextUnreadIdx].day}`
                : ui.planCompleted}
            </Sans>
          </View>
          <View style={{ height: 5, width: "100%", backgroundColor: p.line }}>
            <View
              style={{
                height: 5,
                width: `${Math.max(0, Math.min(100, pct))}%`,
                backgroundColor: p.accent,
              }}
            />
          </View>
        </View>

        <View style={{ flex: 1, paddingLeft: 120, paddingRight: 120, paddingTop: 4 }}>
          <Hairline color={p.line} />
          {visible.map((entry, idx) => {
            const active = safeFocused === idx;
            const done = completedSet.has(entry.day);
            return (
              <View key={`slot-${idx}`}>
                <View
                  focusable
                  autoFocus={active}
                  focusKey={`plan-row-${idx}`}
                  onFocus={() => onFocusedLocalChange(idx)}
                  onPress={() => onOpenPlanDay(entry)}
                  style={{
                    height: 98,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingLeft: 24,
                    paddingRight: 24,
                    backgroundColor: active ? p.surface : "transparent",
                    borderLeftWidth: active ? 4 : 0,
                    borderLeftColor: p.accent,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 36 }}>
                    <View style={{ width: 120 }}>
                      <Sans size={16} color={done ? p.accent : p.muted}>
                        {ui.day.toUpperCase()} {entry.day}
                      </Sans>
                    </View>
                    <View style={{ gap: 4 }}>
                      <Serif size={26} bold={active} color={p.ink}>
                        {entry.label}
                      </Serif>
                      <Sans size={15} color={p.subtle}>
                        {entry.sectionTitle} · {entry.chapters.length}{" "}
                        {entry.chapters.length === 1 ? ui.chapter : ui.chapters}
                      </Sans>
                    </View>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    {done ? <PsGlyph kind="check" color={p.accent} size={18} /> : null}
                    <Sans size={17} color={done ? p.accent : p.subtle}>
                      {done ? ui.completed : ui.pending}
                    </Sans>
                  </View>
                </View>
                <Hairline color={p.line} />
              </View>
            );
          })}
        </View>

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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 26 }}>
            <HintItem cap="cross" label={ui.readDayChapters} p={p} circle />
            <HintItem cap="triangle" label={ui.toggleDayDone} p={p} circle />
            <HintItem cap="square" label={ui.jumpToNext} p={p} circle />
            <HintItem cap="L1 / R1" label={ui.week} p={p} />
            <HintItem cap="L2 / R2" label={ui.month} p={p} />
            <HintItem cap="circle" label={ui.back} p={p} circle />
          </View>
          <Sans size={16} color={p.muted}>
            {ui.booksCount} · 1.189 {ui.chapters}
          </Sans>
        </View>
      </View>
    </FocusScope>
  );
}
