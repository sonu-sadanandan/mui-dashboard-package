// React imports
import React, { type DragEvent, type JSX } from "react";

// MUI imports
import { Box, Button, LinearProgress, Typography, Alert } from "@mui/material";

// Icon imports
import AddIcon from "@mui/icons-material/Add";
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

export type DashboardHandle = {
  resetToDefault: () => void; // Force the layout back to the standard/default (uses `defaultLayout` if provided).
  setLayout: (next: WidgetConfig[] | DefaultWidgetPosition[]) => void; // Replace the current layout programmatically (fully controlled path).
  getLayout: () => WidgetConfig[]; // Read the current normalized layout.
};

export type DashboardProps = {
  children: React.ReactNode;
  storageKey?: string;
  onConfigChange?: (configs: WidgetConfig[]) => void;
  mode?: "system" | "light" | "dark";
  themeOptions?: ThemeOptions;
  defaultLayout?: DefaultWidgetPosition[];
  editMode?: boolean;
  //onEditModeChange?: (editing: boolean) => void;
};

type NewWidgetRef = {
  config: WidgetConfig;
  position: PositionType;
  end: boolean;
};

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

const Dashboard = React.forwardRef<DashboardHandle, DashboardProps>(
  (
    {
      children,
      storageKey = "dataSnackConfig",
      onConfigChange,
      mode = "system",
      themeOptions,
      defaultLayout,
      editMode,
    }: DashboardProps,
    ref
  ): JSX.Element => {
    const loginStatus = true;

    // ---------- Local state ----------
    const [internalEdit, _] = React.useState(false);
    const isControlledEdit = typeof editMode === "boolean"; // Controlled edit mode bridge
    const edit = isControlledEdit ? (editMode as boolean) : internalEdit;
    const [dragConfig, setDragConfig] = React.useState<WidgetConfig | null>(
      null
    );

    const [addWidgetOpen, setAddWidgetOpen] = React.useState(false);
    const [addWidgetRef, updateAddWidgetRef] =
      React.useState<NewWidgetRef | null>(null);

    const [configState, setConfigState] = React.useState<WidgetConfig[]>([]);
    const [contents, setContents] = React.useState<WidgetContent[]>([]);

    const [touchDropElement, setTouchDropElement] =
      React.useState<HTMLElement | null>(null);
    const [touchPreviewPosition, setTouchPreviewPosition] = React.useState(0);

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
          if (!levelSets[row][colIdx])
            levelSets[row][colIdx] = new Set<number>();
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

        const t: any = node.type as any;

        // Look for the adapter on the component or common wrappers (memo/forwardRef)
        const adaptFn =
          t?.__asDashboardWidget ||
          t?.type?.__asDashboardWidget || // React.memo(...)
          t?.render?.__asDashboardWidget; // React.forwardRef(...)

        if (typeof adaptFn === "function") {
          const adapted = adaptFn(node.props);
          if (!adapted?.id || !adapted?.name || !adapted?.component) return;
          list.push({
            id: adapted.id,
            name: adapted.name,
            description: adapted.description ?? "",
            category: adapted.category ?? "General",
            content: () => <>{adapted.component}</>,
          } as WidgetContent);
          return;
        }

        // Fallback: <Widget> pattern using children/component
        const {
          id,
          name,
          description = "",
          component,
          category,
        } = node.props as any;
        if (!id || !name) return;

        const childNode =
          typeof component !== "undefined"
            ? component
            : (node as React.ReactElement<any>).props.children;

        if (childNode == null) return;

        list.push({
          id,
          name,
          description,
          category: category ?? "General",
          content: () => <>{childNode}</>,
        } as WidgetContent);
      });

      setContents(list);
      updateInitialLoadDataSnacks(true);
    }, [children]);

    // ---------- Reconcile newly provided children with saved layout ----------
    React.useEffect(() => {
      if (
        !contents.length ||
        !initialLoadDataSnacks ||
        !initialLoadDataSnackConfig
      )
        return;
      setConfigState((prev) => {
        if (!prev.length) return prev;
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
    }, [contents, initialLoadDataSnacks, initialLoadDataSnackConfig]);

    // Hide configs whose id isn't present in current children
    React.useEffect(() => {
      if (!contents.length) return;
      const valid = new Set(contents.map((c) => c.id));

      setConfigState((prev) => {
        let changed = false;
        const next = prev.map((cfg) => {
          if (valid.has(cfg.id)) return cfg;
          if (!cfg.show && cfg.position.row === -1) return cfg; // already hidden
          changed = true;
          return {
            ...cfg,
            show: false,
            position: { row: -1, column: -1, level: -1 },
          };
        });
        if (changed) {
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {}
          onConfigChange?.(next);
        }
        return next;
      });
    }, [contents]);

    // ---------- Initial config load (from storage or default from children order) ----------
    React.useEffect(() => {
      if (!initialLoadDataSnacks) return; // When contents are ready, try to load stored config; otherwise create a default layout
      const stored = loadStoredConfig();
      if (stored && stored.length) {
        setConfigState(stored);
        updateInitialLoadDataSnackConfig(true);
        return;
      }

      const childIds = contents.map((c) => c.id); // First run: seed from props.defaultLayout if provided, else compute.
      let initial: WidgetConfig[] = [];
      if (defaultLayout && defaultLayout.length) {
        const fromProps = defaultLayout // Map consumer positions -> internal shape; keep only IDs that exist in children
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
      (e: React.DragEvent<HTMLDivElement>) =>
        handleDragEnd(e, { setDragConfig }),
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

    // Compute a fresh default from children + defaultLayout
    const computeFreshDefault = React.useCallback((): WidgetConfig[] => {
      const childIds = contents.map((c) => c.id);

      if (defaultLayout && defaultLayout.length) {
        const fromProps = defaultLayout
          .filter((p) => childIds.includes(p.widgetId))
          .map<WidgetConfig>((p) => ({
            id: p.widgetId,
            width: p.width ?? 12,
            show: p.show ?? true,
            position: { row: p.row, column: p.column, level: p.level },
            data: null,
          }));

        const covered = new Set(fromProps.map((c) => c.id));
        const missingIds = childIds.filter((id) => !covered.has(id));

        const computed = computeDefaultLayout(missingIds, {
          columns: 2,
          showByDefault: true,
        });

        return [...fromProps, ...computed];
      }

      // No defaultLayout: compute from children order
      return computeDefaultLayout(childIds, {
        columns: 2,
        showByDefault: true,
      });
    }, [contents, defaultLayout]);

    // Reset to default without page reload
    const resetToDefault = React.useCallback(() => {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {}
      const initial = computeFreshDefault();
      setConfigState(initial);
      saveStoredConfig(initial);
    }, [storageKey, computeFreshDefault, saveStoredConfig]);

    // Allow host to replace layout programmatically
    const setLayout = React.useCallback(
      (next: WidgetConfig[] | DefaultWidgetPosition[]) => {
        let normalized: WidgetConfig[];

        if (
          Array.isArray(next) &&
          next.length > 0 &&
          "position" in (next[0] as any)
        ) {
          normalized = next as WidgetConfig[];
        } else {
          // Treat as DefaultWidgetPosition[]
          const childIds = contents.map((c) => c.id);
          normalized = (next as DefaultWidgetPosition[])
            .filter((p) => childIds.includes(p.widgetId))
            .map<WidgetConfig>((p) => ({
              id: p.widgetId,
              width: p.width ?? 12,
              show: p.show ?? true,
              position: { row: p.row, column: p.column, level: p.level },
              data: null,
            }));
        }

        setConfigState(normalized);
        saveStoredConfig(normalized);
      },
      [contents, saveStoredConfig]
    );

    // Let host read current layout
    const getLayout = React.useCallback(() => configState, [configState]);

    React.useImperativeHandle(ref, () => ({
      resetToDefault,
      setLayout,
      getLayout,
    }));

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

    const allWidgets: AddableWidget[] = React.useMemo(
      () =>
        contents.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          category: (c as any).category ?? "General",
        })),
      [contents]
    );

    // What is currently on the dashboard (visible)
    const addedIds: string[] = React.useMemo(
      () => configState.filter((c) => c.show).map((c) => c.id),
      [configState]
    );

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
            allWidgets={allWidgets}
            addedIds={addedIds}
            onSelect={(id) => addDataSnackToConfig(id)}
            showAdded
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
              </Box>

              {/* Grid */}
              <Box>
                {configGrid.length === 0
                  ? initialLoadUI(
                      initialLoadDataSnacks,
                      initialLoadDataSnackConfig
                    )
                  : configGrid.map(
                      (row: WidgetConfig[][], rowIndex: number) => (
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
                                  event.currentTarget.style.background =
                                    "#bbdefb";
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

                          <Box
                            sx={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 2,
                              mb: 3,
                              alignItems: "stretch",
                              width: "100%",
                              boxSizing: "border-box",
                            }}
                          >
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
                          </Box>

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
                                  event.currentTarget.style.background =
                                    "#bbdefb";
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
                      )
                    )}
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
);

export default Dashboard;
