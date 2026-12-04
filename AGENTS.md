<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Sentinel AI project rules
- Flask Blue Team backend lives outside this repo (default http://127.0.0.1:5001); the app only calls its existing endpoints (src/services/api.ts). Never invent endpoints.
- Profiles (teacher/student/cyber) are a demo picker in localStorage (src/lib/role.ts); AppShell gates pages, Blue Team pages default to cyber-only via `allow`.
- Never show mock data for an unconnected module (Attendance, Red Team executor): show an honest "not connected" state.
- Red Team is read-only catalog + Explain; Execute stays disabled until the user confirms scope and a lab executor API exists. Lab targets must be private IPv4 only.

## OpenJarvis + voice
- Local Red Team execution uses the pinned upstream Python attacker through `local-red-team/run_lab.py`, served as a download; keep web execution disabled without an existing executor API so browser requests never pretend to run packet attacks.
- `openjarvis-skills/` holds standalone agentskills.io skills (Python stdlib) for the user's laptop; they only call existing Flask endpoints and never fabricate results when the backend is down.
- Voice uses browser Web Speech API only (src/lib/voice.ts); no server/key. Don't change the dev-server port here (sandbox-managed).
