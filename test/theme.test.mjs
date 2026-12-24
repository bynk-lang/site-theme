// The theme's checks: the generated files are current, every colour the
// design system promises to be readable is readable in both themes, the
// header marks the right section, and the plugin leaves a site's own settings
// alone.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { outputs, loadTokens, valueIn } from "../scripts/generate.mjs";
import { navFor, sectionFor, siteMapFor, SITE_MAP, OTHER_SITES } from "../nav.js";
import bynkSiteTheme, { bynkLanguage, SEARCH_LABEL } from "../index.js";

test("generated files are up to date", () => {
  for (const [file, text] of Object.entries(outputs())) {
    const current = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.equal(current, text, `${file} is stale: run npm run generate`);
  }
});

const tokens = loadTokens();
const THEMES = tokens.color.themes.map((t) => t.id);
const colour = (name, theme) => {
  const token = tokens.color.tokens.find((t) => t.name === name);
  assert.ok(token, `no token ${name}`);
  return valueIn(token, theme);
};

test("every colour token has a value in every theme", () => {
  for (const t of tokens.color.tokens) {
    for (const theme of THEMES) {
      assert.match(valueIn(t, theme) ?? "", /^#[0-9a-f]{6}$/i, `${t.name} in ${theme}`);
    }
  }
});

/** WCAG 2 contrast ratio between two #rrggbb colours. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["surface-ground", "surface-panel", "surface-raised"];

for (const theme of THEMES) {
  test(`text is readable on every surface (${theme})`, () => {
    const text = ["ink", "ink-muted", "accent", "brand-text", "danger"];
    for (const fg of text) {
      for (const bg of SURFACES) {
        const ratio = contrast(colour(fg, theme), colour(bg, theme));
        assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio.toFixed(2)}:1, needs 4.5:1`);
      }
    }
  });

  test(`code colours are readable on the code pane (${theme})`, () => {
    for (const t of tokens.color.tokens.filter((t) => t.name.startsWith("syn-"))) {
      const ratio = contrast(valueIn(t, theme), colour("surface-panel", theme));
      assert.ok(ratio >= 4.5, `${t.name}: ${ratio.toFixed(2)}:1, needs 4.5:1`);
    }
  });

  test(`controls and the brand fill meet their contrast (${theme})`, () => {
    for (const bg of SURFACES) {
      const ratio = contrast(colour("line-strong", theme), colour(bg, theme));
      assert.ok(ratio >= 3, `line-strong on ${bg}: ${ratio.toFixed(2)}:1, needs 3:1`);
    }
    const onBrand = contrast(colour("on-brand", theme), colour("brand", theme));
    assert.ok(onBrand >= 4.5, `on-brand on brand: ${onBrand.toFixed(2)}:1`);
  });
}

test("the header marks the longest matching section", () => {
  const current = (path) => navFor(path).find((l) => l.current)?.label;
  assert.equal(current("/book/tutorials/first-program/"), "Book");
  assert.equal(current("/reference/types/"), "Reference");
  assert.equal(current("/reference/tooling/bynk-cli/"), "Reference");
  assert.equal(current("/blog/posts/money/"), "Blog");
  assert.equal(current("/"), undefined);
});

test("the header lists the three documentation surfaces, then the blog", () => {
  assert.deepEqual(
    navFor("/").map((l) => l.label),
    ["Book", "Examples", "Reference", "Blog"],
  );
  assert.equal(navFor("/").find((l) => l.label === "Reference")?.href, "/reference/");
  assert.equal(navFor("/by-example/snippets/opaque-type/").find((l) => l.current)?.label, "Examples");
});

test("packages and the playground stand apart from the sections, as external links", () => {
  assert.deepEqual(OTHER_SITES, [
    { label: "Packages", href: "https://packages.bynk-lang.dev", external: true },
    { label: "Playground", href: "https://playground.bynk-lang.dev", external: true },
  ]);
  for (const { label } of OTHER_SITES) assert.ok(!navFor("/").some((l) => l.label === label));
});

test("an origin makes the header's and the site map's links absolute", () => {
  const links = navFor("/blog/", { origin: "https://bynk-lang.org/" });
  assert.equal(links.find((l) => l.label === "Book")?.href, "https://bynk-lang.org/book/");
  const map = siteMapFor({ origin: "https://bynk-lang.org" }).flatMap((c) => c.links);
  assert.equal(map.find((l) => l.label === "Changelog")?.href, "https://bynk-lang.org/reference/releases/");
  assert.equal(map.find((l) => l.label === "Playground")?.href, "https://playground.bynk-lang.dev");
  assert.equal(map.find((l) => l.label === "Packages")?.href, "https://packages.bynk-lang.dev");
});

test("the site map has the mockup's four columns, each link a site path or an external URL", () => {
  assert.deepEqual(
    SITE_MAP.map((c) => c.title),
    ["Learn", "Examples", "Reference", "Project"],
  );
  for (const c of SITE_MAP) {
    for (const l of c.links) {
      assert.ok(
        (l.path && /^\/[a-z0-9/#._-]*$/.test(l.path) && !l.href) || (l.href?.startsWith("https://") && l.external),
        `${c.title} › ${l.label}`,
      );
    }
  }
});

/** Run the plugin's setup hook against a config; return what it set. */
function setup(config, options) {
  let updated;
  bynkSiteTheme(options).hooks["config:setup"]({
    config,
    updateConfig: (c) => (updated = c),
    addIntegration: () => {},
  });
  return updated;
}

test("the plugin adds its styles ahead of the site's own", () => {
  const { customCss } = setup({ customCss: ["./src/site.css"] });
  assert.deepEqual(customCss, [
    "@bynk-lang/site-theme/styles/tokens.css",
    "@bynk-lang/site-theme/styles/starlight.css",
    "./src/site.css",
  ]);
});

test("a site's own component overrides win", () => {
  const { components } = setup({ components: { Header: "./src/Header.astro" } });
  assert.equal(components.Header, "./src/Header.astro");
  assert.equal(components.Head, "@bynk-lang/site-theme/components/Head.astro");
});

test("a site's own bynk grammar and code themes are kept", () => {
  const own = { name: "bynk", scopeName: "source.bynk" };
  const { expressiveCode } = setup({
    expressiveCode: { themes: ["github-dark"], shiki: { langs: [own] } },
  });
  assert.deepEqual(expressiveCode.themes, ["github-dark"]);
  assert.deepEqual(expressiveCode.shiki.langs, [own]);
});

test("the bynk grammar is added when the site has none", () => {
  const { expressiveCode } = setup({});
  assert.equal(expressiveCode.shiki.langs[0], bynkLanguage);
  assert.equal(expressiveCode.styleOverrides.frames.frameBoxShadowCssValue, "none");
});

test("expressiveCode: false stays off", () => {
  assert.equal(setup({ expressiveCode: false }).expressiveCode, false);
});

test("the theme frames the page, so its footer sits outside <main>, unless the site has its own", () => {
  const { components } = setup({});
  assert.equal(components.PageFrame, "@bynk-lang/site-theme/components/PageFrame.astro");
  assert.equal(components.Footer, undefined, "Starlight's own footer (edit link, pagination) stays in <main>");
  assert.equal(
    setup({ components: { PageFrame: "./src/PageFrame.astro" } }).components.PageFrame,
    "./src/PageFrame.astro",
  );
});

test("the theme labels each page's search result with its part of the site", () => {
  assert.equal(setup({}).components.PageTitle, "@bynk-lang/site-theme/components/PageTitle.astro");
  assert.equal(sectionFor("/book/tutorials/first-program/"), "Book");
  assert.equal(sectionFor("/by-example/snippets/opaque-type/"), "Examples");
  assert.equal(sectionFor("/reference/diagnostics/bynk.types.mismatch/"), "Reference");
  assert.equal(sectionFor("/blog/posts/money/"), "Blog");
  assert.equal(sectionFor("/project/contributing/"), "Project");
  assert.equal(sectionFor("/"), undefined);
});

test("the plugin passes the site map's pages to its components", () => {
  let config;
  bynkSiteTheme({ siteMap: ["index"] }).hooks["config:setup"]({
    config: {},
    updateConfig: () => {},
    addIntegration: (i) =>
      i.hooks["astro:config:setup"]({
        updateConfig: ({ vite }) => {
          const [plugin] = vite.plugins;
          const source = plugin.load(plugin.resolveId("virtual:bynk-site-theme/config"));
          config = JSON.parse(source.replace(/^export default |;$/g, ""));
        },
      }),
  });
  assert.deepEqual(config.siteMap, ["index"]);
  assert.equal(config.titleHref, null);
});

test("the search button says it covers both sites", () => {
  let injected;
  bynkSiteTheme().hooks["i18n:setup"]({ injectTranslations: (t) => (injected = t) });
  assert.equal(injected, SEARCH_LABEL);
  assert.equal(injected["en-GB"]["search.label"], "Search docs and blog");
  assert.equal(injected.en["search.label"], "Search docs and blog");
});

test("the Project column links the roadmap and contributing pages under /project/", () => {
  const project = SITE_MAP.find((c) => c.title === "Project");
  assert.deepEqual(
    project.links.map((l) => [l.label, l.path ?? l.href]),
    [
      ["Blog", "/blog/"],
      ["GitHub", "https://github.com/bynk-lang/bynk"],
      ["Changelog", "/reference/releases/"],
      ["Roadmap", "/project/versioning-and-roadmap/"],
      ["Contributing", "/project/contributing/"],
    ],
  );
});

test("the grammar highlights a field's `replaces` clause, and only there", async () => {
  const { readFile } = await import("node:fs/promises");
  const grammar = JSON.parse(await readFile(new URL("../grammars/bynk.tmLanguage.json", import.meta.url), "utf8"));
  const rules = [];
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      if (typeof node.match === "string" && node.match.includes("replaces")) rules.push(new RegExp(node.match));
      Object.values(node).forEach(walk);
    }
  };
  walk(grammar);
  const highlighted = (line) => rules.some((re) => re.test(line));
  for (const line of [
    "\tdisplayName: String replaces name,",
    "\tage: Int replaces years = 18,",
    "\tnickname: Option[String] replaces handle",
    "\tstore seen: Cell[Int] replaces visited",
    "\tstore seen: Cell[Int] replaces visited // renamed in 0.9",
    "type P = { size: Int replaces width }",
    "agent Learner replaces Student {",
  ]) {
    assert.ok(highlighted(line), `expected \`replaces\` to be a keyword in: ${line}`);
  }
  for (const line of ["let replaces = 1", "fn replaces(x: Int) -> Int { x }", "replaces.count()"]) {
    assert.ok(!highlighted(line), `expected \`replaces\` to stay an identifier in: ${line}`);
  }
});

test("the grammar has the typed-HTML rules, and `template` is contextual (bynk#3927)", async () => {
  const { readFile } = await import("node:fs/promises");
  const grammar = JSON.parse(await readFile(new URL("../grammars/bynk.tmLanguage.json", import.meta.url), "utf8"));
  const strings = grammar.repository.strings.patterns;
  const triple = strings.find((r) => r.begin === "\\b(html\"\"\")[ \\t]*$");
  const single = strings.find((r) => r.begin === "\\b(html\")");
  assert.ok(triple && single, "both html fragment rules are at the head of #strings");
  assert.equal(strings.indexOf(triple), 0);
  assert.equal(strings.indexOf(single), 1);
  assert.equal(triple.beginCaptures["1"].name, "string.quoted.triple.html-fragment.bynk");
  assert.equal(single.beginCaptures["1"].name, "string.quoted.double.html-fragment.bynk");
  const bodies = [triple.patterns[0], single];
  for (const body of bodies) {
    assert.ok(body.contentName.includes("meta.embedded.html-fragment.bynk"));
    assert.deepEqual(body.patterns.map((p) => p.include), ["#string-escape", "#interpolation", "text.html.basic"]);
  }
  assert.equal(grammar.repository.interpolation.name, "meta.embedded.interpolation.bynk");

  const rule = JSON.stringify(grammar).match(/"match":"(\\\\btemplate\\\\b[^"]*)"/);
  const template = new RegExp(JSON.parse(`"${rule[1]}"`));
  assert.ok(template.test("template page: PageFields = \"pages/page.html\""));
  assert.ok(!template.test("let template = 1"));
  assert.ok(!template.test("template.render(x)"));
});

test("the grammar has the sql-prefix rules after the html ones (bynk#5500)", async () => {
  const { readFile } = await import("node:fs/promises");
  const grammar = JSON.parse(await readFile(new URL("../grammars/bynk.tmLanguage.json", import.meta.url), "utf8"));
  const strings = grammar.repository.strings.patterns;
  const triple = strings.find((r) => r.begin === "\\b(sql\"\"\")[ \\t]*$");
  const single = strings.find((r) => r.begin === "\\b(sql\")");
  assert.ok(triple && single, "both sql-prefix rules are in #strings");
  assert.equal(strings.indexOf(triple), 2);
  assert.equal(strings.indexOf(single), 3);
  assert.equal(triple.beginCaptures["1"].name, "string.quoted.triple.sql-string.bynk");
  assert.equal(single.beginCaptures["1"].name, "string.quoted.double.sql-string.bynk");
  for (const body of [triple.patterns[0], single]) {
    assert.ok(body.contentName.includes("meta.embedded.sql-string.bynk"));
    assert.deepEqual(body.patterns.map((p) => p.include), ["#string-escape", "#interpolation", "#sql-strings", "source.sql"]);
  }
  const open = new RegExp(triple.begin);
  assert.ok(open.test('sql"""'));
  assert.ok(!open.test('"""sql'), "a language tag is not the prefix");
  assert.ok(!new RegExp(single.begin).test('sql "x"'), "`sql` before a space is an identifier");
  assert.ok(!new RegExp(single.begin).test('mysql"x"'), "a longer name ending in sql is an identifier");
});

test("a declaration keyword is coloured only where it is one (bynk#5091)", async () => {
  const { readFile } = await import("node:fs/promises");
  const grammar = JSON.parse(await readFile(new URL("../grammars/bynk.tmLanguage.json", import.meta.url), "utf8"));
  const rules = grammar.repository.keywords.patterns
    .filter((rule) => typeof rule.match === "string")
    .map((rule) => new RegExp(rule.match, "g"));
  // Whether some keyword rule's match covers the `nth` occurrence of `word` in `line`.
  const keyword = (line, word, nth = 0) => {
    const at = [...line.matchAll(new RegExp(`\\b${word}\\b`, "g"))][nth].index;
    return rules.some((re) => [...line.matchAll(re)].some((m) => m.index <= at && at < m.index + m[0].length));
  };
  for (const [line, word] of [
    ["context shop {", "context"],
    ["commons shop.kit for tests", "commons"],
    ["\tactor User { auth = Bearer(secret = \"S\") }", "actor"],
    ["\tagent Cart {", "agent"],
    ["\tremoved agent Old", "agent"],
    ["\tservice api from http {", "service"],
    ["\tservice api from http {", "http"],
    ["\tservice jobs from queue(\"jobs\") {", "queue"],
    ["\tcapability Sessions = Kv", "capability"],
    ["\texports transparent { Order }", "transparent"],
    ["\texports capability { Crypto }", "capability"],
    ["\texports { Order }", "exports"],
    ["\tinvariant bounded: n >= 0", "invariant"],
    ["\tcase \"adds an item\" {", "case"],
    ["\t\ton call addItem(item: Item) -> Effect[Int] {", "on"],
    ["\ton event(e: Placed) -> Effect[()] {", "event"],
    ["commons", "commons"],
  ]) {
    assert.ok(keyword(line, word), `expected \`${word}\` to be a keyword in: ${line}`);
  }
  for (const [line, word, nth] of [
    ["\t\tlet service = route.service", "service"],
    ["\t\tlet queue = http + 1", "http"],
    ["\t\tagent + 1", "agent"],
    ["\t\tmatch actor {", "actor"],
    ["\t\txs.map((uses) => uses + 1)", "uses", 1],
    ["\t\tSome(adapter) => adapter", "adapter", 1],
    ["\t\tRoute { service, agent }", "service"],
    ["\t\tcapability is Some(_)", "capability"],
    ["\t\ttransparent", "transparent"],
    ["\t\tlet on = event + 1", "event"],
    ["\t\tif on is Some(_) { 1 } else { 2 }", "on"],
    ["\t\ton as Int", "on"],
    ["\t\texpect on matches Some(_)", "on"],
    ["\tfn transition(x: Int) -> Int { x }", "transition"],
    ["\t\tmatch event {", "event"],
  ]) {
    assert.ok(!keyword(line, word, nth), `expected \`${word}\` to stay an identifier in: ${line}`);
  }
});

test("`seed`, `raw` and `at` are coloured only inside a seed statement (bynk#5157)", async () => {
  const { readFile } = await import("node:fs/promises");
  const grammar = JSON.parse(await readFile(new URL("../grammars/bynk.tmLanguage.json", import.meta.url), "utf8"));
  const rules = grammar.repository.keywords.patterns
    .filter((rule) => typeof rule.match === "string")
    .map((rule) => new RegExp(rule.match, "g"));
  // Whether some keyword rule's match covers the `nth` occurrence of `word` in `line`.
  const keyword = (line, word, nth = 0) => {
    const at = [...line.matchAll(new RegExp(`\\b${word}\\b`, "g"))][nth].index;
    return rules.some((re) => [...line.matchAll(re)].some((m) => m.index <= at && at < m.index + m[0].length));
  };
  for (const [line, word] of [
    ['\t\tseed Cart("c1") raw "{}"', "seed"],
    ['\t\tseed Cart("c1") raw "{}"', "raw"],
    ['\t\tseed shop.carts.Cart("c1") raw "{}"', "seed"],
    ['\t\tseed shop.carts.Cart("c1") raw "{}"', "raw"],
    ['\t\tseed Cart("c1") raw', "raw"],
    ['\t\tseed Cart("c1") raw r"{\\"id\\":1}"', "raw"],
    ['\t\tseed Cart("c1") raw r#"{"id":1}"#', "raw"],
    ['\t\tseed Cart("c1") raw r##"{"id":"#"}"##', "raw"],
    ['\t\tseed Cart("c1") raw r"""json', "raw"],
    ['\t\tseed shop.carts.Cart("c1") raw r"{}"', "raw"],
    ['\t\tseed Cart("c1") at 1 { owner: "ann" }', "seed"],
    ['\t\tseed Cart("c1") at 1 { owner: "ann" }', "at"],
    ['\t\tseed shop.carts.Cart("c1") at 12 {', "at"],
    ['seed Cart("c1") at 1', "at"],
  ]) {
    assert.ok(keyword(line, word), `expected \`${word}\` to be a keyword in: ${line}`);
  }
  for (const [line, word, nth] of [
    ["\t\tlet seed = 7", "seed"],
    ["\t\tlet next = seed.next()", "seed"],
    ["\t\tseed.next()", "seed"],
    ["\t\tseed is Some(_)", "seed"],
    ["\t\tseed + 1", "seed"],
    ["\t\tseed(1)", "seed"],
    ["\t\tlet r = f(seed)", "seed"],
    ["\t\tlet raw = body", "raw"],
    ["\t\traw.length()", "raw"],
    ["\t\tlet r = f(raw)", "raw"],
    ['\t\tlet r = f(x) + raw', "raw"],
    ["\t\tlet r = f(x) raw rest", "raw"],
    ["\t\tlet at = 3", "at"],
    ["\t\tat + 1", "at"],
    ["\t\tlet r = f(at)", "at"],
    ["\t\tlet r = f(x) + at", "at"],
    ['\t\tseed Cart("c1") raw "{}"', "Cart"],
  ]) {
    assert.ok(!keyword(line, word, nth), `expected \`${word}\` to stay an identifier in: ${line}`);
  }
});

test("the code themes colour a string's `\\(…)` hole (bynk#3927)", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const theme of THEMES) {
    const json = JSON.parse(await readFile(new URL(`../themes/bynk-${theme}.json`, import.meta.url), "utf8"));
    const rule = json.tokenColors.find((r) => [].concat(r.scope ?? []).includes("meta.embedded.interpolation.bynk"));
    assert.ok(rule, `${theme}: a rule for the interpolation scope`);
    const token = tokens.color.tokens.find((t) => t.name === "syn-interpolation");
    assert.equal(rule.settings.foreground, valueIn(token, theme));
  }
});
