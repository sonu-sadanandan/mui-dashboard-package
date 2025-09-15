Welcome to PC2 mui-dashboard

# @pc2/mui-dashboard

Reusable Dashboard components for PC².

## TL;DR

```bash
# one-time registry setup (project endpoint)
npm config set @pc2:registry https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/

# authenticate (local dev)
# Use a Personal Access Token (api) OR a Deploy Token (read_package_registry):
echo "//git.uni-paderborn.de/api/v4/projects/8899/packages/npm/:_authToken=<YOUR_TOKEN>" >> .npmrc

# install
npm i @pc2/mui-dashboard
```

> Tip: **Don’t commit tokens**. Keep them in your local `~/.npmrc` or inject via CI variables.

---

## Requirements

- React **19** or higher (peer dependency)
- Any modern bundler (Vite, Next.js, Webpack)

## Install

### 1) Point the `@pc2` scope to this project’s registry

Use the **project endpoint** (most reliable for auth):

```bash
npm config set @pc2:registry https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/
```

> You can also set this in a project-level `.npmrc`.

### 2) Authenticate (local development)

Create a **Personal Access Token** (`api` scope) or a **Deploy Token** (`read_package_registry`), then:

```ini
# .npmrc (project root or ~/.npmrc)
@pc2:registry=https://git.uni-paderborn.de/api/v4/projects/8899/packages/npm/
//git.uni-paderborn.de/api/v4/projects/8899/packages/npm/:_authToken=<YOUR_TOKEN>
```

### 3) Install the package

```bash
npm i @pc2/mui-dashboard
# or
yarn add @pc2/mui-dashboard
# or
pnpm add @pc2/mui-dashboard
```

---

## Use

```tsx
// Example usage
import { Dashboard, Widget } from "@pc2/mui-dashboard";
// or: import MyComponent from "@pc2/mui-dashboard/SomeComponent";

export default function App() {
  return (
    <Dashboard
      storageKey="my.dashboard" // optional: where layout is saved (localStorage)
      mode="dark" // "system" | "light" | "dark" (default: "system")
    >
      <Widget
        id="project-list"
        name="Project list"
        description="Shows projects"
        category="Mit-arbeiter"
      >
        <div>Project list content</div>
      </Widget>
      {/* You can also pass the Widget JSX component along with the props */}
      <Widget
        id={AnalogClockID}
        name={AnalogClockNAME}
        description={AnalogClockDESCRIPTION}
        component={<AnalogClock />}
      />
    </Dashboard>
  );
}
```

### To see a detailed example of how to use the `<Dashboard/>` and `<Widget/>` components, see the code in `./examples/App.tsx`.

TypeScript types are bundled, so imports are typed out of the box.

---

## Using in CI (consumer projects)

If your project is built in GitLab CI, add an `.npmrc` **at runtime** (do not commit secrets):

```yaml
# .gitlab-ci.yml (consumer project)
image: node:20

install:
  stage: build
  script:
    - echo "@pc2:registry=https://${CI_SERVER_HOST}/api/v4/projects/8899/packages/npm/" > .npmrc
    - echo "//${CI_SERVER_HOST}/api/v4/projects/8899/packages/npm/:_authToken=${CI_JOB_TOKEN}" >> .npmrc
    - npm ci
    - npm run build
```

- `CI_JOB_TOKEN` works for **read** from the registry on most GitLab instances.
- If your instance restricts job tokens, use a **Deploy Token** instead and inject it as a CI variable (`NPM_TOKEN`).

---

## To contribute to this package

After the necessary changes, do the following :

```
# bump version in package.json
npm version 0.0.X --no-git-tag-version
git add package.json package-lock.json
git commit -am "chore(release): v0.0.X"
git tag v0.0.X
git push origin HEAD --tags
```
