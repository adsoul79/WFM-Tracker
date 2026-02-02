# TAWASOL Leave Tracker - Deployment Guide

This guide explains how to push your local changes to GitHub and host the application online.

## 1. Push Code to GitHub

First, you need to send the stability fixes and new features to your repository.

### Step 1: Commit Changes
I have already staged the core fixes. You can finish the commit:
```bash
git add .
git commit -m "Fix blank screen issue: Add Error Boundary and robust data validation"
```

### Step 2: Push to GitHub
```bash
git push origin main
```

---

## 2. Recommendation: Deploy to Vercel (Best)

Since this app uses `@vercel/kv` for data storage, **Vercel** is the best place to host it.

1. Go to [Vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **"Add New"** > **"Project"**.
3. Import the `leave-intelligence-tracker` repository.
4. Vercel will automatically detect it as a Vite project.
5. Click **Deploy**.

**Benefits**:
- Supports the `/api` folder and Vercel KV.
- Fast, global CDN.
- Automatic previews for every push.

---

## 3. Alternative: GitHub Pages (Static Only)

If you strictly want it on GitHub Pages, note that the **Sync to KV** feature will not work.

1. **Install helper**:
   ```bash
   npm install gh-pages --save-dev
   ```
2. **Update package.json**:
   Add a `homepage` field:
   `"homepage": "https://adsoul79.github.io/leave-intelligence-tracker",`
   Add scripts:
   `"predeploy": "npm run build",`
   `"deploy": "gh-pages -d dist"`
3. **Deploy**:
   ```bash
   npm run deploy
   ```

---


---

## Environment Variables
The application now uses KV-only architecture for data persistence.
