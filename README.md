# GitLab → Slack Merge Request Bot
<img width="1024" height="1024" alt="chatgpt_image_aug_8__2025__09_38_00_am__1_" src="https://github.com/user-attachments/assets/3b8f0f16-7a62-4092-87a4-bc7f4fc548f9" />

- Automating nitpicks, one MR at a time.

- MR.BOT lurks in your Slack, gleefully announcing every new merge request so no one can claim they “didn’t see it.” It lives to stir code reviews, spark debates over variable names, and remind you that your “quick change” now has 47 comments.

- Post and update GitLab Merge Request activity in a Slack channel. This small Node/TypeScript service listens to GitLab webhooks and posts a rich Slack message for new MRs, updates the message as approvals change, and deletes the message when the MR is merged or closed.

## Features

- Posts a rich Slack message when a qualifying MR is opened or reopened
- Updates the existing Slack message on MR updates (e.g., approvals, labels, title)
- Deletes the Slack message when the MR is merged or closed
- Extracts a Jira ticket from the source branch name (e.g., `KXI-12345`)
- Shows authors, reviewers, and approval progress

## How it works

- `src/index.ts` exposes a single endpoint `POST /gitlab-webhook` and routes incoming webhook payloads.
- `src/utils/slack.formatters.ts` builds Slack message payloads using block kit-style structures.
- `src/blocks/merge-request.ts` defines the Slack message blocks.
- `src/controllers/gitlab.controller.ts` calls GitLab’s REST API to fetch the current approval state for the MR.
- `src/controllers/slack.controller.ts` finds the timestamp (`ts`) of the previously posted message to support updates/deletes.
- `src/types/` contains TypeScript types for GitLab and Slack payloads.

## Prerequisites

- Node.js v18.18 or later (Project uses native `fetch` and ES2020 target)
- A Slack App with a bot token and the following scopes:
  - `chat:write`
  - `channels:history` (or `conversations.history`) to find/update existing messages
  - Add the bot to the target Slack channel
- A Slack Channel ID where messages will be posted
- A GitLab project where you can configure webhooks and create a Personal Access Token (for approvals API)

## Configuration

Copy `.env.example` to `.env` and fill in values:

```
PORT=3000
SLACK_BOT_TOKEN=xoxb-...
SLACK_CHANNEL_ID=C0123456789
GITLAB_PERSONAL_ACCESS_TOKEN=glpat-...
```

Environment variables are read in `src/index.ts` and `src/utils/slack.formatters.ts`.

### Slack app setup

1. Create a Slack App (from scratch) in your workspace
2. Enable Bot Token and install the app to your workspace
3. Add scopes: `chat:write`, `conversations.history`
4. Invite the bot to your target channel and note the Channel ID (e.g., `C0123456789`)

### GitLab webhook setup

1. In your GitLab project, go to Settings → Webhooks
2. URL: `https://your-server.example.com/gitlab-webhook` (or `http://localhost:3000/gitlab-webhook` for local testing)
3. Trigger: enable at least “Merge request events”
4. Optional but recommended: set a Secret Token and verify it in code (see “Hardening” below)

### GitLab approvals API access

Create a Personal Access Token with API scope and set `GITLAB_PERSONAL_ACCESS_TOKEN`. The service calls:

- `GET /projects/:id/merge_requests/:iid/approvals`

to render current approvals in Slack.

## Running locally

Install dependencies and start in dev mode (ts-node + nodemon):

```
npm install
npm run dev
```

The server listens on `PORT` (default 3000). Post a sample webhook payload to test:

```
POST http://localhost:3000/gitlab-webhook
Content-Type: application/json

{ ... GitLab MR event JSON ... }
```

See `src/mocks/webhook-mock.json` for an example payload structure you can adapt.

To build and run production-mode:

```
npm run build
npm start
```

## Deployment

This is a standard Node service and can be deployed anywhere you can run Node 18+ (Docker, VM, serverless with adapter, etc.). Ensure the service is reachable from GitLab over HTTPS and that environment variables are provided securely.

## Customization

The current implementation includes several organization-specific assumptions. To make this bot generic for wider use, consider the following customization points:

- Labels filter in `src/index.ts`:
  - The bot posts only for MRs labeled `InsightsUI` and not labeled `DRAFT`. Change or remove this logic to your needs.
- Jira detection in `src/utils/slack.formatters.ts`:
  - `jiraRegex = /^(KXI-\d+)/` and the Jira base URL `https://kxl.atlassian.net/` are hard-coded. Replace with your pattern and Jira site.
- User mapping in `src/constants/users.dict.ts`:
  - Maps GitLab `username` → Slack `user_id`. Replace with your team’s mapping or implement dynamic resolution.
- Slack emojis in `src/blocks/merge-request.ts`:
  - Custom emoji names like `jira-arrow`, `checking`, `code-review`, `redalert` may not exist in other workspaces. Replace with standard emojis or your own.
- Message correlation in `src/controllers/slack.controller.ts`:
  - The bot finds the message to update by searching channel history for messages with text `MR_MAIN_MESSAGE` and matching a header block whose `block_id` equals the MR `source_branch`.
  - For reliability, consider storing Slack `ts` by MR IID/URL in a small datastore (file, Redis, SQLite) instead of relying on history search and branch name.

## Hardening and production readiness

- Verify GitLab webhook secret token. Add middleware to validate `X-Gitlab-Token`.
- Add retry/backoff when calling Slack and GitLab APIs.
- Handle rate limits (`429`) from Slack; use `Retry-After` header.
- Validate incoming payloads against the expected MR schema.
- Add basic logging with request IDs and structured logs.
- Add tests. Repo includes Jest config, but no tests yet.

## Project scripts

- `npm run dev` – Start in watch mode with TypeScript transpilation
- `npm run build` – Compile TypeScript to `dist/`
- `npm start` – Run compiled code with source-map support
- `npm test` – Placeholder for Jest tests

## File structure

```
src/
  blocks/merge-request.ts      # Slack message block composition
  constants/users.dict.ts      # GitLab username -> Slack user_id mapping
  controllers/
    gitlab.controller.ts       # GitLab approvals API
    slack.controller.ts        # Slack history lookup for message ts
  mocks/                       # Example payloads
  types/                       # GitLab / Slack type definitions
  utils/slack.formatters.ts    # Slack message building
  index.ts                     # Express app and webhook routing
```

## Limitations

- Depends on a static user mapping; no dynamic Slack user resolution.
- Looks for a specific label (`InsightsUI`) and draft status; may skip events you expect.
- Uses the MR source branch as a correlation key; branches are not globally unique.
- Requires custom emojis to exist in your Slack workspace.

## Roadmap ideas

- Replace user mapping with Slack lookup by email (if available) or profile mapping
- Persist Slack message `ts` per MR in storage to remove channel history dependency
- Add slash commands or interactive buttons for reviewers to approve/ack
- Support more MR events and richer updates (pipelines, comments)
- Add GitLab webhook secret validation and tests

## License

Choose an open-source license before publishing (e.g., MIT, Apache-2.0). Add a `LICENSE` file at the repository root.
