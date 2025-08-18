import * as React from "react";

export interface DashboardProps {
  title?: string;
  children?: React.ReactNode;
}

export function Dashboard({ title, children }: DashboardProps) {
  return (
    <section style={{ padding: 16 }}>
      {title && <h2 style={{ margin: 0, marginBottom: 12 }}>{title}</h2>}
      <div>{children}</div>
    </section>
  );
}

export default Dashboard;
