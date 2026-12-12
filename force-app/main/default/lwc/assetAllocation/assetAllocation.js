import { LightningElement, api } from 'lwc';
import {
    resolveData, parseList, parsePairs, labelFor, isHidden, fmtCurrency, fmtPct
} from 'c/portfolioShared';

const R = 48;
const C = 2 * Math.PI * R;

/** Used in order for any asset class that does not bring its own `color`. */
const PALETTE = [
    'var(--slds-g-color-palette-cloud-blue-30, #0b5cab)',
    'var(--slds-g-color-palette-green-50, #5a7d3a)',
    'var(--slds-g-color-palette-violet-50, #6b5bb5)',
    'var(--slds-g-color-palette-orange-60, #c96a12)',
    'var(--slds-g-color-palette-teal-50, #0b827c)',
    'var(--slds-g-color-palette-pink-50, #b8368f)',
    'var(--slds-g-color-neutral-base-50, #747474)'
];

const SAMPLE = {
    total: 139108.7,
    classes: [
        { key: 'equity', name: 'Equity', pct: 87.58, value: 121825.17 },
        { key: 'fixedIncome', name: 'Fixed Income & Cash', pct: 5.33, value: 7409.69 },
        { key: 'alternatives', name: 'Alternative Assets', pct: 7.1, value: 9873.84 }
    ]
};

export default class AssetAllocation extends LightningElement {
    // ── Names ──
    @api cardTitle = 'Asset allocation';
    @api headerLinkLabel = 'See asset classes';
    @api headerLinkUrl;
    @api totalLabel = 'Total';
    @api emptyMessage = 'No allocation data to show.';
    /** Rename by key: "name=Category; allocation=Weight; value=Market value; equity=Stocks" */
    @api fieldLabels;

    // ── Logo ──
    @api logoUrl;
    @api logoAltText = 'Company logo';

    // ── Data ──
    @api sourceJson;
    @api disableSampleData = false;
    @api currencyCode = 'USD';

    // ── Show / hide ──
    /** Hide by key: a column ("allocation", "value") or an asset class ("alternatives") */
    @api hiddenFields;
    @api hideHeaderLink = false;
    @api hideDonut = false;
    @api hideTotal = false;
    @api hideTable = false;

    _data;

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

    get hidden() {
        return parseList(this.hiddenFields);
    }
    get labels() {
        return parsePairs(this.fieldLabels);
    }
    get nameLabel() {
        return labelFor(this.labels, 'name', 'Asset class');
    }
    get allocationLabel() {
        return labelFor(this.labels, 'allocation', 'Allocation');
    }
    get valueLabel() {
        return labelFor(this.labels, 'value', 'Value');
    }
    get showAllocation() {
        return !isHidden(this.hidden, 'allocation');
    }
    get showValue() {
        return !isHidden(this.hidden, 'value');
    }

    /** Visible asset classes, each with its colour and its share of what is shown. */
    get rows() {
        const hidden = this.hidden;
        const labels = this.labels;
        const visible = (this.model.classes || []).filter((c) => !isHidden(hidden, c.key));
        const sum = visible.reduce((t, c) => t + (Number(c.value) || 0), 0);
        return visible.map((c, i) => {
            const color = c.color || PALETTE[i % PALETTE.length];
            const share = sum > 0 ? (Number(c.value) || 0) / sum : 0;
            return {
                key: c.key,
                name: labelFor(labels, c.key, c.name),
                share,
                color,
                pctDisplay: fmtPct(c.pct === undefined || c.pct === null ? share * 100 : c.pct),
                valueDisplay: fmtCurrency(c.value, this.currencyCode),
                dotStyle: 'background:' + color
            };
        });
    }

    get segments() {
        let used = 0;
        return this.rows.map((r) => {
            const len = r.share * C;
            const seg = {
                key: r.key,
                dash: len.toFixed(2) + ' ' + (C - len).toFixed(2),
                offset: (-used).toFixed(2),
                strokeStyle: 'stroke:' + r.color
            };
            used += len;
            return seg;
        });
    }

    get showDonut() {
        return !this.hideDonut && this.rows.length > 0;
    }
    get showTotal() {
        return !this.hideTotal;
    }
    get showTable() {
        return !this.hideTable && this.rows.length > 0;
    }
    get totalDisplay() {
        const total = this.model.total;
        if (total !== undefined && total !== null) return fmtCurrency(total, this.currencyCode);
        const sum = (this.model.classes || []).reduce((t, c) => t + (Number(c.value) || 0), 0);
        return fmtCurrency(sum, this.currencyCode);
    }
    get donutAriaLabel() {
        return this.rows.map((r) => r.name + ' ' + r.pctDisplay).join(', ');
    }

    handleRow(event) {
        this.dispatchEvent(new CustomEvent('classselect', { detail: { key: event.currentTarget.dataset.key } }));
    }

    handleHeaderLink(event) {
        if (!this.headerLinkUrl) event.preventDefault();
        this.dispatchEvent(new CustomEvent('headerlinkclick'));
    }
}
