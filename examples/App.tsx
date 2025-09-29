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
import { tableData, tableHeaders, chartData } from "./testData/tableData";
const storageKey = "dataSnackConfig";

export default function Example() {
  const dashRef = React.useRef<DashboardHandle>(null);

  // host-controlled edit mode
  const [edit, setEdit] = React.useState(false);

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
          name="Guage Widget"
          description="This widget displays a gauge"
          data={value}
          category="Data"
        />
        <RadialChartWidget
          id="rc-2"
          name="Service Health"
          description="Radial bars using Recharts example data"
          data={chartData}
          startAngle={200}
          endAngle={-20}
          dataKey="uv"
          showLegend
        />
        <RadialChartWidget
          id="rc-1"
          name="CPU Utilization"
          description="Current CPU usage"
          data={70}
          max={100}
          startAngle={200}
          endAngle={-20}
        />
      </Dashboard>
    </Box>
  );
}
