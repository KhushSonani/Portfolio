# Deploy Khush Sonani’s portfolio on Vercel

## Check the project locally

Use Node.js 24.x and npm in the folder containing package.json and vercel.json.

```sh
npm ci
npm run lint
node --test scripts/stats.test.ts
npm run build
npm run preview
```

Open the URL printed by Vite. Check the home page, the five stats cards, both project previews and Contact. The production preview should show the page-not-found screen at /lab. Use npm run dev for the development lab.

## Configure live stats

The only required user-supplied environment variable for live stats is **GITHUB_TOKEN**. Create a GitHub token with read access to public profile and repository data for the GitHub GraphQL API. No write permissions are needed. Store it as a sensitive server-side variable in Vercel for Production and trusted Preview deployments. Never prefix it with VITE_ or put it in source control. For local testing, copy .env.example to .env.local, fill in the value and restart Vite.

The other four providers need no keys. The Vite build reads VERCEL_PROJECT_PRODUCTION_URL or VERCEL_URL for the absolute Open Graph image URL. Keep Vercel system environment variables available to the build. No manual domain value is needed on Vercel.

## Publish

1. If this folder has no Git history, create an empty private GitHub repository. In the project root run the following commands. Replace OWNER and REPO before pushing and review the staged files before committing.

```sh
git init -b main
git add .
git status --short
git diff --cached --stat
```

Confirm that .env.example is included and refs, dist, node_modules, .vercel, local credentials and scratch files are absent. Include api, server, src, public, package-lock.json and vercel.json. If you already have a repository, reuse its remote and branch.

```sh
git commit -m "Prepare portfolio for Vercel"
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```

2. In Vercel choose Add New → Project, import the repository and use the repository root as the root directory. Choose the Vite preset and Node.js 24.x. Set the install command to `npm ci`, build command to `npm run build` and output directory to `dist`. Deploy the project from its root so Vercel can build the api functions.
3. Add GITHUB_TOKEN under Environment Variables before selecting Deploy. For an existing project, redeploy after changing any variables.
4. Optional Git-free deployment from the project root uses `npx vercel login`, `npx vercel link`, `npx vercel env add GITHUB_TOKEN production`, then `npx vercel --prod`. The scheduled snapshot workflow requires GitHub.

## Verify the deployment

- Load / and refresh a nested route. The SPA should handle non-API paths and show its missing-page UI for unknown routes. Confirm /lab has no sandbox.
- Visit /api/stats/github, /api/stats/leetcode, /api/stats/codeforces, /api/stats/codechef and /api/stats/geeksforgeeks. Expect JSON, never the SPA HTML. Check the Vercel function logs for a 503. A missing token or unavailable provider produces a 503 with an empty object and the cards use public/stats.json or the profile fallback.
- Check /og.png, /favicon.svg, /apple-touch-icon.png and /site.webmanifest. Inspect page source for an absolute https Open Graph image URL on the production domain. Redeploy after changing the primary domain.
- On desktop and phone, check the Time Stone, project sparks, contact rings and résumé download.
- For scheduled stats snapshots enable GitHub Actions on the default branch and allow the Refresh Vitals workflow to push public/stats.json. It uses the automatic GitHub Actions token every six hours. Run it manually once to verify branch permissions. This token is separate from the Vercel secret.
