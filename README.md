# Nexa, Phases 1 to 3 (partial)
Netlify: run schema.sql, chat.sql, phase3.sql, phase3b.sql.
Chrome extension: open chrome://extensions, turn on Developer mode, Load unpacked, pick the `extension` folder. Add the environment variables in Netlify, then run `npx netlify-cli deploy --prod` here (or connect a GitHub repo). Drag-and-drop does not deploy the server code.
Phase 2: run chat.sql after schema.sql and add ANTHROPIC_API_KEY (optional: FREE_DAILY_LIMIT, PREMIUM_DAILY_LIMIT). Enable web search in the Claude Console.
1. Create a Supabase project. Run schema.sql in the SQL editor.
2. Authentication: turn on "Confirm email", enable TOTP MFA, set Site URL to your domain and add `https://YOUR-DOMAIN/**` to redirect URLs. Add custom SMTP before launch.
3. Deploy this folder to Vercel (preset: Other).
4. Environment variables: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (secret), OWNER_EMAIL.
5. Sign up with the owner email, verify it, log in, and scan the 2FA QR code straight away.

## Live APIs (replaces the Claude key above)
Netlify variables: GEMINI_API_KEY, HF_TOKEN, YOUTUBE_API_KEY, SELAR_WEBHOOK_SECRET (make up a long random value). Run phase4.sql.
Check keys: set the first three in your terminal, then `node check-keys.mjs`.
Selar: in Zapier, Selar "New Sale" -> Webhooks "Custom Request", POST https://YOUR-SITE/api/selar, header x-nexa-secret, JSON body: email, amount, currency, reference (sale ID).

## Phase 5: payments and owner panel
Run phase5.sql. Netlify variables: SITE_URL (https://your-site), PAYSTACK_SECRET_KEY, PAYSTACK_MONTHLY, PAYSTACK_YEARLY (amounts in minor units, e.g. 1299 cents), PAYSTACK_CURRENCY (default NGN; USD must be enabled by Paystack), STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY, STRIPE_WEBHOOK_SECRET.
Webhooks: Paystack -> https://SITE/api/webhook/paystack (event charge.success). Stripe -> https://SITE/api/webhook/stripe (events invoice.paid, customer.subscription.updated, customer.subscription.deleted).
Google and GitHub sign-in: Supabase > Authentication > Providers, enable both with your client IDs and add SITE_URL to redirect URLs.
