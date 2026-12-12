import { LightningElement, api } from 'lwc';
import {
    resolveData, parseList, parsePairs, labelFor, isHidden,
    fmtCurrency, fmtPct, fmtNumber, toneClass
} from 'c/portfolioShared';

const W = 300;
const H = 120;

/** Deterministic sample series so the card renders in App Builder before real data is wired. */
function sampleSeries(count, start, end, seed) {
    let s = seed;
    const pts = [];
    for (let i = 0; i < count; i++) {
        s = (s * 16807) % 2147483647;
        const t = i / (count - 1);
        const hump = Math.sin(t * Math.PI) * 14000;
        const noise = ((s % 1000) / 1000 - 0.5) * 5000;
        pts.push(Math.round((start + (end - start) * t + hump + noise) * 100) / 100);
    }
    pts[count - 1] = end;
    return pts;
}

function sampleRange(key, label, first, mid, last, count, start, seed) {
    const values = sampleSeries(count, start, 139108.7, seed);
    return {
        key,
        label,
        points: values.map((v, i) => ({
            label: i === 0 ? first : i === Math.floor(count / 2) ? mid : i === count - 1 ? last : '',
            value: v
        }))
    };
}

const SAMPLE = {
    asOf: 'Sample data · as of 7:02 AM ET',
    value: 139108.7,
    metrics: [
        { key: 'dayGain', label: "Day's gain/loss", value: 0, format: 'currency', signed: true },
        { key: 'totalGain', label: 'Total gain/loss', value: -345.7, format: 'currency', signed: true },
        { key: 'income', label: 'Estimated annual income', value: 1686.85, format: 'currency' },
        { key: 'cash', label: 'Cash & sweep funds', value: 3470, format: 'currency' }
    ],
    ranges: [
        sampleRange('YTD', 'YTD', 'Jan 2', 'Jun 24', 'Dec 10', 60, 134332, 7),
        sampleRange('1M', '1M', 'Nov 10', 'Nov 25', 'Dec 10', 22, 141900, 11),
        sampleRange('3M', '3M', 'Sep 10', 'Oct 25', 'Dec 10', 45, 146200, 23),
        sampleRange('1Y', '1Y', 'Dec 2025', 'Jun 2026', 'Dec 2026', 60, 129800, 31),
        sampleRange('MAX', 'Max', '2021', '2024', '2026', 60, 84500, 43)
    ]
};

export default class PortfolioValue extends LightningElement {
    // ── Names ──
    @api cardTitle = 'Portfolio value';
    @api headerLinkLabel = 'See all balances';
    @api headerLinkUrl;
    @api emptyMessage = 'No portfolio data to show.';
    /** Rename fields: "dayGain=Today's change; cash=Cash" */
    @api fieldLabels;

    // ── Logo ──
    @api logoUrl;
    @api logoAltText = 'Company logo';

    // ── Data ──
    /** JSON string, for App Builder. A parent component can set `sourceData` (an object) instead. */
    @api sourceJson;
    @api disableSampleData = false;
    @api currencyCode = 'USD';

    // ── Show / hide ──
    /** Hide fields by key: "income, cash" */
    @api hiddenFields;
    @api hideHeaderLink = false;
    @api hideAsOf = false;
    @api hideMetrics = false;
    @api hideChart = false;
    @api hideRangeSelector = false;

    _data;
    selectedRange;

    @api
    get sourceData() {
        return this._data;
    }
    set sourceData(value) {
        this._data = value;
    }

    get model() {
        return resolveData(this._data, this.sourceJson, this.disableSampleData ? null : SAMPLE);
    }
    get errorMessage() {
        return this.model && this.model.error;
    }
    get isEmpty() {
        return !this.model;
    }
    get showLogo() {
        return !!this.logoUrl;
    }
    get showHeaderLink() {
        return !this.hideHeaderLink && !!this.headerLinkLabel;
    }
    get linkHref() {
        return this.headerLinkUrl || '#';
    }
    get showAsOf() {
        return !this.hideAsOf && !!this.model.asOf;
    }
    get totalDisplay() {
        return fmtCurrency(this.model.value, this.currencyCode);
    }

    get metrics() {
        const hidden = parseList(this.hiddenFields);
        const labels = parsePairs(this.fieldLabels);
        return (this.model.metrics || [])
            .filter((m) => !isHidden(hidden, m.key))
            .map((m) => {
                let display;
                if (m.format === 'percent') display = fmtPct(m.value);
                else if (m.format === 'number') display = fmtNumber(m.value);
                else if (m.format === 'text') display = m.value;
                else display = fmtCurrency(m.value, this.currencyCode);
                return {
                    key: m.key,
                    label: labelFor(labels, m.key, m.label),
                    display,
                    valueClass: ('util-text--num ' + (m.signed ? toneClass(m.value) : '')).trim()
                };
            });
    }
    get showMetrics() {
        return !this.hideMetrics && this.metrics.length > 0;
    }

    get ranges() {
        return (this.model.ranges || []).filter((r) => r.points && r.points.length > 1);
    }
    get activeRange() {
        return this.ranges.find((r) => r.key === this.selectedRange) || this.ranges[0];
    }
    get showChart() {
        return !this.hideChart && !!this.activeRange;
    }
    get showRangeSelector() {
        return this.showChart && !this.hideRangeSelector && this.ranges.length > 1;
    }
    get rangeOptions() {
        const active = this.activeRange;
        return this.ranges.map((r) => ({
            key: r.key,
            label: r.label || r.key,
            pressed: r === active ? 'true' : 'false',
            cssClass: r === active ? 'recipe-pill recipe-pill--active' : 'recipe-pill'
        }));
    }

    get chart() {
        const pts = this.activeRange.points;
        const values = pts.map((p) => Number(p.value) || 0);
        let min = Math.min(...values);
        let max = Math.max(...values);
        if (min === max) {
            min -= 1;
            max += 1;
        }
        const pad = (max - min) * 0.06;
        min -= pad;
        const step = W / (values.length - 1);
        const y = (v) => (H - ((v - min) / (max - min)) * H).toFixed(1);
        const line = values.map((v, i) => (i === 0 ? 'M' : 'L') + (i * step).toFixed(1) + ',' + y(v)).join(' ');
        const ticks = [0, 1, 2, 3, 4].map((i) => ({
            key: 't' + i,
            label: fmtCurrency(max - ((max - min) * i) / 4, this.currencyCode, 0)
        }));
        const labelled = pts.map((p, i) => ({ key: 'x' + i, label: p.label })).filter((p) => p.label);
        const last = pts[pts.length - 1];
        return {
            linePath: line,
            areaPath: line + ' L' + W + ',' + H + ' L0,' + H + ' Z',
            ticks,
            xLabels: labelled.length > 4 ? [labelled[0], labelled[Math.floor(labelled.length / 2)], labelled[labelled.length - 1]] : labelled,
            lastLabel: last.label,
            lastValue: fmtCurrency(last.value, this.currencyCode),
            ariaLabel:
                'Portfolio value over ' + (this.activeRange.label || this.activeRange.key) +
                ', ending at ' + fmtCurrency(last.value, this.currencyCode)
        };
    }

    handleRange(event) {
        this.selectedRange = event.currentTarget.dataset.key;
        this.dispatchEvent(new CustomEvent('rangechange', { detail: { range: this.selectedRange } }));
    }

    handleHeaderLink(event) {
        if (!this.headerLinkUrl) event.preventDefault();
        this.dispatchEvent(new CustomEvent('headerlinkclick'));
    }
}
