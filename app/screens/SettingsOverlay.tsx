import { useMemo, useState } from "react";
import { FocusScope, View } from "@ps5-react/core";
import {
  CHROME_SIZE_ORDER,
  CHROME_SIZE_PRESETS,
  FONT_SIZE_ORDER,
  FONT_SIZE_PRESETS,
  GUIDE_STYLE_ORDER,
  LAYOUT_FORMAT_ORDER,
  PAGE_TURN_ORDER,
  PALETTES,
  PAPER_ORDER,
  resolveGuideVisual,
  SPACING_ORDER,
  SPACING_PRESETS,
  type ChromeSizeId,
  type FontSizeId,
  type GuideStyleId,
  type LayoutFormatId,
  type PageTurnModeId,
  type Palette,
  type SpacingId,
} from "../theme";
import {
  UI_LANGUAGE_LABELS,
  UI_LANGUAGE_ORDER,
  type UiStrings,
} from "../i18n";
import {
  formatVerseChunks,
  type ChapterData,
  type TranslationInfo,
} from "../bible-engine";
import type { ReaderSettings } from "../state";
import { Hairline, HintItem, PsGlyph, Sans, Serif } from "../ui-primitives";

function cycle<T>(list: readonly T[], current: T, delta: number): T {
  const idx = list.indexOf(current);
  const safe = idx < 0 ? 0 : idx;
  return list[(safe + delta + list.length) % list.length];
}

function fontLabel(id: FontSizeId, ui: UiStrings): string {
  switch (id) {
    case "pequeno": return ui.fontPequeno;
    case "medio": return ui.fontMedio;
    case "grande": return ui.fontGrande;
    case "muito-grande": return ui.fontMuitoGrande;
    case "extra-grande": return ui.fontExtraGrande;
    case "gigante": return ui.fontGigante;
  }
}

function chromeLabel(id: ChromeSizeId, ui: UiStrings): string {
  switch (id) {
    case "normal": return ui.chromeNormal;
    case "grande": return ui.chromeGrande;
    case "muito-grande": return ui.chromeMuitoGrande;
  }
}

function guideLabel(id: GuideStyleId, ui: UiStrings): string {
  switch (id) {
    case "linha-vinho": return ui.guideLinhaVinho;
    case "marca-amarelo": return ui.guideMarcaAmarelo;
    case "marca-pessego": return ui.guideMarcaPessego;
    case "marca-verde": return ui.guideMarcaVerde;
    case "marca-rosa": return ui.guideMarcaRosa;
    case "linha-tinta": return ui.guideLinhaTinta;
    case "desligado": return ui.guideDesligado;
  }
}

function formatLabel(id: LayoutFormatId, ui: UiStrings): string {
  return id === "duas-paginas" ? ui.formatTwoPages : ui.formatSinglePage;
}

function spacingLabel(id: SpacingId, ui: UiStrings): string {
  switch (id) {
    case "compacto": return ui.spacingCompact;
    case "confortavel": return ui.spacingComfortable;
    case "amplo": return ui.spacingWide;
  }
}

function turnLabel(id: PageTurnModeId, ui: UiStrings): string {
  return id === "l1-r1" ? ui.turnL1R1 : ui.turnDpad;
}

export function SettingsOverlay({
  p,
  ui,
  settings,
  translations,
  previewBookName,
  previewChapter,
  previewPageNumber,
  onChange,
  onClose,
}: {
  p: Palette;
  ui: UiStrings;
  settings: ReaderSettings;
  translations: TranslationInfo[];
  previewBookName: string;
  previewChapter: ChapterData;
  previewPageNumber: number;
  onChange: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
}) {
  const [focusedRow, setFocusedRow] = useState(0);

  const fontPreset = FONT_SIZE_PRESETS[settings.fontSize] ?? FONT_SIZE_PRESETS.grande;
  const chromePreset = CHROME_SIZE_PRESETS[settings.chromeSize] ?? CHROME_SIZE_PRESETS.normal;
  const spacingPreset = SPACING_PRESETS[settings.spacing] ?? SPACING_PRESETS.confortavel;
  const lineHeight = Math.round(fontPreset.body * spacingPreset.lineRatio);
  const guideVisual = resolveGuideVisual(settings.guideStyle, p);

  const currentTr =
    translations.find((t) => t.code === settings.translation) ?? translations[0];

  const bibleLanguages = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of translations) {
      const code = t.languageCode || "pt";
      if (!seen.has(code)) seen.set(code, t.languageName || code.toUpperCase());
    }
    return Array.from(seen.entries()).map(([code, name]) => ({ code, name }));
  }, [translations]);

  const activeBibleLangCode = currentTr?.languageCode || bibleLanguages[0]?.code || "pt";
  const activeBibleLangIdx = Math.max(
    0,
    bibleLanguages.findIndex((l) => l.code === activeBibleLangCode)
  );
  const activeBibleLang = bibleLanguages[activeBibleLangIdx] ?? { code: "pt", name: "Português" };

  const langTranslations = useMemo(
    () => translations.filter((t) => (t.languageCode || "pt") === activeBibleLang.code),
    [translations, activeBibleLang.code]
  );

  const currentTrInLangIdx = Math.max(
    0,
    langTranslations.findIndex((t) => t.code === settings.translation)
  );

  const previewVerses = useMemo(() => previewChapter.verses.slice(0, 5), [previewChapter.verses]);
  const firstHeading = previewChapter.headings[0]?.title ?? null;

  const adjustRow = (row: number, delta: number) => {
    if (row === 0) {
      onChange({ uiLanguage: cycle(UI_LANGUAGE_ORDER, settings.uiLanguage, delta) });
    } else if (row === 1 && bibleLanguages.length > 0) {
      const nextLang =
        bibleLanguages[(activeBibleLangIdx + delta + bibleLanguages.length) % bibleLanguages.length];
      const firstOfLang = translations.find((t) => (t.languageCode || "pt") === nextLang.code);
      if (firstOfLang) {
        onChange({ translation: firstOfLang.code });
      }
    } else if (row === 2 && langTranslations.length > 0) {
      const codes = langTranslations.map((t) => t.code);
      onChange({ translation: cycle(codes, settings.translation, delta) });
    } else if (row === 3) {
      onChange({ fontSize: cycle(FONT_SIZE_ORDER, settings.fontSize, delta) });
    } else if (row === 4) {
      onChange({ chromeSize: cycle(CHROME_SIZE_ORDER, settings.chromeSize, delta) });
    } else if (row === 5) {
      onChange({ guideStyle: cycle(GUIDE_STYLE_ORDER, settings.guideStyle, delta) });
    } else if (row === 6) {
      onChange({ paper: cycle(PAPER_ORDER, settings.paper, delta) });
    } else if (row === 7) {
      onChange({ format: cycle(LAYOUT_FORMAT_ORDER, settings.format, delta) });
    } else if (row === 8) {
      onChange({ spacing: cycle(SPACING_ORDER, settings.spacing, delta) });
    } else if (row === 9) {
      onChange({ pageTurnMode: cycle(PAGE_TURN_ORDER, settings.pageTurnMode, delta) });
    } else if (row === 10) {
      onChange({ pageSound: !settings.pageSound });
    }
  };

  const rows = [
    { label: ui.settingUiLanguage, value: UI_LANGUAGE_LABELS[settings.uiLanguage] },
    {
      label: ui.settingBibleLanguage,
      value: `${activeBibleLang.name} (${activeBibleLangIdx + 1}/${bibleLanguages.length})`,
    },
    {
      label: ui.settingTranslation,
      value: currentTr
        ? `${currentTr.shortName}${langTranslations.length > 1 ? ` (${currentTrInLangIdx + 1}/${langTranslations.length})` : ""}`
        : settings.translation,
    },
    { label: ui.settingFontSize, value: fontLabel(settings.fontSize, ui) },
    { label: ui.settingChromeSize, value: chromeLabel(settings.chromeSize, ui) },
    { label: ui.settingGuideStyle, value: guideLabel(settings.guideStyle, ui) },
    { label: ui.settingPaper, swatches: true },
    { label: ui.settingFormat, value: formatLabel(settings.format, ui) },
    { label: ui.settingSpacing, value: spacingLabel(settings.spacing, ui) },
    { label: ui.settingPageTurn, value: turnLabel(settings.pageTurnMode, ui) },
    { label: ui.settingPageSound, value: settings.pageSound ? ui.on : ui.off },
  ];

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        backgroundColor: p.bg,
        flexDirection: "row",
      }}
    >
      {/* Left 58%: Live Preview of the open Bible (including live guide/highlighter preview on verse 1!) */}
      <View
        style={{
          width: 1120,
          height: 1080,
          backgroundColor: p.bg,
          paddingLeft: 80,
          paddingRight: 80,
          paddingTop: 48,
          paddingBottom: 42,
          justifyContent: "space-between",
        }}
      >
        <View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", paddingBottom: 16 }}>
            <Sans size={chromePreset.header} color={p.subtle}>
              {previewBookName.toUpperCase()} {previewChapter.chapter}
            </Sans>
            <Sans size={chromePreset.header} color={p.subtle}>
              {ui.livePreview}
            </Sans>
          </View>
          <Hairline color={p.line} />

          <View style={{ paddingTop: 32, gap: 10 }}>
            <Serif size={44} bold color={p.ink}>
              {previewBookName} {previewChapter.chapter}
            </Serif>
            {firstHeading ? (
              <Serif size={24} italic color={p.accent}>
                {firstHeading}
              </Serif>
            ) : null}

            <View style={{ paddingTop: 16, gap: 6 }}>
              {previewVerses.map((v, vIdx) => {
                const chunks = formatVerseChunks(v, 210);
                const sampleGuided = vIdx === 1 && guideVisual.mode !== "none";
                const isHl = sampleGuided && guideVisual.mode === "highlight";
                const isUl = sampleGuided && guideVisual.mode === "underline";
                return (
                  <View
                    key={v.verse}
                    style={{
                      paddingLeft: 8,
                      paddingRight: 8,
                      paddingTop: 2,
                      paddingBottom: isUl ? 3 : 2,
                      backgroundColor: isHl ? guideVisual.bg : "transparent",
                      borderRadius: isHl ? 4 : 0,
                      borderLeftWidth: isHl ? 3 : 0,
                      borderLeftColor: guideVisual.line ?? p.accent,
                      borderBottomWidth: isUl ? 2 : 0,
                      borderBottomColor: guideVisual.line ?? p.accent,
                    }}
                  >
                    {chunks.map((chunk, cIdx) => (
                      <Serif key={cIdx} size={fontPreset.body} color={p.ink} lineHeight={lineHeight}>
                        {chunk}
                      </Serif>
                    ))}
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <View style={{ gap: 14 }}>
          <Hairline color={p.line} />
          <View style={{ alignItems: "center", paddingBottom: 4 }}>
            <Sans size={chromePreset.pageNum} color={p.subtle} style={{ lineHeight: chromePreset.pageNum + 10 }}>
              {String(previewPageNumber)}
            </Sans>
          </View>
        </View>
      </View>

      <Hairline vertical color={p.line} />

      {/* Right 42%: Live Settings Panel — stable row keys so changing language NEVER jumps focus! */}
      <FocusScope
        autoFocus
        trap
        onBack={() => {
          onClose();
          return true;
        }}
        onAction={(action: string) => {
          if (action === "options") {
            onClose();
            return true;
          }
          if (action === "dpad-left") {
            adjustRow(focusedRow, -1);
            return true;
          }
          if (action === "dpad-right") {
            adjustRow(focusedRow, 1);
            return true;
          }
          return false;
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: p.panelBg,
            paddingLeft: 50,
            paddingRight: 50,
            paddingTop: 34,
            paddingBottom: 28,
            justifyContent: "space-between",
          }}
        >
          <View>
            <Sans size={14} color={p.accent} style={{ marginBottom: 4 }}>
              {ui.readingSettings}
            </Sans>
            <Serif size={38} bold color={p.ink} style={{ marginBottom: 16 }}>
              {ui.settings}
            </Serif>

            <Hairline color={p.line} />
            {rows.map((row, idx) => {
              const active = focusedRow === idx;
              return (
                <View key={`cfg-row-${idx}`}>
                  <View
                    focusable
                    autoFocus={idx === focusedRow}
                    focusKey={`cfg-${idx}`}
                    nextFocusUp={idx > 0 ? `cfg-${idx - 1}` : `cfg-${idx}`}
                    nextFocusDown={idx < rows.length - 1 ? `cfg-${idx + 1}` : `cfg-${idx}`}
                    nextFocusLeft={`cfg-${idx}`}
                    nextFocusRight={`cfg-${idx}`}
                    onFocus={() => setFocusedRow(idx)}
                    onPress={() => adjustRow(idx, 1)}
                    style={{
                      height: 68,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingLeft: active ? 20 : 10,
                      paddingRight: 16,
                      backgroundColor: active ? p.surfaceActive : "transparent",
                      borderLeftWidth: active ? 4 : 0,
                      borderLeftColor: p.accent,
                    }}
                  >
                    <Serif size={23} color={p.ink}>
                      {row.label}
                    </Serif>

                    {row.swatches ? (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                        {PAPER_ORDER.map((paperId) => {
                          const sw = PALETTES[paperId];
                          const selected = settings.paper === paperId;
                          return (
                            <View
                              key={paperId}
                              style={{
                                width: selected ? 34 : 28,
                                height: selected ? 34 : 28,
                                borderRadius: 17,
                                backgroundColor: sw.swatch,
                                borderWidth: selected ? 3 : 1,
                                borderColor: selected ? p.accent : p.muted,
                              }}
                            />
                          );
                        })}
                      </View>
                    ) : (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <PsGlyph kind="chev-left" color={active ? p.accent : p.subtle} size={16} />
                        <Sans size={20} color={active ? p.accent : p.muted}>
                          {row.value}
                        </Sans>
                        <PsGlyph kind="chev-right" color={active ? p.accent : p.subtle} size={16} />
                      </View>
                    )}
                  </View>
                  <Hairline color={p.line} />
                </View>
              );
            })}
          </View>

          <View>
            <Hairline color={p.line} />
            <View
              style={{
                paddingTop: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <HintItem cap="ud" label={ui.choose} p={p} />
              <HintItem cap="lr" label={ui.adjust} p={p} />
              <HintItem cap="circle" label={ui.close} p={p} circle />
            </View>
          </View>
        </View>
      </FocusScope>
    </View>
  );
}
