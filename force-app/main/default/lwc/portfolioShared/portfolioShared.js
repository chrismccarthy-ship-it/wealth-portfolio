/**
 * portfolioShared — helpers used by the four portfolio section components.
 * (Service module: no template. Styles live in c/portfolioStyles.)
 */

/** Use the object passed by a parent, else the JSON from App Builder, else the fallback. */
export function resolveData(dataObject, sourceJson, fallback) {
    if (dataObject) return dataObject;
    if (sourceJson && String(sourceJson).trim()) {
        try {
            return JSON.parse(sourceJson);
        } catch (e) {
            return { error: 'The Data (JSON) property is not valid JSON: ' + e.message };
        }
    }
    return fallback;
}

/** "a, b ,c" -> Set{'a','b','c'} (lower-cased) */
export function parseList(text) {
    const out = new Set();
    String(text || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .forEach((s) => out.add(s));
    return out;
}

/** "dayGain=Today; cash=Cash balance" -> { daygain: 'Today', cash: 'Cash balance' } */
export function parsePairs(text) {
    const out = {};
    String(text || '')
        .split(';')
        .forEach((pair) => {
            const i = pair.indexOf('=');
            if (i > 0) {
                const k = pair.slice(0, i).trim().toLowerCase();
                const v = pair.slice(i + 1).trim();
                if (k && v) out[k] = v;
            }
        });
    return out;
}

/** Label for a field key: the admin's override if there is one, else the default. */
export function labelFor(overrides, key, fallback) {
    const o = overrides[String(key || '').toLowerCase()];
    return o || fallback;
}

export function isHidden(hiddenSet, key) {
    return hiddenSet.has(String(key || '').toLowerCase());
}

function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function fmtCurrency(value, currencyCode, digits) {
    const n = num(value);
    if (n === null) return '—';
    const d = digits === undefined ? 2 : digits;
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency: currencyCode || 'USD',
            minimumFractionDigits: d,
            maximumFractionDigits: d
        }).format(n);
    } catch (e) {
        return n.toFixed(d);
    }
}

export function fmtNumber(value, digits) {
    const n = num(value);
    if (n === null) return '—';
    const d = digits === undefined ? 2 : digits;
    return new Intl.NumberFormat(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

/** +1.25 / -3.10 — sign always shown except for zero */
export function fmtSignedNumber(value, digits) {
    const n = num(value);
    if (n === null) return '—';
    const s = fmtNumber(Math.abs(n), digits);
    return n > 0 ? '+' + s : n < 0 ? '-' + s : s;
}

export function fmtPct(value, digits) {
    const n = num(value);
    if (n === null) return '—';
    return fmtNumber(n, digits === undefined ? 2 : digits) + '%';
}

export function fmtSignedPct(value, digits) {
    const n = num(value);
    if (n === null) return '—';
    return fmtSignedNumber(n, digits === undefined ? 2 : digits) + '%';
}

/** CSS class for gains and losses. Zero and non-numbers stay neutral. */
export function toneClass(value) {
    const n = num(value);
    if (n === null || n === 0) return '';
    return n > 0 ? 'pf-tone--up' : 'pf-tone--down';
}
