# Demos

`react/`, `vue/` and `angular/` show the same chart with the fictitious data in `shared/`: two roots, dotted lines, a
vacancy, an assistant, a lazy branch with a fake server and a 200 node set.

The demos use the **built** packages, so build first (from the repository root):

```
corepack pnpm install
corepack pnpm run build
```

Then start one, and open the address it prints:

```
corepack pnpm --filter kanoza-demo-react run dev
corepack pnpm --filter kanoza-demo-vue run dev
corepack pnpm --filter kanoza-demo-angular run dev
```

After changing a package, build again.

## URL settings

The controls at the top cover the common ones; all can be set in the query, such as `?mode=lazy&detail=popover`.
The first value is the default.

| Parameter | Values | Effect |
|---|---|---|
| `mode` | `full`, `lazy`, `large` | Sample data, lazy branch, 200 nodes |
| `detail` | `panel`, `popover`, `inline` | `detailMode` |
| `custom` | `0`, `1` | `enableCustomDetails` |
| `template` | `both`, `native`, `html` | Which templates are passed |
| `compact` | `0`, `1` | `compact` |
| `toolbar` | `1`, `0` | `toolbar` |
| `orientation` | `vertical`, `horizontal` | `orientation` |
| `depth` | number | `initialDepth` |
| `fields` | `standard`, `custom` | `custom` passes `detailFields` |
| `errors` | `0`, `1` | Adds a duplicate row, for `dataError` |
| `theme` | `light`, `dark` | `data-bs-theme` on the page |
| `fail` | ids, comma separated | Lazy mode: the first load of these ids fails |
| `latency` | milliseconds (400) | Lazy mode: delay of the fake server |

## Angular samples

`angular-samples/` is a click-through test app with one small standalone component per scenario, written to be copied.
Each page says what to do and what you should see, and logs the chart's events. From the repository root:

```
corepack pnpm install
corepack pnpm run sample:angular
```

It builds the packages and serves the app on http://localhost:4400. It is not part of the browser tests below.

## Browser tests

The specs in `e2e/` run against all three demos as part of `corepack pnpm run ci`.
