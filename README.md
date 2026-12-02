This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Trip Designer

The wizard, hotel directory, stay prices, trip estimates and enquiries use the Muruj Trip Designer API through the website's same-origin `/api/trips` proxy. Set the server-only `TRIP_API_BASE_URL` in `.env.local` for local development and in the hosting environment for deployment. Use the AWS stack's `ApiBase` output, including any stage path. The proxy appends `form-options`, `hotels`, `quote` and `trip-requests` to that base.

For local backend development, start `../muruj-trip-designer-api` and use its loopback address as `TRIP_API_BASE_URL`. Set `NEXT_PUBLIC_TRIP_TURNSTILE_SITE_KEY` at website build time for AWS enquiries. Keep the matching Turnstile secret in the API's AWS configuration. Git ignores local `.env*` files. Trip Designer images live in `public/images`, with their mappings in `config/trip-images.ts`.

On Amplify Hosting, set `TRIP_API_BASE_URL` for the deployed branch. The repository's `amplify.yml` writes that variable into the build's `.env.production` so Next.js can read it at runtime. Apply changes to the environment or build spec with a new branch build. Browser requests use `/api/trips`, and the server forwards them to the configured backend.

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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
"# muruj-website" 
