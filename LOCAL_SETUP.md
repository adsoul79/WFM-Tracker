# 🚀 Running TAWASOL Leave Tracker Locally

## Quick Start

1. **Stop the current dev server** (Press `Ctrl+C` in the terminal where it's running)

2. **Start the dev server again:**
   ```bash
   npm run dev
   ```

3. **Open your browser** and navigate to:
   ```
   http://localhost:5173
   ```

4. **Login with the master password:**
   ```
   tawasol2026
   ```

---

## What I Fixed

✅ Created `vite.config.js` for proper local development setup  
✅ Updated `.gitignore` to protect sensitive files  

---

## How It Works Locally

- **Data Storage**: Uses browser localStorage (no Supabase/Vercel KV needed)
- **Master Password**: `tawasol2026`
- **Admin Password**: `admin123`
- **All features work offline** - data persists in your browser

---

## Troubleshooting

### If the app still doesn't load:

1. **Clear browser cache** (Ctrl+Shift+Delete)
2. **Check browser console** for errors (F12 → Console tab)
3. **Verify the dev server is running** on port 5173
4. **Try incognito/private mode** to rule out extension conflicts

### Common Issues:

- **Blank screen**: Check browser console for errors
- **Login not working**: Make sure you're using `tawasol2026`
- **Data not saving**: Check localStorage in DevTools (F12 → Application → Local Storage)

---


---

---

## Default Users

The app comes pre-loaded with 14 employees including:
- Zayed Al Jeaidi (Admin)
- Hamad Al, Ifrah Ibrah, Hessa Al R, and 10 others

You can manage these in **Admin Mode** (toggle the ADMIN switch after entering admin password).
