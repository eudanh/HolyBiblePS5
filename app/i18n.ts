export type UiLanguageId = "pt-BR" | "en" | "es" | "fr" | "de" | "it";

export const UI_LANGUAGE_ORDER: UiLanguageId[] = ["pt-BR", "en", "es", "fr", "de", "it"];

export const UI_LANGUAGE_LABELS: Record<UiLanguageId, string> = {
  "pt-BR": "Português",
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
};

export interface UiStrings {
  appTitle: string;
  readingEdition: string;
  continueReading: string;
  openPage: string;
  page: string;
  pageAbbr: string;
  verseOfDay: string;
  index: string;
  booksAndChapters: string;
  oldAndNewTestament: string;
  booksCount: string;
  searchVerse: string;
  searchSubtitle: string;
  bookmarksAndFavorites: string;
  bookmarksSubtitle: string;
  savedOne: string;
  savedMany: string;
  readingPlan: string;
  bibleInOneYear: string;
  day: string;
  completed: string;
  pending: string;
  planCompleted: string;
  settings: string;
  settingsSubtitle: string;
  readingSettings: string;
  livePreview: string;
  lastRead: string;
  navigate: string;
  open: string;
  search: string;
  back: string;
  close: string;
  choose: string;
  adjust: string;
  oldTestament: string;
  newTestament: string;
  testament: string;
  chooseChapter: string;
  chapter: string;
  chapters: string;
  booksLabel: string;
  openChapter: string;
  chooseBookOrChapter: string;
  concordance: string;
  searchPlaceholder: string;
  directRef: string;
  verseFound: string;
  versesFound: string;
  allBible: string;
  psalms: string;
  gospels: string;
  openKeyboard: string;
  typeSearch: string;
  goToVerse: string;
  filter: string;
  noResultsFor: string;
  searchTip: string;
  noBookmarks: string;
  noBookmarksHint: string;
  backHome: string;
  openPassage: string;
  removeBookmark: string;
  touchpadBookmarkHint: string;
  daysCompleted: string;
  weekOf: string;
  daysRange: string;
  nextPending: string;
  readDayChapters: string;
  toggleDayDone: string;
  jumpToNext: string;
  week: string;
  month: string;
  planDayFinished: string;
  markDayAndReturn: string;
  planDayProgress: string;
  fullscreenEdition: string;
  turnPage: string;
  guideHint: string;
  booksShort: string;
  searchShort: string;
  settingsShort: string;
  verseHighlighted: string;
  // Settings rows
  settingUiLanguage: string;
  settingBibleLanguage: string;
  settingTranslation: string;
  settingFontSize: string;
  settingChromeSize: string;
  settingGuideStyle: string;
  settingPaper: string;
  settingFormat: string;
  settingSpacing: string;
  settingPageTurn: string;
  settingPageSound: string;
  on: string;
  off: string;
  // Guide styles
  guideLinhaVinho: string;
  guideMarcaAmarelo: string;
  guideMarcaPessego: string;
  guideMarcaVerde: string;
  guideMarcaRosa: string;
  guideLinhaTinta: string;
  guideDesligado: string;
  // Presets
  fontPequeno: string;
  fontMedio: string;
  fontGrande: string;
  fontMuitoGrande: string;
  fontExtraGrande: string;
  fontGigante: string;
  chromeNormal: string;
  chromeGrande: string;
  chromeMuitoGrande: string;
  formatTwoPages: string;
  formatSinglePage: string;
  spacingCompact: string;
  spacingComfortable: string;
  spacingWide: string;
  turnTouchpadDpad: string;
  turnDpad: string;
  turnL1R1: string;
  // Keyboard
  kbHeader: string;
  kbSpace: string;
  kbBackspace: string;
  kbClear: string;
  kbSubmit: string;
  kbCancel: string;
}

const PT_BR: UiStrings = {
  appTitle: "BÍBLIA SAGRADA",
  readingEdition: "Edição de Leitura",
  continueReading: "CONTINUAR LEITURA",
  openPage: "Abrir página",
  page: "Página",
  pageAbbr: "Pág.",
  verseOfDay: "VERSÍCULO DO DIA",
  index: "ÍNDICE",
  booksAndChapters: "Livros e Capítulos",
  oldAndNewTestament: "Antigo e Novo Testamento",
  booksCount: "66 livros",
  searchVerse: "Pesquisar Versículo",
  searchSubtitle: "Buscar por palavra ou referência",
  bookmarksAndFavorites: "Marcadores e Favoritos",
  bookmarksSubtitle: "Trechos salvos durante a leitura",
  savedOne: "salvo",
  savedMany: "salvos",
  readingPlan: "Plano de Leitura",
  bibleInOneYear: "Bíblia em 1 ano",
  day: "Dia",
  completed: "Concluído",
  pending: "Pendente",
  planCompleted: "Plano concluído!",
  settings: "Configurações",
  settingsSubtitle: "Idioma, fonte, tradução e papel",
  readingSettings: "AJUSTES DE LEITURA",
  livePreview: "PRÉVIA AO VIVO",
  lastRead: "Última leitura",
  navigate: "Navegar",
  open: "Abrir",
  search: "Pesquisar",
  back: "Voltar",
  close: "Fechar",
  choose: "Escolher",
  adjust: "Ajustar (D-Pad)",
  oldTestament: "Antigo Testamento",
  newTestament: "Novo Testamento",
  testament: "Testamento",
  chooseChapter: "ESCOLHER CAPÍTULO",
  chapter: "capítulo",
  chapters: "capítulos",
  booksLabel: "LIVROS",
  openChapter: "Abrir capítulo",
  chooseBookOrChapter: "Escolher livro ou capítulo",
  concordance: "Concordância",
  searchPlaceholder: "Digite uma palavra ou referência",
  directRef: "Referência direta",
  verseFound: "versículo encontrado",
  versesFound: "versículos encontrados",
  allBible: "Toda a Bíblia",
  psalms: "Salmos",
  gospels: "Evangelhos",
  openKeyboard: "Abrir teclado",
  typeSearch: "Digitar busca",
  goToVerse: "Ir para o versículo",
  filter: "Filtrar",
  noResultsFor: "Nenhum versículo encontrado para",
  searchTip: "Dica: busque também por “Jo 3:16” ou “Sl 23”",
  noBookmarks: "Nenhum marcador salvo ainda",
  noBookmarksHint: "Durante a leitura, clique no Touchpad do DualSense para marcar o capítulo atual.",
  backHome: "Voltar ao Início",
  openPassage: "Abrir passagem",
  removeBookmark: "Remover marcador",
  touchpadBookmarkHint: "Pressione Touchpad durante a leitura para salvar favoritos",
  daysCompleted: "de 365 dias concluídos",
  weekOf: "SEMANA",
  daysRange: "DIAS",
  nextPending: "Próximo pendente",
  readDayChapters: "Ler capítulos",
  toggleDayDone: "Concluir dia",
  jumpToNext: "Ir ao próximo",
  week: "Semana",
  month: "Mês",
  planDayFinished: "Leitura do dia concluída!",
  markDayAndReturn: "Marcar concluído e voltar ao plano",
  planDayProgress: "PLANO DE LEITURA",
  fullscreenEdition: "EDIÇÃO TELA CHEIA",
  turnPage: "Virar página",
  guideHint: "Guia",
  booksShort: "Livros",
  searchShort: "Buscar",
  settingsShort: "Ajustes",
  verseHighlighted: "em destaque nesta página",
  settingUiLanguage: "Idioma do app",
  settingBibleLanguage: "Idioma da Bíblia",
  settingTranslation: "Tradução",
  settingFontSize: "Fonte da Bíblia",
  settingChromeSize: "Fonte da página",
  settingGuideStyle: "Guia / Marca-texto",
  settingPaper: "Papel",
  settingFormat: "Formato",
  settingSpacing: "Espaçamento",
  settingPageTurn: "Virar página",
  settingPageSound: "Som ao virar",
  on: "Ligado",
  off: "Desligado",
  guideLinhaVinho: "Linha vinho",
  guideMarcaAmarelo: "Amarelo suave",
  guideMarcaPessego: "Âmbar suave",
  guideMarcaVerde: "Verde suave",
  guideMarcaRosa: "Rosa suave",
  guideLinhaTinta: "Linha tinta",
  guideDesligado: "Desligado",
  fontPequeno: "Pequena",
  fontMedio: "Média",
  fontGrande: "Grande",
  fontMuitoGrande: "Muito grande",
  fontExtraGrande: "Extra grande",
  fontGigante: "Gigante (TV)",
  chromeNormal: "Normal",
  chromeGrande: "Grande",
  chromeMuitoGrande: "Muito grande",
  formatTwoPages: "Duas páginas",
  formatSinglePage: "Página única",
  spacingCompact: "Compacto",
  spacingComfortable: "Confortável",
  spacingWide: "Amplo",
  turnTouchpadDpad: "Touchpad + D-Pad",
  turnDpad: "Somente D-Pad",
  turnL1R1: "Somente L1 / R1",
  kbHeader: "TECLADO DE PESQUISA · PALAVRA OU REFERÊNCIA (EX.: SL 23, JO 3:16)",
  kbSpace: "Espaço",
  kbBackspace: "Apagar",
  kbClear: "Limpar (L2)",
  kbSubmit: "Pesquisar (R2)",
  kbCancel: "Cancelar",
};

const EN: UiStrings = {
  ...PT_BR,
  appTitle: "HOLY BIBLE",
  readingEdition: "Reading Edition",
  continueReading: "CONTINUE READING",
  openPage: "Open page",
  page: "Page",
  pageAbbr: "Pg.",
  verseOfDay: "VERSE OF THE DAY",
  index: "CONTENTS",
  booksAndChapters: "Books & Chapters",
  oldAndNewTestament: "Old and New Testament",
  booksCount: "66 books",
  searchVerse: "Search Scripture",
  searchSubtitle: "Search by word or reference",
  bookmarksAndFavorites: "Bookmarks & Favorites",
  bookmarksSubtitle: "Passages saved while reading",
  savedOne: "saved",
  savedMany: "saved",
  readingPlan: "Reading Plan",
  bibleInOneYear: "Bible in 1 Year",
  day: "Day",
  completed: "Completed",
  pending: "Pending",
  planCompleted: "Plan completed!",
  settings: "Settings",
  settingsSubtitle: "Language, font, translation & paper",
  readingSettings: "READING SETTINGS",
  livePreview: "LIVE PREVIEW",
  lastRead: "Last read",
  navigate: "Navigate",
  open: "Open",
  search: "Search",
  back: "Back",
  close: "Close",
  choose: "Select",
  adjust: "Adjust (D-Pad)",
  oldTestament: "Old Testament",
  newTestament: "New Testament",
  testament: "Testament",
  chooseChapter: "CHOOSE CHAPTER",
  chapter: "chapter",
  chapters: "chapters",
  booksLabel: "BOOKS",
  openChapter: "Open chapter",
  chooseBookOrChapter: "Choose book or chapter",
  concordance: "Concordance",
  searchPlaceholder: "Type a word or reference",
  directRef: "Direct reference",
  verseFound: "verse found",
  versesFound: "verses found",
  allBible: "All Bible",
  psalms: "Psalms",
  gospels: "Gospels",
  openKeyboard: "Open keyboard",
  typeSearch: "Type search",
  goToVerse: "Go to verse",
  filter: "Filter",
  noResultsFor: "No verses found for",
  searchTip: "Tip: you can also search “Jo 3:16” or “Sl 23”",
  noBookmarks: "No bookmarks saved yet",
  noBookmarksHint: "While reading, press the DualSense Touchpad to bookmark the current chapter.",
  backHome: "Back to Home",
  openPassage: "Open passage",
  removeBookmark: "Remove bookmark",
  touchpadBookmarkHint: "Press Touchpad while reading to save favorites",
  daysCompleted: "of 365 days completed",
  weekOf: "WEEK",
  daysRange: "DAYS",
  nextPending: "Next unread",
  readDayChapters: "Read chapters",
  toggleDayDone: "Mark complete",
  jumpToNext: "Jump to next",
  week: "Week",
  month: "Month",
  planDayFinished: "Today's reading complete!",
  markDayAndReturn: "Mark complete & return to plan",
  planDayProgress: "READING PLAN",
  fullscreenEdition: "FULLSCREEN EDITION",
  turnPage: "Turn page",
  guideHint: "Guide",
  booksShort: "Books",
  searchShort: "Search",
  settingsShort: "Settings",
  verseHighlighted: "highlighted on this page",
  settingUiLanguage: "App language",
  settingBibleLanguage: "Bible language",
  settingTranslation: "Translation",
  settingFontSize: "Bible font size",
  settingChromeSize: "Page details size",
  settingGuideStyle: "Reading guide",
  settingPaper: "Paper",
  settingFormat: "Layout",
  settingSpacing: "Line spacing",
  settingPageTurn: "Turn page",
  settingPageSound: "Page sound",
  on: "On",
  off: "Off",
  guideLinhaVinho: "Burgundy line",
  guideMarcaAmarelo: "Soft yellow",
  guideMarcaPessego: "Soft amber",
  guideMarcaVerde: "Soft green",
  guideMarcaRosa: "Soft rose",
  guideLinhaTinta: "Ink line",
  guideDesligado: "Off",
  fontPequeno: "Small",
  fontMedio: "Medium",
  fontGrande: "Large",
  fontMuitoGrande: "Very large",
  fontExtraGrande: "Extra large",
  fontGigante: "Giant (TV)",
  chromeNormal: "Normal",
  chromeGrande: "Large",
  chromeMuitoGrande: "Very large",
  formatTwoPages: "Two pages",
  formatSinglePage: "Single page",
  spacingCompact: "Compact",
  spacingComfortable: "Comfortable",
  spacingWide: "Wide",
  turnTouchpadDpad: "Touchpad + D-Pad",
  turnDpad: "D-Pad only",
  turnL1R1: "L1 / R1 only",
  kbHeader: "SEARCH KEYBOARD · WORD OR REFERENCE (E.G. JO 3:16)",
  kbSpace: "Space",
  kbBackspace: "Delete",
  kbClear: "Clear (L2)",
  kbSubmit: "Search (R2)",
  kbCancel: "Cancel",
};

const ES: UiStrings = {
  ...PT_BR,
  appTitle: "SANTA BIBLIA",
  readingEdition: "Edición de Lectura",
  continueReading: "CONTINUAR LECTURA",
  openPage: "Abrir página",
  page: "Página",
  pageAbbr: "Pág.",
  verseOfDay: "VERSÍCULO DEL DÍA",
  index: "ÍNDICE",
  booksAndChapters: "Libros y Capítulos",
  oldAndNewTestament: "Antiguo y Nuevo Testamento",
  booksCount: "66 libros",
  searchVerse: "Buscar Versículo",
  searchSubtitle: "Buscar por palabra o referencia",
  bookmarksAndFavorites: "Marcadores y Favoritos",
  bookmarksSubtitle: "Pasajes guardados al leer",
  savedOne: "guardado",
  savedMany: "guardados",
  readingPlan: "Plan de Lectura",
  bibleInOneYear: "Biblia en 1 año",
  day: "Día",
  completed: "Completado",
  pending: "Pendiente",
  planCompleted: "¡Plan completado!",
  settings: "Configuración",
  settingsSubtitle: "Idioma, fuente, traducción y papel",
  readingSettings: "AJUSTES DE LECTURA",
  livePreview: "VISTA PREVIA",
  lastRead: "Última lectura",
  navigate: "Navegar",
  open: "Abrir",
  search: "Buscar",
  back: "Volver",
  close: "Cerrar",
  choose: "Elegir",
  adjust: "Ajustar (D-Pad)",
  oldTestament: "Antiguo Testamento",
  newTestament: "Nuevo Testamento",
  testament: "Testamento",
  chooseChapter: "ELEGIR CAPÍTULO",
  chapter: "capítulo",
  chapters: "capítulos",
  booksLabel: "LIBROS",
  openChapter: "Abrir capítulo",
  chooseBookOrChapter: "Elegir libro o capítulo",
  concordance: "Concordancia",
  searchPlaceholder: "Escribe una palabra o referencia",
  directRef: "Referencia directa",
  verseFound: "versículo encontrado",
  versesFound: "versículos encontrados",
  allBible: "Toda la Biblia",
  psalms: "Salmos",
  gospels: "Evangelios",
  openKeyboard: "Abrir teclado",
  typeSearch: "Escribir búsqueda",
  goToVerse: "Ir al versículo",
  filter: "Filtrar",
  noResultsFor: "No se encontraron versículos para",
  searchTip: "Consejo: busca también por “Jo 3:16” o “Sl 23”",
  noBookmarks: "Sin marcadores guardados",
  noBookmarksHint: "Al leer, pulsa el Touchpad del DualSense para marcar el capítulo actual.",
  backHome: "Volver al Inicio",
  openPassage: "Abrir pasaje",
  removeBookmark: "Quitar marcador",
  touchpadBookmarkHint: "Pulsa Touchpad al leer para guardar favoritos",
  daysCompleted: "de 365 días completados",
  weekOf: "SEMANA",
  daysRange: "DÍAS",
  nextPending: "Próximo pendiente",
  readDayChapters: "Leer capítulos",
  toggleDayDone: "Marcar listo",
  jumpToNext: "Ir al próximo",
  week: "Semana",
  month: "Mes",
  planDayFinished: "¡Lectura del día completada!",
  markDayAndReturn: "Marcar listo y volver al plan",
  planDayProgress: "PLAN DE LECTURA",
  fullscreenEdition: "PANTALLA COMPLETA",
  turnPage: "Pasar página",
  guideHint: "Guía",
  booksShort: "Libros",
  searchShort: "Buscar",
  settingsShort: "Ajustes",
  verseHighlighted: "destacado en esta página",
  settingUiLanguage: "Idioma de la app",
  settingBibleLanguage: "Idioma de la Biblia",
  settingTranslation: "Traducción",
  settingFontSize: "Fuente de la Biblia",
  settingChromeSize: "Fuente de página",
  settingGuideStyle: "Guía / Resaltador",
  settingPaper: "Papel",
  settingFormat: "Formato",
  settingSpacing: "Espaciado",
  settingPageTurn: "Pasar página",
  settingPageSound: "Sonido de página",
  on: "Activado",
  off: "Desactivado",
  guideLinhaVinho: "Línea vino",
  guideMarcaAmarelo: "Amarillo suave",
  guideMarcaPessego: "Ámbar suave",
  guideMarcaVerde: "Verde suave",
  guideMarcaRosa: "Rosa suave",
  guideLinhaTinta: "Línea tinta",
  guideDesligado: "Desactivado",
  fontPequeno: "Pequeña",
  fontMedio: "Mediana",
  fontGrande: "Grande",
  fontMuitoGrande: "Muy grande",
  fontExtraGrande: "Extra grande",
  fontGigante: "Gigante (TV)",
  chromeNormal: "Normal",
  chromeGrande: "Grande",
  chromeMuitoGrande: "Muy grande",
  formatTwoPages: "Dos páginas",
  formatSinglePage: "Una página",
  spacingCompact: "Compacto",
  spacingComfortable: "Cómodo",
  spacingWide: "Amplio",
  turnTouchpadDpad: "Touchpad + D-Pad",
  turnDpad: "Solo D-Pad",
  turnL1R1: "Solo L1 / R1",
  kbHeader: "TECLADO DE BÚSQUEDA · PALABRA O REFERENCIA",
  kbSpace: "Espacio",
  kbBackspace: "Borrar",
  kbClear: "Limpiar (L2)",
  kbSubmit: "Buscar (R2)",
  kbCancel: "Cancelar",
};

const FR: UiStrings = {
  ...EN,
  appTitle: "SAINTE BIBLE",
  readingEdition: "Édition de Lecture",
  continueReading: "CONTINUER LA LECTURE",
  openPage: "Ouvrir page",
  verseOfDay: "VERSET DU JOUR",
  index: "SOMMAIRE",
  booksAndChapters: "Livres et Chapitres",
  oldAndNewTestament: "Ancien et Nouveau Testament",
  booksCount: "66 livres",
  searchVerse: "Rechercher un Verset",
  searchSubtitle: "Par mot ou référence",
  bookmarksAndFavorites: "Signets et Favoris",
  bookmarksSubtitle: "Passages enregistrés",
  readingPlan: "Plan de Lecture",
  bibleInOneYear: "Bible en 1 an",
  day: "Jour",
  completed: "Terminé",
  pending: "En attente",
  settings: "Paramètres",
  settingsSubtitle: "Langue, police, traduction et papier",
  readingSettings: "PARAMÈTRES DE LECTURE",
  livePreview: "APERÇU EN DIRECT",
  back: "Retour",
  close: "Fermer",
  oldTestament: "Ancien Testament",
  newTestament: "Nouveau Testament",
  settingUiLanguage: "Langue de l'app",
  settingBibleLanguage: "Langue de la Bible",
  settingTranslation: "Traduction",
  settingFontSize: "Police de la Bible",
  settingChromeSize: "Taille des détails",
  settingGuideStyle: "Guide / Surligneur",
  settingPaper: "Papier",
  settingFormat: "Mise en page",
  settingSpacing: "Interligne",
  settingPageTurn: "Tourner la page",
  settingPageSound: "Son de page",
  on: "Activé",
  off: "Désactivé",
  guideLinhaVinho: "Ligne bordeaux",
  guideMarcaAmarelo: "Jaune doux",
  guideMarcaPessego: "Ambre doux",
  guideMarcaVerde: "Vert doux",
  guideMarcaRosa: "Rose doux",
  guideLinhaTinta: "Ligne encre",
  guideDesligado: "Désactivé",
  fontPequeno: "Petite",
  fontMedio: "Moyenne",
  fontGrande: "Grande",
  fontMuitoGrande: "Très grande",
  fontExtraGrande: "Extra grande",
  fontGigante: "Géante (TV)",
  chromeNormal: "Normale",
  chromeGrande: "Grande",
  chromeMuitoGrande: "Très grande",
  formatTwoPages: "Deux pages",
  formatSinglePage: "Page unique",
  spacingCompact: "Compact",
  spacingComfortable: "Confortable",
  spacingWide: "Large",
  turnDpad: "Pavé directionnel",
  turnL1R1: "L1 / R1 uniquement",
};

const DE: UiStrings = {
  ...EN,
  appTitle: "DIE BIBEL",
  readingEdition: "Leseausgabe",
  continueReading: "WEITERLESEN",
  openPage: "Seite öffnen",
  page: "Seite",
  verseOfDay: "VERS DES TAGES",
  index: "INHALT",
  booksAndChapters: "Bücher & Kapitel",
  oldAndNewTestament: "Altes und Neues Testament",
  booksCount: "66 Bücher",
  searchVerse: "Vers suchen",
  bookmarksAndFavorites: "Lesezeichen",
  readingPlan: "Leseplan",
  bibleInOneYear: "Bibel in 1 Jahr",
  day: "Tag",
  completed: "Fertig",
  pending: "Offen",
  settings: "Einstellungen",
  readingSettings: "LESEEINSTELLUNGEN",
  livePreview: "LIVE-VORSCHAU",
  back: "Zurück",
  close: "Schließen",
  oldTestament: "Altes Testament",
  newTestament: "Neues Testament",
  settingUiLanguage: "App-Sprache",
  settingBibleLanguage: "Bibelsprache",
  settingTranslation: "Übersetzung",
  settingFontSize: "Bibelschrift",
  settingChromeSize: "Seitendetails",
  settingGuideStyle: "Lesehilfe / Marker",
  settingPaper: "Papier",
  settingFormat: "Seitenlayout",
  settingSpacing: "Zeilenabstand",
  settingPageTurn: "Umblättern",
  settingPageSound: "Blätterton",
  on: "Ein",
  off: "Aus",
  guideLinhaVinho: "Weinrote Linie",
  guideMarcaAmarelo: "Sanftes Gelb",
  guideMarcaPessego: "Sanftes Bernstein",
  guideMarcaVerde: "Sanftes Grün",
  guideMarcaRosa: "Sanftes Rosa",
  guideLinhaTinta: "Tintenlinie",
  guideDesligado: "Aus",
  fontPequeno: "Klein",
  fontMedio: "Mittel",
  fontGrande: "Groß",
  fontMuitoGrande: "Sehr groß",
  fontExtraGrande: "Extragroß",
  fontGigante: "Riesig (TV)",
  chromeNormal: "Normal",
  chromeGrande: "Groß",
  chromeMuitoGrande: "Sehr groß",
  formatTwoPages: "Zwei Seiten",
  formatSinglePage: "Einzelseite",
  spacingCompact: "Kompakt",
  spacingComfortable: "Komfortabel",
  spacingWide: "Weit",
  turnDpad: "Steuerkreuz",
  turnL1R1: "Nur L1 / R1",
};

const IT: UiStrings = {
  ...EN,
  appTitle: "SACRA BIBBIA",
  readingEdition: "Edizione di Lettura",
  continueReading: "CONTINUA LETTURA",
  openPage: "Apri pagina",
  page: "Pagina",
  verseOfDay: "VERSETTO DEL GIORNO",
  index: "INDICE",
  booksAndChapters: "Libri e Capitoli",
  oldAndNewTestament: "Antico e Nuovo Testamento",
  booksCount: "66 libri",
  searchVerse: "Cerca Versetto",
  bookmarksAndFavorites: "Segnalibri e Preferiti",
  readingPlan: "Piano di Lettura",
  bibleInOneYear: "Bibbia in 1 anno",
  day: "Giorno",
  completed: "Completato",
  pending: "In attesa",
  settings: "Impostazioni",
  readingSettings: "IMPOSTAZIONI DI LETTURA",
  livePreview: "ANTEPRIMA DAL VIVO",
  back: "Indietro",
  close: "Chiudi",
  oldTestament: "Antico Testamento",
  newTestament: "Nuovo Testamento",
  settingUiLanguage: "Lingua app",
  settingBibleLanguage: "Lingua Bibbia",
  settingTranslation: "Traduzione",
  settingFontSize: "Carattere Bibbia",
  settingChromeSize: "Carattere dettagli",
  settingGuideStyle: "Guida / Evidenziatore",
  settingPaper: "Carta",
  settingFormat: "Formato",
  settingSpacing: "Interlinea",
  settingPageTurn: "Gira pagina",
  settingPageSound: "Suono pagina",
  on: "Attivo",
  off: "Spento",
  guideLinhaVinho: "Linea bordeaux",
  guideMarcaAmarelo: "Giallo tenue",
  guideMarcaPessego: "Ambra tenue",
  guideMarcaVerde: "Verde tenue",
  guideMarcaRosa: "Rosa tenue",
  guideLinhaTinta: "Linea inchiostro",
  guideDesligado: "Spento",
  fontPequeno: "Piccolo",
  fontMedio: "Medio",
  fontGrande: "Grande",
  fontMuitoGrande: "Molto grande",
  fontExtraGrande: "Extra grande",
  fontGigante: "Gigante (TV)",
  chromeNormal: "Normale",
  chromeGrande: "Grande",
  chromeMuitoGrande: "Molto grande",
  formatTwoPages: "Due pagine",
  formatSinglePage: "Pagina singola",
  spacingCompact: "Compatto",
  spacingComfortable: "Confortevole",
  spacingWide: "Ampio",
  turnDpad: "Croce direzionale",
  turnL1R1: "Solo L1 / R1",
};

const DICTIONARIES: Record<UiLanguageId, UiStrings> = {
  "pt-BR": PT_BR,
  en: EN,
  es: ES,
  fr: FR,
  de: DE,
  it: IT,
};

export function getUiStrings(lang: UiLanguageId): UiStrings {
  return DICTIONARIES[lang] ?? PT_BR;
}

// 66 Canonical Evangelical Book Names + Abbreviations localized for all 6 UI languages (index 0 = book 1 Genesis .. index 65 = book 66 Revelation)
const BOOK_NAMES_BY_LANG: Record<Exclude<UiLanguageId, "pt-BR">, ReadonlyArray<readonly [string, string]>> = {
  en: [
    ["Genesis", "Gen"], ["Exodus", "Exo"], ["Leviticus", "Lev"], ["Numbers", "Num"], ["Deuteronomy", "Deu"],
    ["Joshua", "Jos"], ["Judges", "Jdg"], ["Ruth", "Rut"], ["1 Samuel", "1Sa"], ["2 Samuel", "2Sa"],
    ["1 Kings", "1Ki"], ["2 Kings", "2Ki"], ["1 Chronicles", "1Ch"], ["2 Chronicles", "2Ch"], ["Ezra", "Ezr"],
    ["Nehemiah", "Neh"], ["Esther", "Est"], ["Job", "Job"], ["Psalms", "Psa"], ["Proverbs", "Pro"],
    ["Ecclesiastes", "Ecc"], ["Song of Solomon", "Sng"], ["Isaiah", "Isa"], ["Jeremiah", "Jer"], ["Lamentations", "Lam"],
    ["Ezekiel", "Ezk"], ["Daniel", "Dan"], ["Hosea", "Hos"], ["Joel", "Jol"], ["Amos", "Amo"],
    ["Obadiah", "Oba"], ["Jonah", "Jon"], ["Micah", "Mic"], ["Nahum", "Nam"], ["Habakkuk", "Hab"],
    ["Zephaniah", "Zep"], ["Haggai", "Hag"], ["Zechariah", "Zec"], ["Malachi", "Mal"],
    ["Matthew", "Mat"], ["Mark", "Mrk"], ["Luke", "Luk"], ["John", "Jhn"], ["Acts", "Act"],
    ["Romans", "Rom"], ["1 Corinthians", "1Co"], ["2 Corinthians", "2Co"], ["Galatians", "Gal"], ["Ephesians", "Eph"],
    ["Philippians", "Php"], ["Colossians", "Col"], ["1 Thessalonians", "1Th"], ["2 Thessalonians", "2Th"], ["1 Timothy", "1Ti"],
    ["2 Timothy", "2Ti"], ["Titus", "Tit"], ["Philemon", "Phm"], ["Hebrews", "Heb"], ["James", "Jas"],
    ["1 Peter", "1Pe"], ["2 Peter", "2Pe"], ["1 John", "1Jn"], ["2 John", "2Jn"], ["3 John", "3Jn"],
    ["Jude", "Jud"], ["Revelation", "Rev"],
  ],
  es: [
    ["Génesis", "Gén"], ["Éxodo", "Éxo"], ["Levítico", "Lev"], ["Números", "Núm"], ["Deuteronomio", "Deu"],
    ["Josué", "Jos"], ["Jueces", "Jue"], ["Rut", "Rut"], ["1 Samuel", "1Sa"], ["2 Samuel", "2Sa"],
    ["1 Reyes", "1Re"], ["2 Reyes", "2Re"], ["1 Crónicas", "1Cr"], ["2 Crónicas", "2Cr"], ["Esdras", "Esd"],
    ["Nehemías", "Neh"], ["Ester", "Est"], ["Job", "Job"], ["Salmos", "Sal"], ["Proverbios", "Pro"],
    ["Eclesiastés", "Ecl"], ["Cantares", "Cnt"], ["Isaías", "Isa"], ["Jeremías", "Jer"], ["Lamentaciones", "Lam"],
    ["Ezequiel", "Eze"], ["Daniel", "Dan"], ["Oseas", "Ose"], ["Joel", "Joe"], ["Amós", "Amó"],
    ["Abdías", "Abd"], ["Jonás", "Jon"], ["Miqueas", "Miq"], ["Nahúm", "Nah"], ["Habacuc", "Hab"],
    ["Sofonías", "Sof"], ["Hageo", "Hag"], ["Zacarías", "Zac"], ["Malaquías", "Mal"],
    ["Mateo", "Mat"], ["Marcos", "Mar"], ["Lucas", "Luc"], ["Juan", "Jn"], ["Hechos", "Hch"],
    ["Romanos", "Rom"], ["1 Corintios", "1Co"], ["2 Corintios", "2Co"], ["Gálatas", "Gál"], ["Efesios", "Efe"],
    ["Filipenses", "Fil"], ["Colosenses", "Col"], ["1 Tesalonicenses", "1Ts"], ["2 Tesalonicenses", "2Ts"], ["1 Timoteo", "1Ti"],
    ["2 Timoteo", "2Ti"], ["Tito", "Tit"], ["Filemón", "Flm"], ["Hebreos", "Heb"], ["Santiago", "Stg"],
    ["1 Pedro", "1Pe"], ["2 Pedro", "2Pe"], ["1 Juan", "1Jn"], ["2 Juan", "2Jn"], ["3 Juan", "3Jn"],
    ["Judas", "Jud"], ["Apocalipsis", "Apo"],
  ],
  fr: [
    ["Genèse", "Gen"], ["Exode", "Exo"], ["Lévitique", "Lév"], ["Nombres", "Nom"], ["Deutéronome", "Deu"],
    ["Josué", "Jos"], ["Juges", "Jug"], ["Ruth", "Rut"], ["1 Samuel", "1Sa"], ["2 Samuel", "2Sa"],
    ["1 Rois", "1Ro"], ["2 Rois", "2Ro"], ["1 Chroniques", "1Ch"], ["2 Chroniques", "2Ch"], ["Esdras", "Esd"],
    ["Néhémie", "Néh"], ["Esther", "Est"], ["Job", "Job"], ["Psaumes", "Psa"], ["Proverbes", "Pro"],
    ["Ecclésiaste", "Ecc"], ["Cantique", "Can"], ["Ésaïe", "Ésa"], ["Jérémie", "Jér"], ["Lamentations", "Lam"],
    ["Ézéchiel", "Ézé"], ["Daniel", "Dan"], ["Osée", "Osé"], ["Joël", "Joë"], ["Amos", "Amo"],
    ["Abdias", "Abd"], ["Jonas", "Jon"], ["Michée", "Mic"], ["Nahum", "Nah"], ["Habacuc", "Hab"],
    ["Sophonie", "Sop"], ["Aggée", "Agg"], ["Zacharie", "Zac"], ["Malachie", "Mal"],
    ["Matthieu", "Mat"], ["Marc", "Mar"], ["Luc", "Luc"], ["Jean", "Jn"], ["Actes", "Act"],
    ["Romains", "Rom"], ["1 Corinthiens", "1Co"], ["2 Corinthiens", "2Co"], ["Galates", "Gal"], ["Éphésiens", "Éph"],
    ["Philippiens", "Phi"], ["Colossiens", "Col"], ["1 Thessaloniciens", "1Th"], ["2 Thessaloniciens", "2Th"], ["1 Timothée", "1Ti"],
    ["2 Timothée", "2Ti"], ["Tite", "Tit"], ["Philémon", "Phm"], ["Hébreux", "Héb"], ["Jacques", "Jac"],
    ["1 Pierre", "1Pi"], ["2 Pierre", "2Pi"], ["1 Jean", "1Jn"], ["2 Jean", "2Jn"], ["3 Jean", "3Jn"],
    ["Jude", "Jud"], ["Apocalypse", "Apo"],
  ],
  de: [
    ["1. Mose", "1Mo"], ["2. Mose", "2Mo"], ["3. Mose", "3Mo"], ["4. Mose", "4Mo"], ["5. Mose", "5Mo"],
    ["Josua", "Jos"], ["Richter", "Ri"], ["Rut", "Rut"], ["1. Samuel", "1Sa"], ["2. Samuel", "2Sa"],
    ["1. Könige", "1Kö"], ["2. Könige", "2Kö"], ["1. Chronik", "1Ch"], ["2. Chronik", "2Ch"], ["Esra", "Esr"],
    ["Nehemia", "Neh"], ["Ester", "Est"], ["Hiob", "Hi"], ["Psalmen", "Ps"], ["Sprüche", "Spr"],
    ["Prediger", "Pred"], ["Hohelied", "Hld"], ["Jesaja", "Jes"], ["Jeremia", "Jer"], ["Klagelieder", "Klgl"],
    ["Hesekiel", "Hes"], ["Daniel", "Dan"], ["Hosea", "Hos"], ["Joel", "Joe"], ["Amos", "Am"],
    ["Obadja", "Obd"], ["Jona", "Jona"], ["Micha", "Mi"], ["Nahum", "Nah"], ["Habakuk", "Hab"],
    ["Zefanja", "Zef"], ["Haggai", "Hag"], ["Sacharja", "Sach"], ["Maleachi", "Mal"],
    ["Matthäus", "Mt"], ["Markus", "Mk"], ["Lukas", "Lk"], ["Johannes", "Joh"], ["Apostelgeschichte", "Apg"],
    ["Römer", "Röm"], ["1. Korinther", "1Ko"], ["2. Korinther", "2Ko"], ["Galater", "Gal"], ["Epheser", "Eph"],
    ["Philipper", "Phil"], ["Kolosser", "Kol"], ["1. Thessalonicher", "1Th"], ["2. Thessalonicher", "2Th"], ["1. Timotheus", "1Ti"],
    ["2. Timotheus", "2Ti"], ["Titus", "Tit"], ["Philemon", "Phlm"], ["Hebräer", "Hebr"], ["Jakobus", "Jak"],
    ["1. Petrus", "1Pe"], ["2. Petrus", "2Pe"], ["1. Johannes", "1Jo"], ["2. Johannes", "2Jo"], ["3. Johannes", "3Jo"],
    ["Judas", "Jud"], ["Offenbarung", "Offb"],
  ],
  it: [
    ["Genesi", "Gen"], ["Esodo", "Eso"], ["Levitico", "Lev"], ["Numeri", "Num"], ["Deuteronomio", "Deu"],
    ["Giosuè", "Gio"], ["Giudici", "Gdc"], ["Rut", "Rut"], ["1 Samuele", "1Sa"], ["2 Samuele", "2Sa"],
    ["1 Re", "1Re"], ["2 Re", "2Re"], ["1 Cronache", "1Cr"], ["2 Cronache", "2Cr"], ["Esdra", "Esd"],
    ["Neemia", "Nee"], ["Ester", "Est"], ["Giobbe", "Gb"], ["Salmi", "Sal"], ["Proverbi", "Pro"],
    ["Ecclesiaste", "Ecc"], ["Cantico", "Cnt"], ["Isaia", "Isa"], ["Geremia", "Ger"], ["Lamentazioni", "Lam"],
    ["Ezechiele", "Eze"], ["Daniele", "Dan"], ["Osea", "Ose"], ["Gioele", "Gle"], ["Amos", "Amo"],
    ["Abdia", "Abd"], ["Giona", "Gna"], ["Michea", "Mic"], ["Naum", "Nau"], ["Abacuc", "Aba"],
    ["Sofonia", "Sof"], ["Aggeo", "Agg"], ["Zaccaria", "Zac"], ["Malachia", "Mal"],
    ["Matteo", "Mat"], ["Marco", "Mar"], ["Luca", "Luc"], ["Giovanni", "Gv"], ["Atti", "Att"],
    ["Romani", "Rom"], ["1 Corinzi", "1Co"], ["2 Corinzi", "2Co"], ["Galati", "Gal"], ["Efesini", "Efe"],
    ["Filippesi", "Fil"], ["Colossesi", "Col"], ["1 Tessalonicesi", "1Ts"], ["2 Tessalonicesi", "2Ts"], ["1 Timoteo", "1Ti"],
    ["2 Timoteo", "2Ti"], ["Tito", "Tit"], ["Filemone", "Flm"], ["Ebrei", "Ebr"], ["Giacomo", "Gcm"],
    ["1 Pietro", "1Pt"], ["2 Pietro", "2Pt"], ["1 Giovanni", "1Gv"], ["2 Giovanni", "2Gv"], ["3 Giovanni", "3Gv"],
    ["Giuda", "Gda"], ["Apocalisse", "Apo"],
  ],
};

const PLAN_SECTION_I18N: Record<UiLanguageId, Record<string, string>> = {
  "pt-BR": {
    patriarcas: "A Criação e os Patriarcas",
    "exodo-lei": "O Êxodo e a Lei",
    "conquista-juizes": "Conquista e Juízes",
    "reino-unido": "Reino Unido",
    "reino-dividido": "Reino Dividido e Retorno",
    "sabedoria-louvor": "Sabedoria e Louvor",
    "profetas-maiores": "Profetas Maiores",
    "profetas-menores": "Profetas Menores",
    evangelhos: "Os Evangelhos",
    "igreja-primitiva": "Igreja Primitiva",
    "cartas-paulo": "Cartas de Paulo",
    "cartas-apocalipse": "Cartas Gerais e Apocalipse",
  },
  en: {
    patriarcas: "Creation & the Patriarchs",
    "exodo-lei": "The Exodus & the Law",
    "conquista-juizes": "Conquest & Judges",
    "reino-unido": "The United Kingdom",
    "reino-dividido": "Divided Kingdom & Return",
    "sabedoria-louvor": "Wisdom & Praise",
    "profetas-maiores": "Major Prophets",
    "profetas-menores": "Minor Prophets",
    evangelhos: "The Gospels",
    "igreja-primitiva": "The Early Church",
    "cartas-paulo": "Paul's Letters",
    "cartas-apocalipse": "General Letters & Revelation",
  },
  es: {
    patriarcas: "La Creación y los Patriarcas",
    "exodo-lei": "El Éxodo y la Ley",
    "conquista-juizes": "Conquista y Jueces",
    "reino-unido": "El Reino Unido",
    "reino-dividido": "Reino Dividido y Retorno",
    "sabedoria-louvor": "Sabiduría y Alabanza",
    "profetas-maiores": "Profetas Mayores",
    "profetas-menores": "Profetas Menores",
    evangelhos: "Los Evangelios",
    "igreja-primitiva": "La Iglesia Primitiva",
    "cartas-paulo": "Cartas de Pablo",
    "cartas-apocalipse": "Cartas Generales y Apocalipsis",
  },
  fr: {
    patriarcas: "La Création et les Patriarches",
    "exodo-lei": "L'Exode et la Loi",
    "conquista-juizes": "Conquête et Juges",
    "reino-unido": "Le Royaume Uni",
    "reino-dividido": "Royaume Divisé et Retour",
    "sabedoria-louvor": "Sagesse et Louange",
    "profetas-maiores": "Grands Prophètes",
    "profetas-menores": "Petits Prophètes",
    evangelhos: "Les Évangiles",
    "igreja-primitiva": "L'Église Primitive",
    "cartas-paulo": "Lettres de Paul",
    "cartas-apocalipse": "Lettres Générales et Apocalypse",
  },
  de: {
    patriarcas: "Schöpfung und Erzväter",
    "exodo-lei": "Auszug und Gesetz",
    "conquista-juizes": "Landnahme und Richter",
    "reino-unido": "Das Vereinte Königreich",
    "reino-dividido": "Geteiltes Reich und Rückkehr",
    "sabedoria-louvor": "Weisheit und Lobpreis",
    "profetas-maiores": "Große Propheten",
    "profetas-menores": "Kleine Propheten",
    evangelhos: "Die Evangelien",
    "igreja-primitiva": "Die Urgemeinde",
    "cartas-paulo": "Paulusbriefe",
    "cartas-apocalipse": "Allgemeine Briefe und Offenbarung",
  },
  it: {
    patriarcas: "La Creazione e i Patriarchi",
    "exodo-lei": "L'Esodo e la Legge",
    "conquista-juizes": "Conquista e Giudici",
    "reino-unido": "Il Regno Unito",
    "reino-dividido": "Regno Diviso e Ritorno",
    "sabedoria-louvor": "Sapienza e Lode",
    "profetas-maiores": "Profeti Maggiori",
    "profetas-menores": "Profeti Minori",
    evangelhos: "I Vangeli",
    "igreja-primitiva": "La Chiesa Primitiva",
    "cartas-paulo": "Lettere di Paolo",
    "cartas-apocalipse": "Lettere Generali e Apocalisse",
  },
};

export function localizeBookName(bookId: number, fallback: string, lang: UiLanguageId): string {
  if (lang === "pt-BR") return fallback;
  const entry = BOOK_NAMES_BY_LANG[lang]?.[bookId - 1];
  return entry ? entry[0] : fallback;
}

export function localizePlanSectionTitle(sectionId: string, fallback: string, lang: UiLanguageId): string {
  return PLAN_SECTION_I18N[lang]?.[sectionId] ?? fallback;
}

export function localizeBooks<T extends { id: number; name: string; abbr: string; aliases: string }>(
  books: T[],
  lang: UiLanguageId
): T[] {
  if (lang === "pt-BR") return books;
  const table = BOOK_NAMES_BY_LANG[lang];
  if (!table) return books;
  return books.map((b) => {
    const entry = table[b.id - 1];
    if (!entry) return b;
    const [locName, locAbbr] = entry;
    const extraAliases = `${locName},${locAbbr}`.toLowerCase();
    return {
      ...b,
      name: locName,
      abbr: locAbbr,
      aliases: b.aliases ? `${b.aliases},${extraAliases}` : extraAliases,
    };
  });
}
