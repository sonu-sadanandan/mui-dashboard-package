// MUI imports
import { Paper } from "@mui/material";
import type { JSX } from "react";

export interface WidgetContent {
  id: string;
  dataSnackId?: string;
  projectId?: string;
  projectName?: string;
  category?: string;
  name: string;
  description: string;
  content: (data: any) => JSX.Element;
}

export interface WidgetConfig {
  id: string;
  dataSnackId?: string;
  projectId?: string;
  show: boolean;
  position: {
    row: number;
    column: number;
    level: number;
  };
  width: number;
  data: any;
}

/**
 * Creates a Widget component based on the provided content and config.
 *
 * @param {Object} options - The options object.
 * @param {WidgetContent} options.content - The content to be rendered within the Widget.
 * @param {WidgetConfig} options.config - The configuration object for the Widget.
 *
 * @returns {JSX.Element} - The created Widget component.
 */
export default function Widget({
  content,
  config,
}: {
  content: WidgetContent;
  config: WidgetConfig;
}): JSX.Element {
  return (
    <Paper
      elevation={2}
      sx={{
        p: 3,
        pb: 5,
        height: "100%",
        width: "100%",
      }}
      className="data-snack"
    >
      {content.content(config.data)}
    </Paper>
  );
}
