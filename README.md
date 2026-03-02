# The Maintenance of Life

A personal daily & weekly task manager with multi-user login, recurring tasks, calendar tracking, notes, and media attachments.

---

## Features

| Feature | Description |
|---|---|
| 🔐 Login / Accounts | Create separate accounts — each user's data is fully private |
| ✅ Daily Tasks | Add, check off, and clear tasks. Resets automatically each day |
| 📅 Weekly Tasks | Separate weekly task list — resets each Monday |
| ↻ Recurring Tasks | Mark tasks as Daily or Weekly — they appear automatically every cycle |
| 📝 Notes Dropdown | Expand any task for detailed notes (workouts, sub-tasks, reminders) |
| 📷 Photos & Videos | Attach photos/videos to any task for visual reference |
| 🗓 Calendar | Monthly calendar shows crossed-off days (all tasks done) and partial days |
| 🔄 Progress Ring | Live progress ring in the header tracks today's completion |

---

## Setup

### Run locally
Just open `login.html` in any modern browser — no server needed.

### Deploy to GitHub Pages

1. Create a new **public** GitHub repo
2. Upload all files (keeping the folder structure intact):
   ```
   index.html
   login.html
   css/
     app.css
     login.css
   js/
     app.js
     login.js
   .github/workflows/deploy.yml
   ```
3. Go to **Settings → Pages → Source: Deploy from branch → main / (root)**
4. Your app will be live at: `https://YOUR_USERNAME.github.io/REPO_NAME`

> The `login.html` is the entry point. Users will be redirected there automatically if not signed in.

---

## File Structure

```
maintenance-of-life/
├── login.html              # Entry point — sign in / create account
├── index.html              # Main app (daily, weekly, calendar tabs)
├── css/
│   ├── login.css           # Login page styles
│   └── app.css             # Main app styles
├── js/
│   ├── login.js            # Auth logic (SHA-256 hashed passwords)
│   └── app.js              # All app logic
└── .github/
    └── workflows/
        └── deploy.yml      # Auto-deploy to GitHub Pages
```

---

## Notes

- All data is stored in your browser's `localStorage` — nothing is sent to a server.
- Each username has completely separate data.
- Photos and videos are stored as base64 in localStorage — keep attachments small for best performance.
- Passwords are hashed with SHA-256 before storing.

---

## License
MIT
