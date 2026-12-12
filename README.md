# StudyMate AI

A responsive student dashboard built with React, Vite, JavaScript, and CSS. It includes subject and assignment management, a daily planner, progress summaries, and an AI assistant landing page.

## Run the frontend

1. Install [Node.js](https://nodejs.org/) if it is not already installed.
2. Open a terminal in the `studymate-ai\frontend` folder.
3. Install the frontend packages:

   ```sh
   npm install
   ```

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open the local URL printed by Vite (usually `http://localhost:5173`).

Use `npm run build` to create a production build in `dist`.

During local development, the Vite server proxies `/api` requests to `http://localhost:5000`. When deploying the frontend separately, set `VITE_API_BASE_URL` to the backend's base URL before building, or configure a same-origin `/api` proxy.

## Configure sign-in for AI features

StudyMate requires a Supabase account session before it accepts AI requests. Create a Supabase project, enable email/password sign-in, and add your local frontend URL (`http://localhost:5173`) to the Supabase Auth site's allowed redirect URLs.

1. Copy `frontend\.env.example` to `frontend\.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Supabase project's API settings. The anon key is intended for browser use; never put a service-role key or Gemini key in the frontend.
2. Set `SUPABASE_URL` in `backend\.env` to the same Supabase project URL. For projects still using legacy HS256 JWT signing, also set `SUPABASE_JWT_SECRET` in the backend environment. Keep both that secret and `GEMINI_API_KEY` only in the backend environment.
3. Before deploying, set `FRONTEND_ORIGIN` on the backend to the exact public frontend origin, and set the two `VITE_SUPABASE_*` values in the frontend build environment.
4. Restart both development servers after changing environment variables. Create an account or sign in before trying the AI explainer, revision notes, or study-plan generator.

The backend verifies Supabase-signed access tokens against the project's public signing keys (or its backend-only legacy HS256 secret) and requires the `authenticated` audience. It rejects missing, expired, invalid, or unverifiable tokens without forwarding those requests to Gemini. Supabase Auth protects AI API routes; dashboard records are stored in the current browser and scoped to the signed-in user.

## Run the backend

The backend requires Node.js 22 or newer.

1. Open a terminal in `studymate-ai\backend`.
2. Install dependencies and create your local environment file if one does not already exist:

   ```powershell
   npm install
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

   In Windows Command Prompt, use `if not exist .env copy .env.example .env`. Do not overwrite an existing `.env`.
3. Add your Gemini API key to `backend\.env` as `GEMINI_API_KEY`. Keep this file private; the key is read only by the backend and is never sent to the React app.
4. Start the server:

   ```sh
   npm start
   ```

   The API listens on `http://localhost:5000` by default. It uses the hosting platform's `PORT` when deployed and binds to `0.0.0.0`. Set `FRONTEND_ORIGIN` to the exact deployed frontend origin; during development, localhost origins are allowed.

### Test the API

Check that the server is running:

```sh
curl http://localhost:5000/api/health
```

Expected response:

```json
{"success":true,"status":"ok"}
```

Try a study explanation:

```sh
curl -X POST http://localhost:5000/api/explain \
  -H "Content-Type: application/json" \
  -d "{\"topic\":\"Photosynthesis\"}"
```

The `POST /api/notes` route expects `{"text":"...","subject":"...","topic":"..."}`; subject and topic are optional for API callers. It generates source-grounded revision notes with definitions, concepts, source formulas, exam-focused points, and five questions. `POST /api/study-plan` expects `{"goals":"...","availableHoursPerDay":2,"durationDays":7,"context":"..."}`; daily hours and duration are required, while context is optional. Its `data.studyPlan` response contains a validated day-wise plan. Successful responses have a `success: true` field and a `data` object. Invalid input and AI provider failures return a safe JSON `error` object.

## Using the dashboard

The starter workspace contains clearly labeled sample data. Add subjects (with an optional code), delete subjects, and add, edit, complete, or delete assignments. An assignment needs a title, a saved subject, a description, a valid due date, and a priority. Past due dates are allowed so overdue work can be tracked. Assignment lists can be filtered by subject, priority, and status, and sorted by due date, priority, or subject. Overdue and upcoming deadlines are grouped separately. Subjects, assignments, and study sessions are saved in this browser using local storage. The Daily Planner supports dated study tasks with a subject, start and end times, and priority; use its date picker to view another day. End time must be after start time. Deleting a subject keeps its assignments and study sessions but unlinks them from that subject.

Use the **Light mode / Dark mode** control in the top bar to switch appearance. The selected theme is saved in this browser and restored after refresh; theme changes apply across dashboard pages, forms, charts, and dialogs without changing study data.

Open **Progress** to see completed and pending assignments, overall completion across assignments and planner tasks, daily planner status by scheduled date, subject-wise progress, and your Study Streak. Daily chart values come from saved planner task dates and statuses; they do not imply when a task was actually completed. The planner records scheduled times but not actual time spent studying, so the dashboard does not estimate or display study hours.

A study day is recorded when a valid assignment or planner task is changed from pending to complete. Its date is captured from the student's local calendar at completion time (not the task's scheduled date or a UTC date conversion), and dates are stored uniquely so multiple completions on one day count once. The current streak counts consecutive days through today, or through yesterday if today is not complete yet; it resets after a missed day. The longest streak is the largest consecutive run in saved activity history. The weekly view shows the last seven local calendar dates. Run `npm test` from `studymate-ai\frontend` to verify the streak date cases and revision-note PDF content and pagination.

Open **AI Study Assistant** to generate a topic explanation. Choose a saved subject, enter a topic, and select Beginner, Intermediate, or Advanced. The assistant sends the topic and selected subject/level to `POST /api/explain`, shows the generated answer with the requested study sections, and provides a copy button. A loading indicator appears while the request is running; connection and backend errors are shown in the page. A working backend and configured `GEMINI_API_KEY` are required for an AI response.

Open **Revision Notes** to paste class notes, choose a saved subject and topic, and generate source-grounded revision notes through `POST /api/notes`. Generated notes include structured study sections, avoid adding facts or formulas absent from the source, can be copied or downloaded as a paginated PDF containing the saved generated content, and are saved in this browser so they can be revisited later.

Open **Study Plan** to choose subjects and topics, set daily study availability and a plan length, select upcoming assignment deadlines, optionally provide an exam date, and identify difficult topics. The app sends this information to `POST /api/study-plan`, displays the generated day-wise plan and its rationale, and lets students copy it or add its revision and practice sessions to the Daily Planner. The API validates that each day's study and break time stays within the stated availability.

### Manually test assignment management and task completion

1. Open **Assignments** and choose **Add assignment**. Submit with a blank title, no subject, a blank description, or no due date; each missing required value should be rejected. Try a malformed date if your browser permits entering one; it should also be rejected.
2. Save an assignment with a valid saved subject, description, due date, and each of the Low, Medium, and High priorities. Confirm the new cards show the entered details and the pending count updates.
3. Edit a card, change its title, subject, description, due date, and priority, then save. Confirm the card updates and its completion state remains unchanged.
4. Use an assignment’s check button to mark it completed, then pending again. Confirm the card moves between the appropriate status group and the dashboard’s pending/completed task counts each decrease/increase by exactly one.
5. On the dashboard and Daily Planner, use a study session’s check button to mark it completed, then incomplete again. Confirm the completed visual state (green check and struck-through task title), planner status, and dashboard pending/completed counts update each time by exactly one.
6. Delete an assignment and confirm the browser prompt. Confirm it disappears and the assignment and dashboard counts update. Cancel the prompt once to verify the card remains.
7. Add an assignment with yesterday’s date and another with a future date. Confirm the first appears under **Overdue**, the second under **Upcoming deadlines**, and the dashboard upcoming list excludes overdue work.
8. Change each subject, priority, and status filter; combine filters and try each sort option. Confirm only matching assignments appear in the expected order.
9. Refresh the page after completing and un-completing both an assignment and a study session. Confirm their statuses and dashboard counts remain correct in local storage.

### Manually test the Daily Planner

1. Open **Daily Planner**, add a task with a saved subject, date, start/end times, and priority. Confirm it appears on the selected day and the pending count updates.
2. Try saving with an end time equal to or earlier than the start time. Confirm the form rejects it; then correct the time and save successfully.
3. Use the date picker to view another date, add a task there, and switch between dates. Confirm tasks and completed/pending counts are specific to the selected day.
4. Mark a task complete and incomplete, edit its details, and delete it. Confirm the list and daily counts update.
5. Refresh the browser and confirm planner tasks and completion states are still saved. Check the dashboard to confirm only today’s study sessions are shown.
