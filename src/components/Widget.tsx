import * as React from "react";

export interface WidgetProps {
  title?: string;
  children?: React.ReactNode;
}

export function Widget({ title, children }: WidgetProps) {
  return (
    <article style={{ padding: 12, border: "1px solid #eee", borderRadius: 8 }}>
      {title && <h3 style={{ marginTop: 0 }}>{title}</h3>}
      <div>{children}</div>
    </article>
  );
}

export default Widget;
