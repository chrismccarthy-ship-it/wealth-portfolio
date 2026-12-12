import { LightningElement, api } from 'lwc';
import {
    resolveData, parseList, parsePairs, labelFor, isHidden,
    fmtNumber, fmtSignedNumber, fmtSignedPct, toneClass
} from 'c/portfolioShared';

const SAMPLE = {
    asOf: 'Sample data · as of 4:20 PM ET',
    indices: [
        { key: 'djia', name: 'DJIA', value: 49148.59, change: -1586.58, changePct: -3.13 },
        { key: 'nasdaq', name: 'NASDAQ', value: 23334.34, change: -729.04, changePct: -3.03 },
        { key: 'sp500', name: 'S&P 500', value: 7046.57, change: -211.5, changePct: -2.91 }
    ],
    brief: {
        title: 'Latest market brief',
        time: '6:11 AM ET',
        text: 'Futures traded largely sideways before the bell as traders weighed relative valuations against a busy week of data.',
        url: ''
    }
};

export default class MarketsOverview extends LightningElement {
    // ── Names ──
    @api cardTitle = 'Markets';
    @api headerLinkLabel = 'See market details';
    @api headerLinkUrl;
    @api briefLinkLabel = 'See more';
    @api emptyMessage = 'No market data to show.';
    /** Rename by key: "djia=Dow Jones; brief=Morning note" */
    @api fieldLabels;

    // ── Logo ──
    @api logoUrl;
    @api logoAltText = 'Company logo';

    // ── Data ──
    @api sourceJson;
    @api disableSampleData = false;

    // ── Show / hide ──
    /** Hide by key: an index ("nasdaq") or a field ("value", "change", "changePct") */
    @api hiddenFields;
    @api hideHeaderLink = false;
    @api hideAsOf = false;
    @api hideIndices = false;
    @api hideBrief = false;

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
    get showAsOf() {
        return !this.hideAsOf && !!this.model.asOf;
    }

    get hidden() {
        return parseList(this.hiddenFields);
    }
    get labels() {
        return parsePairs(this.fieldLabels);
    }
    get showValue() {
        return !isHidden(this.hidden, 'value');
    }
    get showChange() {
        return !isHidden(this.hidden, 'change');
    }
    get showChangePct() {
        return !isHidden(this.hidden, 'changePct');
    }

    get indices() {
        const hidden = this.hidden;
        const labels = this.labels;
        return (this.model.indices || [])
            .filter((ix) => !isHidden(hidden, ix.key))
            .map((ix) => ({
                key: ix.key,
                name: labelFor(labels, ix.key, ix.name),
                valueDisplay: fmtNumber(ix.value),
                changeDisplay: fmtSignedNumber(ix.change),
                pctDisplay: fmtSignedPct(ix.changePct),
                toneClass: ('util-text--num util-text--strong ' + toneClass(ix.change)).trim()
            }));
    }
    get showIndices() {
        return !this.hideIndices && this.indices.length > 0;
    }

    get showBrief() {
        return !this.hideBrief && !!(this.model.brief && this.model.brief.text);
    }
    get briefTitle() {
        return labelFor(this.labels, 'brief', this.model.brief.title || 'Latest market brief');
    }
    get showBriefLink() {
        return !!this.briefLinkLabel;
    }
    get briefHref() {
        return this.model.brief.url || '#';
    }

    handleHeaderLink(event) {
        if (!this.headerLinkUrl) event.preventDefault();
        this.dispatchEvent(new CustomEvent('headerlinkclick'));
    }

    handleBriefLink(event) {
        if (!this.model.brief.url) event.preventDefault();
        this.dispatchEvent(new CustomEvent('brieflinkclick'));
    }
}
