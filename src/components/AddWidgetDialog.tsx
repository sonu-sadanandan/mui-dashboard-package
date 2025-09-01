import * as React from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItemButton,
  ListItemText,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

export type AddableWidget = {
  id: string;
  name: string;
  description?: string;
  category?: string; // "General" if not provided
};

export type AddWidgetDialogProps = {
  open: boolean;
  onClose: () => void;
  widgets: AddableWidget[]; // already filtered to "available to add"
  onSelect: (id: string) => void; // add handler
};

export default function AddWidgetDialog({
  open,
  onClose,
  widgets,
  onSelect,
}: AddWidgetDialogProps) {
  // group by category
  const groups = React.useMemo(() => {
    const byCat = new Map<string, AddableWidget[]>();
    (widgets ?? []).forEach((w) => {
      const cat = w.category ?? "General";
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat)!.push(w);
    });
    const sorted = Array.from(byCat.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    return sorted;
  }, [widgets]);

  const [tab, setTab] = React.useState(0);
  const [accOpen, setAccOpen] = React.useState<string | false>(false);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Select a widget to add</DialogTitle>
      <DialogContent dividers>
        {/* Desktop: Tabs */}
        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="scrollable"
              scrollButtons="auto"
            >
              {groups.map(([cat], i) => (
                <Tab
                  key={cat}
                  label={cat}
                  id={`tab-${i}`}
                  aria-controls={`panel-${i}`}
                />
              ))}
            </Tabs>
          </Box>

          {groups.map(([cat, items], i) => (
            <div
              key={cat}
              role="tabpanel"
              hidden={tab !== i}
              id={`panel-${i}`}
              aria-labelledby={`tab-${i}`}
            >
              <Box sx={{ p: 2, display: tab === i ? "block" : "none" }}>
                {items.length === 0 ? (
                  <Typography variant="body2" sx={{ opacity: 0.7 }}>
                    No widgets available
                  </Typography>
                ) : (
                  <List dense disablePadding>
                    {items.map((w) => (
                      <ListItemButton key={w.id} onClick={() => onSelect(w.id)}>
                        <ListItemText
                          primary={w.name}
                          secondary={w.description}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                )}
              </Box>
            </div>
          ))}
        </Box>

        {/* Mobile: Accordions */}
        <Box sx={{ display: { xs: "block", md: "none" } }}>
          {groups.map(([cat, items]) => (
            <Accordion
              key={cat}
              expanded={accOpen === cat}
              onChange={(_, open) => setAccOpen(open ? cat : false)}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>{cat}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                {items.length === 0 ? (
                  <Typography variant="body2" sx={{ opacity: 0.7 }}>
                    No widgets available
                  </Typography>
                ) : (
                  <List dense disablePadding>
                    {items.map((w) => (
                      <ListItemButton key={w.id} onClick={() => onSelect(w.id)}>
                        <ListItemText
                          primary={w.name}
                          secondary={w.description}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                )}
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
