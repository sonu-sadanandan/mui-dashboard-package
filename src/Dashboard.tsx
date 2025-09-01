// React imports
import React, { type DragEvent, type JSX } from "react";

// MUI imports
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Typography,
  Alert,
  Menu,
  MenuItem,
} from "@mui/material";

// Icon imports
import AddIcon from "@mui/icons-material/Add";
import DoneIcon from "@mui/icons-material/Done";
import EditIcon from "@mui/icons-material/Edit";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  ThemeProvider,
  createTheme,
  type ThemeOptions,
} from "@mui/material/styles";

// Package internals
import customClasses from "./css/custom.module.css";
import { type WidgetConfig, type WidgetContent } from "./components/Widget";
import { PositionType } from "./types/types";
import type { DefaultWidgetPosition } from "./types/types";
import { periodicHook } from "./shared/func/periodicHook";
import { handleRow } from "./shared/handler/HandleRow";
import { handleColumn } from "./shared/handler/HandleColumn";
import reconfigurePosition from "./shared/func/reconfigurePosition";
import handleDragStart from "./shared/handler/HandleDragStart";
import handleDragEnd from "./shared/handler/HandleDragEnd";
import handleTouchStart from "./shared/handler/HandleTouchStart";
import handleTouchMove from "./shared/handler/HandleTouchMove";
import handleTouchEnd from "./shared/handler/HandleTouchEnd";
import updateTouchDropElement from "./shared/func/UpdateTouchDropElement";
import { computeDefaultLayout } from "./shared/func/seedDefaultLayout";
import AddWidgetDialog from "./components/AddWidgetDialog";
import type { AddableWidget } from "./components/AddWidgetDialog";
/**
 * Public props for the package consumer.
 * - children: a list of <Widget id name description>CustomComponent</Widget>
 * - storageKey: override localStorage key (default: "dataSnackConfig")
 * - onConfigChange: callback whenever config is normalized & saved
 */
export type DashboardProps = {
  children: React.ReactNode;
  storageKey?: string;
  onConfigChange?: (configs: WidgetConfig[]) => void;
  mode?: "system" | "light" | "dark";
  themeOptions?: ThemeOptions;
  defaultLayout?: DefaultWidgetPosition[];
};

type NewWidgetRef = {
  config: WidgetConfig;
  position: PositionType;
  end: boolean;
};

export default function Dashboard({
  children,
  storageKey = "dataSnackConfig",
  onConfigChange,
  mode = "system",
  themeOptions,
  defaultLayout,
}: DashboardProps): JSX.Element {
  const loginStatus = true;

  // ---------- Local state ----------
  const [edit, setEdit] = React.useState(false);
  const [dragConfig, setDragConfig] = React.useState<WidgetConfig | null>(null);

  const [addWidgetOpen, setAddWidgetOpen] = React.useState(false);
  const [addWidgetRef, updateAddWidgetRef] =
    React.useState<NewWidgetRef | null>(null);

  const [configState, setConfigState] = React.useState<WidgetConfig[]>([]);
  const [contents, setContents] = React.useState<WidgetContent[]>([]);

  const [touchDropElement, setTouchDropElement] =
    React.useState<HTMLElement | null>(null);
  const [touchPreviewPosition, setTouchPreviewPosition] = React.useState(0);

  const [optionsAnchor, setOptionsAnchor] = React.useState<HTMLElement | null>(
    null
  );
  const [resetDialogOpen, setResetDialogOpen] = React.useState(false);

  const [initialLoadDataSnacks, updateInitialLoadDataSnacks] =
    React.useState(false);
  const [initialLoadDataSnackConfig, updateInitialLoadDataSnackConfig] =
    React.useState(false);
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)", {
    noSsr: true,
  });
  const resolvedMode: "light" | "dark" =
    (mode ?? "system") === "system"
      ? prefersDark
        ? "dark"
        : "light"
      : mode === "dark"
        ? "dark"
        : "light";

  const theme = React.useMemo(
    () =>
      createTheme({
        ...themeOptions,
        palette: { mode: resolvedMode, ...(themeOptions?.palette ?? {}) },
      }),
    [resolvedMode, themeOptions]
  );

  // ---------- Helpers ----------
  function isSmallScreen(): boolean {
    return typeof window !== "undefined" && window.innerWidth < 968;
  }

  function getConfigIndex(id: string | null): number {
    if (!id) return -1;
    for (let i = 0; i < configState.length; i++) {
      if (configState[i].id === id) return i;
    }
    return -1;
  }

  // Build grid from current config
  const configGrid: WidgetConfig[][][] = [];
  configState.forEach((config) => {
    if (!config.show) return;
    const r = config.position.row;
    const c = config.position.column;
    if (!configGrid[r]) configGrid[r] = [];
    if (!configGrid[r][c]) configGrid[r][c] = [];
    configGrid[r][c].push(config);
  });

  // ---------- Storage (internal, no external deps) ----------
  function loadStoredConfig(): WidgetConfig[] | null {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as WidgetConfig[];
      if (!Array.isArray(parsed)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveStoredConfig(cfgs: WidgetConfig[]): void {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(cfgs));
    } catch {
      /* ignore quota errors */
    }
    onConfigChange?.(cfgs);
  }

  const updateConfig = React.useCallback(
    (state?: WidgetConfig[]): void => {
      const source = state ?? configState;
      const copy: WidgetConfig[] = JSON.parse(JSON.stringify(source));
      const show = copy.filter((c) => c.show);
      const hide = copy.filter((c) => !c.show);

      const rowSet = new Set<number>();
      show.forEach((c) => rowSet.add(c.position.row));
      const rowArray = Array.from(rowSet).sort((a, b) => a - b);

      const columnSets: Array<Set<number>> = [];
      show.forEach((c, i) => {
        const rowIdx = rowArray.indexOf(c.position.row);
        show[i].position.row = rowIdx;
        if (!columnSets[rowIdx]) columnSets[rowIdx] = new Set<number>();
        columnSets[rowIdx].add(c.position.column);
      });

      const columnsArray: number[][] = [];
      const levelSets: Array<Array<Set<number>>> = [];
      columnSets.forEach((set, idx) => {
        columnsArray[idx] = Array.from(set).sort((a, b) => a - b);
      });

      show.forEach((c, i) => {
        const row = c.position.row;
        const colIdx = columnsArray[row].indexOf(c.position.column);
        show[i].position.column = colIdx;
        if (!levelSets[row]) levelSets[row] = [];
        if (!levelSets[row][colIdx]) levelSets[row][colIdx] = new Set<number>();
        levelSets[row][colIdx].add(c.position.level);
      });

      const levelsArray: number[][][] = [];
      levelSets.forEach((row, r) => {
        levelsArray[r] = [];
        row.forEach((set, c) => {
          levelsArray[r][c] = Array.from(set).sort((a, b) => a - b);
        });
      });

      show.forEach((c, i) => {
        const { row, column, level } = c.position;
        show[i].position.level = levelsArray[row][column].indexOf(level);
      });

      hide.forEach((_, i) => {
        hide[i].position = { row: -1, column: -1, level: -1 };
      });

      const merged = [...show, ...hide];
      setConfigState(merged);
      saveStoredConfig(merged);
    },
    [configState, saveStoredConfig]
  );

  // ---------- Widget catalog from children ----------
  React.useEffect(() => {
    const list: WidgetContent[] = [];
    React.Children.forEach(children, (node) => {
      if (!React.isValidElement(node)) return;

      const {
        id,
        name,
        description = "",
        component,
        category,
      } = (node.props ?? {}) as {
        id?: string;
        name?: string;
        description?: string;
        component?: React.ReactNode; // optional: if consumer passes <Widget component={...} />
        category?: string;
        children?: React.ReactNode;
      };
      if (!id || !name) return;

      // Prefer an explicit `component` prop if supplied; otherwise use children
      const childNode: React.ReactNode =
        typeof component !== "undefined"
          ? component
          : (node as React.ReactElement<any>).props.children;

      // IMPORTANT: Widget.tsx expects a function at `content`
      const contentObj: WidgetContent = {
        id,
        name,
        description,
        category: category ?? "General",
        // Make it a function that returns the provided element
        content: () => <>{childNode}</>,
      } as unknown as WidgetContent;

      list.push(contentObj);
    });

    setContents(list);
    updateInitialLoadDataSnacks(true);
  }, [children]);

  // ---------- Reconcile newly provided children with saved layout ----------
  React.useEffect(() => {
    if (!contents.length || !initialLoadDataSnacks) return;

    setConfigState((prev) => {
      const existing = new Set(prev.map((p) => p.id));
      const toAdd: WidgetConfig[] = contents
        .filter((c) => !existing.has(c.id))
        .map((c) => ({
          id: c.id,
          width: 12,
          show: false, // start hidden; user can add via the picker
          position: { row: -1, column: -1, level: -1 },
          data: null,
        }));

      if (toAdd.length === 0) return prev;

      const merged = [...prev, ...toAdd];
      // persist new layout immediately
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(merged));
      } catch {}
      onConfigChange?.(merged);
      return merged;
    });
  }, [contents, initialLoadDataSnacks]);

  // ---------- Initial config load (from storage or default from children order) ----------
  React.useEffect(() => {
    // When contents are ready, try to load stored config; otherwise create a default layout
    if (!initialLoadDataSnacks) return;

    const stored = loadStoredConfig();
    if (stored && stored.length) {
      setConfigState(stored);
      updateInitialLoadDataSnackConfig(true);
      return;
    }

    // First run: seed from props.defaultLayout if provided, else compute.
    const childIds = contents.map((c) => c.id);

    let initial: WidgetConfig[] = [];

    if (defaultLayout && defaultLayout.length) {
      // Map consumer positions -> internal shape; keep only IDs that exist in children
      const fromProps = defaultLayout
        .filter((p) => childIds.includes(p.widgetId))
        .map<WidgetConfig>((p) => ({
          id: p.widgetId,
          width: p.width ?? 12,
          show: p.show ?? true,
          position: { row: p.row, column: p.column, level: p.level },
          data: null,
        }));

      // Append any child IDs not covered by defaultLayout using a computed layout
      const covered = new Set(fromProps.map((c) => c.id));
      const missingIds = childIds.filter((id) => !covered.has(id));
      const computed = computeDefaultLayout(missingIds, {
        columns: 2,
        showByDefault: true,
      });

      initial = [...fromProps, ...computed];
    } else {
      // No defaultLayout provided → fall back to computed 2-column layout
      initial = computeDefaultLayout(childIds, {
        columns: 2,
        showByDefault: true,
      });
    }

    setConfigState(initial);
    saveStoredConfig(initial);
    updateInitialLoadDataSnackConfig(true);
  }, [initialLoadDataSnacks, contents, defaultLayout]);

  // ---------- Leave edit mode -> reload stored config ----------
  React.useEffect(() => {
    if (edit) return;
    const stored = loadStoredConfig();
    if (stored && stored.length) {
      setConfigState(stored);
    }
  }, [edit]);

  // ---------- Periodic refresh (only when not editing) ----------
  periodicHook(() => {
    if (edit) return;
    const stored = loadStoredConfig();
    if (stored && stored.length) {
      setConfigState(stored);
    }
  }, 300000);

  // ---------- Keep preview aligned after scroll ends ----------
  React.useEffect(() => {
    const onScrollEnd = () => {
      if (!edit) return;
      const preview = document.getElementById("touch-item");
      if (preview) preview.style.top = `${touchPreviewPosition}px`;
    };
    window.addEventListener("scrollend", onScrollEnd);
    return () => window.removeEventListener("scrollend", onScrollEnd);
  }, [edit, touchPreviewPosition]);

  // ---------- Actions ----------
  function removeDataSnack(config: WidgetConfig): void {
    if (!edit) return;
    const idx = getConfigIndex(config.id);
    if (idx >= 0) {
      const next = [...configState];
      next[idx] = { ...next[idx], show: false };
      setConfigState(next);
      updateConfig(next);
    }
  }

  function openDataSnackSelector(ref: NewWidgetRef): void {
    setAddWidgetOpen(true);
    updateAddWidgetRef(ref);
  }

  function closeDataSnackSelector(): void {
    setAddWidgetOpen(false);
    updateAddWidgetRef(null);
  }

  function addDataSnackToConfig(id: string): void {
    if (!addWidgetRef) return;

    let idx = getConfigIndex(id);

    // If the widget isn't in the config yet, register it (hidden) first
    if (idx < 0) {
      const newCfg: WidgetConfig = {
        id,
        width: 12,
        show: false,
        position: { row: -1, column: -1, level: -1 },
        data: null,
      };
      setConfigState((prev) => {
        const merged = [...prev, newCfg];
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(merged));
        } catch {}
        onConfigChange?.(merged);
        return merged;
      });
    }

    // Defer one tick so the new entry is in state before reconfigure runs.
    setTimeout(() => {
      const idxNow = getConfigIndex(id);
      const moving = idxNow >= 0 ? configState[idxNow] : null;
      boundReconfigure(
        addWidgetRef.position,
        addWidgetRef.end,
        addWidgetRef.config,
        moving ?? null
      );
      updateAddWidgetRef(null);
      closeDataSnackSelector();
    }, 0);
  }

  // ---------- Bind dependency-free helpers ----------
  const boundUpdateConfig = React.useCallback(() => {
    updateConfig();
  }, [updateConfig]);

  const boundReconfigure = React.useCallback(
    (
      type: PositionType,
      end: boolean,
      refConfig: WidgetConfig,
      movingConfig?: WidgetConfig | null
    ) =>
      reconfigurePosition(type, end, refConfig, movingConfig ?? null, {
        dragConfig,
        setDragConfig,
        configState,
        getConfigIndex,
        updateConfig: boundUpdateConfig,
      }),
    [dragConfig, configState, setDragConfig, boundUpdateConfig]
  );

  const boundUpdateTouchDrop = React.useCallback(
    (el: HTMLElement | null) =>
      updateTouchDropElement(el, { touchDropElement, setTouchDropElement }),
    [touchDropElement]
  );

  const onDragStart = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) =>
      handleDragStart(e, { setDragConfig, configState, getConfigIndex }),
    [setDragConfig, configState]
  );

  const onDragEnd = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => handleDragEnd(e, { setDragConfig }),
    [setDragConfig]
  );

  const onTouchStart = React.useCallback(
    (e: React.TouchEvent<HTMLDivElement>) =>
      handleTouchStart(e, {
        edit,
        dragConfig,
        setDragConfig,
        configState,
        getConfigIndex,
        contents,
        isSmallScreen,
      }),
    [edit, dragConfig, setDragConfig, configState, contents]
  );

  const onTouchMove = React.useCallback(
    (e: React.TouchEvent<HTMLDivElement>) =>
      handleTouchMove(e, {
        edit,
        drawerWidth: 0,
        setTouchPreviewPosition,
        updateTouchDropElement: boundUpdateTouchDrop,
      }),
    [edit, setTouchPreviewPosition, boundUpdateTouchDrop]
  );

  const onTouchEnd = React.useCallback(
    (e: React.TouchEvent<HTMLDivElement>) =>
      handleTouchEnd(e, {
        edit,
        touchDropElement,
        updateTouchDropElement: boundUpdateTouchDrop,
        reconfigurePosition: boundReconfigure,
        setDragConfig,
      }),
    [
      edit,
      touchDropElement,
      boundUpdateTouchDrop,
      boundReconfigure,
      setDragConfig,
    ]
  );

  const availableToAdd: AddableWidget[] = React.useMemo(() => {
    return contents
      .filter((c) => {
        const idx = getConfigIndex(c.id);
        return idx < 0 || !configState[idx].show;
      })
      .map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        category: (c as any).category ?? "General",
      }));
  }, [contents, configState]);

  // ---------- UI ----------
  return (
    <>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {/* Inline, package-owned widget selector (no external dependency) */}
        <AddWidgetDialog
          open={addWidgetOpen}
          onClose={closeDataSnackSelector}
          widgets={availableToAdd}
          onSelect={(id) => addDataSnackToConfig(id)}
        />

        {loginStatus ? (
          <div
            onDragOver={(event: DragEvent) => {
              event.preventDefault();
            }}
            id="dragArea"
          >
            {/* Header bar */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="h4" component="h1" sx={{ my: 3 }}>
                Dashboard
              </Typography>

              <Button
                variant="contained"
                disableElevation
                onClick={(event: React.MouseEvent<HTMLElement>) => {
                  setOptionsAnchor(event.currentTarget);
                }}
                endIcon={<KeyboardArrowDownIcon />}
                sx={{
                  display: edit ? "none" : "inline-flex",
                }}
              >
                Options
              </Button>

              <Menu
                open={Boolean(optionsAnchor)}
                anchorEl={optionsAnchor}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                sx={{ mt: "1px" }}
                onClose={() => setOptionsAnchor(null)}
              >
                <MenuItem
                  onClick={() => {
                    setEdit(true);
                    setOptionsAnchor(null);
                  }}
                >
                  <EditIcon sx={{ mr: 1, fontSize: "1.1em" }} />
                  Edit dashboard
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setOptionsAnchor(null);
                    setResetDialogOpen(true);
                  }}
                >
                  <RestartAltIcon sx={{ mr: 1, fontSize: "1.1em" }} />
                  Reset to default
                </MenuItem>
              </Menu>

              <Button
                variant="contained"
                startIcon={<DoneIcon />}
                sx={{
                  display:
                    configGrid.length === 0 || !edit ? "none" : "inline-flex",
                  position: edit ? "fixed" : "absolute",
                  zIndex: 30,
                  right: "24px",
                }}
                onClick={() => setEdit(false)}
              >
                {edit ? "Finish" : "Edit"}
              </Button>

              <Dialog
                open={resetDialogOpen}
                onClose={() => setResetDialogOpen(false)}
              >
                <DialogTitle id="alert-dialog-title">
                  Reset dashboard to default settings
                </DialogTitle>
                <DialogContent>
                  Do you really want to reset the dashboard to default settings?
                  This action cannot be undone.
                </DialogContent>
                <DialogActions>
                  <Button
                    variant="contained"
                    color="error"
                    onClick={() => setResetDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => {
                      window.localStorage.removeItem(storageKey);
                      window.location.reload();
                    }}
                  >
                    Reset dashboard
                  </Button>
                </DialogActions>
              </Dialog>
            </Box>

            {/* Grid */}
            <Box>
              {configGrid.length === 0
                ? initialLoadUI(
                    initialLoadDataSnacks,
                    initialLoadDataSnackConfig
                  )
                : configGrid.map((row: WidgetConfig[][], rowIndex: number) => (
                    <React.Fragment key={rowIndex}>
                      {/* Add row above first row */}
                      {rowIndex === 0 && row.length > 1 ? (
                        <Box
                          className={customClasses.addDataSnackButtonRow}
                          sx={{
                            display: {
                              xs: "none",
                              md: edit ? "block" : "none",
                            },
                            mb: 2,
                          }}
                        >
                          <Button
                            variant="outlined"
                            sx={{ width: "100%", height: "100%" }}
                            onClick={() => {
                              openDataSnackSelector({
                                position: PositionType.NEW_ROW,
                                end: false,
                                config: row[0][0],
                              });
                            }}
                            data-end={false}
                            className="drop-indicator drop-indicator-button"
                            data-type={PositionType.NEW_ROW}
                            data-config={JSON.stringify(row[0][0])}
                            onDragEnter={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "#bbdefb";
                            }}
                            onDragLeave={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "none";
                            }}
                            onDrop={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "none";
                              boundReconfigure(
                                PositionType.NEW_ROW,
                                false,
                                row[0][0]
                              );
                            }}
                          >
                            <AddIcon />
                          </Button>
                        </Box>
                      ) : null}

                      <Grid container spacing={2} sx={{ mb: 3 }}>
                        {handleRow({
                          row,
                          rowIndex,
                          edit,
                          dragConfig,
                          configState,
                          openDataSnackSelector,
                          reconfigurePosition: boundReconfigure,
                          renderColumn: (column, r, c) =>
                            handleColumn({
                              column,
                              rowIndex: r,
                              columnIndex: c,
                              edit,
                              contents,
                              configState,
                              isSmallScreen,
                              handleDragStart: onDragStart,
                              handleDragEnd: onDragEnd,
                              handleTouchStart: onTouchStart,
                              handleTouchEnd: onTouchEnd,
                              handleTouchMove: onTouchMove,
                              openDataSnackSelector,
                              reconfigurePosition: boundReconfigure,
                              removeDataSnack,
                              configGrid,
                            }),
                        })}
                      </Grid>

                      {/* Add row below */}
                      {row.length > 1 ? (
                        <Box
                          className={customClasses.addDataSnackButtonRow}
                          sx={{
                            display: {
                              xs: "none",
                              md: edit ? "block" : "none",
                            },
                            mb: 2,
                          }}
                        >
                          <Button
                            variant="outlined"
                            sx={{ width: "100%", height: "100%" }}
                            onClick={() => {
                              openDataSnackSelector({
                                position: PositionType.NEW_ROW,
                                end: true,
                                config: row[0][0],
                              });
                            }}
                            data-end={true}
                            className="drop-indicator drop-indicator-button"
                            data-type={PositionType.NEW_ROW}
                            data-config={JSON.stringify(row[0][0])}
                            onDragEnter={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "#bbdefb";
                            }}
                            onDragLeave={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "none";
                            }}
                            onDrop={(
                              event: React.DragEvent<HTMLButtonElement>
                            ) => {
                              event.currentTarget.style.background = "none";
                              boundReconfigure(
                                PositionType.NEW_ROW,
                                true,
                                row[0][0]
                              );
                            }}
                          >
                            <AddIcon />
                          </Button>
                        </Box>
                      ) : null}
                    </React.Fragment>
                  ))}
            </Box>
          </div>
        ) : (
          <>
            <Typography variant="h4" component="h1" sx={{ my: 3 }}>
              Dashboard
            </Typography>
            {initialLoadDataSnacks && initialLoadDataSnackConfig ? (
              <Typography sx={{ mt: 3 }}>
                Please{" "}
                <a
                  href="/auth/login?next=dashboard"
                  style={{
                    textDecoration: "none",
                    color: theme.palette.primary.main,
                  }}
                >
                  <Box component="span" sx={{ color: "primary.main" }}>
                    log in
                  </Box>
                </a>{" "}
                to see your dashboard
              </Typography>
            ) : null}
          </>
        )}
      </ThemeProvider>
    </>
  );
}

// Small helper for the empty state UI
function initialLoadUI(
  initialLoadDataSnacks: boolean,
  initialLoadDataSnackConfig: boolean
): JSX.Element {
  return initialLoadDataSnacks && initialLoadDataSnackConfig ? (
    <Alert severity="error">
      We are currently experiencing a problem retrieving your project data.
      Please try again later.
    </Alert>
  ) : (
    <Box sx={{ width: "100%" }}>
      <LinearProgress />
    </Box>
  );
}
