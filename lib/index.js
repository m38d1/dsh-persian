/**
 * dsh-persian — Host half (Node).
 *
 * Three jobs, all cheap:
 *
 * 1. Declare the adjustable part of the plugin (`family`) as `.volatile()`
 *    configuration. The Settings service projects volatile fields into a form
 *    keyed by this Loader entry's id, so the browser half can read and write
 *    the Persian font through `ctx.configForms` and the value persists in the
 *    profile patch.
 * 2. Put the resulting stylesheet into the page shell before any client module
 *    runs, so the saved font is already in effect on the first paint instead of
 *    swapping in a moment later.
 * 3. Do nothing else. Every direction decision needs the live DOM and runs in
 *    the browser half.
 *
 * Both jobs are optional at runtime. A composition without the Settings service
 * still gets a working plugin with the built-in font preference; a composition
 * without the web-server index hook gets the stylesheet from the client bundle
 * instead. That is why the schema package is imported defensively below: a
 * published plugin must load on installations this author never sees.
 */

/** Font family that exists only inside the injected stylesheet. */
export const ALIAS = 'DSH Persian Text'

/** Arabic-script code points the alias may cover. */
export const ARABIC_RANGES = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF'

/**
 * Fonts tried, in order, when the user has not chosen one.
 *
 * The list spans the families a Persian reader is most likely to already have:
 * Vazirmatn and the other RTL-font families, then the Arabic faces each
 * platform ships (Geeza Pro and SF Arabic on macOS, Segoe UI and Tahoma on
 * Windows, Noto Naskh on Linux), then generic fallbacks. A machine with none of
 * them keeps the app's default Persian fallback, which is exactly what happens
 * without this plugin.
 */
export const DEFAULT_FONTS = [
	'Vazirmatn', 'Vazir', 'IRANSans', 'IRANSansX', 'IRANYekan', 'Yekan Bakh',
	'Sahel', 'Shabnam', 'Samim', 'Estedad', 'Gandom', 'Parastoo', 'Nazanin', 'B Nazanin', 'Mitra',
	'Geeza Pro', 'SF Arabic', 'Noto Naskh Arabic', 'Noto Sans Arabic', 'Segoe UI', 'Tahoma', 'Arial',
	'DejaVu Sans', 'Liberation Sans',
]

/** Narrow one unknown value to a family list, dropping anything that could break out of the CSS rule. */
const NAME_CLEANER = /["'\\<>{};\r\n]/gu

/**
 * Split a stored family list into family names.
 * @param value - comma-separated family list from the settings document.
 * @returns trimmed names without quotes or punctuation, in the stored order.
 */
export function parseFamilies(value) {
	if (typeof value !== 'string') return []
	return value.split(',')
		.map(name => name.replace(NAME_CLEANER, '').replace(/\s+/gu, ' ').trim())
		.filter(name => name !== '')
}

/**
 * `local()` sources for one family name.
 *
 * Chromium matches `local()` by full name and PostScript name, and for a
 * variable font only the PostScript name matches — `local("Vazirmatn")` fails
 * where `local("Vazirmatn-Regular")` loads. All three conventional spellings are
 * emitted so static and variable installs both resolve.
 * @param name - family name.
 * @returns comma-joined sources.
 */
function localSources(name) {
	const clean = name.replace(/["\\]/gu, ' ').replace(/\s+/gu, ' ').trim()
	if (clean === '') return ''
	const forms = clean.includes('-') ? [clean] : [clean, `${clean}-Regular`, `${clean} Regular`]
	return forms.map(form => `local(${JSON.stringify(form)})`).join(', ')
}

/**
 * Build the stylesheet that puts the Persian alias in front of the text stack.
 * @param family - stored family list; empty selects {@link DEFAULT_FONTS}.
 * @returns CSS text.
 */
export function fontCss(family) {
	const names = parseFamilies(family)
	const fonts = names.length > 0 ? names : DEFAULT_FONTS
	const sources = fonts.map(localSources).filter(source => source !== '').join(', ')
	return [
		`@font-face{font-family:${JSON.stringify(ALIAS)};src:${sources};font-weight:100 900;font-style:normal;font-display:swap;unicode-range:${ARABIC_RANGES}}`,
		`body{--dsw-font-family:${JSON.stringify(ALIAS)},var(--dsh-font-family-text,var(--dsh-font-family-text-default)),var(--dsh-font-family-text-default)!important}`,
	].join('\n')
}

/**
 * The Settings schema, when the schema package resolves.
 *
 * The DSH runtime resolves its own packages for profile-installed plugins, but
 * that machinery varies between releases and hosts; a published plugin should
 * degrade to "no Settings form" rather than fail to load. Dynamic import keeps
 * that decision at runtime.
 */
let z = null
try {
	const loaded = await import('@deepseek-ai/schemastery')
	z = loaded.default ?? loaded
} catch (error) {
	console.warn('[dsh-persian] schema package unavailable, Settings form disabled:', error && error.message)
}

/** Volatile field name inside the settings section. */
export const FAMILY_FIELD = 'family'

/** Schemastery object for the row, or `undefined` when the schema package is missing. */
export const Config = z === null ? undefined : (() => {
	const family = z.string().default('')
		.description('Comma-separated Persian font families in preference order. Empty selects the built-in cross-platform list.')
	return z.object({
		[FAMILY_FIELD]: typeof family.volatile === 'function' ? family.volatile() : family,
	})
})()

/**
 * Read the current preference, whether or not the field is volatile.
 * @param config - validated plugin config.
 * @returns the stored family list.
 */
function currentFamily(config) {
	if (config === null || typeof config !== 'object') return ''
	const field = config[FAMILY_FIELD]
	if (field !== null && typeof field === 'object' && typeof field.get === 'function') return field.get()
	return typeof field === 'string' ? field : ''
}

/**
 * Register the Settings form and the pre-paint stylesheet.
 * @param ctx - Host plugin context.
 * @param config - validated plugin config.
 */
export function apply(ctx, config) {
	ctx.inject(['settings'], (child) => {
		child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'dsh-persian: settings presentation')
	})

	try {
		ctx.on('webserver/index-inject', (table) => {
			const css = fontCss(currentFamily(config))
			if (css !== '') table.push({ kind: 'style', text: css })
		}, { prepend: true })
	} catch {
		// A Host without the web server still serves the client bundle; the
		// stylesheet then arrives with the client module instead of the shell.
	}
}
