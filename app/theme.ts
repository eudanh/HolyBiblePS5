import SerifRegular from "./assets/NotoSerif-Regular.ttf";
import SerifItalic from "./assets/NotoSerif-Italic.ttf";
import SerifBold from "./assets/NotoSerif-Bold.ttf";
import SansRegular from "./assets/NotoSans-Regular.ttf";

export const FONTS = {
  serif: SerifRegular,
  serifItalic: SerifItalic,
  serifBold: SerifBold,
  sans: SansRegular,
} as const;

export type PaperThemeId = "marfim" | "branco" | "sepia" | "noturno";
export type FontSizeId =
  | "pequeno"
  | "medio"
  | "grande"
  | "muito-grande"
  | "extra-grande"
  | "gigante";
export type ChromeSizeId = "normal" | "grande" | "muito-grande";
export type GuideStyleId =
  | "linha-vinho"
  | "marca-amarelo"
  | "marca-pessego"
  | "marca-verde"
  | "marca-rosa"
  | "linha-tinta"
  | "desligado";
export type LayoutFormatId = "duas-paginas" | "pagina-unica";
export type SpacingId = "compacto" | "confortavel" | "amplo";
export type PageTurnModeId = "dpad" | "l1-r1";

export interface Palette {
  id: PaperThemeId;
  label: string;
  swatch: string;
  bg: string;
  surface: string;
  surfaceActive: string;
  panelBg: string;
  ink: string;
  muted: string;
  subtle: string;
  line: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
}

export const PALETTES: Record<PaperThemeId, Palette> = {
  marfim: {
    id: "marfim",
    label: "Marfim",
    swatch: "#F6F1E7",
    bg: "#F6F1E7",
    surface: "#EFE8DA",
    surfaceActive: "#E7DEC9",
    panelBg: "#F1EADF",
    ink: "#1E1B18",
    muted: "#6B6257",
    subtle: "#92887B",
    line: "#DCD2C2",
    accent: "#7A2923",
    accentSoft: "#EEE2D9",
    onAccent: "#FAF6EE",
  },
  branco: {
    id: "branco",
    label: "Branco",
    swatch: "#FCFBF8",
    bg: "#FCFBF8",
    surface: "#F3F1EC",
    surfaceActive: "#EAE6DE",
    panelBg: "#F5F3EE",
    ink: "#1A1918",
    muted: "#64605B",
    subtle: "#8E8982",
    line: "#DFDBD3",
    accent: "#7A2923",
    accentSoft: "#F3E8E6",
    onAccent: "#FFFFFF",
  },
  sepia: {
    id: "sepia",
    label: "Sépia",
    swatch: "#E8D9BC",
    bg: "#EFE4CE",
    surface: "#E6D8BE",
    surfaceActive: "#DBC9A9",
    panelBg: "#E8DAC0",
    ink: "#261E16",
    muted: "#6C5B49",
    subtle: "#8A7863",
    line: "#D2C1A3",
    accent: "#7A2923",
    accentSoft: "#E3CEC0",
    onAccent: "#FAF4E8",
  },
  noturno: {
    id: "noturno",
    label: "Noturno",
    swatch: "#1C1A18",
    bg: "#171513",
    surface: "#211E1B",
    surfaceActive: "#2C2723",
    panelBg: "#1D1A17",
    ink: "#EAE2D6",
    muted: "#A89D8F",
    subtle: "#7E7468",
    line: "#342E29",
    accent: "#B84A3E",
    accentSoft: "#35211E",
    onAccent: "#FAF6EE",
  },
};

export const PAPER_ORDER: PaperThemeId[] = ["marfim", "branco", "sepia", "noturno"];

export const FONT_SIZE_PRESETS: Record<
  FontSizeId,
  { label: string; body: number; chapterNum: number; subtitle: number }
> = {
  pequeno: { label: "Pequena", body: 22, chapterNum: 48, subtitle: 22 },
  medio: { label: "Média", body: 24, chapterNum: 64, subtitle: 24 },
  grande: { label: "Grande", body: 28, chapterNum: 64, subtitle: 26 },
  "muito-grande": { label: "Muito grande", body: 32, chapterNum: 72, subtitle: 28 },
  "extra-grande": { label: "Extra grande", body: 36, chapterNum: 72, subtitle: 30 },
  gigante: { label: "Gigante (TV)", body: 42, chapterNum: 72, subtitle: 32 },
};
export const FONT_SIZE_ORDER: FontSizeId[] = [
  "pequeno",
  "medio",
  "grande",
  "muito-grande",
  "extra-grande",
  "gigante",
];

export const CHROME_SIZE_PRESETS: Record<
  ChromeSizeId,
  { label: string; header: number; pageNum: number; hint: number }
> = {
  normal: { label: "Normal", header: 16, pageNum: 18, hint: 15 },
  grande: { label: "Grande", header: 20, pageNum: 22, hint: 18 },
  "muito-grande": { label: "Muito grande", header: 24, pageNum: 24, hint: 20 },
};
export const CHROME_SIZE_ORDER: ChromeSizeId[] = ["normal", "grande", "muito-grande"];

export const GUIDE_STYLE_ORDER: GuideStyleId[] = [
  "linha-vinho",
  "marca-amarelo",
  "marca-pessego",
  "marca-verde",
  "marca-rosa",
  "linha-tinta",
  "desligado",
];

export function resolveGuideVisual(
  style: GuideStyleId,
  p: Palette
): { mode: "none" | "underline" | "highlight"; bg?: string; line?: string } {
  const night = p.id === "noturno";
  switch (style) {
    case "desligado":
      return { mode: "none" };
    case "linha-vinho":
      return { mode: "underline", line: p.accent };
    case "linha-tinta":
      return { mode: "underline", line: p.ink };
    case "marca-amarelo":
      return {
        mode: "highlight",
        bg: night ? "#3E3516" : "#F3E49E",
        line: night ? "#C8A838" : "#C6A432",
      };
    case "marca-pessego":
      return {
        mode: "highlight",
        bg: night ? "#3E291A" : "#EED5B5",
        line: p.accent,
      };
    case "marca-verde":
      return {
        mode: "highlight",
        bg: night ? "#1E3523" : "#D6E6CE",
        line: night ? "#6EA87A" : "#4E7A58",
      };
    case "marca-rosa":
      return {
        mode: "highlight",
        bg: night ? "#3C2125" : "#EDD4D2",
        line: p.accent,
      };
  }
}

export const SPACING_PRESETS: Record<SpacingId, { label: string; lineRatio: number; paraGap: number }> = {
  compacto: { label: "Compacto", lineRatio: 1.38, paraGap: 8 },
  confortavel: { label: "Confortável", lineRatio: 1.54, paraGap: 14 },
  amplo: { label: "Amplo", lineRatio: 1.72, paraGap: 20 },
};
export const SPACING_ORDER: SpacingId[] = ["compacto", "confortavel", "amplo"];

export const LAYOUT_FORMAT_LABELS: Record<LayoutFormatId, string> = {
  "duas-paginas": "Duas páginas",
  "pagina-unica": "Página única",
};
export const LAYOUT_FORMAT_ORDER: LayoutFormatId[] = ["duas-paginas", "pagina-unica"];

export const PAGE_TURN_LABELS: Record<PageTurnModeId, string> = {
  dpad: "Direcional (D-Pad)",
  "l1-r1": "Somente L1 / R1",
};
export const PAGE_TURN_ORDER: PageTurnModeId[] = ["dpad", "l1-r1"];
