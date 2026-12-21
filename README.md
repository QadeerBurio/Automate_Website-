# Automate_Website-: DevOS dashboard

The DevOS web dashboard, built with Next.js 16 and React. It talks to the DevOS API ([Automate_server](https://github.com/QadeerBurio/Automate_server)) over HTTP, and receives live updates over Socket.IO.

**Pages:**

| Page | Purpose |
|---|---|
| Login | Sign in |
| Dashboard | Overview |
| Tasks, task detail | Create tasks, follow live progress, start/pause/resume/retry/cancel |
| Projects, project detail | Repository, execution mode, agent permissions, encrypted secrets |
| Agents | Agent sessions |
| Approvals | Approve or reject risky actions |
| Reports | Task reports and summaries |
| GitHub | Branches, CI runs, PRs |
| Monitoring | Machines, queue, health |
| Settings | Users, machine registration, agent versions |

## Run

```
npm ci
npm run dev        # http://localhost:3000, expects the API at NEXT_PUBLIC_API_URL (default http://localhost:4000)
npm run build
```

Container image:

```
docker build -f deploy/Dockerfile.frontend --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 -t devos-frontend .
```

The image holds only the standalone server, runs as a non-root user, and is health-checked on `/login`.

`packages/shared` is a vendored copy owned by [DevOS-Agent](https://github.com/QadeerBurio/DevOS-Agent). See `REPOSITORIES.md`.
