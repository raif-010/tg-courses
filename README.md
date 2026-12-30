This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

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

## Firestore security rules

The app reads `courses`, `banners`, and `creators` from Firestore on the public
home page, so those collections must allow unauthenticated reads. The rules in
[`firestore.rules`](./firestore.rules) set that up: public read for the catalog
and banners/creators, admin-only writes, and per-user access to profiles,
enrollments, progress, and access requests.

Publish them once from the Firebase Console (Firestore Database → Rules → paste
the contents of `firestore.rules` → Publish), or with the Firebase CLI:

```bash
npx firebase-tools deploy --only firestore:rules --project tg-courses-5b0c8
```

Until those rules are live, logged-out visitors see featured courses and
creators derived from the publicly readable `courses` collection instead of the
admin-configured banners and creators.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
