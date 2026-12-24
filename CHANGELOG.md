# Changelog

## 0.4.9

- **The footer no longer calls Bynk pre-1.0.** The strip now reads "Bynk evolves in small, spec-first increments." Publish it, and move the sites to it, once Bynk 1.0.0 is released.
- **The header links Packages** (packages.bynk-lang.dev) beside Playground, on a window at least 72rem wide, and the site map lists it in Examples.

## 0.4.8

- **The grammar highlights the `sql` string prefix** (bynk-lang/bynk#5500). `sql"…"` and `sql"""…"""` are strings whose body is SQL (`source.sql`) with `\(…)` holes, shaped as the `html` rules: scoped `string.quoted.{double,triple}.sql-string.bynk`, and the body carries `meta.embedded.sql-string.bynk` as well as the scopes a `"""sql` body has, so a theme can tell a prefixed statement from a tagged one. `sql "x"` with a space is an identifier and a string, and `"""sql` stays a language tag. The same rules are in bynk-lang/vscode-bynk#407.

## 0.4.7

- **`raw` is a keyword before a raw string** (bynk-lang/bynk#5157). In a `seed` statement the `raw` rule looked ahead for a `"` or the end of the line, so `seed Cart("c1") raw r"{\"id\":1}"`, `raw r#"…"#` and `raw r"""json` left `raw` uncoloured, although a raw string is a natural way to write the JSON payload. The look-ahead now also accepts `r`, any number of `#`, and a `"`. `raw` stays an ordinary identifier everywhere else. The same change is in bynk-lang/vscode-bynk#355.

## 0.4.6

- **The grammar highlights a test case's `seed` statement** (bynk-lang/bynk#5157). `seed` is a keyword as the first word of a line, before an instance (`seed Cart("c1") …`, `seed shop.carts.Cart("c1") …`). `raw` (the stored record as JSON text) and `at` (the schema version of a typed record, `seed Cart("c1") at 1 { … }`) are keywords only straight after the instance's closing parenthesis, so all three stay ordinary identifiers everywhere else (`let seed = 7`, `seed.next()`, `f(raw)`, `at + 1`). The grammar is ahead of bynk-lang/vscode-bynk's, which needs the same rules.

## 0.4.5

- **The `on` rule's comment names the rule it shares exclusions with** (the declaration-keyword rule), instead of "the rule above", which was the `from http|cron|queue` rule. No change to how anything is coloured. The same wording is in bynk-lang/vscode-bynk#343.

## 0.4.4

- **`on` stays a name before an operator word** (bynk-lang/vscode-bynk#343). The `on` rule coloured `on` before any identifier, so `if on is Some(_)`, `on as Int` and `expect on matches …` showed it as a keyword. It now excludes `is`, `as`, `implies`, `where`, `else`, `matches` and `faults`, as the declaration-keyword rule does. `on call`, `on GET(…)` and `on message` are unchanged.

## 0.4.3

- **The grammar colours a declaration keyword only where it is one** (bynk-lang/bynk#5091, bynk-lang/site-theme#10). Bynk now reserves `actor`, `adapter`, `agent`, `binding`, `capability`, `commons`, `consumes`, `context`, `cron`, `exports`, `http`, `invariant`, `property`, `provides`, `queue`, `service`, `transition`, `transparent` and `uses`, like `asset`, `case`, `const`, `embed`, `event`, `messages`, `on` and `suite` before them, only where they open a unit or an item. Elsewhere they are ordinary names. Each is now a keyword only when a name or a string follows it (`service api`, `case "…"`, `exports transparent`), and in its named positions: `from http|cron|queue`, `exports capability`, `exports { … }`, `on event(…)`, and a unit keyword in the first column. `let service = route.service`, `Some(agent) => agent` and `fn transition(…)` are no longer coloured as declarations. The words reserved everywhere (`type`, `fn`, `if`, `let`, …) are unchanged. The grammar is ahead of bynk-lang/vscode-bynk's, which needs the same change.

## 0.4.2

- **The grammar highlights typed HTML** (bynk-lang/bynk#3927, bynk-lang/bynk#4717). `template` is a keyword in a `template name: Fields = "path"` declaration, and `html"…"` and `html"""…"""` are strings whose body is HTML (`text.html.basic`) with `\(…)` holes, scoped `string.quoted.{double,triple}.html-fragment.bynk` and `meta.embedded.html-fragment.bynk`. An identifier named `template` or `html` stays ordinary.
- **The code themes colour a `\(…)` hole.** A new token, `syn-interpolation` (in both themes), colours `meta.embedded.interpolation.bynk`, in typed fragments and in ordinary strings alike. It is additive: `--bynk-syn-interpolation` is a new custom property.

## 0.4.1

- **The grammar highlights a field's `replaces` clause** (`name: T replaces old`, `store seen: Cell[T] replaces old`) as a keyword, as the tree-sitter queries and the language server already do (bynk-lang/bynk#3793, bynk-lang/bynk#4484). It stays an ordinary identifier elsewhere, and `agent New replaces Old` is unchanged.

## 0.4.0

Accessibility and one header for both sites, from the site review.

- **The page footer leaves `<main>`.** The theme now overrides `PageFrame`, and every page ends with a top-level `<footer>` (the `contentinfo` landmark) after `<main>`: the site map, then the strip with the mark and the licence. Starlight's own footer (edit link, previous and next) stays in `<main>`. The theme no longer overrides `Footer`, and `components/Footer.astro` is gone.
- **The site map moves into that footer**, on the pages the new **`siteMap`** option names (`["index"]` for the home page). A site that placed `<SiteMapFooter />` in a page removes it and sets the option instead.
- **Search says where each result is from.** The theme overrides `PageTitle` to label each page with its part of the site (Book, Examples, Reference, Blog or Project, from the new `sectionFor` in `nav.js`): a result's title reads "Book · Refined types", and the part is a `section` filter in Pagefind, so a search can be narrowed to one part. A site with its own `PageTitle` renders the theme's inside it.
- **One header on every site.**
  - A feed (`rss`) social link is no longer shown in the header. The feed is still announced in the `<head>`; a site links it in its pages.
  - With `titleHref` set to another site's home, the wordmark reads just "Bynk." and is named "Bynk, home", since that is where it goes.
  - The Playground link says, to screen readers, that it goes to another site.

## 0.3.2

- The site map's Project column gains **Roadmap** (`/project/versioning-and-roadmap/`), and **Contributing** moves to `/project/contributing/`: both pages left the Book for the docs site's Project pages (bynk-lang/bynk#4082).

## 0.3.1

- The site map's **Learn Bynk** link goes to `/book/tutorials/first-program/`: the Learn Bynk chapter files lost their numbers (bynk-lang/bynk#4077), and the old URL now only redirects.

## 0.3.0

The site shell, as the site mockups draw it (bynk-lang/bynk#4025).

- **Header:**
  - The sections are Book, **Examples** (was By Example), Reference and Blog.
  - **Playground** leaves the sections for the right-hand group, as an external link with an ↗ mark.
  - Search sits on the right, after the sections. It is labelled **"Search docs and blog"**, and **`/`** opens it as well as Ctrl/⌘ K.
- **Footer:** every page ends with Starlight's footer and then a strip: the mark, "Bynk is pre-1.0 and evolving in small, spec-first increments." and the site's licence, from the new **`licence`** option.
- **Site map:** a new `SiteMapFooter.astro` component, with the home page's four columns: Learn, Examples, Reference and Project.
- **`nav.js`** exports `PLAYGROUND`, `SITE_MAP` and `siteMapFor`.

## 0.2.0

- The header's Reference link goes to `/reference/`, and Developer Docs leaves
  the header: bynk-lang.org now has one Reference surface, holding the
  language reference, the tooling (formerly Developer Docs), the diagnostics,
  the specification and the releases (bynk-lang/bynk#3935). The old paths
  redirect, so 0.1.0's links keep working.

## 0.1.0

The first release: the brand both Bynk sites carried as copies, as one
Starlight plugin.

- Design-system tokens as `--bynk-*` custom properties, dark and light,
  generated from the Bynk Playground design system.
- Starlight's colours, fonts and current-page, button, quotation and focus
  styles mapped onto the tokens. The indigo accent is retired: amber for the
  primary action and the current page, teal for links.
- The bento-blocks wordmark and the cross-site header navigation.
- Instrument Sans and JetBrains Mono.
- The Bynk grammar, and dark and light code themes from the design system's
  syntax colours.
- Follows the reader's light or dark setting.
