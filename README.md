# SOPFlow

**Create with Claude. Execute with SOPFlow.**

SOPFlow is a SaaS platform that turns Claude conversations into structured, persistent Standard Operating Procedures (SOPs) via a genuine remote Model Context Protocol (MCP) server, lets humans review and refine checklists in a modern web dashboard, and publishes shareable interactive checklists with live completion tracking.

- **Zero embedded AI APIs or keys:** Claude handles all content generation natively inside the user's Claude account and invokes SOPFlow over MCP.
- **Single-service full-stack architecture:** Express backend serving the REST API, OAuth 2.1 endpoints, Streamable HTTP MCP server (`/mcp`), and the built React + Vite + Tailwind frontend.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router
- **Backend:** Node.js, Express, Zod
- **MCP Server:** Official `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport`) with OAuth 2.1 (RFC 9728, RFC 8414, RFC 7591 Dynamic Client Registration, PKCE S256)
- **Database:** PostgreSQL (`pg`) via `DATABASE_URL` in production (e.g., Supabase / Render Postgres), with built-in Node SQLite (`node:sqlite`) fallback for zero-config local execution

## Quick Start (Local)

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000`.

### Evaluation Demo Credentials

- **Email:** `demo@sopflow.app`
- **Password:** `sopflow-demo-2026`

## MCP Tools Exposed at `/mcp`

1. `create_sop` — Creates a new draft SOP (`creation_source = "claude_mcp"`) with ordered checklist steps and returns the SOP ID + editing URL.
2. `list_sops` — Lists workspace SOPs with IDs, titles, categories, and statuses.
3. `get_sop` — Retrieves a full SOP and its ordered steps by ID.
4. `update_sop` — Updates metadata or steps of an existing SOP.

## Connecting Claude

1. Open **Claude → Settings → Connectors → Add custom connector**.
2. Enter Name: `SOPFlow` and URL: `https://<your-deployed-domain>/mcp`.
3. Click **Connect** and authorize using the evaluation credentials above.
4. Prompt Claude:
   > "Create an employee onboarding SOP for a software startup with seven checklist steps covering document verification, account setup, security training, team introduction and first-week goals. Save it to SOPFlow as a draft."
