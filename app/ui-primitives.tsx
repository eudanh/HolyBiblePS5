import { useState, type ReactNode } from "react";
import { FocusScope, Path, Svg, Text, View } from "@ps5-react/core";
import { FONTS, type Palette } from "./theme";
import type { UiStrings } from "./i18n";

export function Serif({
  children,
  size = 24,
  color,
  bold = false,
  italic = false,
  lineHeight,
  lines,
  style,
}: {
  children: ReactNode;
  size?: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
  lineHeight?: number;
  lines?: number;
  style?: Record<string, unknown>;
}) {
  const family = bold ? FONTS.serifBold : italic ? FONTS.serifItalic : FONTS.serif;
  return (
    <Text
      numberOfLines={lines}
      style={{
        fontFamily: family,
        fontSize: size,
        color,
        ...(lineHeight ? { lineHeight } : {}),
        ...(style ?? {}),
      }}
    >
      {children}
    </Text>
  );
}

export function Sans({
  children,
  size = 16,
  color,
  lines,
  style,
}: {
  children: ReactNode;
  size?: number;
  color: string;
  lines?: number;
  style?: Record<string, unknown>;
}) {
  return (
    <Text
      numberOfLines={lines}
      style={{
        fontFamily: FONTS.sans,
        fontSize: size,
        color,
        ...(style ?? {}),
      }}
    >
      {children}
    </Text>
  );
}

export function Hairline({
  color,
  vertical = false,
  length,
  style,
}: {
  color: string;
  vertical?: boolean;
  length?: number;
  style?: Record<string, unknown>;
}) {
  return (
    <View
      style={{
        backgroundColor: color,
        ...(vertical
          ? { width: 1, height: length ?? "100%" }
          : { height: 1, width: length ?? "100%" }),
        ...(style ?? {}),
      }}
    />
  );
}

export type PsGlyphKind =
  | "cross"
  | "circle"
  | "square"
  | "triangle"
  | "left"
  | "right"
  | "up"
  | "down"
  | "chev-left"
  | "chev-right"
  | "check";

export function PsGlyph({
  kind,
  color,
  size = 14,
}: {
  kind: PsGlyphKind;
  color: string;
  size?: number;
}) {
  let d = "";
  let strokeWidth = 2;
  switch (kind) {
    case "cross":
      d = "M5 5 L19 19 M19 5 L5 19";
      break;
    case "circle":
      d = "M12 4.5 A7.5 7.5 0 1 0 12 19.5 A7.5 7.5 0 1 0 12 4.5 Z";
      break;
    case "square":
      d = "M5.5 5.5 H18.5 V18.5 H5.5 Z";
      break;
    case "triangle":
      d = "M12 4.5 L20 18.5 H4 Z";
      break;
    case "left":
      d = "M19 12 H6 M11 6 L5 12 L11 18";
      break;
    case "right":
      d = "M5 12 H18 M13 6 L19 12 L13 18";
      break;
    case "up":
      d = "M12 19 V6 M6 11 L12 5 L18 11";
      break;
    case "down":
      d = "M12 5 V18 M6 13 L12 19 L18 13";
      break;
    case "chev-left":
      d = "M15 5 L8 12 L15 19";
      strokeWidth = 2.2;
      break;
    case "chev-right":
      d = "M9 5 L16 12 L9 19";
      strokeWidth = 2.2;
      break;
    case "check":
      d = "M4.5 12.5 L9.5 17.5 L19.5 6.5";
      strokeWidth = 2.4;
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ width: size, height: size }}>
      <Path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function renderCapContent(label: string, color: string) {
  if (label === "×" || label === "cross") return <PsGlyph kind="cross" color={color} size={13} />;
  if (label === "○" || label === "circle") return <PsGlyph kind="circle" color={color} size={13} />;
  if (label === "□" || label === "square") return <PsGlyph kind="square" color={color} size={12} />;
  if (label === "△" || label === "triangle") return <PsGlyph kind="triangle" color={color} size={13} />;
  if (label === "← →" || label === "lr") {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <PsGlyph kind="left" color={color} size={13} />
        <PsGlyph kind="right" color={color} size={13} />
      </View>
    );
  }
  if (label === "↑ ↓" || label === "ud") {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <PsGlyph kind="up" color={color} size={13} />
        <PsGlyph kind="down" color={color} size={13} />
      </View>
    );
  }
  return (
    <Sans size={13} color={color}>
      {label}
    </Sans>
  );
}

export function KeyCap({
  label,
  p,
  circle = false,
  accent = false,
}: {
  label: string;
  p: Palette;
  circle?: boolean;
  accent?: boolean;
}) {
  const fg = accent ? p.accent : p.ink;
  const border = accent ? p.accent : p.muted;
  return (
    <View
      style={{
        minWidth: circle ? 28 : 34,
        height: 28,
        paddingLeft: circle ? 0 : 9,
        paddingRight: circle ? 0 : 9,
        borderRadius: circle ? 14 : 6,
        borderWidth: 1,
        borderColor: border,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {renderCapContent(label, fg)}
    </View>
  );
}

export function HintItem({
  cap,
  label,
  p,
  circle = false,
  labelSize = 15,
}: {
  cap: string;
  label: string;
  p: Palette;
  circle?: boolean;
  labelSize?: number;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <KeyCap label={cap} p={p} circle={circle} />
      <Sans size={labelSize} color={p.muted}>
        {label}
      </Sans>
    </View>
  );
}

export function BookmarkRibbon({
  color,
  width = 24,
  height = 42,
}: {
  color: string;
  width?: number;
  height?: number;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 42" style={{ width, height }}>
      <Path d="M0 0 H24 V42 L12 32 L0 42 Z" fill={color} />
    </Svg>
  );
}

export function SearchIcon({ color, size = 28 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ width: size, height: size }}>
      <Path
        d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2L21 21"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const KB_ROWS = ["1234567890:", "QWERTYUIOP", "ASDFGHJKLÇ", "ZXCVBNM"];

export function EditorialKeyboard({
  p,
  ui,
  initial,
  onSubmit,
  onClose,
}: {
  p: Palette;
  ui?: UiStrings;
  initial: string;
  onSubmit: (value: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [focusedKey, setFocusedKey] = useState("kb-0-0");

  const append = (ch: string) => {
    setDraft((prev) => (prev.length < 36 ? prev + ch : prev));
  };
  const backspace = () => {
    setDraft((prev) => Array.from(prev).slice(0, -1).join(""));
  };
  const clearAll = () => setDraft("");

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        backgroundColor: p.id === "noturno" ? "#0E0C0AE6" : "#EAE2D4E6",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <FocusScope
        autoFocus
        trap
        onBack={() => {
          onClose();
          return true;
        }}
        onAction={(action: string) => {
          if (action === "square") {
            backspace();
            return true;
          }
          if (action === "triangle") {
            append(" ");
            return true;
          }
          if (action === "l2") {
            clearAll();
            return true;
          }
          if (action === "r2" || action === "options") {
            onSubmit(draft.trim());
            return true;
          }
          return false;
        }}
      >
        <View
          style={{
            width: 1180,
            backgroundColor: p.bg,
            borderWidth: 1,
            borderColor: p.line,
            padding: 40,
            gap: 24,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Sans size={14} color={p.accent}>
              {ui?.kbHeader ?? "TECLADO DE PESQUISA"}
            </Sans>
            <Sans size={14} color={p.muted}>
              {draft.length}/36
            </Sans>
          </View>

          <View
            style={{
              height: 68,
              backgroundColor: p.surface,
              borderBottomWidth: 2,
              borderBottomColor: p.accent,
              paddingLeft: 20,
              paddingRight: 20,
              justifyContent: "center",
            }}
          >
            <Serif size={32} color={draft ? p.ink : p.subtle} lines={1}>
              {draft || ui?.searchPlaceholder || "..."}
            </Serif>
          </View>

          <View style={{ gap: 10 }}>
            {KB_ROWS.map((row, rIdx) => (
              <View key={rIdx} style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
                {Array.from(row).map((ch, cIdx) => {
                  const id = `kb-${rIdx}-${cIdx}`;
                  const active = focusedKey === id;
                  return (
                    <View
                      key={id}
                      focusable
                      focusKey={id}
                      onFocus={() => setFocusedKey(id)}
                      onPress={() => append(ch.toLowerCase())}
                      style={{
                        width: 82,
                        height: 64,
                        backgroundColor: active ? p.accent : p.surface,
                        borderWidth: 1,
                        borderColor: active ? p.accent : p.line,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Serif size={24} bold={active} color={active ? p.onAccent : p.ink}>
                        {ch}
                      </Serif>
                    </View>
                  );
                })}
              </View>
            ))}

            <View style={{ flexDirection: "row", gap: 12, justifyContent: "center", marginTop: 8 }}>
              {[
                { id: "kb-space", label: ui?.kbSpace ?? "Espaço", glyph: "triangle" as PsGlyphKind, width: 250, action: () => append(" ") },
                { id: "kb-back", label: ui?.kbBackspace ?? "Apagar", glyph: "square" as PsGlyphKind, width: 195, action: backspace },
                { id: "kb-clear", label: ui?.kbClear ?? "Limpar (L2)", glyph: null, width: 185, action: clearAll },
                { id: "kb-submit", label: ui?.kbSubmit ?? "Pesquisar (R2)", glyph: null, width: 230, primary: true, action: () => onSubmit(draft.trim()) },
                { id: "kb-cancel", label: ui?.kbCancel ?? "Cancelar", glyph: "circle" as PsGlyphKind, width: 185, action: onClose },
              ].map((btn) => {
                const active = focusedKey === btn.id;
                const fg = active ? p.onAccent : btn.primary ? p.accent : p.ink;
                return (
                  <View
                    key={btn.id}
                    focusable
                    focusKey={btn.id}
                    onFocus={() => setFocusedKey(btn.id)}
                    onPress={btn.action}
                    style={{
                      width: btn.width,
                      height: 60,
                      backgroundColor: active ? p.accent : btn.primary ? p.surfaceActive : p.surface,
                      borderWidth: 1,
                      borderColor: active || btn.primary ? p.accent : p.line,
                      flexDirection: "row",
                      gap: 10,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {btn.glyph ? <PsGlyph kind={btn.glyph} color={fg} size={15} /> : null}
                    <Sans size={17} color={fg}>
                      {btn.label}
                    </Sans>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </FocusScope>
    </View>
  );
}
