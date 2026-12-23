'use strict';
'require baseclass';
'require fs';
'require tools.prng as random';
'require statistics.rrdtool as rrdtool';

const SVG_NS = 'http://www.w3.org/2000/svg';
let styleInjected = false;
const defCache = {};

function injectStyles() {
	if (styleInjected || document.getElementById('rrd-svgchart-style'))
		return;
	styleInjected = true;
	const style = document.createElement('style');
	style.id = 'rrd-svgchart-style';
	style.textContent = `
.rrd-chart-card {
	background: var(--background-color-high, #fff);
	border: 1px solid var(--border-color-medium, #d8d8d8);
	border-radius: 6px;
	margin: 0 auto 16px auto;
	padding: 12px 14px 10px 14px;
	text-align: left;
	box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
	max-width: 100%;
	box-sizing: border-box;
}
.rrd-chart-header {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 6px;
	flex-wrap: wrap;
}
.rrd-chart-header.is-collapsible {
	cursor: pointer;
	user-select: none;
	-webkit-user-select: none;
}
.rrd-chart-header.is-collapsible:hover .rrd-chart-title {
	color: var(--primary-color-high, #1976d2);
}
.rrd-chart-card.is-collapsed {
	padding: 8px 14px;
}
.rrd-chart-card.is-collapsed .rrd-chart-header {
	margin-bottom: 0;
}
.rrd-chart-card.is-collapsed .rrd-chart-body {
	display: none;
}
.rrd-chart-chevron {
	display: inline-block;
	width: 14px;
	font-size: 11px;
	color: var(--text-color-medium, #777);
}
.rrd-chart-title {
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	font-size: 13.5px;
	font-weight: 600;
	color: var(--text-color-highest, #111);
	margin: 0;
	display: inline-flex;
	align-items: center;
	gap: 4px;
}
.rrd-chart-meta {
	font-family: var(--font-mono, ui-monospace, monospace);
	font-size: 11px;
	color: var(--text-color-medium, #777);
	white-space: nowrap;
}
.rrd-svg-wrap {
	position: relative;
	width: 100%;
	user-select: none;
	-webkit-user-select: none;
	touch-action: pan-y;
}
.rrd-svg-wrap > svg {
	display: block;
	width: 100%;
	height: auto;
	overflow: visible;
	background: transparent !important;
}
.rrd-grid-line {
	stroke: var(--border-color-low, #e6e6e6);
	stroke-width: 1;
	shape-rendering: crispEdges;
}
.rrd-grid-line.dashed {
	stroke-dasharray: 2, 3;
}
.rrd-zero-line {
	stroke: var(--border-color-high, #b0b0b0);
	stroke-width: 1;
	shape-rendering: crispEdges;
}
.rrd-axis-text {
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	font-size: 11px;
	fill: var(--text-color-medium, #666);
}
.rrd-axis-vlabel {
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	font-size: 11px;
	font-weight: 500;
	fill: var(--text-color-medium, #666);
}
.rrd-crosshair {
	stroke: var(--text-color-medium, #888);
	stroke-width: 1;
	stroke-dasharray: 3, 2;
	pointer-events: none;
}
.rrd-hover-dot {
	stroke: var(--background-color-high, #fff);
	stroke-width: 1.5;
	pointer-events: none;
}
.rrd-tooltip {
	position: absolute;
	top: 8px;
	z-index: 20;
	pointer-events: none;
	background: var(--background-color-high, #fff);
	border: 1px solid var(--border-color-high, #ccc);
	border-radius: 5px;
	padding: 6px 9px;
	box-shadow: 0 3px 10px rgba(0, 0, 0, 0.16);
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	font-size: 11.5px;
	color: var(--text-color-highest, #111);
	min-width: 145px;
	max-width: 280px;
	display: none;
}
.rrd-tooltip-time {
	font-family: var(--font-mono, ui-monospace, monospace);
	font-size: 11px;
	font-weight: 600;
	color: var(--text-color-high, #333);
	border-bottom: 1px solid var(--border-color-low, #eee);
	padding-bottom: 3px;
	margin-bottom: 4px;
}
.rrd-tooltip-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	line-height: 1.45;
}
.rrd-tooltip-name {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	color: var(--text-color-high, #333);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.rrd-tooltip-val {
	font-family: var(--font-mono, ui-monospace, monospace);
	font-weight: 600;
	color: var(--text-color-highest, #111);
	white-space: nowrap;
}
.rrd-swatch {
	display: inline-block;
	width: 9px;
	height: 9px;
	border-radius: 2px;
	flex-shrink: 0;
}
.rrd-legend-table {
	width: 100%;
	border-collapse: collapse;
	margin-top: 8px;
	font-family: var(--font-mono, ui-monospace, monospace);
	font-size: 11.5px;
	color: var(--text-color-high, #333);
}
.rrd-legend-table th {
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	font-size: 10.5px;
	font-weight: 600;
	text-transform: uppercase;
	letter-spacing: 0.03em;
	color: var(--text-color-medium, #777);
	padding: 2px 6px 4px 6px;
	border-bottom: 1px solid var(--border-color-low, #e6e6e6);
	text-align: right;
	white-space: nowrap;
}
.rrd-legend-table th:first-child {
	text-align: left;
	padding-left: 2px;
}
.rrd-legend-table td {
	padding: 3px 6px;
	text-align: right;
	white-space: nowrap;
	border-bottom: 1px solid var(--border-color-low, rgba(128,128,128,0.1));
}
.rrd-legend-table tr:last-child td {
	border-bottom: none;
}
.rrd-legend-table td:first-child {
	text-align: left;
	padding-left: 2px;
	font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
	width: 100%;
}
.rrd-legend-row {
	cursor: pointer;
	transition: opacity 0.15s ease;
}
.rrd-legend-row:hover {
	background: var(--background-color-medium, rgba(128,128,128,0.06));
}
.rrd-legend-row.is-hidden {
	opacity: 0.4;
}
.rrd-legend-row.is-hidden .rrd-legend-label {
	text-decoration: line-through;
}
.rrd-legend-label-wrap {
	display: inline-flex;
	align-items: center;
	gap: 6px;
}
.rrd-empty-msg {
	text-align: center;
	padding: 28px 12px;
	font-size: 12px;
	color: var(--text-color-medium, #777);
}
`;
	document.head.appendChild(style);
}

function subst(str, val) {
	return str.replace(/%(H|pn|pi|dt|di|ds)/g, function(m, p1) {
		switch (p1) {
			case 'H':  return val.host || '';
			case 'pn': return val.plugin || '';
			case 'pi': return val.pinst || '';
			case 'dt': return val.dtype || '';
			case 'di': return val.dinst || '';
			case 'ds': return val.dsrc || '';
		}
	});
}

const SENSOR_FRIENDLY_NAMES = {
	'f10e4078.thermal-virtual-0': 'CPU (Armada 385)',
	'nct7802-i2c-0-28': 'Board (NCT7802)',
	'f1072004mdiomii00-mdio-0': 'WAN1 PHY (eth1)',
	'f1072004mdiomii01-mdio-1': 'WAN2 PHY (eth2)',
	'mv88e6xxx004-mdio-4': 'LAN1 Switch PHY',
	'mv88e6xxx003-mdio-3': 'LAN2 Switch PHY',
	'mv88e6xxx002-mdio-2': 'LAN3 Switch PHY',
	'mv88e6xxx001-mdio-1': 'LAN4 Switch PHY',
	'mv88e6xxx000-mdio-0': 'LAN5 Switch PHY'
};

function friendlyTitle(host, plugin, pinst, dtype, dinst, fallbackTitle) {
	if (plugin === 'thermal' && pinst === 'thermal_zone0')
		return 'CPU Temperature (Armada 385)';
	if (plugin !== 'sensors')
		return fallbackTitle;
	const dev = SENSOR_FRIENDLY_NAMES[pinst];
	if (!dev)
		return fallbackTitle;
	if (dtype === 'temperature')
		return '%s Temperature'.format(dev);
	if (dtype === 'voltage')
		return '%s Voltage (%s)'.format(dev, dinst);
	if (dtype === 'fanspeed') {
		const m = String(dinst || '').match(/^fan(\d+)$/i);
		return '%s Fan %s'.format(dev, m ? m[1] : dinst);
	}
	return '%s - %s'.format(dev, dinst || dtype);
}

function i18nTitle(host, plugin, pinst, dtype, dinst, user_title) {
	const title = user_title || 'p=%s/pi=%s/dt=%s/di=%s'.format(plugin, pinst || '(nil)', dtype || '(nil)', dinst || '(nil)');
	const raw = subst(title, { host: host, plugin: plugin, pinst: pinst, dtype: dtype, dinst: dinst });
	const resolved = friendlyTitle(host, plugin, pinst, dtype, dinst, raw);
	const prefix = host ? (host + ': ') : '';
	return (prefix && resolved.indexOf(prefix) === 0) ? resolved.slice(prefix.length) : resolved;
}

function i18nLabel(host, plugin, pinst, dtype, dinst, user_label) {
	const label = user_label || 'dt=%s/%di=%s'.format(dtype || '(nil)', dinst || '(nil)');
	return subst(label, { host: host, plugin: plugin, pinst: pinst, dtype: dtype, dinst: dinst });
}

function i18nDs(host, source) {
	const label = source.title || 'dt=%s/di=%s/ds=%s'.format(source.type || '(nil)', source.instance || '(nil)', source.ds || '(nil)');
	return subst(label, { host: host, dtype: source.type, dinst: source.instance, dsrc: source.ds });
}

const DEFINED_COLORS = [
	'e6194b', 'f58230', 'd4a017', '3cb44b',
	'06b6d4', '2563eb', '4f46e5', 'aa6e28'
];

function randomColor() {
	const r = random.get(255);
	const g = random.get(255);
	let min = 0, max = 255;
	if (r + g < 255)
		min = 255 - r - g;
	else
		max = 511 - r - g;
	const b = min + Math.floor(random.get() * (max - min));
	return '%02x%02x%02x'.format(r, g, b);
}

function isDarkMode() {
	return document.documentElement.getAttribute('data-darkmode') === 'true';
}

/* Map harsh RRD 1.0 primary hex codes to eye-friendly light/dark equivalents */
const PALETTE_LIGHT = {
	'00ff00': '#16a34a',
	'00e000': '#16a34a',
	'0000ff': '#2563eb',
	'ff0000': '#dc2626',
	'ff00ff': '#c026d3',
	'a000a0': '#9333ea',
	'ffb000': '#d97706',
	'ff6600': '#ea580c',
	'ff5500': '#ea580c',
	'ffaa00': '#d97706',
	'ffffff': '#94a3b8',
	'000000': '#334155'
};

const PALETTE_DARK = {
	'00ff00': '#22c55e',
	'00e000': '#22c55e',
	'0000ff': '#60a5fa',
	'ff0000': '#f87171',
	'ff00ff': '#e879f9',
	'a000a0': '#c084fc',
	'ffb000': '#fbbf24',
	'ff6600': '#fb923c',
	'ff5500': '#fb923c',
	'ffaa00': '#fbbf24',
	'ffffff': '#94a3b8',
	'000000': '#cbd5e1'
};

function resolveColor(hex) {
	if (!hex)
		return '#2563eb';
	const clean = String(hex).replace(/^#/, '').toLowerCase();
	const dark = isDarkMode();
	const table = dark ? PALETTE_DARK : PALETTE_LIGHT;
	if (table[clean])
		return table[clean];
	if (/^[0-9a-f]{6}$/.test(clean)) {
		const r = parseInt(clean.slice(0, 2), 16);
		const g = parseInt(clean.slice(2, 4), 16);
		const b = parseInt(clean.slice(4, 6), 16);
		const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
		if (dark && lum < 0.22)
			return '#%02x%02x%02x'.format(Math.min(255, r + 90), Math.min(255, g + 90), Math.min(255, b + 90));
		if (!dark && lum > 0.90)
			return '#94a3b8';
		return '#' + clean;
	}
	return hex;
}

function hexToRgba(color, alpha) {
	const clean = String(color).replace(/^#/, '');
	if (/^[0-9a-fA-F]{6}$/.test(clean)) {
		const r = parseInt(clean.slice(0, 2), 16);
		const g = parseInt(clean.slice(2, 4), 16);
		const b = parseInt(clean.slice(4, 6), 16);
		return 'rgba(%d,%d,%d,%.3f)'.format(r, g, b, alpha);
	}
	return color;
}

const SI_POS = ['', 'k', 'M', 'G', 'T', 'P'];
const SI_NEG = ['', 'm', '\xb5', 'n', 'p'];

function scaleSI(val) {
	const abs = Math.abs(val);
	if (abs === 0)
		return { scaled: 0, prefix: '' };
	if (abs >= 1000) {
		let idx = 0;
		let v = val;
		while (Math.abs(v) >= 1000 && idx < SI_POS.length - 1) {
			v /= 1000;
			idx++;
		}
		return { scaled: v, prefix: SI_POS[idx] };
	}
	if (abs < 1 && abs >= 1e-12) {
		let idx = 0;
		let v = val;
		while (Math.abs(v) < 1 && idx < SI_NEG.length - 1) {
			v *= 1000;
			idx++;
		}
		return { scaled: v, prefix: SI_NEG[idx] };
	}
	return { scaled: val, prefix: '' };
}

function parseNumberFormat(fmt, unitsExp) {
	const def = { decimals: 1, useSI: unitsExp !== '0', suffix: '' };
	if (!fmt)
		return def;
	const m = String(fmt).match(/%\d*(?:\.(\d+))?l?f(%s)?(.*)/);
	if (!m)
		return def;
	const decimals = (m[1] != null) ? parseInt(m[1], 10) : 0;
	const hasSI = Boolean(m[2]);
	const suffix = (m[3] || '').replace(/%%/g, '%');
	return {
		decimals: decimals,
		useSI: hasSI,
		suffix: suffix
	};
}

function formatValue(val, fmtSpec) {
	if (val == null || !isFinite(val))
		return '—';
	if (fmtSpec.useSI) {
		const { scaled, prefix } = scaleSI(val);
		const dec = (prefix === '' && Math.abs(scaled) >= 100) ? Math.min(fmtSpec.decimals, 1) : fmtSpec.decimals;
		return scaled.toFixed(dec) + (prefix ? ' ' + prefix : '') + fmtSpec.suffix;
	}
	return val.toFixed(fmtSpec.decimals) + fmtSpec.suffix;
}

function formatTotal(val, vlabel) {
	if (val == null || !isFinite(val))
		return '—';
	const { scaled, prefix } = scaleSI(val);
	let unit = '';
	if (vlabel && /byte/i.test(vlabel))
		unit = 'B';
	else if (vlabel && /packet/i.test(vlabel))
		unit = 'pkt';
	else if (vlabel && /bit/i.test(vlabel))
		unit = 'b';
	return scaled.toFixed(1) + ' ' + prefix + unit;
}

function formatAxisTick(val, useSI, decimalsHint) {
	if (Math.abs(val) < 1e-12)
		return '0';
	if (useSI) {
		const { scaled, prefix } = scaleSI(val);
		const rounded = Math.abs(scaled - Math.round(scaled)) < 1e-6
			? String(Math.round(scaled))
			: scaled.toFixed(Math.abs(scaled) < 10 ? 1 : 0).replace(/\.0$/, '');
		return rounded + prefix;
	}
	const dec = decimalsHint != null ? decimalsHint : (Math.abs(val) < 1 ? 2 : (Math.abs(val) < 10 ? 1 : 0));
	return val.toFixed(dec).replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
}

function formatTimeTick(ts, spanSec) {
	const d = new Date(ts * 1000);
	const pad = n => (n < 10 ? '0' + n : String(n));
	if (spanSec <= 90000) {
		return pad(d.getHours()) + ':' + pad(d.getMinutes());
	}
	if (spanSec <= 700000) {
		const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
		return days[d.getDay()] + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
	}
	return pad(d.getMonth() + 1) + '/' + pad(d.getDate());
}

function formatTooltipTime(ts) {
	const d = new Date(ts * 1000);
	const pad = n => (n < 10 ? '0' + n : String(n));
	return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
		' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function formatStep(sec) {
	if (!sec || !isFinite(sec))
		return '';
	if (sec < 60)
		return sec + 's';
	if (sec < 3600)
		return Math.round(sec / 60) + 'm';
	if (sec < 86400)
		return (sec / 3600).toFixed(1).replace(/\.0$/, '') + 'h';
	return (sec / 86400).toFixed(1).replace(/\.0$/, '') + 'd';
}

function niceStep(range, targetTicks) {
	if (range <= 0 || !isFinite(range))
		return 1;
	const rough = range / Math.max(1, targetTicks);
	const mag = Math.pow(10, Math.floor(Math.log10(rough)));
	const norm = rough / mag;
	let step;
	if (norm <= 1.2) step = 1;
	else if (norm <= 2.2) step = 2;
	else if (norm <= 3.0) step = 2.5;
	else if (norm <= 5.5) step = 5;
	else step = 10;
	return step * mag;
}

function parseXportXml(xml) {
	const startM = xml.match(/<start>(\d+)<\/start>/);
	const stepM = xml.match(/<step>(\d+)<\/step>/);
	const endM = xml.match(/<end>(\d+)<\/end>/);
	const start = startM ? parseInt(startM[1], 10) : 0;
	const step = stepM ? parseInt(stepM[1], 10) : 15;
	const end = endM ? parseInt(endM[1], 10) : 0;

	const times = [];
	const rows = [];
	const rowRe = /<row><t>(\d+)<\/t>((?:<v>[^<]*<\/v>)+)<\/row>/g;
	const valRe = /<v>([^<]*)<\/v>/g;
	let rm;
	while ((rm = rowRe.exec(xml)) !== null) {
		const t = parseInt(rm[1], 10);
		const vals = [];
		let vm;
		valRe.lastIndex = 0;
		while ((vm = valRe.exec(rm[2])) !== null) {
			const n = parseFloat(vm[1]);
			vals.push(isFinite(n) ? n : null);
		}
		times.push(t);
		rows.push(vals);
	}
	return { start: start, step: step, end: end, times: times, rows: rows };
}

function svgEl(tag, attrs) {
	const el = document.createElementNS(SVG_NS, tag);
	if (attrs) {
		for (const k in attrs) {
			if (attrs[k] != null)
				el.setAttribute(k, String(attrs[k]));
		}
	}
	return el;
}

function createChartCard(spec, data, timespan) {
	injectStyles();

	const collapsible = Boolean(spec.collapsible);
	let collapsed = Boolean(collapsible && spec.defaultCollapsed);
	let currentTimespan = timespan;
	let rendered = false;

	const card = E('div', { 'class': 'rrd-chart-card' + (collapsed ? ' is-collapsed' : '') });
	const chevron = collapsible ? E('span', { 'class': 'rrd-chart-chevron' }, [collapsed ? '\u25b8' : '\u25be']) : null;
	const formatMeta = (ts, step) => {
		const base = ts + (step ? ' \xb7 ' + formatStep(step) + ' step' : '');
		if (!collapsible)
			return base;
		return base + (collapsed ? ' \xb7 Show' : ' \xb7 Hide');
	};
	const metaEl = E('div', { 'class': 'rrd-chart-meta' }, [formatMeta(timespan, data.step)]);
	const titleEl = E('div', { 'class': 'rrd-chart-title' }, chevron ? [chevron, spec.title] : [spec.title]);
	const header = E('div', {
		'class': 'rrd-chart-header' + (collapsible ? ' is-collapsible' : ''),
		'title': collapsible ? 'Click to expand or collapse' : null
	}, [titleEl, metaEl]);
	const svgWrap = E('div', { 'class': 'rrd-svg-wrap' });
	const tooltip = E('div', { 'class': 'rrd-tooltip' });
	const legendTable = E('table', { 'class': 'rrd-legend-table' });
	const body = E('div', { 'class': 'rrd-chart-body' }, [svgWrap, legendTable]);

	card.appendChild(header);
	card.appendChild(body);

	const hidden = spec.sources.map(() => false);
	const fmtSpec = parseNumberFormat(spec.number_format, spec.units_exponent);
	const hasTotal = spec.sources.some(s => s.total);
	const hasFlipped = spec.sources.some(s => s.flip);

	let currentData = data;
	let plotState = null;

	function computeStats(d) {
		const nSrc = spec.sources.length;
		const stats = [];
		for (let s = 0; s < nSrc; s++) {
			let min = Infinity, max = -Infinity, sum = 0, count = 0, last = null;
			for (let r = 0; r < d.rows.length; r++) {
				const v = d.rows[r][s];
				if (v != null && isFinite(v)) {
					if (v < min) min = v;
					if (v > max) max = v;
					sum += v;
					count++;
					last = v;
				}
			}
			stats.push({
				min: count ? min : null,
				avg: count ? (sum / count) : null,
				max: count ? max : null,
				last: last,
				total: count ? (sum * (d.step || 15)) : null
			});
		}
		return stats;
	}

	function computeSeriesGeometry(d) {
		const nRows = d.rows.length;
		const nSrc = spec.sources.length;
		const y0 = Array.from({ length: nSrc }, () => new Array(nRows));
		const y1 = Array.from({ length: nSrc }, () => new Array(nRows));

		let dataMin = Infinity;
		let dataMax = -Infinity;

		for (let r = 0; r < nRows; r++) {
			const row = d.rows[r];
			let posAcc = 0;
			let negAcc = 0;

			/* Stack non-overlay series from last to first (matches rrdtool.js painter order) */
			for (let s = nSrc - 1; s >= 0; s--) {
				const src = spec.sources[s];
				if (hidden[s]) {
					y0[s][r] = null;
					y1[s][r] = null;
					continue;
				}
				const v = row[s];
				if (src.overlay) {
					if (v == null) {
						y0[s][r] = null;
						y1[s][r] = null;
					}
					else {
						const pv = src.flip ? -v : v;
						y0[s][r] = 0;
						y1[s][r] = pv;
						if (pv < dataMin) dataMin = pv;
						if (pv > dataMax) dataMax = pv;
					}
				}
				else if (src.flip) {
					if (v == null) {
						y0[s][r] = null;
						y1[s][r] = null;
					}
					else {
						const b0 = -negAcc;
						const b1 = -(negAcc + v);
						negAcc += v;
						y0[s][r] = b0;
						y1[s][r] = b1;
						if (b1 < dataMin) dataMin = b1;
						if (b0 > dataMax) dataMax = b0;
					}
				}
				else {
					if (v == null) {
						y0[s][r] = null;
						y1[s][r] = null;
					}
					else {
						const b0 = posAcc;
						const b1 = posAcc + v;
						posAcc += v;
						y0[s][r] = b0;
						y1[s][r] = b1;
						if (b0 < dataMin) dataMin = b0;
						if (b1 > dataMax) dataMax = b1;
					}
				}
			}
		}

		if (!isFinite(dataMin) || !isFinite(dataMax)) {
			dataMin = 0;
			dataMax = 1;
		}

		let yMin = dataMin;
		let yMax = dataMax;

		if (spec.y_min != null && spec.y_min !== '') {
			yMin = Math.min(yMin, Number(spec.y_min));
		}
		if (spec.y_max != null && spec.y_max !== '') {
			yMax = Math.max(yMax, Number(spec.y_max));
		}

		if (!spec.alt_autoscale && spec.y_min == null && !hasFlipped && yMin > 0) {
			/* Include zero if range spans a large fraction of max; otherwise zoom nicely (e.g. sensors) */
			if (yMax > 0 && (yMax - yMin) / yMax > 0.45)
				yMin = 0;
		}
		if (hasFlipped) {
			if (yMin > 0) yMin = 0;
			if (yMax < 0) yMax = 0;
		}

		if (Math.abs(yMax - yMin) < 1e-9) {
			const pad = Math.max(Math.abs(yMax) * 0.1, 1);
			yMin = (spec.y_min != null && Number(spec.y_min) === 0 && yMax >= 0) ? 0 : yMin - pad;
			yMax = yMax + pad;
		}
		else {
			const span = yMax - yMin;
			if (spec.y_min == null || yMin < Number(spec.y_min))
				yMin -= (yMin === 0 ? 0 : span * 0.06);
			yMax += (yMax === 0 ? 0 : span * 0.08);
		}

		const tickStep = niceStep(yMax - yMin, 5);
		const niceMin = Math.floor(yMin / tickStep) * tickStep;
		const niceMax = Math.ceil(yMax / tickStep) * tickStep;

		const ticks = [];
		for (let v = niceMin; v <= niceMax + tickStep * 0.01; v += tickStep) {
			ticks.push(Math.abs(v) < tickStep * 1e-6 ? 0 : v);
		}

		return { y0: y0, y1: y1, yMin: niceMin, yMax: niceMax, ticks: ticks };
	}

	function renderLegend() {
		const stats = computeStats(currentData);
		const rows = [];
		const thead = E('thead', {}, [
			E('tr', {}, [
				E('th', {}, ['Series']),
				E('th', {}, ['Min']),
				E('th', {}, ['Avg']),
				E('th', {}, ['Max']),
				E('th', {}, ['Last']),
				...(hasTotal ? [E('th', {}, ['Total'])] : [])
			])
		]);

		for (let s = 0; s < spec.sources.length; s++) {
			const src = spec.sources[s];
			const st = stats[s];
			const color = resolveColor(src.color);
			const tr = E('tr', {
				'class': 'rrd-legend-row' + (hidden[s] ? ' is-hidden' : ''),
				'title': 'Click to toggle series',
				'click': (function(idx) {
					return function() {
						hidden[idx] = !hidden[idx];
						renderLegend();
						renderSvg();
					};
				})(s)
			}, [
				E('td', {}, [
					E('span', { 'class': 'rrd-legend-label-wrap' }, [
						E('span', { 'class': 'rrd-swatch', 'style': 'background:' + color }),
						E('span', { 'class': 'rrd-legend-label' }, [src.title])
					])
				]),
				E('td', {}, [formatValue(st.min, fmtSpec)]),
				E('td', {}, [formatValue(st.avg, fmtSpec)]),
				E('td', {}, [formatValue(st.max, fmtSpec)]),
				E('td', {}, [formatValue(st.last, fmtSpec)]),
				...(hasTotal ? [E('td', {}, [src.total ? formatTotal(st.total, spec.vlabel) : '—'])] : [])
			]);
			rows.push(tr);
		}

		legendTable.innerHTML = '';
		legendTable.appendChild(thead);
		legendTable.appendChild(E('tbody', {}, rows));
	}

	function renderSvg() {
		const containerW = svgWrap.clientWidth > 0
			? svgWrap.clientWidth
			: (card.clientWidth > 60 ? card.clientWidth - 28 : 720);
		const W = Math.max(300, Math.round(containerW));
		const cfgH = parseInt(rrdtool.opts.height, 10) || 150;
		const plotH = Math.max(210, cfgH > 150 ? cfgH : 210);

		const padTop = 10;
		const padRight = 14;
		const padBottom = 26;
		const padLeft = spec.vlabel ? 66 : 52;
		const H = plotH + padTop + padBottom;
		const plotW = Math.max(120, W - padLeft - padRight);

		const d = currentData;
		if (!d.times.length) {
			svgWrap.innerHTML = '';
			svgWrap.appendChild(E('div', { 'class': 'rrd-empty-msg' }, ['No data available in this timespan']));
			return;
		}

		const geom = computeSeriesGeometry(d);
		const tStart = d.times[0];
		const tEnd = d.times[d.times.length - 1];
		const tSpan = Math.max(1, tEnd - tStart);
		const ySpan = Math.max(1e-12, geom.yMax - geom.yMin);

		const xOf = t => padLeft + ((t - tStart) / tSpan) * plotW;
		const yOf = v => padTop + (1 - (v - geom.yMin) / ySpan) * plotH;

		const svg = svgEl('svg', {
			viewBox: `0 0 ${W} ${H}`,
			width: W,
			height: H
		});

		/* Clip path for curves */
		const clipId = 'clip-' + Math.random().toString(36).slice(2, 10);
		const defs = svgEl('defs');
		const clipPath = svgEl('clipPath', { id: clipId });
		clipPath.appendChild(svgEl('rect', { x: padLeft, y: padTop - 2, width: plotW, height: plotH + 4 }));
		defs.appendChild(clipPath);
		svg.appendChild(defs);

		/* Horizontal Y gridlines & tick labels */
		const useAxisSI = fmtSpec.useSI || (spec.units_exponent !== '0' && Math.max(Math.abs(geom.yMin), Math.abs(geom.yMax)) >= 1000);
		const tickStepSize = geom.ticks.length > 1 ? Math.abs(geom.ticks[1] - geom.ticks[0]) : 1;
		const tickDecHint = tickStepSize < 0.1 ? 2 : (tickStepSize < 1 ? 1 : 0);

		for (const tv of geom.ticks) {
			const py = Math.round(yOf(tv)) + 0.5;
			if (py < padTop - 2 || py > padTop + plotH + 2)
				continue;
			const isZero = Math.abs(tv) < 1e-9;
			svg.appendChild(svgEl('line', {
				x1: padLeft,
				y1: py,
				x2: padLeft + plotW,
				y2: py,
				class: isZero ? 'rrd-zero-line' : 'rrd-grid-line dashed'
			}));
			const lbl = svgEl('text', {
				x: padLeft - 7,
				y: py + 3.5,
				'text-anchor': 'end',
				class: 'rrd-axis-text'
			});
			lbl.textContent = formatAxisTick(tv, useAxisSI, tickDecHint);
			svg.appendChild(lbl);
		}

		/* Vertical X gridlines & time labels */
		const xTickCount = Math.max(4, Math.min(10, Math.floor(plotW / 95)));
		const rawTimeStep = tSpan / xTickCount;
		const niceTimeSteps = [60, 120, 300, 600, 900, 1200, 1800, 3600, 7200, 10800, 14400, 21600, 43200, 86400, 172800, 604800, 1209600, 2592000];
		let xStep = niceTimeSteps[niceTimeSteps.length - 1];
		for (const cand of niceTimeSteps) {
			if (cand >= rawTimeStep) {
				xStep = cand;
				break;
			}
		}
		const firstTick = Math.ceil(tStart / xStep) * xStep;
		for (let ts = firstTick; ts <= tEnd; ts += xStep) {
			const px = Math.round(xOf(ts)) + 0.5;
			svg.appendChild(svgEl('line', {
				x1: px,
				y1: padTop,
				x2: px,
				y2: padTop + plotH,
				class: 'rrd-grid-line dashed'
			}));
			const lbl = svgEl('text', {
				x: px,
				y: padTop + plotH + 16,
				'text-anchor': 'middle',
				class: 'rrd-axis-text'
			});
			lbl.textContent = formatTimeTick(ts, tSpan);
			svg.appendChild(lbl);
		}

		/* Plot frame axes (left & bottom) */
		svg.appendChild(svgEl('line', {
			x1: padLeft + 0.5, y1: padTop, x2: padLeft + 0.5, y2: padTop + plotH,
			class: 'rrd-grid-line'
		}));
		svg.appendChild(svgEl('line', {
			x1: padLeft, y1: padTop + plotH + 0.5, x2: padLeft + plotW, y2: padTop + plotH + 0.5,
			class: 'rrd-grid-line'
		}));

		/* Vertical axis label */
		if (spec.vlabel) {
			const vlbl = svgEl('text', {
				x: 13,
				y: padTop + plotH / 2,
				transform: `rotate(-90 13 ${padTop + plotH / 2})`,
				'text-anchor': 'middle',
				class: 'rrd-axis-vlabel'
			});
			vlbl.textContent = spec.vlabel;
			svg.appendChild(vlbl);
		}

		/* Data series group */
		const dataGroup = svgEl('g', { 'clip-path': `url(#${clipId})` });
		const nSrc = spec.sources.length;
		const resolvedColors = spec.sources.map(s => resolveColor(s.color));

		/* Pass 1: Area fills */
		for (let s = 0; s < nSrc; s++) {
			const src = spec.sources[s];
			if (hidden[s] || src.noarea)
				continue;
			const sy0 = geom.y0[s];
			const sy1 = geom.y1[s];
			let dPath = '';
			let segTop = [];
			let segBot = [];

			const flushSeg = () => {
				if (segTop.length >= 2) {
					dPath += 'M' + segTop[0][0].toFixed(1) + ',' + segTop[0][1].toFixed(1);
					for (let k = 1; k < segTop.length; k++)
						dPath += 'L' + segTop[k][0].toFixed(1) + ',' + segTop[k][1].toFixed(1);
					for (let k = segBot.length - 1; k >= 0; k--)
						dPath += 'L' + segBot[k][0].toFixed(1) + ',' + segBot[k][1].toFixed(1);
					dPath += 'Z';
				}
				segTop = [];
				segBot = [];
			};

			for (let r = 0; r < d.times.length; r++) {
				if (sy1[r] == null || sy0[r] == null) {
					flushSeg();
					continue;
				}
				const px = xOf(d.times[r]);
				segTop.push([px, yOf(sy1[r])]);
				segBot.push([px, yOf(sy0[r])]);
			}
			flushSeg();

			if (dPath) {
				const opacity = src.overlay ? 0.18 : 0.30;
				dataGroup.appendChild(svgEl('path', {
					d: dPath,
					fill: hexToRgba(resolvedColors[s], opacity),
					stroke: 'none'
				}));
			}
		}

		/* Pass 2: Crisp stroke lines */
		for (let s = 0; s < nSrc; s++) {
			const src = spec.sources[s];
			if (hidden[s])
				continue;
			const sy1 = geom.y1[s];
			let dPath = '';
			let inSeg = false;

			for (let r = 0; r < d.times.length; r++) {
				if (sy1[r] == null) {
					inSeg = false;
					continue;
				}
				const px = xOf(d.times[r]).toFixed(1);
				const py = yOf(sy1[r]).toFixed(1);
				dPath += (inSeg ? 'L' : 'M') + px + ',' + py;
				inSeg = true;
			}

			if (dPath) {
				dataGroup.appendChild(svgEl('path', {
					d: dPath,
					fill: 'none',
					stroke: resolvedColors[s],
					'stroke-width': src.width || (src.noarea ? 1.85 : 1.5),
					'stroke-linejoin': 'round',
					'stroke-linecap': 'round'
				}));
			}
		}

		svg.appendChild(dataGroup);

		/* Interactive crosshair & hover dots */
		const crosshair = svgEl('line', {
			x1: padLeft, y1: padTop, x2: padLeft, y2: padTop + plotH,
			class: 'rrd-crosshair',
			display: 'none'
		});
		svg.appendChild(crosshair);

		const dots = spec.sources.map((src, s) => {
			const dot = svgEl('circle', {
				r: 3.5,
				fill: resolvedColors[s],
				class: 'rrd-hover-dot',
				display: 'none'
			});
			svg.appendChild(dot);
			return dot;
		});

		const overlay = svgEl('rect', {
			x: padLeft,
			y: padTop,
			width: plotW,
			height: plotH,
			fill: 'transparent',
			cursor: 'crosshair'
		});
		svg.appendChild(overlay);

		function updateHover(clientX) {
			const rect = svg.getBoundingClientRect();
			const relX = clientX - rect.left;
			const frac = Math.max(0, Math.min(1, (relX - padLeft) / plotW));
			const targetT = tStart + frac * tSpan;

			/* Binary search nearest timestamp */
			let lo = 0, hi = d.times.length - 1;
			while (lo < hi) {
				const mid = (lo + hi) >> 1;
				if (d.times[mid] < targetT) lo = mid + 1;
				else hi = mid;
			}
			let idx = lo;
			if (idx > 0 && Math.abs(d.times[idx - 1] - targetT) < Math.abs(d.times[idx] - targetT))
				idx--;

			const px = xOf(d.times[idx]);
			crosshair.setAttribute('x1', px.toFixed(1));
			crosshair.setAttribute('x2', px.toFixed(1));
			crosshair.removeAttribute('display');

			const tipRows = [
				E('div', { 'class': 'rrd-tooltip-time' }, [formatTooltipTime(d.times[idx])])
			];

			for (let s = 0; s < nSrc; s++) {
				const val = d.rows[idx][s];
				const pyVal = geom.y1[s][idx];
				if (hidden[s] || val == null || pyVal == null) {
					dots[s].setAttribute('display', 'none');
					continue;
				}
				dots[s].setAttribute('cx', px.toFixed(1));
				dots[s].setAttribute('cy', yOf(pyVal).toFixed(1));
				dots[s].removeAttribute('display');

				tipRows.push(E('div', { 'class': 'rrd-tooltip-row' }, [
					E('span', { 'class': 'rrd-tooltip-name' }, [
						E('span', { 'class': 'rrd-swatch', 'style': 'background:' + resolvedColors[s] }),
						spec.sources[s].title
					]),
					E('span', { 'class': 'rrd-tooltip-val' }, [formatValue(val, fmtSpec)])
				]));
			}

			tooltip.innerHTML = '';
			for (const r of tipRows)
				tooltip.appendChild(r);
			tooltip.style.display = 'block';

			const tipW = tooltip.offsetWidth || 180;
			if (px + 14 + tipW <= W - 4) {
				tooltip.style.left = Math.round(px + 14) + 'px';
				tooltip.style.right = 'auto';
			}
			else {
				tooltip.style.left = Math.max(4, Math.round(px - tipW - 14)) + 'px';
				tooltip.style.right = 'auto';
			}
		}

		function hideHover() {
			crosshair.setAttribute('display', 'none');
			for (const dot of dots)
				dot.setAttribute('display', 'none');
			tooltip.style.display = 'none';
		}

		overlay.addEventListener('mousemove', ev => updateHover(ev.clientX));
		overlay.addEventListener('mouseleave', hideHover);
		overlay.addEventListener('touchmove', ev => {
			if (ev.touches && ev.touches.length)
				updateHover(ev.touches[0].clientX);
		}, { passive: true });
		overlay.addEventListener('touchend', hideHover);

		svgWrap.innerHTML = '';
		svgWrap.appendChild(svg);
		svgWrap.appendChild(tooltip);
		plotState = { W: W };
	}

	if (!collapsed) {
		renderLegend();
		renderSvg();
		rendered = true;
	}

	if (collapsible) {
		header.addEventListener('click', () => {
			collapsed = !collapsed;
			card.classList.toggle('is-collapsed', collapsed);
			chevron.textContent = collapsed ? '\u25b8' : '\u25be';
			metaEl.textContent = formatMeta(currentTimespan, currentData.step);
			if (!collapsed) {
				renderLegend();
				renderSvg();
				rendered = true;
			}
		});
	}

	/* Auto-relayout on resize or when tab becomes visible */
	if (typeof ResizeObserver === 'function') {
		const ro = new ResizeObserver(() => {
			if (collapsed)
				return;
			const w = Math.round(svgWrap.clientWidth || 0);
			if (w >= 200 && (!plotState || Math.abs(plotState.W - w) > 2))
				renderSvg();
		});
		ro.observe(svgWrap);
		card._rrdObserver = ro;
	}

	card._rrdCollapsible = collapsible;
	card._rrdRelayout = function() {
		if (!collapsed)
			renderSvg();
	};
	card._rrdUpdate = function(newData, newTimespan) {
		currentData = newData;
		currentTimespan = newTimespan;
		metaEl.textContent = formatMeta(newTimespan, newData.step);
		if (!collapsed) {
			renderLegend();
			renderSvg();
			rendered = true;
		}
		else {
			rendered = false;
		}
	};

	return card;
}

return baseclass.extend({
	_loadDef(plugin) {
		if (!defCache[plugin]) {
			defCache[plugin] = L.require('statistics.rrdtool.definitions.' + plugin).catch(() => null);
		}
		return defCache[plugin];
	},

	_buildSpecs(opts, host, plugin, plugin_instance, dtype) {
		const specs = [];
		const _sources = [];
		random.seed(sfh([plugin, plugin_instance || '', dtype || ''].join('.')));

		const data_types = dtype ? [dtype] : (opts.data.types || []);
		if (!(dtype || opts.data.types)) {
			if (L.isObject(opts.data.instances))
				data_types.push.apply(data_types, Object.keys(opts.data.instances));
			else if (L.isObject(opts.data.sources))
				data_types.push.apply(data_types, Object.keys(opts.data.sources));
		}

		for (const dt of data_types) {
			const availInst = rrdtool.dataInstances(host, plugin, plugin_instance, dt);
			let data_instances;
			if (!opts.per_instance) {
				if (L.isObject(opts.data.instances) && Array.isArray(opts.data.instances[dt])) {
					data_instances = opts.data.instances[dt].filter(di =>
						availInst.length === 0 || availInst.indexOf(di) !== -1
					);
				}
				else {
					data_instances = availInst;
				}
			}
			if (!Array.isArray(data_instances) || data_instances.length === 0)
				data_instances = [''];

			for (const di of data_instances) {
				let dname = dt;
				if (di.length)
					dname += '_' + di;
				let data_sources = ['value'];
				if (L.isObject(opts.data.sources)) {
					if (Array.isArray(opts.data.sources[dname]))
						data_sources = opts.data.sources[dname];
					else if (Array.isArray(opts.data.sources[dt]))
						data_sources = opts.data.sources[dt];
				}
				for (const ds of data_sources) {
					const dsname = dt + '_' + di.replace(/\W/g, '_') + '_' + ds;
					const altname = dt + '__' + ds;
					let dopts = {};
					if (L.isObject(opts.data.options)) {
						if (L.isObject(opts.data.options[dsname]))
							dopts = opts.data.options[dsname];
						else if (L.isObject(opts.data.options[altname]))
							dopts = opts.data.options[altname];
						else if (L.isObject(opts.data.options[dname]))
							dopts = opts.data.options[dname];
						else if (L.isObject(opts.data.options[dt]))
							dopts = opts.data.options[dt];
					}
					const isInterface = (plugin === 'interface');
					const source = {
						rrd: dopts.rrd || rrdtool.mkrrdpath(host, plugin, plugin_instance, dt, di),
						explicitRrd: Boolean(dopts.rrd),
						color: dopts.color || DEFINED_COLORS[_sources.length % DEFINED_COLORS.length],
						flip: isInterface ? false : (dopts.flip || false),
						total: dopts.total || false,
						overlay: isInterface ? true : (dopts.overlay || false),
						transform_rpn: dopts.transform_rpn || '0,+',
						noarea: dopts.noarea || false,
						noavg: dopts.noavg || false,
						title: dopts.title || null,
						width: dopts.width || null,
						weight: dopts.weight || (dopts.negweight ? -+di : null) || (dopts.posweight ? +di : null) || null,
						ds: ds,
						type: dt,
						instance: di,
						index: _sources.length + 1
					};
					_sources.push(source);
				}
			}
		}

		if (!_sources.length)
			return specs;

		let instances = [''];
		if (opts.per_instance) {
			instances = rrdtool.dataInstances(host, plugin, plugin_instance, _sources[0].type);
			if (!instances.length)
				return specs;
		}

		for (const inst of instances) {
			const cloned = _sources.map(src => {
				const c = Object.assign({}, src);
				if (opts.per_instance) {
					c.instance = inst;
					if (!c.explicitRrd)
						c.rrd = rrdtool.mkrrdpath(host, plugin, plugin_instance, c.type, inst);
				}
				c.title = i18nDs(host, c);
				return c;
			});

			cloned.sort((a, b) => {
				const x = a.weight || a.index || 0;
				const y = b.weight || b.index || 0;
				return (+x) - (+y);
			});

			if (opts.ordercolor) {
				for (let j = 0; j < cloned.length; j++)
					cloned[j].color = DEFINED_COLORS[j % DEFINED_COLORS.length];
			}

			let vlabel = i18nLabel(host, plugin, plugin_instance, cloned[0].type, inst, opts.vlabel);
			if (plugin === 'memory' && vlabel === 'MB')
				vlabel = 'Bytes';

			const isPackets = (plugin === 'interface' && cloned.some(s => s.type === 'if_packets'));

			specs.push({
				title: i18nTitle(host, plugin, plugin_instance, cloned[0].type, inst, opts.title),
				vlabel: vlabel,
				y_min: (plugin === 'interface') ? '0' : opts.y_min,
				y_max: opts.y_max,
				units_exponent: opts.units_exponent,
				alt_autoscale: opts.alt_autoscale,
				alt_autoscale_max: opts.alt_autoscale_max,
				number_format: opts.number_format,
				totals_format: opts.totals_format,
				collapsible: isPackets,
				defaultCollapsed: isPackets,
				sources: cloned
			});
		}
		return specs;
	},

	_xport(spec, timespan, cache) {
		const cmdline = [
			'xport', '-m', '1440',
			'-s', 'NOW-%s'.format(timespan || rrdtool.opts.timespan),
			'-e', 'NOW-15'
		];
		for (let i = 0; i < spec.sources.length; i++) {
			const src = spec.sources[i];
			const vraw = 's' + i + 'r';
			const vval = 's' + i + 'v';
			cmdline.push(
				'DEF:%s=%s:%s:AVERAGE'.format(vraw, src.rrd, src.ds || 'value'),
				'CDEF:%s=%s,%s'.format(vval, vraw, src.transform_rpn || '0,+'),
				'XPORT:%s:s%d'.format(vval, i)
			);
		}
		const run = () => fs.exec_direct('/usr/bin/rrdtool', cmdline, 'text', true).then(parseXportXml);
		if (L.isObject(cache)) {
			const key = sfh(cmdline.join('\0'));
			if (!cache.hasOwnProperty(key))
				cache[key] = run();
			return cache[key];
		}
		return run();
	},

	fetch(plugin, plugin_instance, is_index, hostname, timespan, cache) {
		return this._loadDef(plugin).then(L.bind(function(def) {
			if (!def || typeof def.rrdargs !== 'function')
				return [];
			const optlist = rrdtool._forcelol(def.rrdargs(rrdtool, hostname, plugin, plugin_instance, null, is_index));
			const matrix = [];
			for (let i = 0; i < optlist.length; i++) {
				const opt = optlist[i];
				if (!is_index || !opt.detail) {
					matrix[i] = [];
					const specs = this._buildSpecs(opt, hostname, plugin, plugin_instance, null);
					for (let j = 0; j < specs.length; j++) {
						const spec = specs[j];
						if (plugin === 'sensors' && spec.sources.length && spec.sources.every(s => s.type === 'voltage'))
							continue;
						if (plugin === 'interface' && spec.sources.some(s => s.type === 'if_packets'))
							continue;
						matrix[i].push(this._xport(spec, timespan, cache).then(data => ({ spec: spec, data: data })));
					}
				}
			}
			const tasks = [];
			if (plugin === 'sensors') {
				for (let x = 0; x < matrix.length; x++) {
					if (!matrix[x])
						continue;
					for (let y = 0; y < matrix[x].length; y++) {
						if (matrix[x][y])
							tasks.push(matrix[x][y]);
					}
				}
			}
			else {
				let maxY = 0;
				for (let x = 0; x < matrix.length; x++) {
					if (matrix[x] && matrix[x].length > maxY)
						maxY = matrix[x].length;
				}
				for (let y = 0; y < maxY; y++) {
					for (let x = 0; x < matrix.length; x++) {
						if (matrix[x] && matrix[x][y])
							tasks.push(matrix[x][y]);
					}
				}
			}
			return Promise.all(tasks).then(items => items.filter(item => {
				if (plugin === 'sensors' && item.spec.sources.length) {
					if (item.spec.sources.every(s => s.type === 'voltage'))
						return false;
					if (item.spec.sources.every(s => s.type === 'fanspeed'))
						return item.data.rows.some(row => row.some(v => v != null && v > 0));
				}
				return true;
			}));
		}, this));
	},

	render(plugin, plugin_instance, is_index, hostname, timespan, cache) {
		return this.fetch(plugin, plugin_instance, is_index, hostname, timespan, cache).then(items =>
			items.map(item => createChartCard(item.spec, item.data, timespan))
		);
	},

	destroyAll(root) {
		if (!root)
			return;
		root.querySelectorAll('.rrd-chart-card').forEach(card => {
			if (card._rrdObserver) {
				card._rrdObserver.disconnect();
				card._rrdObserver = null;
			}
		});
	},

	relayoutAll(root) {
		if (!root)
			return;
		root.querySelectorAll('.rrd-chart-card').forEach(card => {
			if (typeof card._rrdRelayout === 'function')
				card._rrdRelayout();
		});
	}
});
