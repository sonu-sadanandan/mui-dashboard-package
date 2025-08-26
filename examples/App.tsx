import React from "react";
import { Dashboard, Widget } from "@pc2/mui-dashboard";
import DigitalClock, {
  DigitalClockID,
  DigitalClockNAME,
  DigitalClockDESCRIPTION,
} from "./Widgets/DigitalClock";

import AnalogClock, {
  AnalogClockDESCRIPTION,
  AnalogClockID,
  AnalogClockNAME,
} from "./Widgets/AnalogClock";

// Your old shape; keep it simple
type WidgetPosition = {
  widgetId: string;
  row: number;
  column: number;
  level: number;
  width?: number;
  show?: boolean;
};

const storageKey = "demo.dashboard";

const defaultLayout: WidgetPosition[] = [
  { widgetId: "project-list", row: 0, column: 0, level: 0 },
  { widgetId: "another-widget", row: 0, column: 1, level: 0 },
  { widgetId: "stacked-1", row: 1, column: 0, level: 0 },
  { widgetId: "stacked-2", row: 1, column: 0, level: 1 },
];

// Convert to the Dashboard’s internal config shape and write it if nothing is stored yet
function seedLayoutOnce() {
  try {
    if (window.localStorage.getItem(storageKey)) return; // already seeded/saved by user
    const seeded = defaultLayout.map((p) => ({
      id: p.widgetId,
      width: p.width ?? 12,
      show: p.show ?? true,
      position: { row: p.row, column: p.column, level: p.level },
    }));
    window.localStorage.setItem(storageKey, JSON.stringify(seeded));
  } catch {
    // ignore storage errors (private mode, quota, etc.)
  }
}

export default function Example() {
  React.useEffect(() => {
    seedLayoutOnce();
  }, []);

  return (
    <Dashboard
      storageKey={storageKey}
      onConfigChange={(cfg: any) => console.log("Layout changed:", cfg)}
      mode="dark"
    >
      <Widget
        id="project-list"
        name="Project list"
        description="Shows projects"
      >
        <div>Project list content</div>
      </Widget>

      <Widget id="another-widget" name="My beautiful widget">
        <div>
          <h1> This is a huge widget</h1>
          Another widget content
        </div>
      </Widget>

      <Widget id="stacked-1" name="Stacked A">
        <div>A content</div>
      </Widget>
      <Widget
        id={DigitalClockID}
        name={DigitalClockNAME}
        description={DigitalClockDESCRIPTION}
      >
        <DigitalClock />
      </Widget>

      <Widget
        id={AnalogClockID}
        name={AnalogClockNAME}
        description={AnalogClockDESCRIPTION}
        component={<AnalogClock />}
      />
    </Dashboard>
  );
}
