# @pc2/mui-dashboard

Reusable Dashboard components for PC² — a small dashboard wrapper and a set of example widgets built on MUI and Recharts.

---

## In a Nutshell

```bash
# one-time registry setup (project endpoint)
npm config set @pc2:registry https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/

# authenticate (local dev)
# Use a Personal Access Token (api) OR a Deploy Token (read_package_registry):
echo "//git.uni-paderborn.de/api/v4/projects/8899/packages/npm/:_authToken=<YOUR_TOKEN>" >> .npmrc

# install
npm i @pc2/mui-dashboard
```

---

## Requirements

- React **19** or higher (peer dependency)
- Any modern bundler (Vite, Next.js, Webpack)

---

## Quick Install

1. Point the `@pc2` scope to the project registry:

```bash
npm config set @pc2:registry https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/
```

2. Authenticate (local development): create a Personal Access Token (`api`) or a Deploy Token (`read_package_registry`) and add to `.npmrc`:

```ini
# .npmrc (project root or ~/.npmrc)
@pc2:registry=https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/
//git.uni-paderborn.de/api/v4/projects/8899/packages/npm/:_authToken=<YOUR_TOKEN>
```

3. Install the package:

```bash
npm i @pc2/mui-dashboard
# or yarn add @pc2/mui-dashboard
# or pnpm add @pc2/mui-dashboard
```

---

## Basic Usage

```tsx
import React from "react";
import { Dashboard, Widget } from "@pc2/mui-dashboard";
import AnalogClock, {
  AnalogClockID,
  AnalogClockNAME,
  AnalogClockDESCRIPTION,
} from "./Widgets/AnalogClock";

export default function App() {
  return (
    <Dashboard
      storageKey="my.dashboard" // optional: localStorage key for layout
      mode="dark" // "system" | "light" | "dark"
      editMode={false} // host-controlled edit mode
    >
      <Widget
        id={AnalogClockID}
        name={AnalogClockNAME}
        description={AnalogClockDESCRIPTION}
        component={<AnalogClock />}
      />
    </Dashboard>
  );
}
```

**Notes**

- `Dashboard` is _headless_: it provides layout, persistence and edit wiring — you render any content inside `Widget` children.
- `storageKey` (optional) is used to persist layout to `localStorage`.
- The host can control edit mode (e.g., show an Options menu that toggles `editMode`).
- A `ref` to the dashboard can be used to call built-in helpers (example shows `dashRef.current?.resetToDefault()`).
- The `data format` to provide to each built-in widgets can be found in [`/examples/testData`](./examples/testData/tableData.ts).

---

## Dashboard props (short)

- `storageKey?: string` — localStorage key where layout is saved.
- `editMode?: boolean` — when `true` user can rearrange/remove widgets.
- `mode?: "system"|"light"|"dark"` — visual theme mode.
- `defaultLayout?: Array<{ widgetId: string; row: number; column: number; level?: number; width?: number }>` — fallback layout used when no persisted layout exists.
- `ref` — dashboard handle. Example method used in the example: `resetToDefault()` (resets persisted layout to `defaultLayout`).

---

## Available widgets (short table)

| Component              |                      `id` prop example | Purpose / quick usage                                                                                              |
| ---------------------- | -------------------------------------: | ------------------------------------------------------------------------------------------------------------------ |
| `Widget`               |                    `id="project-list"` | Generic container. Children or `component` prop can be used to render arbitrary content.                           |
| `TableWidget`          |                       `id="my-widget"` | Dense data table. Props: `headers`, `data`.                                                                        |
| `GaugeWidget`          |                         `id="gauge-1"` | Small gauge / single numeric value. Prop: `data` (number).                                                         |
| `RadialChartWidget`    |                            `id="rc-1"` | Radial bar(s). Accepts `data`, `startAngle`, `endAngle`, `dataKey`, `max`, `showLegend`.                           |
| `AreaChartWidget`      |                              `id="a3"` | Area chart. Props: `data`, `showLegend`, `seriesLabelMap`.                                                         |
| `BarChartWidget`       |                            `id="bar1"` | Bar chart. Props: `data`, `colors?`, `showLegend`, `seriesLabelMap`.                                               |
| `LineChartWidget`      |                            `id="lc-1"` | Line chart. Props: `data`, `colors?`, `showLegend`, `seriesLabelMap`.                                              |
| `ComposedChartWidget`  |                            `id="cc-1"` | Mixed chart (bars + lines). Props: `data`, `seriesLabelMap`.                                                       |
| `PieChartWidget`       |                           `id="pie-1"` | Pie chart. Props: `data`, `innerRadius?`, `outerRadius?`, `showLegend`, `seriesLabelMap`.                          |
| `RadarChartWidget`     |                         `id="radar-1"` | Radar chart. Props: `data`, `gridType?`, `seriesLabelMap`.                                                         |
| Custom example widgets | e.g. `DigitalClockID`, `AnalogClockID` | The package ships example widgets (DigitalClock, AnalogClock). Import their IDs/names/description for typed usage. |

> This table gives a compact overview; each widget accepts a small set of props to feed data and labels. Widgets render a card-like UI and are draggable/resizable when `editMode` is enabled.

---

## Example: host-controlled edit + programmatic reset

```tsx
const dashRef = React.useRef(null);
const [edit, setEdit] = React.useState(false);

// open edit mode from a menu
<Button onClick={()=>setEdit(true)}>Edit</Button>

// finish editing
<Button onClick={()=>setEdit(false)}>Finish</Button>

// reset layout programmatically
dashRef.current?.resetToDefault();
```

---

## CI / Consumer projects

If your consumer project builds on GitLab CI, create `.npmrc` at runtime (do **not** commit secrets):

```yaml
# .gitlab-ci.yml (consumer project)
image: node:20

install:
  stage: build
  script:
    - echo "@pc2:registry=https://${CI_SERVER_HOST}/api/v4/projects/8899/packages/npm/" > .npmrc
    - echo "//${CI_SERVER_HOST}/api/v4/projects/8899/packages/npm/:_authToken=${CI_JOB_TOKEN}" >> .npmrc
    - npm ci
    - npm run build
```

- `CI_JOB_TOKEN` typically works for read access. If restricted, use a Deploy Token injected as a CI variable (`NPM_TOKEN`).

---

## Contributing

After making changes:

```bash
# bump version in package.json
npm version 0.0.X --no-git-tag-version
git add package.json package-lock.json
git commit -am "chore(release): v0.0.X"
git tag v0.0.X
git push origin HEAD --tags
```

---

## Examples & testing

- See [`./examples/App.tsx`](./examples/App.tsx) in the repo for a complete example (this is the running example used in docs).
- Types are bundled — TypeScript consumers get typed imports out of the box.

---
