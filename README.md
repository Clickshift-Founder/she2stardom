# She2Stardom Cooperative

Members' app for She2Stardom Cooperative (Strong Women Network): contributions, receipts, admin confirmation.

```bash
npm install
cp .env.example .env.local      # fill DATABASE_URL and SESSION_SECRET
npm run migrate
node scripts/make-admin.mjs 08031234567 --name "Admin Name" --dob 1985-04-12
npm run dev
```

Checks before pushing: `npm test && npm run typecheck && npm run build`.
See `CLAUDE.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `HANDOFF.md`.
