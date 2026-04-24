# Standards Builder

## Instructions for AI Agents
<!-- DO NOT DELETE THIS SECTION — it tells AI agents how to maintain this document -->
When you finish a coding session, update this document before your final commit:
- Move any tasks you completed from "In-Progress Work" to "Recent Changes" with today's date, your branch name, and a brief summary of what you did
- If you discovered a bug or issue during your session, add it to "Active Issues" with the appropriate severity
- If you made an architectural decision (chose a library, established a pattern, changed a convention), add it to "Recent Decisions"
- If you encountered something that would trip up the next person working on this project, add it to "Known Gotchas"
- Always include the branch name in your Recent Changes entries, e.g. "Apr 20 (staging): Fixed SFTP retry logic"
- Do NOT modify Quick Reference or Architecture sections unless you made structural changes to the project
- Do NOT remove entries from Recent Changes — it is append-only (newest at top)
- Keep this document under 500 lines. If Recent Changes grows beyond 30 entries, remove the oldest ones.

## Quick Reference
<!-- Maintained by: Claris OS (auto-generated) and humans (manual edits) -->
- **What**: Time study tool for capturing engineered labor standards - observe workers, capture time per determinant, record quantities, normalize by performance rating
- **Stack**: React 18, Vite, localStorage (no backend yet)
- **Repo**: NerdMikeV/Standard-Builder
- **Deploy**: Vercel
- **URLs**: https://standard-builder.claris-ai.com (pending DNS setup)
- **Key People**: Michael (Claris AI)
- **Last context sync**: 2025-04-24 08:38 UTC

## Current State
<!-- Maintained by: Claris OS auto-updater ONLY — do not edit manually -->
<!-- This section is regenerated from the Claris OS database whenever tasks, issues, or builds change -->

### Active Issues
- No open issues

### In-Progress Work
- Add notes section (per study and/or per worker)
- Set up custom domain (standard-builder.claris-ai.com)

### Pending To-Dos
- Add Supabase backend for cross-device/cross-user data sync
- PWA offline support

### Pending Tests
- No tasks awaiting testing

## Recent Changes
<!-- Maintained by: Claude Code sessions (append new entries at top) -->
<!-- Format: "- {date} ({branch}): {who} — {what was done}" -->
<!-- Newest entries at top. Keep max 30 entries. -->

- 2025-04-24 (main): Michael — Initial commit. Multi-worker time study with qty capture, editable performance ratings, CSV export. Pushed to GitHub, deployed to Vercel.

## Recent Decisions
<!-- Maintained by: Both Claris OS (from decisions table) and Claude Code (from session discoveries) -->

- **localStorage for MVP**: Using browser localStorage for study persistence. Each user's data is isolated to their device. Will add Supabase later if cross-device sync needed.
- **Continuous timing model**: Timer always runs during study; tapping determinants switches which bucket captures time (vs discrete start/stop per element)
- **Normalization at display time**: Raw observed times stored in laps; normalized time calculated on-the-fly using current performance rating so rating can be edited anytime

## Architecture & Patterns
<!-- Maintained by: Humans and Claude Code (only on structural changes) -->

### Project Structure
- **NerdMikeV/Standard-Builder** — https://github.com/NerdMikeV/Standard-Builder (default branch: `main`)
standard-builder-app/
├── src/
│   ├── assets/
│   │   └── claris-logo.png
│   ├── StandardBuilder.jsx    # Main app component (all views)
│   └── main.jsx               # React entry point
├── index.html
├── package.json
├── vite.config.js
└── STANDARDS_BUILDER.md

### Key Data Structures
```javascript
// Study object (saved to localStorage)
{
  id: timestamp,
  studyName: string,
  determinants: [{ id, name, color }],
  workers: [{
    id: timestamp,
    name: string,
    performanceRating: number,
    laps: [{
      determinantId, determinantName, color,
      duration: ms,        // raw observed time
      timestamp: ms,
      units: number | null // optional qty
    }]
  }]
}
```

### Coding Conventions
- Single-file React component (StandardBuilder.jsx) - will split if it grows too large
- Inline styles via style objects (no CSS files)
- Claris brand color: #0099cc

### Known Gotchas
<!-- Maintained by: Claude Code (adds gotchas discovered during sessions) -->
- localStorage key is `standardbuilder_studies` - changing this will orphan existing user data
- Performance rating normalization: `normalizedTime = observedTime × (rating / 100)`
- Vite dev server defaults to port 5173 (changed from 3000 to avoid conflicts)

### Environment Variables
- None required (no backend yet)

## History
<!-- Maintained by: Claris OS (major milestones from builds/deploys) -->
<!-- Append-only, newest at top -->

- 2025-04-24: v1.0 deployed to Vercel - multi-worker time study with qty capture