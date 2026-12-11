import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".ttf")) {
      return { format: "module", shortCircuit: true, source: 'export default "MockFont";' };
    }
    return nextLoad(url, context);
  },
});

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("data/biblia.sqlite has strictly 66 Evangelical books (39 AT + 27 NT) and 3 open translations", () => {
  const out = execFileSync(
    "python3",
    [
      "-c",
      `
import json, sqlite3
conn = sqlite3.connect("${ROOT}/data/biblia.sqlite")
books = conn.execute("SELECT id, testament, name, chapters FROM books ORDER BY id").fetchall()
trans = conn.execute("SELECT code, name FROM translations ORDER BY sort_order").fetchall()
counts = {t[0]: conn.execute("SELECT COUNT(DISTINCT book), COUNT(*) FROM verses WHERE translation=?", (t[0],)).fetchone() for t in trans}
ps23 = conn.execute("SELECT text FROM verses WHERE translation='BLIVRE' AND book=19 AND chapter=23 AND verse=1").fetchone()[0]
print(json.dumps({"books": len(books), "at": sum(1 for b in books if b[1]=="AT"), "nt": sum(1 for b in books if b[1]=="NT"), "trans": trans, "counts": counts, "ps23": ps23}))
`,
    ],
    { encoding: "utf-8" }
  );
  const data = JSON.parse(out);
  assert.equal(data.books, 66);
  assert.equal(data.at, 39);
  assert.equal(data.nt, 27);
  assert.ok(data.trans.length >= 40, `Expected >=40 multi-language Evangelical translations, got ${data.trans.length}`);
  for (const [code, [bookCount, verseCount]] of Object.entries(data.counts)) {
    assert.equal(bookCount, 66, `${code} must have 66 books`);
    assert.ok(verseCount > 29000, `${code} must have >29000 verses`);
  }
  assert.match(data.ps23.toLowerCase(), /pastor/);
});

test("bible-engine reference parser, highlight splitter, pagination, and 365-day plan", async () => {
  const engine = await import("../app/bible-engine.ts");
  const sampleBooks = [
    { id: 1, usfx: "GEN", testament: "AT", name: "Gênesis", abbr: "Gn", aliases: "genesis,gn", chapters: 50 },
    { id: 19, usfx: "PSA", testament: "AT", name: "Salmos", abbr: "Sl", aliases: "salmos,salmo,sl,ps", chapters: 150 },
    { id: 43, usfx: "JHN", testament: "NT", name: "João", abbr: "Jo", aliases: "joao,jo", chapters: 21 },
    { id: 46, usfx: "1CO", testament: "NT", name: "1 Coríntios", abbr: "1Co", aliases: "1corintios,1co", chapters: 16 },
  ];

  assert.deepEqual(engine.parseReference("Sl 23", sampleBooks), {
    book: 19,
    bookName: "Salmos",
    chapter: 23,
    verse: null,
  });
  assert.deepEqual(engine.parseReference("Jo 3:16", sampleBooks), {
    book: 43,
    bookName: "João",
    chapter: 3,
    verse: 16,
  });
  assert.deepEqual(engine.parseReference("1Co 13:4", sampleBooks), {
    book: 46,
    bookName: "1 Coríntios",
    chapter: 13,
    verse: 4,
  });

  const segs = engine.splitHighlight("O Senhor é o meu pastor; nada me faltará.", "Pastor");
  assert.equal(segs.filter((s) => s.match).length, 1);
  assert.equal(segs.find((s) => s.match)?.text, "pastor");

  const pages = engine.paginateChapter(
    {
      book: 19,
      chapter: 23,
      headings: [{ verse: 1, title: "O Bom Pastor" }],
      verses: [
        { verse: 1, text: "O Senhor é o meu pastor, nada me faltará." },
        { verse: 2, text: "Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas." },
        { verse: 3, text: "Refrigera a minha alma; guia-me pelas veredas da justiça, por amor do seu nome." },
      ],
    },
    sampleBooks,
    { bodySize: 28, lineRatio: 1.54, columnWidth: 740, columnHeight: 760 }
  );
  assert.equal(pages.length, 1);
  assert.equal(pages[0].startsChapter, true);
  assert.equal(pages[0].heading, "O Bom Pastor");

  const plan = engine.buildReadingPlan(sampleBooks);
  assert.equal(plan.length, 365);
});

test("all 6 UI languages have complete strings, 66 localized book names, and localized reading plan sections", async () => {
  const i18n = await import("../app/i18n.ts");
  const engine = await import("../app/bible-engine.ts");
  const ptStrings = i18n.getUiStrings("pt-BR");
  const requiredKeys = Object.keys(ptStrings);
  assert.ok(requiredKeys.length >= 90);

  const dummy66 = Array.from({ length: 66 }, (_, idx) => ({
    id: idx + 1,
    usfx: `B${idx + 1}`,
    testament: idx < 39 ? "AT" : "NT",
    name: `Livro ${idx + 1}`,
    abbr: `L${idx + 1}`,
    aliases: `l${idx + 1}`,
    chapters: 3,
  }));

  for (const lang of i18n.UI_LANGUAGE_ORDER) {
    const dict = i18n.getUiStrings(lang);
    for (const k of requiredKeys) {
      assert.equal(typeof dict[k], "string", `Missing key ${k} in ${lang}`);
      assert.ok(dict[k].trim().length > 0, `Empty key ${k} in ${lang}`);
    }
    const locBooks = i18n.localizeBooks(dummy66, lang);
    assert.equal(locBooks.length, 66);
    if (lang !== "pt-BR") {
      assert.notEqual(locBooks[0].name, "Livro 1", `Book 1 should be localized for ${lang}`);
      assert.notEqual(locBooks[65].name, "Livro 66", `Book 66 should be localized for ${lang}`);
    }
    const plan = engine.buildReadingPlan(locBooks, lang);
    assert.equal(plan.length, 365);
    if (lang === "en") {
      assert.equal(plan[0].sectionTitle, "Creation & the Patriarchs");
      assert.ok(engine.parseReference("John 2:1", locBooks)?.book === 43);
    }
  }
});

test("state persistence round-trip preserves all preferences, guideStyle, bookmarks, and plan days", async () => {
  const stateMod = await import("../app/state.ts");
  const themeMod = await import("../app/theme.ts");
  let savedJson = "";
  globalThis.__bibliaNative = {
    loadState: () => savedJson,
    saveState: (json) => {
      savedJson = json;
      return true;
    },
  };
  try {
    for (const guideStyle of themeMod.GUIDE_STYLE_ORDER) {
      const custom = {
        lastBook: 43,
        lastChapter: 3,
        lastPage: 2,
        lastReadAt: "21:45",
        settings: {
          uiLanguage: "es",
          translation: "ES_RVR60",
          fontSize: "gigante",
          chromeSize: "muito-grande",
          guideStyle,
          paper: "noturno",
          format: "pagina-unica",
          spacing: "amplo",
          pageTurnMode: "l1-r1",
          pageSound: false,
        },
        bookmarks: [
          {
            id: "43:3",
            book: 43,
            bookName: "Juan",
            chapter: 3,
            verse: 16,
            excerpt: "Porque de tal manera amó Dios al mundo...",
            translation: "ES_RVR60",
            savedAt: "Guardado",
          },
        ],
        completedPlanDays: [1, 2, 15, 365],
      };
      stateMod.savePersistedState(custom);
      const loaded = stateMod.loadPersistedState("EN_NIV", "en");
      assert.deepEqual(loaded, custom);
    }
  } finally {
    delete globalThis.__bibliaNative;
  }
});

test("formatVerseChunks keeps every <Text> chunk <= 210 UTF-8 bytes across multi-byte scripts", async () => {
  const engine = await import("../app/bible-engine.ts");
  const longCyrillic = "В начале сотворил Бог небо и землю. ".repeat(18);
  const chunks = engine.formatVerseChunks({ verse: 119, text: longCyrillic }, 210);
  assert.ok(chunks.length >= 4);
  for (const ch of chunks) {
    const bytes = Buffer.byteLength(ch, "utf8");
    assert.ok(bytes <= 210, `Chunk exceeded 210 UTF-8 bytes: ${bytes}`);
  }
});
