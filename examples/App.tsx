import React from "react";
import { Box, Button, Menu, MenuItem, Stack } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DoneIcon from "@mui/icons-material/Done";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

import {
  Dashboard,
  Widget,
  type DashboardHandle,
  TableWidget,
  GaugeWidget,
  RadialChartWidget,
  AreaChartWidget,
  BarChartWidget,
  LineChartWidget,
  ComposedChartWidget,
  PieChartWidget,
  RadarChartWidget,
} from "@pc2/mui-dashboard";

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
import {
  tableData,
  tableHeaders,
  chartData,
  AreaChartData,
  pieChartData,
  RadialChartdata,
} from "./testData/tableData";
const storageKey = "dataSnackConfig";

export default function Example() {
  const dashRef = React.useRef<DashboardHandle>(null);

  // host-controlled edit mode
  const [edit, setEdit] = React.useState(false);

  //custom labels
  const customLabels = ["L1", "L2", "L3", "L4", "L5", "L6"];

  // simple options menu state
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const menuOpen = Boolean(anchorEl);
  const [value, _] = React.useState(59);

  return (
    <Box sx={{ p: 2 }}>
      <Stack
        direction="row"
        justifyContent="flex-end"
        sx={{ mb: 2, position: "relative" }}
      >
        {!edit ? (
          <>
            <Button
              variant="contained"
              disableElevation
              onClick={(e) => setAnchorEl(e.currentTarget)}
              endIcon={<KeyboardArrowDownIcon />}
            >
              Options
            </Button>
            <Menu
              open={menuOpen}
              anchorEl={anchorEl}
              onClose={() => setAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              <MenuItem
                onClick={() => {
                  setEdit(true);
                  setAnchorEl(null);
                }}
              >
                <EditIcon sx={{ mr: 1, fontSize: "1.1em" }} />
                Edit dashboard
              </MenuItem>
              <MenuItem
                onClick={() => {
                  dashRef.current?.resetToDefault(); // programmatic reset
                  setAnchorEl(null);
                }}
              >
                <RestartAltIcon sx={{ mr: 1, fontSize: "1.1em" }} />
                Reset to default
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Button
            variant="contained"
            startIcon={<DoneIcon />}
            onClick={() => setEdit(false)}
            sx={{
              position: { xs: "fixed", md: "fixed" },
              right: 24,
              zIndex: 1300,
            }}
          >
            Finish
          </Button>
        )}
      </Stack>

      {/* Dashboard is headless: editMode is controlled by the host */}
      <Dashboard
        ref={dashRef}
        editMode={edit}
        storageKey={storageKey}
        mode="dark"
        defaultLayout={[
          // Row 0
          { widgetId: "project-list", row: 0, column: 0, level: 0, width: 12 },
          {
            widgetId: "another-widget",
            row: 0,
            column: 1,
            level: 0,
            width: 12,
          },

          { widgetId: DigitalClockID, row: 1, column: 0, level: 1, width: 12 },

          // Row 1 — right column
          { widgetId: AnalogClockID, row: 1, column: 1, level: 0, width: 12 },
        ]}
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
            <h1>This is a huge widget</h1>
            Another widget content
          </div>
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

        <TableWidget
          id="my-widget"
          name="Dense Table Widget"
          description="This widget displays a table"
          headers={tableHeaders}
          data={tableData}
          category="Data"
        />
        <GaugeWidget
          id="gauge-1"
          name="Guage MUI Widget"
          description="This widget displays a gauge"
          data={value}
          category="Data"
        />
        <RadialChartWidget
          id="rc-2"
          name="Multiple Value Radial Chart"
          description="Radial bars using Recharts example data"
          data={chartData}
          startAngle={200}
          endAngle={-20}
          dataKey="uv"
          showLegend
        />
        <RadialChartWidget
          id="rc-1"
          name="Single Value Radial Chart"
          description="Current CPU usage"
          data={70}
          max={100}
          startAngle={200}
          endAngle={-20}
        />
        <AreaChartWidget
          id="a3"
          name="Area Chart Example"
          data={AreaChartData}
          showLegend
          // colors={["#96a9b4ff", "#d32f2f", "#2e7d32"]} //optional custom colors
          seriesLabelMap={{
            uv: "Unique Visitors",
            pv: "Page Views",
            amt: "Revenue (€)",
          }}
        />
        <BarChartWidget
          id="bar1"
          name="Bar Chart Example"
          data={AreaChartData}
          showLegend
          colors={["#1976d2", "#ed6c02", "#2e7d32"]}
          seriesLabelMap={{
            uv: "Unique Visitors",
            pv: "Page Views",
            amt: "Revenue (€)",
          }}
        />
        <LineChartWidget
          id="lc-1"
          name="Line Chart Example"
          data={AreaChartData}
          showLegend
          colors={["#0de739ff", "#d73605ff", "#a127adff"]}
          seriesLabelMap={{
            uv: "Unique Visitors",
            pv: "Page Views",
            amt: "Revenue (€)",
          }}
        />
        <ComposedChartWidget
          id="cc-1"
          name="Composed Chart Example"
          data={AreaChartData}
          seriesLabelMap={{
            uv: "Unique Visitors",
            pv: "Page Views",
            amt: "Revenue (€)",
          }}
        />
        <PieChartWidget
          id="pie-1"
          name="Pie Chart Example"
          data={pieChartData}
          innerRadius="1%"
          outerRadius="80%"
          showLegend
          seriesLabelMap={{
            "Group A": "Direct Visits",
            "Group B": "Referrals",
            "Group C": "Social Media",
            "Group D": "dhscoih",
            "Group E": "jksdnckjsd",
          }}
        />
        <RadarChartWidget
          id="radar-1"
          name="Radar Chart Example"
          data={RadialChartdata}
          gridType="polygon"
          seriesLabelMap={{
            A: "Kroos",
            B: "Reus",
            C: "Ronaldo",
          }}
        />
      </Dashboard>
    </Box>
  );
}

// TO DO
// See if I can pass the custom labels/Legends
// Inside the Add widgets dialog box show which are already on dashboard and which are not.
