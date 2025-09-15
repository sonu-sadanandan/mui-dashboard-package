import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { styled } from "@mui/material/styles";

export type TableWidgetProps = {
  id: string;
  name: string;
  description?: string;
  category?: string;
  data: (string | number)[][];
  headers?: string[];
};

const StyledTableContainer = styled(TableContainer)(({ theme }) => ({
  overflowX: "auto",
  maxWidth: "100%",

  "&::-webkit-scrollbar": {
    height: 6, // keep the space reserved
  },
  "&::-webkit-scrollbar-track": {
    backgroundColor: "transparent",
  },
  "&::-webkit-scrollbar-thumb": {
    backgroundColor: "transparent",
    borderRadius: 4,
  },
  "&:hover::-webkit-scrollbar-track": {
    backgroundColor: theme.palette.mode === "dark" ? "#222" : "#eee",
  },
  "&:hover::-webkit-scrollbar-thumb": {
    backgroundColor: theme.palette.primary.main,
  },
  "&:hover::-webkit-scrollbar-thumb:hover": {
    backgroundColor: theme.palette.primary.dark,
  },

  /* Firefox: thin scrollbar, but transparent until hover */
  scrollbarWidth: "thin",
  scrollbarColor: "transparent transparent",
  "&:hover": {
    scrollbarColor: `${theme.palette.primary.main} ${
      theme.palette.mode === "dark" ? "#222" : "#eee"
    }`,
  },
}));

const TableWidget: React.FC<TableWidgetProps> & {
  __asDashboardWidget?: (p: TableWidgetProps) => {
    id: string;
    name: string;
    description?: string;
    category?: string;
    component: React.ReactNode;
  };
} = () => null;
TableWidget.__asDashboardWidget = (props) => {
  const table = (
    <StyledTableContainer>
      <Table
        sx={{ minWidth: 650 }}
        size="small"
        aria-label={`${props.name} table`}
      >
        {props.headers?.length ? (
          <TableHead>
            <TableRow>
              {props.headers.map((h, i) => (
                <TableCell
                  key={`h-${i}`}
                  sx={{
                    fontWeight: "bold",
                    fontSize: "1rem",
                    backgroundColor: "action.hover",
                  }}
                >
                  {h}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
        ) : null}
        <TableBody>
          {props.data.map((row, r) => (
            <TableRow
              key={`r-${r}`}
              sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
            >
              {row.map((cell, c) => (
                <TableCell key={`c-${r}-${c}`}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </StyledTableContainer>
  );

  return {
    id: props.id,
    name: props.name,
    description: props.description,
    category: props.category ?? "General",
    component: table,
  };
};

export default TableWidget;
