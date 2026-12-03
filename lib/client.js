/**
 * dsh-persian — Client half (browser).
 *
 * Format note: this file is a hand-written DSH client bundle. The Host half of
 * dsh-client-modules scans enabled Loader entries whose package declares
 * `dsh.client` (see package.json) and serves this file over
 * `/plugins/<package>/client.js`. The page's module loader facade
 * (`window.__ModuleLoader__`) registers the factory below; the browser Cordis
 * tree materializes it when it mounts this plugin's row and then applies the
 * exported plugin, exactly like the shipped UI bundles.
 *
 * The `id` passed to `load` MUST equal the package name in package.json — it is
 * how the module system, the style bookkeeping, and HMR all identify this
 * bundle.
 *
 * Plain JavaScript only: no JSX, no TypeScript, no imports beyond the browser
 * module table (`react`, and the `configForms`/`slots` services this plugin
 * injects).
 *
 * One plugin, three jobs:
 *
 * 1. Per-block direction: chat and Markdown prose is laid out right-to-left
 *    when the block itself is mostly Persian, not merely when its first strong
 *    character happens to be.
 * 2. A Persian font picker in Settings → General, with the choice applied
 *    before first paint and Latin text left on the app's own font.
 * 3. Correct mixed code/comments: Persian comment tails are isolated so the
 *    code in front of them keeps the order the author typed.
 *
 * The direction rules and the font pipeline are ported from the MIT-licensed
 * `dsh-fa-bidi` and `dsh-persian-font` plugins by Ali L Firozjaei; see
 * THIRD-PARTY-NOTICES.md.
 */
window.__ModuleLoader__.load({
	id: "dsh-persian",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		var React = require("react");
		var h = React.createElement;

		var PACKAGE = "dsh-persian";
		var TAG = "dsh-persian";

		/** Loader entry id, which is also the Settings namespace. Mirrors lib/index.js. */
		var NS = "dsh-persian";

		// ────────────────────────────────────────────────────────────────
		// Font: alias, families, stylesheet and the Settings row
		// ────────────────────────────────────────────────────────────────

		/** Family name that exists only inside this stylesheet. */
		var ALIAS = "DSH Persian Text";

		/** Arabic-script code points the alias may cover. */
		var ARABIC_RANGES = "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF";

		/**
		 * Families tried when the user has not chosen one — the same list the
		 * Host half uses for its pre-paint copy. It walks the Persian families
		 * people install first, then the Arabic-capable faces each platform
		 * ships, so a fresh machine still gets a Persian face instead of a
		 * tofu-to-sans fallback.
		 */
		var DEFAULT_FONTS = [
			"Vazirmatn", "Vazir", "IRANSans", "IRANSansX", "IRANYekan", "Yekan Bakh",
			"Sahel", "Shabnam", "Samim", "Estedad", "Gandom", "Parastoo", "Nazanin", "B Nazanin", "Mitra",
			"Geeza Pro", "SF Arabic", "Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", "Tahoma", "Arial",
			"DejaVu Sans", "Liberation Sans",
		];

		/**
		 * Families probed for the picker. Wider than the fallback list: anything
		 * a user might reasonably have installed shows up when it is present,
		 * and the Custom field covers everything else.
		 */
		var PICKER_FONTS = [
			"Vazirmatn", "Vazir", "IRANSans", "IRANSansX", "IRANYekan", "Yekan", "Yekan Bakh", "Sahel",
			"Shabnam", "Samim", "Estedad", "Gandom", "Parastoo", "Tanha", "Nazanin", "B Nazanin", "B Mitra",
			"Mitra", "IranNastaliq", "Geeza Pro", "SF Arabic", "Noto Naskh Arabic", "Noto Sans Arabic",
			"Sakkal Majalla", "Traditional Arabic", "Simplified Arabic", "Arabic Typesetting", "Segoe UI",
			"Tahoma", "Arial", "Times New Roman", "DejaVu Sans", "Liberation Sans", "Ubuntu",
		];

		/** Placeholder sample: Persian first, Latin and digits after it. */
		var SAMPLE = "نمونهٔ متن فارسی — Persian sample 123";

		/**
		 * Split a stored family list into names, dropping anything that could
		 * close the CSS declaration it lands in.
		 * @param value - stored list.
		 * @returns trimmed names.
		 */
		function parseFamilies(value) {
			if (typeof value !== "string") return [];
			return value.split(",")
				.map(function (name) {
					return name.replace(/["'\\<>{};\r\n]/gu, "").replace(/\s+/gu, " ").trim();
				})
				.filter(function (name) { return name !== ""; });
		}

		/**
		 * `local()` sources for one family name.
		 *
		 * Chromium matches `local()` against the installed face's full name and
		 * PostScript name, not its family name — and for a variable font it
		 * matches only the PostScript name. Emitting all three conventional
		 * spellings covers static installs and variable installs alike.
		 *
		 * @param name - family name the user chose or the preference list names.
		 * @returns comma-joined `local()` sources.
		 */
		function localSources(name) {
			var clean = name.replace(/["\\]/gu, " ").replace(/\s+/gu, " ").trim();
			if (clean === "") return "";
			var forms = /-/.test(clean) ? [clean] : [clean, clean + "-Regular", clean + " Regular"];
			return forms.map(function (form) { return "local(" + JSON.stringify(form) + ")"; }).join(", ");
		}

		/**
		 * Build the font half of the stylesheet for one family list.
		 * @param family - stored list; empty selects {@link DEFAULT_FONTS}.
		 * @returns CSS text.
		 */
		function buildFontCss(family) {
			var names = parseFamilies(family);
			var fonts = names.length > 0 ? names : DEFAULT_FONTS;
			if (fonts.length === 0) return "";
			var sources = fonts.map(localSources).filter(function (source) { return source !== ""; }).join(", ");
			return [
				"/* dsh-persian v1.0.0 — Persian text uses the chosen font; Latin keeps the app font. */",
				"@font-face {",
				"  font-family: " + JSON.stringify(ALIAS) + ";",
				"  src: " + sources + ";",
				"  font-weight: 100 900;",
				"  font-style: normal;",
				"  font-display: swap;",
				"  unicode-range: " + ARABIC_RANGES + ";",
				"}",
				"body {",
				"  --dsw-font-family: " + JSON.stringify(ALIAS)
					+ ", var(--dsh-font-family-text, var(--dsh-font-family-text-default)),"
					+ " var(--dsh-font-family-text-default) !important;",
				"}",
				"",
			].join("\n");
		}

		/** Styles for the Settings row, built from the app's own tokens with grey fallbacks. */
		var ROW_CSS = [
			".dsh-fa-row { display: flex; flex-direction: column; gap: 10px; padding: 12px 0; }",
			".dsh-fa-head { display: flex; flex-direction: column; gap: 2px; }",
			".dsh-fa-title { font: 500 14px/20px var(--dsw-font-family, system-ui); color: var(--dsw-alias-label-primary, #111); }",
			".dsh-fa-desc { font: 400 12px/18px var(--dsw-font-family, system-ui); color: var(--dsw-alias-label-secondary, #666); }",
			".dsh-fa-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }",
			".dsh-fa-select, .dsh-fa-input {",
			"  min-width: 240px; height: 32px; padding: 0 10px; box-sizing: border-box;",
			"  border: 1px solid var(--dsw-alias-border-l2, #0000001f); border-radius: 8px;",
			"  background: var(--dsw-alias-bg-layer-1, #fff); color: var(--dsw-alias-label-primary, #111);",
			"  font: 400 13px/30px var(--dsw-font-family, system-ui);",
			"}",
			".dsh-fa-preview {",
			"  direction: rtl; text-align: right; padding: 8px 12px; border-radius: 8px;",
			"  background: var(--dsw-alias-bg-layer-2, #f6f6f7); color: var(--dsw-alias-label-primary, #111);",
			"  font: 400 14px/26px var(--dsw-font-family, system-ui);",
			"}",
			".dsh-fa-note { font: 400 12px/18px var(--dsw-font-family, system-ui); color: var(--dsw-alias-label-tertiary, #888); }",
			".dsh-fa-note[data-tone=\"warn\"] { color: var(--dsw-alias-state-warn-primary, #a16207); }",
		].join("\n");

		/**
		 * Keep the families that can actually draw Persian.
		 *
		 * Two things can go wrong when a picker lists fonts: a family that is not
		 * installed at all, and a family that is installed but has no Arabic
		 * glyphs — picking it would silently change nothing, because the Persian
		 * characters would fall through to the next family. Both cases look the
		 * same from a distance: text set in `"<candidate>", <generic>` measures
		 * exactly like the generic alone. So a candidate counts only when its
		 * width differs, which requires it to be installed *and* to supply the
		 * glyphs itself.
		 *
		 * `document.fonts.check()` cannot answer this — it reports unknown
		 * families as loaded.
		 *
		 * @param candidates - family names to test.
		 * @returns the Persian-capable ones, alphabetically.
		 */
		function detectFonts(candidates) {
			var capable = [];
			var canvas;
			try {
				canvas = document.createElement("canvas");
			} catch {
				return capable;
			}
			var paint = canvas.getContext("2d");
			if (paint === null) return capable;
			// Persian only. Adding Latin or digits would let a Latin-only face
			// change the width through those characters and look capable, while
			// the Persian part was being drawn by the fallback all along.
			var probe = "فارسی آزمون";
			var generics = ["monospace", "serif", "sans-serif"];
			for (var c = 0; c < candidates.length; c++) {
				var quoted = "\"" + candidates[c].replace(/["\\]/gu, "") + "\"";
				var found = false;
				for (var g = 0; g < generics.length && !found; g++) {
					paint.font = "72px " + generics[g];
					var base = paint.measureText(probe).width;
					paint.font = "72px " + quoted + ", " + generics[g];
					if (Math.abs(paint.measureText(probe).width - base) > 0.5) found = true;
				}
				if (found) capable.push(candidates[c]);
			}
			return capable.sort(function (a, b) { return a.localeCompare(b); });
		}

		/**
		 * Ask the browser for this machine's font families.
		 *
		 * The Local Font Access API (`queryLocalFonts`) is the only way to
		 * enumerate every installed family; it is permission-gated and absent on
		 * some builds, so a failure keeps the measured candidate list instead.
		 * @param onFamilies - receives the unique family names, sorted.
		 */
		function listSystemFonts(onFamilies) {
			if (typeof window === "undefined" || typeof window.queryLocalFonts !== "function") return;
			try {
				window.queryLocalFonts().then(function (fonts) {
					var seen = Object.create(null);
					var families = [];
					for (var i = 0; i < fonts.length; i++) {
						var family = fonts[i] && fonts[i].family;
						if (typeof family === "string" && family !== "" && seen[family] !== true) {
							seen[family] = true;
							families.push(family);
						}
					}
					if (families.length > 0) onFamilies(families.sort(function (a, b) { return a.localeCompare(b); }));
				})["catch"](function () {
					// Permission refused: the measured list already covers the
					// families a Persian reader is likely to have.
				});
			} catch {
				/* engine without the API */
			}
		}

		/**
		 * Union two family lists, preserving the first list's order.
		 * @param first - preferred list.
		 * @param second - families appended when new.
		 * @returns the merged, de-duplicated list.
		 */
		function mergeFamilies(first, second) {
			var seen = Object.create(null);
			var merged = [];
			var lists = [first || [], second || []];
			for (var l = 0; l < lists.length; l++) {
				for (var i = 0; i < lists[l].length; i++) {
					var name = lists[l][i];
					if (seen[name] !== true) {
						seen[name] = true;
						merged.push(name);
					}
				}
			}
			return merged;
		}

		/**
		 * Subscribe a component to one settings form.
		 * @param form - config form for the plugin entry.
		 * @returns the current snapshot.
		 */
		function useSnapshot(form) {
			var subscribe = React.useCallback(function (onChange) {
				return form.subscribe(onChange);
			}, [form]);
			var read = React.useCallback(function () { return form.getSnapshot(); }, [form]);
			return React.useSyncExternalStore(subscribe, read, read);
		}

		/**
		 * Read the stored family list out of a settings snapshot.
		 * @param snapshot - form snapshot.
		 * @returns the list, or empty for the built-in preference.
		 */
		function storedFamily(snapshot) {
			var value = snapshot.value;
			if (value === null || typeof value !== "object") return "";
			return typeof value.family === "string" ? value.family : "";
		}

		/**
		 * One Settings → General row: pick the Persian font.
		 *
		 * The picker lists what this machine actually has, because a plugin
		 * published to other people cannot assume any particular family. The
		 * built-in preference stays the default and the Custom field accepts any
		 * family name the probe misses.
		 *
		 * @param props - slot props; `form` arrives through the registration's inject face.
		 * @returns the row element tree.
		 */
		function PersianFontRow(props) {
			var form = props.form;
			var snapshot = useSnapshot(form);
			var installedState = React.useState(function () { return detectFonts(PICKER_FONTS); });
			var installed = installedState[0];
			var setInstalled = installedState[1];

			// Families the Local Font Access API can enumerate beyond the probed
			// list. Each is measured too, so Latin-only faces never fill the
			// picker of a Persian setting.
			React.useEffect(function () {
				listSystemFonts(function (families) {
					var capable = detectFonts(families);
					if (capable.length === 0) return;
					setInstalled(function (current) { return mergeFamilies(current, capable); });
				});
			}, []);
			var stored = storedFamily(snapshot);

			var known = installed.indexOf(stored) >= 0;
			var initialMode = stored === "" ? "auto" : known ? stored : "custom";
			var modeState = React.useState(initialMode);
			var mode = modeState[0];
			var setMode = modeState[1];
			var customState = React.useState(initialMode === "custom" ? stored : "");
			var custom = customState[0];
			var setCustom = customState[1];
			var noteState = React.useState("");
			var note = noteState[0];
			var setNote = noteState[1];

			// Follow writes made elsewhere (another window, a reset) without
			// fighting the user's own pending selection.
			React.useEffect(function () {
				if (stored === "") setMode("auto");
				else if (installed.indexOf(stored) >= 0) setMode(stored);
				else {
					setMode("custom");
					setCustom(stored);
				}
			}, [stored]);

			var save = React.useCallback(function (value) {
				if (form === null || form === undefined) return;
				if (snapshot.writable === false) {
					setNote("This build cannot save settings.");
					return;
				}
				form.set("family", value).then(function (accepted) {
					setNote(accepted ? "" : "The Host did not accept that value.");
				}, function () {
					setNote("Could not reach the settings service.");
				});
			}, [form, snapshot.writable]);

			var onPick = function (event) {
				var value = event.currentTarget.value;
				if (value === "auto") {
					setMode("auto");
					save("");
				} else if (value === "custom") {
					setMode("custom");
				} else {
					setMode(value);
					save(value);
				}
			};

			var commitCustom = function (event) {
				var value = event.currentTarget.value.replace(/\s+/gu, " ").trim();
				if (value === "") return;
				setCustom(value);
				save(value);
			};

			var options = [
				h("option", { key: "auto", value: "auto" }, "Automatic — best font available"),
			];
			for (var i = 0; i < installed.length; i++) {
				options.push(h("option", { key: installed[i], value: installed[i] }, installed[i]));
			}
			options.push(h("option", { key: "custom", value: "custom" }, "Custom\u2026"));

			var selectedValue = mode === "auto" ? "auto" : mode === "custom" ? "custom" : mode;

			return h("div", { className: "dsh-fa-row" },
				h("div", { className: "dsh-fa-head" },
					h("div", { className: "dsh-fa-title" }, "Persian font"),
					h("div", { className: "dsh-fa-desc" },
						"Used for Persian and Arabic script. Latin text keeps the app's Text font."),
				),
				h("div", { className: "dsh-fa-controls" },
					h("select", {
						className: "dsh-fa-select",
						value: selectedValue,
						onChange: onPick,
						"aria-label": "Persian font",
					}, options),
					mode === "custom"
						? h("input", {
							className: "dsh-fa-input",
							defaultValue: custom,
							placeholder: "Font family name",
							spellCheck: false,
							autoComplete: "off",
							"aria-label": "Persian font family name",
							onBlur: commitCustom,
							onKeyDown: function (event) {
								if (event.key === "Enter") event.currentTarget.blur();
							},
						})
						: null,
				),
				h("div", { className: "dsh-fa-preview" }, SAMPLE),
				h("div", {
					className: "dsh-fa-note",
					"data-tone": mode === "auto" && installed.length === 0 ? "warn" : undefined,
				}, note !== ""
					? note
					: installed.length === 0
						? "No Persian font was found on this machine — the app's default fallback is used. Install one, or type a family name under Custom."
						: ""),
			);
		}

		// ────────────────────────────────────────────────────────────────
		// Bidi: per-block direction for chat and Markdown prose
		// ────────────────────────────────────────────────────────────────

		/**
		 * Blocks that carry prose. `div` is included because a user message can
		 * be a plain leaf container, and filtered in `applyBlock` to text-only
		 * containers so layout wrappers are never touched.
		 */
		var BLOCK_SELECTOR = "p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, td, th, div";

		/**
		 * Surfaces whose prose this plugin resolves.
		 *
		 * The chat transcript marks its rows with `data-chat-*`; the sidebar's
		 * Markdown document preview marks its root with `data-document-markdown`.
		 * Both are stable app-owned attributes, unlike the hashed class names, and
		 * the same string serves `querySelectorAll`, `closest`, and the stylesheet.
		 */
		var CHAT_SCOPES = "[data-chat-flow-kind], [data-chat-group-part], [data-turn-process-answer]";
		var SCOPE_ATTRS = CHAT_SCOPES + ", [data-document-markdown]";
		var SCOPE_SELECTOR = SCOPE_ATTRS;

		/**
		 * Subtrees whose direction is never inferred: code, formulas, editors and
		 * machine text keep their own layout. `[aria-hidden="true"]` covers the
		 * hidden half of KaTeX output.
		 */
		var SKIP_SELECTOR = [
			"pre", "code", ".katex", ".katex-display", ".katex-mathml", "mjx-container",
			"script", "style", "textarea", "input", "select", "svg",
			'[contenteditable="true"]', '[aria-hidden="true"]', "[data-fa-bidi-skip]",
		].join(", ");

		/**
		 * Share of Persian/Arabic letters in a block above which the whole block
		 * is laid out right-to-left even though it starts with Latin text.
		 *
		 * 0.30 answers "DeepSeek Harness یک ابزار کدنویسی است" while leaving a
		 * mostly English sentence that quotes one Persian word left-to-right.
		 * Lower it toward 0.1 to make any Persian word flip the block; raise it
		 * toward 0.5 to require a Persian majority.
		 */
		var RTL_LETTER_SHARE = 0.3;

		/** Marker attribute on elements whose `dir` this plugin wrote. */
		var OWNED = "data-fa-bidi";

		/** Marker attribute on the isolated comment tail of a code line. */
		var COMMENT_ATTR = "data-fa-bidi-comment";

		/** Resolution of Persian/Arabic letters, per code point. */
		function isRtlLetter(code) {
			if (code >= 0x0590 && code <= 0x05FF) return true;   // Hebrew
			if (code >= 0x0600 && code <= 0x06FF) return !(code >= 0x0660 && code <= 0x0669) && code !== 0x06DD;
			if (code >= 0x0700 && code <= 0x08FF) return true;   // Syriac, Thaana, NKo, Samaritan, Arabic ext.
			if (code >= 0xFB1D && code <= 0xFDFF) return true;   // Hebrew + Arabic presentation forms A
			if (code >= 0xFE70 && code <= 0xFEFF) return true;   // Arabic presentation forms B
			return false;
		}

		/** Latin, Greek and Cyrillic letters — the scripts that read left-to-right. */
		function isLtrLetter(code) {
			if (code >= 0x0041 && code <= 0x005A) return true;
			if (code >= 0x0061 && code <= 0x007A) return true;
			if (code >= 0x00C0 && code <= 0x024F) return true;
			if (code >= 0x0370 && code <= 0x04FF) return true;
			return false;
		}

		/**
		 * Resolve one block's direction.
		 *
		 * Rules, in order: a first strong character decides (the Unicode P2/P3
		 * answer, so short blocks behave predictably); no Persian at all means
		 * LTR; a Persian share at or above the threshold means RTL.
		 *
		 * @param text - the block's text, with code and formula text removed.
		 * @returns `"rtl"`, `"ltr"`, or `null` when the block has no letters.
		 */
		function decide(text) {
			var rtl = 0;
			var ltr = 0;
			var first = "";
			for (var i = 0; i < text.length; i++) {
				var code = text.charCodeAt(i);
				if (isRtlLetter(code)) {
					rtl += 1;
					if (first === "") first = "rtl";
				} else if (isLtrLetter(code)) {
					ltr += 1;
					if (first === "") first = "ltr";
				}
			}
			if (rtl === 0 && ltr === 0) return null;
			if (first === "rtl") return "rtl";
			if (ltr === 0) return "rtl";
			return rtl / (rtl + ltr) >= RTL_LETTER_SHARE ? "rtl" : "ltr";
		}

		/**
		 * Collect a block's own prose, skipping code, formulas and hidden nodes,
		 * so a Persian sentence that embeds `code` or an equation is judged by
		 * its words.
		 * @param el - the block.
		 * @returns concatenated visible text.
		 */
		function textOf(el) {
			var out = "";
			var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
				acceptNode: function (node) {
					var parent = node.parentElement;
					if (parent === null) return NodeFilter.FILTER_REJECT;
					return parent.closest(SKIP_SELECTOR) === null ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
				},
			});
			for (var node = walker.nextNode(); node !== null; node = walker.nextNode()) out += node.nodeValue;
			return out;
		}

		/**
		 * Whether a `div` is a plain text container rather than a layout wrapper.
		 * @param el - the div.
		 * @returns true when it holds inline content only.
		 */
		function isLeafText(el) {
			return el.querySelector("div, p, ul, ol, li, pre, table, blockquote, section, article, h1, h2, h3, h4, h5, h6") === null;
		}

		/** Text lengths already written per block, to skip unchanged re-scans. */
		var lengths = new WeakMap();

		/**
		 * Write the resolved direction onto one block.
		 * @param el - candidate block.
		 */
		function applyBlock(el) {
			if (el.closest(SKIP_SELECTOR) !== null) return;
			if (el.tagName === "DIV" && !isLeafText(el)) return;
			if (el.hasAttribute("dir") && el.getAttribute(OWNED) !== "1") return;
			var text = textOf(el);
			if (el.getAttribute(OWNED) === "1" && lengths.get(el) === text.length) return;
			var dir = decide(text);
			if (dir === null) return;
			lengths.set(el, text.length);
			if (el.getAttribute("dir") === dir && el.getAttribute(OWNED) === "1") return;
			el.setAttribute("dir", dir);
			el.setAttribute(OWNED, "1");
		}

		/**
		 * Give a list container the direction of its items, so the markers and
		 * the indent move to the right bank for Persian lists.
		 * @param list - a ul or ol inside a chat scope.
		 */
		function applyList(list) {
			if (list.closest(SKIP_SELECTOR) !== null) return;
			var items = list.querySelectorAll(":scope > li");
			var rtl = 0;
			var ltr = 0;
			for (var i = 0; i < items.length; i++) {
				var dir = items[i].getAttribute(OWNED) === "1" ? items[i].getAttribute("dir") : null;
				if (dir === "rtl") rtl += 1;
				else if (dir === "ltr") ltr += 1;
			}
			var resolved = rtl === ltr
				? decide(textOf(list))
				: rtl > ltr ? "rtl" : "ltr";
			if (resolved === null) return;
			if (list.getAttribute("dir") === resolved && list.getAttribute(OWNED) === "1") return;
			list.setAttribute("dir", resolved);
			list.setAttribute(OWNED, "1");
		}

		/**
		 * Isolate a code line's Persian comment so the code in front of it keeps
		 * the order the author typed.
		 *
		 * A code line is one left-to-right paragraph. When it holds Persian both
		 * before and after a comment marker, the marker and the surrounding
		 * spaces are "neutral" characters, so the bidi algorithm glues those
		 * Persian pieces into a single right-to-left run and lays the whole run
		 * out backwards — the placeholder and the comment swap places and angle
		 * brackets mirror. Wrapping the comment tail in an isolated RTL segment
		 * splits that run at the comment, which is what an editor does when it
		 * isolates RTL comments.
		 *
		 * Only the exact broken shape is touched: Persian before the marker and
		 * a Persian comment after it. A pure Persian comment line already renders
		 * correctly on its own and is left alone.
		 */

		/** Whether a string contains at least one Persian/Arabic letter. */
		function hasRtlLetter(text) {
			for (var i = 0; i < text.length; i++) {
				if (isRtlLetter(text.charCodeAt(i))) return true;
			}
			return false;
		}

		/**
		 * Whether the first strong character of a string is Persian.
		 * @param text - candidate comment tail.
		 * @returns true when the tail reads right-to-left.
		 */
		function startsRtl(text) {
			for (var i = 0; i < text.length; i++) {
				var code = text.charCodeAt(i);
				if (isRtlLetter(code)) return true;
				if (isLtrLetter(code)) return false;
			}
			return false;
		}

		/**
		 * Index of the first comment marker whose body is a Persian phrase.
		 * @param text - one code line.
		 * @returns the marker offset, or -1.
		 */
		function commentStart(text) {
			var marks = [];
			for (var i = text.indexOf("#"); i >= 0; i = text.indexOf("#", i + 1)) marks.push(i);
			for (var j = text.indexOf("//"); j >= 0; j = text.indexOf("//", j + 1)) marks.push(j);
			marks.sort(function (a, b) { return a - b; });
			for (var k = 0; k < marks.length; k++) {
				var tail = text.slice(marks[k] + 1);
				if (hasRtlLetter(tail) && startsRtl(tail)) return marks[k];
			}
			return -1;
		}

		/**
		 * Remove a previously written comment wrapper, returning its children to
		 * the line.
		 * @param line - code line that may hold a wrapper.
		 */
		function unwrapComment(line) {
			var old = line.querySelector("[" + COMMENT_ATTR + "]");
			if (old === null) return;
			while (old.firstChild !== null) old.parentNode.insertBefore(old.firstChild, old);
			old.parentNode.removeChild(old);
		}

		/**
		 * Wrap everything from one character offset to the end of the line.
		 * `Range.extractContents` moves the nodes across token spans and clones
		 * the enclosing spans, so syntax colors survive the move.
		 * @param line - code line.
		 * @param from - character offset where the comment starts.
		 */
		function wrapCommentTail(line, from) {
			var walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, null);
			var seen = 0;
			var node = null;
			for (var n = walker.nextNode(); n !== null; n = walker.nextNode()) {
				var length = n.nodeValue.length;
				if (from < seen + length) {
					node = n;
					seen = from - seen;
					break;
				}
				seen += length;
			}
			if (node === null) return;
			var range = document.createRange();
			range.setStart(node, seen);
			range.setEnd(line, line.childNodes.length);
			var wrap = document.createElement("span");
			wrap.setAttribute(COMMENT_ATTR, "1");
			wrap.setAttribute("dir", "rtl");
			wrap.appendChild(range.extractContents());
			line.appendChild(wrap);
		}

		/** Wrap the Persian comment of one code line when the line needs it. */
		function processCodeLine(line) {
			var text = line.textContent;
			var existing = line.querySelector("[" + COMMENT_ATTR + "]");
			if (!hasRtlLetter(text)) {
				if (existing !== null) unwrapComment(line);
				return;
			}
			var at = commentStart(text);
			if (at < 0 || !hasRtlLetter(text.slice(0, at))) {
				if (existing !== null) unwrapComment(line);
				return;
			}
			var tail = text.slice(at);
			if (existing !== null && existing.textContent === tail && line.lastElementChild === existing) return;
			if (existing !== null) unwrapComment(line);
			wrapCommentTail(line, at);
		}

		/** Apply the comment isolation to every highlighted line of a code block. */
		function processCode(code) {
			var lines = code.querySelectorAll(":scope > .line");
			for (var i = 0; i < lines.length; i++) processCodeLine(lines[i]);
		}

		/**
		 * Resolve directions inside one subtree, without the code-block pass.
		 * Used both by the debounced sweep and by the synchronous first-paint
		 * pass, which must stay cheap.
		 * @param root - element whose subtree is resolved.
		 */
		function applyDirection(root) {
			if (root === null || root.nodeType !== 1) return;
			if (root.matches(BLOCK_SELECTOR)) applyBlock(root);
			var blocks = root.querySelectorAll(BLOCK_SELECTOR);
			for (var i = 0; i < blocks.length; i++) applyBlock(blocks[i]);
			if (root.matches("ul, ol")) applyList(root);
			var lists = root.querySelectorAll("ul, ol");
			for (var j = 0; j < lists.length; j++) applyList(lists[j]);
		}

		/**
		 * Resolve every block and list inside one chat scope.
		 * @param scope - conversation row or group part.
		 */
		function processScope(scope) {
			applyDirection(scope);
			var codes = scope.querySelectorAll("pre > code");
			for (var k = 0; k < codes.length; k++) processCode(codes[k]);
		}

		/**
		 * Resolve a freshly inserted node before the browser paints it.
		 *
		 * Switching conversations replaces the transcript in one commit, so the
		 * first frame of the new conversation would otherwise show the app's
		 * default left-to-right layout until the debounced sweep runs. A
		 * MutationObserver callback is a microtask: it fires after the DOM update
		 * and before the next paint, so resolving here keeps that frame correct.
		 *
		 * The walk is bounded by the inserted node, and an inserted text node
		 * only re-resolves the block that now contains it, which keeps streaming
		 * answers cheap.
		 * @param node - node the app inserted.
		 */
		function applyAdded(node) {
			if (node === null) return;
			if (node.nodeType !== 1) {
				var host = node.parentElement;
				if (host === null || host.closest === undefined) return;
				if (host.closest(SCOPE_SELECTOR) === null) return;
				var block = host.closest(BLOCK_SELECTOR);
				if (block !== null) applyBlock(block);
				return;
			}
			var el = node;
			if (el.closest(SKIP_SELECTOR) !== null) return;
			if (el.closest(SCOPE_SELECTOR) !== null) {
				applyDirection(el);
			} else {
				var inner = el.querySelectorAll(SCOPE_SELECTOR);
				for (var i = 0; i < inner.length; i++) applyDirection(inner[i]);
			}
			var parent = el.parentElement;
			if (parent !== null && parent.closest(SCOPE_SELECTOR) !== null) {
				var around = parent.closest(BLOCK_SELECTOR);
				if (around !== null) applyBlock(around);
			}
		}

		/**
		 * Coalesce mutation storms (a streaming answer mutates once per token)
		 * into one pass per short interval, so a long answer costs a handful of
		 * rescans instead of one per character.
		 */
		var queue = [];
		var queued = new Set();
		var timer = 0;

		/**
		 * Queue the chat scope that owns a mutated node.
		 * @param target - added node or mutated text node.
		 */
		function schedule(target) {
			var el = target !== null && target.nodeType === 1 ? target : target !== null ? target.parentElement : null;
			if (el === null || el.closest === undefined) return;
			var scope = el.closest(SCOPE_SELECTOR);
			if (scope === null) return;
			if (!queued.has(scope)) {
				queued.add(scope);
				queue.push(scope);
			}
			if (timer !== 0) return;
			timer = setTimeout(flush, 120);
		}

		/** Process every queued scope and reset the batch. */
		function flush() {
			timer = 0;
			var scopes = queue;
			queue = [];
			queued = new Set();
			for (var i = 0; i < scopes.length; i++) {
				if (scopes[i].isConnected) processScope(scopes[i]);
			}
		}

		// ────────────────────────────────────────────────────────────────
		// Stylesheet
		// ────────────────────────────────────────────────────────────────

		/**
		 * The bidi stylesheet.
		 *
		 * 1. Explicit direction wins over `unicode-bidi: plaintext` — the
		 *    auto-detection other RTL plugins install on the same elements
		 *    ignores `dir`, so it is turned back to normal here. `text-align:
		 *    start` then follows `dir`.
		 * 2. Geometry the app writes physically (list indent, quote border,
		 *    task-checkbox gap) is mirrored for RTL blocks.
		 * 3. Code and formulas are isolated LTR so a Persian sentence cannot
		 *    reorder an operator or a minus sign.
		 * 4. Tables keep their column order; each cell follows its own text.
		 * 5. The composer auto-detects while typing, which needs no `dir` write
		 *    and survives the rich-text editor rewriting its DOM.
		 */
		var BIDI_CSS = [
			"/* dsh-persian v1.0.0 — per-block direction for mixed Persian/English chat text. */",
			":is(" + SCOPE_ATTRS + ")",
			"  :is(p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, td, th, ul, ol, div) {",
			"  unicode-bidi: normal !important;",
			"}",
			":is(" + SCOPE_ATTRS + ")",
			"  :is(p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, td, th) {",
			"  text-align: start;",
			"}",
			":is(ul, ol)[dir=\"rtl\"] {",
			"  padding-right: 18px;",
			"  padding-left: 18px;",
			"}",
			":is(ul, ol) :is(ul, ol)[dir=\"rtl\"] {",
			"  padding-right: 18px;",
			"  padding-left: 18px;",
			"}",
			":is(" + SCOPE_ATTRS + ") ol[dir=\"rtl\"] {",
			"  list-style-type: persian;",
			"}",
			"blockquote[dir=\"rtl\"] {",
			"  border-right: 2px solid var(--dsw-alias-label-caption);",
			"  border-left: 0;",
			"  padding-right: 14px;",
			"  padding-left: 0;",
			"}",
			"[dir=\"rtl\"] > input[type=\"checkbox\"] {",
			"  margin-right: 0;",
			"  margin-left: 8px;",
			"}",
			":is(pre, code) {",
			"  direction: ltr !important;",
			"}",
			"pre {",
			"  text-align: left;",
			"}",
			":is(" + SCOPE_ATTRS + ") pre {",
			"  word-break: normal;",
			"  overflow-wrap: anywhere;",
			"}",
			"[" + COMMENT_ATTR + "] {",
			"  unicode-bidi: isolate;",
			"}",
			":is(.katex, .katex-display, mjx-container) {",
			"  direction: ltr !important;",
			"  unicode-bidi: isolate !important;",
			"}",
			":is(" + SCOPE_ATTRS + ") table {",
			"  direction: ltr;",
			"}",
			"[data-composer-input] {",
			"  unicode-bidi: plaintext;",
			"  text-align: start;",
			"}",
		].join("\n");

		/**
		 * Compose the full stylesheet: font, bidi, Settings row.
		 * @param family - stored family list.
		 * @returns CSS text.
		 */
		function buildSheet(family) {
			return buildFontCss(family) + BIDI_CSS + "\n" + ROW_CSS;
		}

		/**
		 * Find, update, or create the plugin's style tag. The tag carries
		 * `data-plugin` = package name, the ownership marker the client-module
		 * system uses to remove exactly what this entry inserted.
		 * @param css - stylesheet text.
		 */
		function writeStyle(css) {
			if (typeof document === "undefined") return;
			var tag = document.querySelector("style[data-plugin-css=" + JSON.stringify(TAG) + "]");
			if (tag === null) {
				tag = document.createElement("style");
				tag.dataset.plugin = PACKAGE;
				tag.dataset.pluginCss = TAG;
				document.head.appendChild(tag);
			}
			if (tag.textContent !== css) tag.textContent = css;
		}

		// Apply the built-in preference immediately, before the settings
		// document has been read, so a cold page load never shows the wrong font
		// for a frame. The Host half also injects this into the page shell.
		writeStyle(buildSheet(""));

		// ────────────────────────────────────────────────────────────────
		// Cordis plugin
		// ────────────────────────────────────────────────────────────────

		/**
		 * Services this plugin needs. A dynamic client package declares its
		 * dependencies here; the client context facade withholds `ctx.inject`
		 * and only exposes declared services as properties.
		 */
		exports.inject = ["slots", "configForms"];

		/**
		 * The Cordis plugin the browser tree mounts for this row.
		 * @param ctx - client Cordis context.
		 */
		exports.apply = function apply(ctx) {
			var form = ctx.configForms.get(NS);

			// Follow the stored preference: the Host writes it, the form mirrors
			// it, and every accepted change lands in the stylesheet.
			var sync = function () {
				writeStyle(buildSheet(storedFamily(form.getSnapshot())));
			};
			sync();
			ctx.effect(function () { return form.subscribe(sync); }, "dsh-persian: settings sync");

			// The row itself. It owns its label, value and write path, so no
			// store or locale seat is needed.
			ctx.slots.inject("settings.general.item", function () {
				return ctx.slots.register({
					name: "settings.general.item",
					id: "dsh-persian",
					order: 12,
					inject: function () { return { form: form }; },
				}, PersianFontRow);
			});

			// Direction observer: a resource with its own teardown.
			ctx.effect(function () {
				var observer = new MutationObserver(function (records) {
					for (var i = 0; i < records.length; i++) {
						var record = records[i];
						if (record.type === "characterData") {
							schedule(record.target);
							continue;
						}
						for (var j = 0; j < record.addedNodes.length; j++) {
							var added = record.addedNodes[j];
							applyAdded(added);
							schedule(added);
						}
					}
				});
				observer.observe(document.body, { subtree: true, childList: true, characterData: true });

				var scopes = document.querySelectorAll(SCOPE_SELECTOR);
				for (var i = 0; i < scopes.length; i++) processScope(scopes[i]);

				return function () {
					observer.disconnect();
					if (timer !== 0) clearTimeout(timer);
					timer = 0;
					queue = [];
					queued = new Set();
				};
			}, "dsh-persian: chat direction observer");

			try {
				console.log("[" + PACKAGE + "] active — Persian direction and font are on");
			} catch {
				/* logging is best-effort */
			}
		};

		return module.exports;
	},
});
