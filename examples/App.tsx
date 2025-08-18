// During dev we import from the local source (alias configured in vite.config.ts)
import { Dashboard, Widget } from "@pc2/mui-dashboard";

export default function App() {
  return (
    <Dashboard title="Demo Dashboard">
      <Widget title="First widget">Hello from Widget</Widget>
      <Widget title="Second widget">Another one</Widget>
    </Dashboard>
  );
}
