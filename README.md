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

## Using the dashboard

The starter workspace contains clearly labeled sample data. Add subjects (with an optional code), delete subjects, and add, edit, complete, or delete assignments. An assignment needs a title, a saved subject, a description, a valid due date, and a priority. Past due dates are allowed so overdue work can be tracked. Assignment lists can be filtered by subject, priority, and status, and sorted by due date, priority, or subject. Overdue and upcoming deadlines are grouped separately. Subjects, assignments, and study sessions are saved in this browser using local storage. Deleting a subject keeps its assignments and study sessions but unlinks them from that subject. The AI assistant page is a landing page only: connect an AI provider to the backend before enabling live AI responses.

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
