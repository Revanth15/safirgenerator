This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Server configuration

The ITI-only deployment uses the original Firebase Web configuration plus a
server-only Google Sheets API key:

```text
ENCRYPTION_KEY="e0643ff81119e613c1bec82333db7fe3ecc37ce54e1aabc219b66fed3750304f"
# Encryption Key (Generate using: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
NEXT_PUBLIC_FIREBASE_APP_ID="1:594689405849:web:c5edc9f30af1b99c0d9908"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="594689405849"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="safirgenerator.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="safirgenerator"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="safirgenerator.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSyBJ-CuWxu7nl78SHeTAfGuI5BDfvnOcw1M"
GOOGLE_SHEETS_API_KEY=<>
GOOGLE_SHEETS_SPREADSHEET_ID="1bu2hgyqID8XNuH7iCzR5dtb1JRzzl5KsclODcqrUogU"
GOOGLE_SHEETS_RANK_NAME_RANGE=Personnel!A:B
GOOGLE_SHEETS_NRIC_PES_RANGE=Personnel!G:H
```

The public `Personnel` sheet must have `Rank`, `Name`, `NRIC`, and `PES` in
columns A, B, G, and H respectively. Keep `GOOGLE_SHEETS_API_KEY` server-only;
never prefix it with `NEXT_PUBLIC_`. Deploy `firestore.rules` before deploying
the application so Firebase applies the ITI access policy.

Deploy the rules with:

```bash
npx firebase-tools deploy --only firestore:rules --project <your-firebase-project-id>
```

Rule tests require Java 11 or newer because the Firestore emulator runs on Java.:

```bash
npm run test:rules
```

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
