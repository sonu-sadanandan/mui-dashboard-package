//import React from "react";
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

const storageKey = "dataSnackConfig";

export default function Example() {
  return (
    <Dashboard
      storageKey={storageKey}
      defaultLayout={[
        // Row 0
        { widgetId: "project-list", row: 0, column: 0, level: 0, width: 12 },
        { widgetId: "another-widget", row: 0, column: 1, level: 0, width: 12 },

        // Row 1 — left column stacked
        { widgetId: "stacked-1", row: 1, column: 0, level: 0, width: 12 },
        { widgetId: DigitalClockID, row: 1, column: 0, level: 1, width: 12 },

        // Row 1 — right column
        { widgetId: AnalogClockID, row: 1, column: 1, level: 0, width: 12 },
      ]}
      mode="dark"
    >
      <Widget
        id="project-list"
        name="Project list"
        description="Shows projects"
        category="Work"
      >
        <div>Project list content</div>
      </Widget>

      <Widget
        id="another-widget"
        name="My beautiful widget"
        description="Just a beautiful widget"
      >
        <div>
          <h1> This is a huge widget</h1>
          Another widget content
        </div>
      </Widget>

      <Widget
        id="stacked-1"
        name="Stacked A"
        description=" Another example widget"
      >
        <div>A content</div>
      </Widget>
      <Widget
        id={DigitalClockID}
        name={DigitalClockNAME}
        description={DigitalClockDESCRIPTION}
        category="Time"
      >
        <DigitalClock />
      </Widget>

      <Widget
        id={AnalogClockID}
        name={AnalogClockNAME}
        description={AnalogClockDESCRIPTION}
        component={<AnalogClock />}
        category="Time"
      />
    </Dashboard>
  );
}
