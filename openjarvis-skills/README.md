# Sentinel AI skills for OpenJarvis

These two skills follow the agentskills.io layout (a folder with `SKILL.md` + `scripts/`).
They run on the student's laptop next to OpenJarvis, not inside this web app.

1. `git clone https://github.com/open-jarvis/OpenJarvis.git && cd OpenJarvis && uv sync`
2. `ollama pull qwen3:8b` (or a smaller model) then `./scripts/quickstart.sh`
3. Copy `sentinel-blue-team/` and `sentinel-red-team-explain/` into the folder where your
   OpenJarvis install loads skills (check OpenJarvis docs for the exact skills directory).
4. Set `SENTINEL_API_URL` (Flask, default http://127.0.0.1:5001) and
   `SENTINEL_DASHBOARD_URL` (this React dashboard, default http://localhost:5174).
5. Run the dashboard on a port other than 5173, because OpenJarvis uses 5173
   (e.g. `npm run dev -- --port 5174` on your laptop).

Not included: any Red Team execution, and Attendance (no REST API exists yet).
