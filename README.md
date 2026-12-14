# Pinned: To-Do Web App (Task 04)

A to-do app built with HTML, CSS and vanilla JavaScript. No frameworks, no build step.

## Features
- Create, rename and delete lists
- Add, edit and delete tasks, and move them between lists
- Mark tasks completed
- Set a date and time; overdue tasks are highlighted
- Filter (All / Active / Completed), search and sort by due date
- Drag and drop to reorder (mouse, in "My order")
- Progress bar, undo for deleted tasks
- Data saved in the browser (localStorage)
- Responsive layout

## Run
1. Unzip the folder.
2. Open `index.html` in a modern browser.

Or run `python -m http.server 8000` in the folder and visit http://localhost:8000.

## Files
| File | Purpose |
|------|---------|
| index.html | Page structure |
| style.css | Styling and responsive layout |
| script.js | App logic and storage |

## Limitations
- Data stays in one browser; there are no accounts or syncing.
- No reminder notifications.
- Web fonts need internet; system fonts are used offline.

## Deploy
Upload the files to GitHub Pages, Netlify or Vercel as a static site.
