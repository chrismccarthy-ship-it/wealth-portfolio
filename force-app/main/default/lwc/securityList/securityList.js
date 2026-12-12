import { LightningElement, api } from 'lwc';
import {
    resolveData, parseList, parsePairs, labelFor, isHidden,
    fmtCurrency, fmtNumber, fmtSignedNumber, fmtSignedPct, toneClass
} from 'c/portfolioShared';

/**
 * One component for both list cards: a positions summary (tabs such as
 * "Top positions" / "Today's movers") and a watchlist (one named list with
 * a price and its change). The data decides which it looks like.
 */
const SAMPLE = {
    totalCount: 30,
    tabs: [
        {
            key: 'top',
            label: 'Top positions',
            rows: [
                { symbol: 'IVV', name: 'iShares Core S&P 500 ETF', value: 18372.9 },
                { symbol: 'BKDV', name: 'BNY Mellon Dynamic Value ETF', value: 17144.35 },
                { symbol: 'IWF', name: 'iShares Russell 1000 Growth ETF', value: 11609.4 },
                { symbol: 'EZM', name: 'WisdomTree U.S. MidCap Fund', value: 10359.36 },
                { symbol: 'VV', name: 'Vanguard Large-Cap ETF', value: 8110.0 }
            ]
        },
        {
            key: 'movers',
            label: "Today's movers",
            rows: [
                { symbol: 'IWF', name: 'iShares Russell 1000 Growth ETF', value: 11609.4, change: -352.1, changePct: -2.94 },
                { symbol: 'IVV', name: 'iShares Core S&P 500 ETF', value: 18372.9, change: -534.65, changePct: -2.83 },
                { symbol: 'EZM', name: 'WisdomTree U.S. MidCap Fund', value: 10359.36, change: 41.2, changePct: 0.4 }
            ]
        }
    ]
};

export default class SecurityList extends LightningElement {
    // ── Names ──
    @api cardTitle = 'Positions summary';
    @api headerLinkLabel = 'See all positions';
    @api headerLinkUrl;
    @api emptyMessage = 'No securities to show.';
    /** Footer text. {shown} and {total} are replaced with the counts. */
    @api footerTemplate = 'Showing {shown} of {total} securities';
    /** Rename by key: "symbol=Security; value=Price; top=Largest holdings" */
    @api fieldLabels;

    // ── Logo ──
    @api logoUrl;
    @api logoAltText = 'Company logo';

    // ── Data ──
    @api sourceJson;
    @api disableSampleData = false;
    @api currencyCode = 'USD';
    /** "currency" shows $1,234.00; "number" shows 1,234.00 */
    @api valueFormat = 'number';
    /** 0 shows every row */
    @api maxRows = 5;

    // ── Show / hide ──
    /** Hide by key: a field ("name", "value", "change", "avatar") or a tab ("movers") */
    @api hiddenFields;
    @api hideHeaderLink = false;
    @api hideTabs = false;
    @api hideFooter = false;

    _data;
    selectedTab;

    @api
    get sourceData() {
        return this._data;
    }
    set sourceData(value) {
        this._data = value;
    }

    get model() {
        const m = resolveData(this._data, this.sourceJson, this.disableSampleData ? null : SAMPLE);
        // A bare { rows: [...] } is treated as one unnamed list.
        if (m && !m.error && !m.tabs && m.rows) {
            return { ...m, tabs: [{ key: 'list', label: m.label || '', rows: m.rows }] };
        }
        return m;
    }
    get errorMessage() {
        return this.model && this.model.error;
    }
    get isEmpty() {
        return !this.model || !(this.model.tabs && this.model.tabs.length);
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
    get symbolLabel() {
        return labelFor(this.labels, 'symbol', 'Security');
    }
    get valueLabel() {
        return labelFor(this.labels, 'value', 'Value');
    }
    get showValueColumn() {
        return !isHidden(this.hidden, 'value');
    }
    get showAvatar() {
        return !isHidden(this.hidden, 'avatar');
    }

    get tabs() {
        const hidden = this.hidden;
        return this.model.tabs.filter((t) => !isHidden(hidden, t.key));
    }
    get activeTab() {
        return this.tabs.find((t) => t.key === this.selectedTab) || this.tabs[0];
    }
    get activeTabLabel() {
        const t = this.activeTab;
        return t ? labelFor(this.labels, t.key, t.label) : '';
    }
    get showTabs() {
        return !this.hideTabs && this.tabs.length > 1;
    }
    get showListName() {
        return !this.hideTabs && this.tabs.length === 1 && !!this.activeTabLabel;
    }
    get tabOptions() {
        const active = this.activeTab;
        const labels = this.labels;
        return this.tabs.map((t) => ({
            key: t.key,
            label: labelFor(labels, t.key, t.label),
            pressed: t === active ? 'true' : 'false',
            cssClass: t === active ? 'recipe-pill recipe-pill--active' : 'recipe-pill'
        }));
    }

    get allRows() {
        return (this.activeTab && this.activeTab.rows) || [];
    }
    get rows() {
        const hidden = this.hidden;
        const limit = Number(this.maxRows) > 0 ? Number(this.maxRows) : this.allRows.length;
        const showName = !isHidden(hidden, 'name');
        const showChange = !isHidden(hidden, 'change');
        return this.allRows.slice(0, limit).map((r, i) => {
            const hasChange = r.change !== undefined && r.change !== null;
            const hasPct = r.changePct !== undefined && r.changePct !== null;
            return {
                key: r.symbol || 'row' + i,
                symbol: r.symbol,
                name: r.name,
                initial: String(r.symbol || '?').charAt(0),
                showName: showName && !!r.name,
                valueDisplay:
                    this.valueFormat === 'currency' ? fmtCurrency(r.value, this.currencyCode) : fmtNumber(r.value),
                showChange: showChange && (hasChange || hasPct),
                changeDisplay:
                    (hasChange ? fmtSignedNumber(r.change) : '') + (hasPct ? ' (' + fmtSignedPct(r.changePct) + ')' : ''),
                changeClass: ('util-text--num ' + toneClass(hasChange ? r.change : r.changePct)).trim()
            };
        });
    }
    get hasRows() {
        return this.rows.length > 0;
    }

    get showFooter() {
        return !this.hideFooter && this.hasRows && !!this.footerTemplate;
    }
    get footerText() {
        const total = this.model.totalCount || this.allRows.length;
        return String(this.footerTemplate)
            .replace('{shown}', this.rows.length)
            .replace('{total}', total);
    }

    handleTab(event) {
        this.selectedTab = event.currentTarget.dataset.key;
        this.dispatchEvent(new CustomEvent('tabchange', { detail: { tab: this.selectedTab } }));
    }

    handleRow(event) {
        this.dispatchEvent(new CustomEvent('securityselect', { detail: { symbol: event.currentTarget.dataset.key } }));
    }

    handleHeaderLink(event) {
        if (!this.headerLinkUrl) event.preventDefault();
        this.dispatchEvent(new CustomEvent('headerlinkclick'));
    }
}
