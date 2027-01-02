# acc-frontend-nextjs

Web app of the accountability app: Next.js static export wrapped with Capacitor for Android and iOS. Commands, layout and conventions are in [AGENTS.md](AGENTS.md).

## Run it

```bash
npm ci
npm run dev      # http://localhost:3000
npm test
```

You need a `.env.local` with `NEXT_PUBLIC_API` and the `NEXT_PUBLIC_FIREBASE_*` values, and the backend (`accountability_project`) running. For native builds see the `cap:*` scripts in `package.json`.

## Pre-launch checklist

### Legal pages

`/privacy`, `/terms` and `/delete-account` are drafts, not legal advice.

- [ ] Replace the `YOUR_` values in `lib/legal-details.ts`, confirm the publisher name and minimum age, and review the texts.
- [ ] Make sure the contact address receives mail.
- [ ] Publish the web build and give Play Console the `/privacy` and `/delete-account` URLs. The host must serve `/privacy` from `privacy.html`.
- [ ] Keep the statements true: schedule the invite cleanup, and have a way to delete an account requested by email.

### Deep links

Deep links for invitations (iOS Universal Links / Android App Links) are implemented but use placeholders. Find them all with `grep -r YOUR_ --exclude-dir=node_modules --exclude-dir=.next .`

- [ ] **Production domain:** replace `YOUR_PRODUCTION_DOMAIN` in `android/app/src/main/AndroidManifest.xml` and `ios/App/App/App.entitlements`, and set `FRONTEND_URL` in production.
- [ ] **Apple Team ID:** replace `YOUR_TEAM_ID` in `public/.well-known/apple-app-site-association`.
- [ ] **SHA-256 fingerprints:** replace `YOUR_DEBUG_SHA256_FINGERPRINT` and `YOUR_RELEASE_SHA256_FINGERPRINT` in `public/.well-known/assetlinks.json`. The release one is the Play App Signing certificate (Play Console > App Integrity), not the upload key.
- [ ] Make sure the host serves `/.well-known/*` over HTTPS without redirects or 404s.
- [ ] Test on real signed builds (TestFlight / Play internal track); emulators are unreliable for link verification.
