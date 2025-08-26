// handleRow.tsx
import React, { type DragEvent, type JSX } from "react";
import { Box, Button, Grid } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";

import { type WidgetConfig } from "../../components/Widget";
import customClasses from "../../css/custom.module.css";
import { PositionType } from "../../types/types";
import calculateColumnWidth from "../func/calculateColumnWidth";

/** Visibility flags per breakpoint for the "new column" add buttons */
type ColVisibility = {
  xs: boolean;
  sm: boolean;
  md: boolean;
  lg: boolean;
  xl: boolean;
};

/**
 * Pure helper: decide if a new column can be created at each breakpoint.
 * Depends only on current row/column count + current drag state + configState.
 */
function canCreateNewColumn(
  columnCount: number,
  rowIndex: number,
  configState: WidgetConfig[],
  dragConfig: WidgetConfig | null
): ColVisibility {
  const xs = false;
  const sm = false;
  const md = columnCount < 2;
  const lg = columnCount < 3;
  const xl = columnCount < 4;

  // Count how many items in this row share the same column as the dragged item
  let itemCount = 0;
  if (dragConfig) {
    for (const config of configState) {
      if (
        config.position.row === rowIndex &&
        config.position.column === dragConfig.position.column
      ) {
        itemCount++;
      }
    }
  }

  // Allow creating a "new" column if we're effectively moving within the row
  const moveItem =
    !!dragConfig && dragConfig.position.row === rowIndex && itemCount === 1;

  return {
    xs,
    sm,
    md: md || moveItem,
    lg: lg || moveItem,
    xl: xl || moveItem,
  };
}

/** Arguments required by handleRow (no hidden dependencies) */
export type HandleRowArgs = {
  row: WidgetConfig[][];
  rowIndex: number;

  // state
  edit: boolean;
  dragConfig: WidgetConfig | null;
  configState: WidgetConfig[];

  // actions
  openDataSnackSelector: (ref: {
    position: PositionType;
    end: boolean;
    config: WidgetConfig;
  }) => void;

  reconfigurePosition: (
    type: PositionType,
    end: boolean,
    refConfig: WidgetConfig
  ) => void;

  /**
   * Provide the renderer for a column (your handleColumn binding).
   * Keeps this file independent of your column implementation.
   */
  renderColumn: (
    column: WidgetConfig[],
    rowIndex: number,
    columnIndex: number
  ) => JSX.Element[];
};

/** Render a row of the config grid */
export function handleRow({
  row,
  rowIndex,
  edit,
  dragConfig,
  configState,
  openDataSnackSelector,
  reconfigurePosition,
  renderColumn,
}: HandleRowArgs): JSX.Element[] {
  return row.map((column: WidgetConfig[], columnIndex: number) => {
    // Widths per breakpoint for this column slot
    const widths = calculateColumnWidth(row.length, columnIndex, edit);

    // Can we create a new column here?
    const show = canCreateNewColumn(
      row.length,
      rowIndex,
      configState,
      dragConfig
    );

    // Sort elements in column by level (top to bottom)
    column.sort(
      (a: WidgetConfig, b: WidgetConfig) => a.position.level - b.position.level
    );

    const newDataSnackColDisplay = {
      xs:
        edit && show.xs && (dragConfig === null || dragConfig.show)
          ? "block"
          : "none",
      sm:
        edit && show.sm && (dragConfig === null || dragConfig.show)
          ? "block"
          : "none",
      md:
        edit && show.md && (dragConfig === null || dragConfig.show)
          ? "block"
          : "none",
      lg:
        edit && show.lg && (dragConfig === null || dragConfig.show)
          ? "block"
          : "none",
      xl:
        edit && show.xl && (dragConfig === null || dragConfig.show)
          ? "block"
          : "none",
    } as const;

    return (
      <React.Fragment key={columnIndex}>
        {/* Add button BEFORE the first column in the row */}
        {columnIndex === 0 ? (
          <Box
            className={customClasses.addDataSnackButtonCol}
            sx={{ display: newDataSnackColDisplay }}
          >
            <Button
              variant="text"
              onClick={() =>
                openDataSnackSelector({
                  position: PositionType.NEW_COLUMN,
                  end: false,
                  config: column[0],
                })
              }
              className="drop-indicator drop-indicator-button"
              data-type={PositionType.SWITCH}
              data-config={JSON.stringify(column[0])}
              onDragEnter={(event: DragEvent<HTMLButtonElement>) => {
                event.currentTarget.style.background = "#bbdefb";
              }}
              onDragLeave={(event: DragEvent<HTMLButtonElement>) => {
                event.currentTarget.style.background = "none";
              }}
              onDrop={(event: DragEvent<HTMLButtonElement>) => {
                event.currentTarget.style.background = "none";
                reconfigurePosition(PositionType.NEW_COLUMN, false, column[0]);
              }}
            >
              <AddIcon />
            </Button>
          </Box>
        ) : (
          <span style={{ display: "none" }} />
        )}

        {/* The actual column content container */}
        <Grid
          sx={{ display: "flex", flexDirection: "column" }}
          size={{
            xs: widths.xs,
            sm: widths.sm,
            md: widths.md,
            lg: widths.lg,
            xl: widths.xl,
          }}
        >
          {renderColumn(column, rowIndex, columnIndex)}
        </Grid>

        {/* Add button AFTER this column */}
        <Box
          className={customClasses.addDataSnackButtonCol}
          sx={{ display: newDataSnackColDisplay }}
        >
          <Button
            variant="text"
            onClick={() =>
              openDataSnackSelector({
                position: PositionType.NEW_COLUMN,
                end: true,
                config: column[0],
              })
            }
            className="drop-indicator drop-indicator-button"
            data-type={PositionType.SWITCH}
            data-config={JSON.stringify(column[0])}
            onDragEnter={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "#bbdefb";
            }}
            onDragLeave={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "none";
            }}
            onDrop={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "none";
              reconfigurePosition(PositionType.NEW_COLUMN, true, column[0]);
            }}
          >
            <AddIcon />
          </Button>
        </Box>
      </React.Fragment>
    );
  });
}

/* // Render a row of the config grid
export function handleRow(
  row: WidgetConfig[][],
  rowIndex: number
): JSX.Element[] {
  return row.map((column: WidgetConfig[], columnIndex: number) => {
    // Build one column at a time
    const widths: {
      xs: number;
      sm: number;
      md: number;
      lg: number;
      xl: number;
    } = calculateColumnWidth(row.length, columnIndex, edit);
    const show: {
      xs: boolean;
      sm: boolean;
      md: boolean;
      lg: boolean;
      xl: boolean;
    } = canCreateNewColumn(row.length, rowIndex);
    // Sort elements in column by level
    column.sort(
      (config1: WidgetConfig, config2: WidgetConfig) =>
        config1.position.level - config2.position.level
    );
    const newDataSnackColDisplay: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    } = {
      xs:
        edit && show.xs && (dragConfig === null || dragConfig.show === true)
          ? "block"
          : "none",
      sm:
        edit && show.sm && (dragConfig === null || dragConfig.show === true)
          ? "block"
          : "none",
      md:
        edit && show.md && (dragConfig === null || dragConfig.show === true)
          ? "block"
          : "none",
      lg:
        edit && show.lg && (dragConfig === null || dragConfig.show === true)
          ? "block"
          : "none",
      xl:
        edit && show.xl && (dragConfig === null || dragConfig.show === true)
          ? "block"
          : "none",
    };
    return (
      <React.Fragment key={columnIndex}>
        {columnIndex === 0 ? (
          <>
            <Box
              className={customClasses.addDataSnackButtonCol}
              sx={{
                display: newDataSnackColDisplay,
              }}
            >
              <Button
                variant="text"
                onClick={() => {
                  openDataSnackSelector({
                    position: PositionType.NEW_COLUMN,
                    end: false,
                    config: column[0],
                  });
                }}
                className="drop-indicator drop-indicator-button"
                data-type={PositionType.SWITCH}
                data-config={JSON.stringify(column[0])}
                onDragEnter={(event: DragEvent<HTMLButtonElement>) => {
                  event.currentTarget.style.background = "#bbdefb";
                }}
                onDragLeave={(event: DragEvent<HTMLButtonElement>) => {
                  event.currentTarget.style.background = "none";
                }}
                onDrop={(event: DragEvent<HTMLButtonElement>) => {
                  event.currentTarget.style.background = "none";
                  reconfigurePosition(
                    PositionType.NEW_COLUMN,
                    false,
                    column[0]
                  );
                }}
              >
                <AddIcon />
              </Button>
            </Box>
          </>
        ) : (
          <span style={{ display: "none" }}></span>
        )}
        <Grid
          sx={{
            // Set grid to 100% height structure 
            display: "flex",
            flexDirection: "column",
          }}
          size={{
            xs: widths.xs,
            sm: widths.sm,
            md: widths.md,
            lg: widths.lg,
            xl: widths.xl,
          }}
        >
          {handleColumn(column, rowIndex, columnIndex)}
        </Grid>
        <Box
          className={customClasses.addDataSnackButtonCol}
          sx={{
            display: newDataSnackColDisplay,
          }}
        >
          <Button
            variant="text"
            onClick={() => {
              openDataSnackSelector({
                position: PositionType.NEW_COLUMN,
                end: true,
                config: column[0],
              });
            }}
            className="drop-indicator drop-indicator-button"
            data-type={PositionType.SWITCH}
            data-config={JSON.stringify(column[0])}
            onDragEnter={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "#bbdefb";
            }}
            onDragLeave={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "none";
            }}
            onDrop={(event: DragEvent<HTMLButtonElement>) => {
              event.currentTarget.style.background = "none";
              reconfigurePosition(PositionType.NEW_COLUMN, true, column[0]);
            }}
          >
            <AddIcon />
          </Button>
        </Box>
      </React.Fragment>
    );
  });
}*/
