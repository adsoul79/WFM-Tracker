---
description: Build and deploy the application to production
---

This workflow ensures the application is linted, built, and deployed to production.

1. Run linting to ensure code quality
```powershell
npm run lint
```

2. Build the production bundle
```powershell
npm run build
```

// turbo
3. Deploy to production via Vercel
```powershell
vercel --prod --yes
```
