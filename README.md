# Wealth Portfolio components

Four configurable Lightning Web Components for a wealth or investment portfolio page on Salesforce: portfolio value, markets, asset allocation, and a security list that serves as both a positions summary and a watchlist.

![The four cards with defaults, configured with a logo and renamed labels, and in their empty and error states](docs/preview.png)

*Left: defaults with sample data. Middle: configured with a logo, renamed labels, hidden fields and supplied data. Right: empty, invalid-data and section-hidden states. All figures shown are sample data.*

Four Lightning Web Components, one per section of a portfolio page. Each is a self-contained card that works on Lightning app, home and record pages and in Experience Cloud.

| Component | Section | Notes |
|---|---|---|
| `c-portfolio-value` | Portfolio value | Total, key figures, area chart, date-range buttons |
| `c-markets-overview` | Markets | Index tiles and a market brief |
| `c-asset-allocation` | Asset allocation | Donut chart and table by asset class |
| `c-security-list` | Positions summary **and** Watchlists | One component; the data decides which it looks like |

`portfolioShared` (helpers) and `portfolioStyles` (CSS) are support modules, not page components. All styling uses SLDS 2 global styling hooks with fallbacks. No Apex and no base Lightning components are required.

## Settings every component has

| Setting | Property | What it does |
|---|---|---|
| Card title | `cardTitle` | Heading text |
| Logo URL | `logoUrl` | Small company logo beside the title. Use a static resource path (`/resource/CompanyLogo`) or an https URL added as a CSP Trusted Site. Blank hides the logo |
| Logo alt text | `logoAltText` | Screen-reader text for the logo |
| Header link label / URL | `headerLinkLabel`, `headerLinkUrl` | Link in the header. With no URL it only fires `headerlinkclick` |
| Hide header link | `hideHeaderLink` | |
| Data (JSON) | `sourceJson` | The card's data as a JSON string (App Builder). A parent component can pass an object through `sourceData` instead |
| Turn off sample data | `disableSampleData` | Without data the card shows sample data, so it renders in App Builder. Tick this to show the empty message instead |
| Hidden fields | `hiddenFields` | Comma-separated keys to hide: `income, cash` |
| Field labels | `fieldLabels` | Rename by key: `dayGain=Today; cash=Cash balance` |
| Empty message | `emptyMessage` | Shown when there is no data |

To hide a whole card on a page, use the page's own component visibility rules or remove the component.

## Portfolio value

Extra settings: `currencyCode`, `hideAsOf`, `hideMetrics`, `hideChart`, `hideRangeSelector`. Fires `rangechange`.

```json
{
  "asOf": "As of 7:02 AM ET",
  "value": 139108.70,
  "metrics": [
    { "key": "dayGain", "label": "Day's gain/loss", "value": 0, "format": "currency", "signed": true },
    { "key": "income", "label": "Estimated annual income", "value": 1686.85 }
  ],
  "ranges": [
    { "key": "YTD", "label": "YTD", "points": [ { "label": "Jan 2", "value": 134332 }, { "label": "", "value": 136010 }, { "label": "Dec 10", "value": 139108.70 } ] }
  ]
}
```

`format` is `currency` (default), `percent`, `number` or `text`. `signed: true` colours gains and losses. Hide or rename a metric by its `key`.

## Markets overview

Extra settings: `briefLinkLabel`, `hideAsOf`, `hideIndices`, `hideBrief`. Fires `brieflinkclick`.

```json
{
  "asOf": "As of 4:20 PM ET",
  "indices": [ { "key": "djia", "name": "DJIA", "value": 49148.59, "change": -1586.58, "changePct": -3.13 } ],
  "brief": { "title": "Latest market brief", "time": "6:11 AM ET", "text": "…", "url": "https://…" }
}
```

Hidden-field keys: an index key (`nasdaq`), or `value`, `change`, `changePct`. Label keys: an index key, or `brief`.

## Asset allocation

Extra settings: `currencyCode`, `totalLabel`, `hideDonut`, `hideTotal`, `hideTable`. Fires `classselect`.

```json
{
  "total": 139108.70,
  "classes": [ { "key": "equity", "name": "Equity", "pct": 87.58, "value": 121825.17, "color": "#0b5cab" } ]
}
```

`pct`, `color` and `total` are optional: shares are worked out from `value`, colours come from a built-in palette, and the total is the sum. Hidden-field keys: `allocation`, `value`, or an asset class key. Label keys: `name`, `allocation`, `value`, or an asset class key.

## Security list (positions and watchlists)

Extra settings: `currencyCode`, `valueFormat` (`number` or `currency`), `maxRows` (0 = all), `footerTemplate`, `hideTabs`, `hideFooter`. Fires `tabchange` and `securityselect`.

Positions, with tabs:

```json
{
  "totalCount": 30,
  "tabs": [
    { "key": "top", "label": "Top positions", "rows": [ { "symbol": "IVV", "name": "iShares Core S&P 500 ETF", "value": 18372.90 } ] },
    { "key": "movers", "label": "Today's movers", "rows": [ { "symbol": "IWF", "value": 11609.40, "change": -352.10, "changePct": -2.94 } ] }
  ]
}
```

Watchlist, one list:

```json
{ "label": "Tech", "rows": [ { "symbol": "AMZN", "name": "Amazon.com Inc", "value": 249.89, "change": 0, "changePct": 0 } ] }
```

Hidden-field keys: `name`, `value`, `change`, `avatar`, or a tab key. Label keys: `symbol`, `value`, or a tab key.

## Deploy

```
sf project deploy start --source-dir force-app --target-org <alias>
```

Then open a Lightning page in App Builder (or a page in Experience Builder) and drag in **Portfolio Value**, **Markets Overview**, **Asset Allocation** and **Security List** from Custom components.

## Status

Compiled with the LWC compiler and rendered in a browser. Not yet verified in a Salesforce org.
