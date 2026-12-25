# site

The HangarAI landing page, served at https://hangarai.dev. Plain HTML, CSS
and JavaScript, no framework, no build step for the page itself, and nothing
loaded from another origin.

```
index.html            the home page; its story and its features are pasted in from their folders
features/             every feature, one page
assets/shell.css      what every page shares: the letter, the colours, the button, the header, the footer
assets/home.css       the home page's ground, and its price, download and questions
assets/story/         the story at the top of the home page: story.html, its style, its script, its pictures
assets/features/      the features: home.html (the home page's part), and what features/ uses
styles.css            the pages beside the home (pricing, account, buy, docs, legal, mobile, invitations, shares)
main.js               links within the home page, the download for this system, the billing period
assets/nav.js         the header, on every page
assets/lang.js        English or French
assets/motion.js      the small motion of pricing/ and affiliates/
privacy.html          privacy and cookies: what each part stores, the GDPR's controller, legal bases,
                      recipients and transfers, rights, and every cookie (see The legal pages)
legal/                the legal notice, the app terms, the affiliate terms and their legal.css
terms/                HangarAI Cloud's terms
docs/                 the documentation of kits, written by scripts/site-docs (see The documentation below)
llms.txt, sitemap.xml written by it too
robots.txt            names the sitemap
vendor/               GSAP 3.15.0 and its ScrollTrigger, unchanged, and their licence
img/                  crops of captures of the app, AVIF + WebP, cut as img/crops.json says;
                      mobile-shared-600.webp stays for marketing/trailer, no page shows it
video/                the 3.0 film (EN, FR; 1080p and 720p) and its covers: no page shows it, its addresses stay
fonts/                Inter (latin, variable, with optical sizes) and its OFL licence
og.png                the 1200×630 share image for X, Open Graph and the rest,
                      drawn from the home page (see Captures, 4)
favicon.ico           16/32/48 px, for whatever still asks for /favicon.ico
apple-touch-icon.png  180 px
logo.svg              copied from ../assets/logo.svg
```

## Preview

```bash
python3 -m http.server -d site 8080
```

After any change to a style, a script, the header, the footer, the story or the
home page's features:

```bash
node scripts/site-assemble.mjs        # then, for the docs: node scripts/site-docs/build.mjs
```

It pastes the parts into `index.html` (between `<!-- part: … -->` and
`<!-- /part -->`: change the file it names, never the pasted text), links their
styles and scripts, writes the home page's header and footer into every other
page (between `<!-- site header` and `<!-- /site header -->`, and the same for
the footer), and stamps every style, script and the share image with the start
of its hash. `--check` writes nothing and fails when something is out of step.

## The page

From top to bottom:

1. **The header**, quiet, always there: Features, Pricing, Docs, the language,
   the account, the trial. Features stays in sight on a phone too; past the
   first screen there, the trial takes the place of the name.
2. **The story** (`assets/story/`): from ten windows and three AIs to one calm
   conversation. It sells the product, in words anyone reads.
3. **Everything it does** (`assets/features/home.html`), and the whole list on
   `features/`.
4. **The price**, by the month first: the numbers of `pricing/`.
5. **The download**, the visitor's system first and large (`main.js`); the two
   others beside. A phone can send itself the address.
6. **The questions**, short, in the page for search engines. A link to
   `#faq-…` opens its question.
7. **The footer**.

The sections of the pages before this one (`#team`, `#land`, `#night`,
`#cloud`, `#control`, `#mobile`, `#kits`…) are empty anchors (`.alias`): links
to them are still about. `account/` reads the version and the files from the
download section (`#download-title`, `.plat`), so keep those names.

The trial's links carry `data-trial`: on Windows and Linux, `main.js` points
them at the installer, and the click also shows the download section, which
says what to do next. On a Mac they lead to that section, since the Mac's file
is on the releases page.

### What it may say

Every claim is one the app keeps today. Before changing one, check it in
`CHANGELOG.md`, in `docs/guide/`, and in the app's own strings
(`crates/hangar-i18n/dict/en.json` and `fr.json`). Two that are easy to get
wrong: work is joined to the project first and tested there, and what fails is
undone and sent back (so never "checked before it joins"); Codex and
Antigravity are beta, which is said wherever they are listed.

No big word is one of ours: not orchestrator, worker, workspace, delivery,
merge or branch. French is written, not translated, and says *tu*. A feature
that is not built is left out: nothing is "coming".

## Motion

The story moves with the scroll (`assets/story/story.js` says how). After it,
nothing moves by itself: a hover, a press, a question that opens. A link within
the home page dissolves from one place to the other (the browser's view
transitions, where it has them) rather than race through the story.

`pricing/` and `affiliates/` keep `assets/motion.js`, with GSAP and
ScrollTrigger from `vendor/` (3.15.0, the npm package's `dist/` files as they
came; `vendor/GSAP-LICENSE.md` holds the licence and their checksums). To
update GSAP, copy the two files from the new package, change the `?v=3.15.0` of
their `<script>` tags, and the version and checksums in the licence file. Its
numbers live in `TUNE` at its top.

With reduced motion nothing travels. Without script every page reads as
written, in English.

## Design

One dark room, one light, one object. `assets/shell.css` holds it: night
(`--night`, `--ground`), a warm white (`--ink`) and two greys for text, one
hairline, one curve. There is no light theme: the site is the same room for
everyone. The light is the story's, and comes from above; nothing else glows.

- **The white button is the trial**, on the home page and in the header, and
  nothing else there is white. Every other button is dark.
- **One column**: `--side` is the side of every section, 20 to 60 px, and the
  column stops at 1440 px. Changes of layout are at 700, 860, 900 and 1024 px.
- **Type** is Inter with its optical sizes, 600 for titles, tracked tighter as
  it grows. Titles balance their lines and never leave a word alone.
- **Touch** targets are 44 px or more, hover is only for a mouse, focus is a
  blue ring.
- **Contrast**: every text one must read clears 4.5:1 on its ground.

`styles.css` gives the pages beside the home the same colours under the names
they already use (`--bg`, `--fg`, `--border`…). There, colour means something as
in the app: green is an agent at work, amber one waiting on you, blue the focus
and what is picked.

## Captures

The home page has no capture: its story and its features are drawn in the page.
The pictures in `img/` are the pricing page's (`plans`, `cloud-builds`,
`account`): the real app on a demo written for the site: made-up names and work, and no path, account or project of the
person taking them. One command makes them all again:

```bash
PYTHON=<a Python whose Pillow writes AVIF> scripts/site-shots/shoot [captures folder]
```

It needs the repository's packages (`pnpm install`), `google-chrome` (or
`$CHROME`) and the build machine of `scripts/remote` (nothing is compiled on
the PC). In order:

1. **The windows.** hangar-app's ignored test `marketing::pictures`
   (`crates/hangar-app/src/marketing.rs`) draws the main window headless on the
   build machine, the way the app draws it: Hangar's own title bar, the themes,
   Inter, and JetBrains Mono for the terminals (embedded in the test, so the
   machine's fonts make no difference), at scale 2, on the software renderer.
   Its PNGs are fetched back (`rbuild ssh`). Each window is drawn twice: once
   for the grid and the terminals to measure themselves, then with each
   terminal at that size and filled.
2. **Hangar Mobile.** `scripts/site-shots/mobile.mjs` serves `mobile/` in its
   mock mode with Vite (on `HANGAR_PORT_BASE`) and has a headless Chrome draw
   four screens at 390 × 844 and scale 2, with an iPhone's safe areas (no page
   shows them now). The
   mock's PC and one of its workspaces bear the names of the person who wrote
   it: they are renamed as the files are served (`STUDIO-PC`, `hangar-ai`),
   never in `mobile/`.
3. **`img/`**, cut by `scripts/site-crops.mjs` as `img/crops.json` says
   (below), which also stamps the page.
4. **`og.png`**: `scripts/site-shots/og.html`, the home page's own first screen
   in English with the brand where the button is, at 1200 × 630 (its head says
   how to draw it alone; do so when the first screen changes); and the README's
   `docs/images/chat-view.png`, « Chat + team » at 1440 × 900.

The demo (`crates/hangar-app/src/marketing/recipes.rs`) is a **Recipes**
workspace. Iris, the orchestrator (Claude Code, Opus), planned the app as
tasks on the board and started workers; Ada's data model landed and her
sample recipes passed their check and review, waiting to be merged; Cleo
(Codex) delivered the recipe page, which Hangar is checking on a Cloud Builds
machine; Ben (Claude Code) sorts the list, Dan (Codex) writes the search, Eva
(Claude Code) waits for a permission to add a dependency; sharing a recipe by
link waits on a question only the person can answer. The app's own packages
hold all of it as they would: the board in its cache, the panes as the
bridge reports them, Iris's conversation as the desk reads it, the deliveries'
stages, Needs you, the account's plan and the Cloud space. What the agents printed
is `marketing/screens.rs`, written for the size each terminal measures. No
process, file or network is involved.

The pictures show what 3.0 ships, and nothing it does not: every service
`cloud::service` offers (`shipped`, hosted nodes included) is shown live, and
one it does not offer, if there were one, would never be shown, not even as to
come.
So Cleo's delivery is checked on a Cloud Builds machine ("Checking in the
cloud"), the status bar carries the cloud chip, and the Cloud space holds
that machine, the production build setting up, a hosted node keeping Garden
planner going with the computer off (the plan's third machine, so that the
job behind it, another workspace's, waits in the queue), the recipe page
shared by link, and a history of the images Cleo had drawn and of dictation
(`cloud::demo`). A trial rents no machine, so the
pictures on a trial (`trial`, `upgrade`, `plans`) check the delivery on the
computer and run nothing in the cloud. No page may tag a feature "Later" or
"Coming": what is not built is left out.

The captures, all of the main window:

| Capture | What | Pixels |
|---|---|---|
| `chat`, `light` | Recipes in « Chat + team », the conversation with Iris pinned on the left, and the tiles that arrived by themselves on the right: Needs you, Agents, Cloud (its runs and what they cost), Machines; Graphite and GitHub Light | 2880 × 1800 |
| `chatm`, `chatml` | the same alone in a 760 × 900 window, its tiles stacked, for the phone's hero | 1520 × 1800 |
| `panes` | « Terminals »: Iris, Ben, Dan and Eva at work, Eva's permission in amber; the navigator closed and the window 1520 wide, for the headers' room | 3040 × 1800 |
| `board` | the board, every stage, zoomed over « Chat + team » from the bar | 2880 × 1800 |
| `cloud`, `cloud-light` | the Cloud space at work: the delivery's check on a Cloud Builds machine, a build setting up, a hosted node, a job queued behind them, a share link, the history of images and dictation (no page shows it now) | 2880 × 1800 |
| `cloud-builds`, `cloud-builds-light` | Cloud Builds' price sheet over « Chat + team »: the machine picker (the catalog's cards, an RTX 4090 picked for Recipes' photo tagger), the rate on the best machine free now, the files that go and the estimate (the pricing page's Pro or Max) | 2880 × 1800 |
| `account`, `account-light` | Settings › Account, the whole page, tall and narrow: Ada Lovelace's Pro plan, Upgrade to Max, the credits, pay as you go, the history, her two computers (rename, sign out, no count), the sync, the invitation, Delete my account (the pricing page's credits and computers). **Not drawn by `marketing::pictures`**, whose demo has no signed-in account: it is the ignored test `settings::tests::pictures::account_page_pictures` (`HANGAR_ACCOUNT_SNAPSHOTS=<folder>`, the runner trick of `settings/tests/pictures.rs`), whose `account-pro-page-en-graphite-tiny-skia.png` is copied here as `account.png`; `account-light.png` is the same run with the test's `theme` set to `github-light` | 1640 × 5000 (the window is 1560 × 2480 of it) |
| `upgrade`, `upgrade-light` | the plans sheet a trial's badge opens: Pro and Max as the server sells them (the pricing page's offers, cut as `plans`) | 2880 × 1800 |
| `plans`, `plans-light` | the screen after a trial: the plans (no field to type in) | 2880 × 1800 |
| `trial` | the same on a trial: its badge in the title bar | 2880 × 1800 |
| `nodes` | Settings › Nodes, a node connected with Claude Code and Codex | 2880 × 1800 |

Before a capture goes public, check it frame by frame: no `/home/<you>` or
`C:\Users\…` path, no e-mail address, no other project, and no "bypass
permissions" banner.

`img/crops.json` says what is cut out of the captures, and
`scripts/site-crops.mjs` cuts it:

```bash
node scripts/site-crops.mjs --sources <folder of captures>          # every image
node scripts/site-crops.mjs --sources <folder> --only plans,account   # some of them
```

The pixels are Pillow's, through Python, and it must write AVIF (Pillow 11.2
or later from pip; a distribution's Pillow may lack it): point `PYTHON` at
one that does, such as a virtual environment's.

For each image, `crops.json` gives the capture it comes from, a rectangle in the
capture (`[x, y, width, height]`, in capture pixels), the widths to write, and
optionally a fade over an edge the crop cuts through. The first width sets the
`width` and `height` the page reserves, and an image is never drawn wider than
that, so it must be at least the width the layout gives the image. Every width
becomes `img/<name>-<width>.avif` (quality 62) and `.webp` (quality 82), and
widths an image no longer has are deleted. The script then writes into each
page `crops.json` lists under `pages` (`pricing/index.html`,
each with its way to `img/`) the `srcset`, `src`, `width` and `height` of
each `<source>` and `<img>` marked `data-crop="<name>"`. It can also place numbered outlines over an image
(`marks`, `<span class="mark" data-of="…">`); the pages use none now.

The pricing page is in English and French: an image there carries its French
in `data-fr` beside an `aria-label` that `assets/lang.js` swaps, and its
caption in the page's `data-l` spans.
It warns when a width asks for more pixels than the capture has there, or a
rectangle runs off it.

Every URL it writes carries `?v=` and the start of the file's hash, and
`site-assemble.mjs` and `site-docs/build.mjs` do the same for the styles, the
scripts and `og.png`. The site sends them with a four-hour browser cache, so
without it a visitor who came before an update would get the new page with the
old files under it.

The full-window captures are not kept in the repository; `--sources` names the
folder that holds them. To swap them, put the new ones in a folder, set each
image's `src` and `rect`, and run the script. Nothing in the page is edited by
hand.

## The legal pages

Every page's footer has a *Legal* column with the same links, in this order:
*Legal notice* (`legal/notice.html`), *App terms* (`legal/terms-app.html`),
*Cloud terms* (`terms/`), *Affiliate terms* (`legal/affiliate-terms.html`),
*Privacy and cookies* (`privacy.html`), and the repository's *License*. The
share viewer (`s/`) has no footer of the site's: its own carries *Legal
notice* beside *Made with HangarAI*. The app links the first four from
Settings › About › Legal (`crates/hangar-app/src/settings/schema.rs`, the
`*_URL` constants): a page that moves must keep its address, or change there
too.

| Page | What it is | Its facts come from |
|---|---|---|
| `legal/notice.html` | The *mentions légales* the LCEN requires: publisher, director of publication, contact, hosts, the seller, intellectual property, credits | The publisher's own details (below), each host's own legal pages, and Stripe's for the seller |
| `legal/terms-app.html` | The app's terms: the license to use the software, which comes with the account's plan, the account and its computers (no count), the trial, the free plan of 2.x installs, Pro and Max (prices, renewal, cancelling, plan changes), the right of withdrawal, acceptable use, ending, guarantees and liability, law and disputes. These are the product's terms that Link's buyer terms ask the buyer to read | `pricing/` and `CHANGELOG.md` for what the plans include; Link's *Sold through Link terms* (link.com/terms#sold-through-link-terms) for the sale |
| `terms/` | HangarAI Cloud: credits, refunds, each service's rules, takedowns | `crates/hangar-app/src/cloud/service.rs`, the server |
| `legal/affiliate-terms.html` | The referral program | `docs/native/referral.md` |
| `privacy.html` | What leaves the computer and what is kept, then the GDPR's parts: *Who is responsible* (`#controller`), *Why, and on what legal basis* (`#bases`), *Who receives it, and transfers outside the EU* (`#recipients`), *Your rights*, *Automated decisions*, *Security*, *Cookies and browser storage* (`#cookies`) | The server's code and `docs/native/*.md`; each provider's own privacy policy for its country and transfer mechanism |

All of them are in English and French in one file (`data-l`), as the rest of
the site. `legal/notice.html` and `legal/terms-app.html` were made from
`legal/affiliate-terms.html`: the same head, header and footer, another
`<main>`. A new legal page starts the same way, and gets a line in every
footer's *Legal* column.

**The publisher**, as the person gave it on 2026-11-22, published as is:
Simon Gay EI (*entrepreneur individuel*: the name always carries « EI », loi du
14 février 2022), trading as HangarAI, 11 rue de Douaumont, 42400
Saint-Chamond; SIREN 990 423 162, SIRET 990 423 162 00017, RCS Saint-Étienne,
NAF/APE 6201Z, created 20 August 2025, VAT FR30990423162; director of
publication Simon Gay; contact@hangarai.dev for everything (no phone
published). **If any of it changes** (an address, a company in place of the
EI, a phone number), change it in `legal/notice.html` (section 1, and the
address in section 12 of `legal/terms-app.html`) and in `privacy.html`
(`#controller` and the postal address under *Your rights*), and the date at
the top of each page.

**The hosts and providers**, checked on 2026-11-22 from their own pages: Vyme
SASU (MercuryCloud), 200 rue de la Croix Nivert, 75015 Paris, RCS Paris 989
030 978, +33 9 72 15 33 66 (mercurycloud.fr/legal/mentions-legales; the VPS's
address is in Vyme's AS199297); Cloudflare, Inc., 101 Townsend St, San
Francisco, CA 94107, +1 650 319 8930, certified to the EU-U.S. Data Privacy
Framework (its privacy policy); GitHub, Inc., 88 Colin P. Kelly Jr. Street,
San Francisco, CA 94107, certified to the DPF; Stripe Managed Payments (checked on 2026-11-26 from
Stripe's own pages): the merchant of record is Sold through Link, LLC, a US
affiliate of Stripe whose address Stripe does not publish, under the *Sold
through Link terms* (link.com/terms, in force on 2026-11-20, quoted in the app
terms' section 6); Stripe Technology Company, Limited, One Wilton Park,
Wilton Place, Dublin 2, D02 FX04, Ireland, provides the buyer services
outside the Americas and is Stripe's main establishment in the EU; Stripe is
an independent controller of the buyer's payment data (stripe.com/privacy,
2026-11-20: standard contractual clauses, Stripe, LLC certified to the DPF);
the checkout is on checkout.stripe.com, the customer portal on
billing.stripe.com (no custom domain with Managed Payments); OpenRouter, Groq, fal, Vast.ai: contractual clauses, as their policies say;
Hetzner Online GmbH, in the EU. A new provider goes in `privacy.html`'s
providers table, in `#recipients` with its country and transfer mechanism,
and, if it hosts the site, in the legal notice.

**Cookies.** `#cookies` lists everything the site keeps in the browser: the
`__Host-hangar_session` cookie (`account.hangarai.dev`, 30 days), the
`hangar_ref` cookie and `hangar.ref` (a referral link's code, 60 days, only
after the visitor's yes on `/r/`, `assets/api.js`), and `hangar.lang`, `hangar.announce`,
`hangar.account.seen`, `hangar.signin` (`assets/lang.js`, `assets/nav.js`,
`account/account.js`). The live site sets no other cookie (checked with its
responses on 2026-11-22; Cloudflare could add `cf_clearance` on a challenge).
Stripe's checkout and customer portal are on Stripe's own domains and set
Stripe's cookies there (`__stripe_mid`, `__stripe_sid`, the portal's session;
stripe.com/cookie-settings, 2026-11-26): `#cookies` says so; the site loads no
Stripe script.
A script that stores something new in the browser needs its line there
before it ships. There is no consent banner. The referral cookie and `hangar.ref` are
the ones the CNIL does not count as strictly necessary (its cookie FAQ: the
trackers of affiliation are not exempt from consent), so `/r/<code>` asks
first, and only there (the person's choice, 2026-11-23): « Keep this
invitation? », Accept and Refuse as two plain `.btn` of the same size, a link
to `privacy.html#cookies`, and one line on what refusing costs (no bonus
credits at a checkout of the site, no one credited; the code can still be typed
in the app). Nothing is stored before Accept (`assets/invite.js` calls
`referral.remember` only then); Refuse stores nothing, the refusal included, so
the next link asks again. `assets/api.js` keeps `{code, at, consent}` and
removes on sight a `hangar.ref` without `consent` or past its 60 days, and a
`hangar_ref` cookie alone where the storage works: both are what the site
kept before it asked. The consent is withdrawn on `/r/` without a code, which
shows the invitation held with « Remove the invitation » (the link
`privacy.html` gives), or by clearing the site's data. Without a code kept, a
checkout of the site carries none and works the same. The visit a link counts
on the account server (`POST /v1/referral/visits`) is made before the answer:
it stores nothing in the browser, and the server keeps only the day's hash of
the address (`crates/hangar-cloud/src/referral/landing.rs`). Nothing else
that is not strictly necessary may be added without consent.

**Not checked by a lawyer.** `legal/terms-app.html`, `terms/` and
`legal/affiliate-terms.html` say so at their top (`.legal__draft`); remove the
note once a reviewed version replaces the text. Choices that are the
person's, written so that they are easy to change: French law; for
professionals the courts of Saint-Étienne, consumers keeping their own
(`legal/terms-app.html#disputes`); the sale is Link's as merchant of record
under Stripe Managed Payments, whose checkout collects no request for immediate
supply nor any acknowledgment of losing the right of withdrawal, so the 14 days
apply as Link's terms write them, refunded in full (`#withdrawal`); refunds as `terms/#credits`
says; the free plan of 2.x installs, held by the HangarAI account, on every computer
of the account like Pro and Max (`#license`, `#plans`, `pricing/`'s
questions, `privacy.html#plan`); sharing an account flagged for a person and
never blocked (`#license`, `#termination`, `privacy.html#automated`); an account from 16, buying from 18 or with a parent's permission
(`#age`, and `privacy.html#rights`).

## The documentation

`docs/` is written by a script from Markdown: change `scripts/site-docs/pages`, never the HTML.
[scripts/site-docs/README.md](../scripts/site-docs/README.md) says how to write a page, take a picture and run the
samples. Only `docs/docs.css`, `docs/docs.js` and `docs/img/` are made by hand.

Its header and footer are those of `pricing/`: after a change to them, to `styles.css` or to a shared script, run

```bash
node scripts/site-docs/build.mjs
```

`node scripts/site-docs/build.mjs --check` fails when what is committed is not what the Markdown gives.

Agents get the same text: each page as Markdown beside it (`docs/guides/views.md`, `docs/fr/guides/views.md`), the lists
`llms.txt` and `docs/llms.txt`, and everything in one file, `docs/llms-full.txt`. **LLM**, at the top of each page, shows
it as Markdown; the choice is kept in the browser (`hangar.docs`, named in `privacy.html`).

## Releasing a new version

The desktop download links name no version. Each one goes to
`https://github.com/hangar-ai/hangar/releases/latest/download/<name>`, a file
`scripts/release/publish` puts on every release a second time under a name
without the version (`scripts/release/hangar_release.py downloads` lists them),
so it is always the latest release's:

```
HangarAI-Setup.exe
Hangar.AI_aarch64.dmg
Hangar.AI_amd64.AppImage
Hangar.AI_amd64.deb
Hangar.AI_x86_64.rpm
```

Avoid links to versioned desktop files (`/releases/download/v<v>/…`). A major release
retires earlier desktop releases, including their files and tags
(`docs/native/PACKAGING.md`, "Retiring the earlier releases"), and the link
would lead nowhere. `node scripts/site-shots/links.mjs` checks the desktop links.
Those files exist from the first release `publish` makes with them
(3.0.0) on, which is one more reason the site goes out after the release. A
release published with `--skip-macos` has no `.dmg`: the macOS link has nothing
to give until the next one that has it.

Android ships separately. Publish the signed APK and its checksum on
`hangar-ai/hangar` under a `mobile-vX.Y.Z` tag with `--latest=false` so
desktop downloads still point to the desktop release. Verify the download
without signing in before updating the link in `mobile/index.html`.
Only that page can link to `releases/download/mobile-vX.Y.Z/HangarAI-android.apk`.

The version is still written in the home page as text: replace it in the
download's title (`3.7.0` now), and in the JSON-LD's `softwareVersion`, then run
`node scripts/site-assemble.mjs`. The Mac's own version is named in its line of
the download and in the question `#faq-macos`: change both when a release has a
`.dmg` again. Forgetting is not fatal: the app offers each new version once
installed, and "Every file of this version" always points at `/releases/latest`.

## Deploy

Static, served by [static-web-server](https://static-web-server.net) behind
Cloudflare. The `Dockerfile` at the root copies `site/` as it is into the
server's image; `sws.toml` is its configuration: compression, and on every
response `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (no
other site may frame the page), a referrer policy and a permissions policy.

static-web-server picks the `Content-Type` from the extension, and gets every one
the page uses right (`image/avif`, `image/webp`, `font/woff2`, `image/x-icon`,
`image/svg+xml`), which `nosniff` makes load-bearing: a wrong one and the browser
refuses the file. After a change of server or of image format, check them:

```bash
curl -sI https://hangarai.dev/img/plans-1280.avif | grep -i content-type
```

The canonical address is https://hangarai.dev, which the canonical link and
the Open Graph tags name.

The film is `video/mp4`, served in ranges (static-web-server answers
`Range`), so a browser can start it before it has it all:

```bash
curl -sI https://hangarai.dev/video/hangarai-3.0-en-720p.mp4 | grep -i -E 'content-type|accept-ranges'
```
