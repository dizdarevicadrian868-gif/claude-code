# Scent Crown

Et mobilvennlig parfymespill som kan installeres som app (PWA). Du kan ta en duftquiz, stemme i dueller mellom to parfymer, vinne gratis kister og bygge en samling.

- **Kode:** Next.js (App Router) + TypeScript + Tailwind + Framer Motion
- **Database og innlogging:** Supabase (Postgres med radnivåsikkerhet, innlogging med e-postlenke)
- **Betaling:** Stripe (Premium-abonnement, start i testmodus)
- **Hosting:** Vercel

> Ingen kister kan kjøpes for ekte penger. Ingen reklame. Ingen affiliate-lenker.
> Premium er bare utseende og statistikk, og påvirker aldri dueller, kister, sjanser eller rang.

---

## 1. Kontoer du må lage selv

Du trenger tre gratis kontoer. **Lim aldri inn hemmelige nøkler i en chat.** De skal bare stå i `.env.local` på din maskin og i Vercel sine innstillinger.

| Konto | Hva den brukes til | Hvor |
|---|---|---|
| **Supabase** | Database og innlogging | https://supabase.com |
| **Stripe** | Premium-betaling (start i *Test mode*) | https://dashboard.stripe.com |
| **Vercel** | Publisere appen på nett | https://vercel.com (logg inn med GitHub) |

## 2. Nøklene appen trenger

Kopier malen og fyll inn verdiene:

```bash
cp .env.example .env.local
```

| Variabel | Hvor du finner den | Hemmelig? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Nei |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` `public` | Nei (beskyttet av RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` | **Ja** |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key (`sk_test_…`) | **Ja** |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → din endpoint → Signing secret (`whsec_…`) | **Ja** |
| `STRIPE_PRICE_MONTHLY` | Pris-ID for månedsprisen (`price_…`), se steg 4 | Nei |
| `STRIPE_PRICE_YEARLY` | Pris-ID for årsprisen (`price_…`), se steg 4 | Nei |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` lokalt, din Vercel-adresse på nett | Nei |

Appen virker uten Stripe-nøkler. Premium-siden sier da bare at Premium ikke er slått på ennå.

## 3. Sett opp Supabase

1. Lag et nytt prosjekt i Supabase.
2. Kjør databaseoppsettet (alle filene i `supabase/migrations`, i rekkefølge). Det enkleste er Supabase sitt eget verktøy:
   ```bash
   npx supabase login
   ```
   ```bash
   npx supabase link --project-ref DIN_PROSJEKT_REF
   ```
   ```bash
   npx supabase db push
   ```
   Du kan også lime inn filene `0001` til `0009` én og én i **SQL Editor** i Supabase.
3. Fyll katalogen med parfymer (krever `SUPABASE_SERVICE_ROLE_KEY` i `.env.local`):
   ```bash
   npm run seed
   ```
4. Innlogging: gå til **Authentication → URL Configuration**:
   - **Site URL:** adressen til appen din, for eksempel `https://scent-crown.vercel.app`
   - **Redirect URLs:** legg til `https://DIN-ADRESSE/auth/callback` og `http://localhost:3000/auth/callback`
5. Bare e-post brukes. Sjekk at **Email** er på under **Authentication → Providers**, og slå av alt annet.

## 4. Sett opp Stripe (testmodus)

1. Slå på **Test mode** øverst til høyre i Stripe.
2. **Product catalog → Add product:** «Scent Crown Premium» med to priser:
   - $4.99 per måned (Recurring, Monthly)
   - $39.99 per år (Recurring, Yearly)

   Kopier de to `price_…`-ID-ene til `STRIPE_PRICE_MONTHLY` og `STRIPE_PRICE_YEARLY`. Prisene som vises i appen kommer fra `PREMIUM_PRICE_MONTHLY` og `PREMIUM_PRICE_YEARLY` i `config/premium.ts`. Kassen stopper hvis Stripe-prisene ikke er like disse.
3. **Settings → Billing → Customer portal:** slå på portalen, og la kundene kunne avslutte og bytte plan.
4. **Developers → Webhooks → Add endpoint:**
   - URL: `https://DIN-ADRESSE/api/stripe/webhook`
   - Hendelser: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`
   - Kopier **Signing secret** til `STRIPE_WEBHOOK_SECRET`.
5. Test et kjøp med kortet `4242 4242 4242 4242`, en dato frem i tid og en vilkårlig CVC.

Webhooken lokalt (valgfritt, krever Stripe CLI):

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Når alt virker kan du bytte til **Live mode**: lag samme produkt og priser der, og bytt ut nøklene i Vercel.

## 5. Kjør appen lokalt

```bash
npm install
```

```bash
npm run dev
```

Åpne http://localhost:3000, gjerne med mobilvisning i nettleseren.

Vil du kjøre en egen Supabase på maskinen (krever Docker):

```bash
npx supabase start
```

Da står de lokale (offentlige demo-)nøklene i terminalen, og innloggings-e-postene havner i Mailpit på http://127.0.0.1:54324.

## 6. Publiser på Vercel

1. **Vercel → Add New → Project →** velg GitHub-repoet.
2. Legg inn alle variablene fra steg 2 under **Environment Variables** (med `NEXT_PUBLIC_SITE_URL` = Vercel-adressen).
3. Trykk **Deploy**.
4. Oppdater Site URL / Redirect URLs i Supabase og webhook-adressen i Stripe til den nye adressen.

På mobilen: åpne adressen og velg **Legg til på Hjem-skjerm** (iPhone) eller **Installer app** (Android).

## 7. Kommandoer

| Kommando | Hva den gjør |
|---|---|
| `npm run dev` | Starter utviklingsserveren |
| `npm run build` / `npm start` | Bygger og kjører produksjonsversjonen |
| `npm test` | Kjører testene (sjanser i kister, rang, dueller, quiz, søk, Premium-regler) |
| `npm run lint` | Sjekker koden |
| `npm run seed` | Laster parfymekatalogen inn i Supabase |
| `node scripts/make-icons.mjs` | Lager app-ikonene på nytt |

## 8. Parfymedata

- `npm run seed` leser filene i denne rekkefølgen:
  1. `perfumes.csv` (din egen liste, prioriteres)
  2. de 4000 mest kjente fra `fra_cleaned.csv` (ligger ikke i git)
  3. et lite eksempelsett
- **Sjeldenhet settes av prisen:**

  | Sjeldenhet | Pris |
  |---|---|
  | Common | under $60 |
  | Rare | $60–129 |
  | Epic | $130–249 |
  | Legendary | $250 og opp |

  Bare parfymer med verifisert pris kan komme i kister. Resten vises som «Unrated».
- Prisene er hentet fra ScentPrice (`data/prices/`).
- 134 produktbilder kommer fra Open Beauty Facts (CC BY-SA 3.0). Kreditering står på `/credits`, og kildene står i `data/perfume-images.csv`.
- Alle andre parfymer vises som originale, tegnede flasker. Appen bruker ingen merkelogoer.

## 9. Sikkerhet i korte trekk

- **Radnivåsikkerhet** er på i alle tabeller.
- **Kun egne innstillinger:** brukere kan bare endre brukernavn, synlighet, utstilling og utseende på sin egen profil.
- **Poeng, kister, stemmer og samling** skrives bare av databasefunksjoner (`cast_vote`, `next_duel`, `open_chest`).
  - Én stemme per duell.
  - Høyst 12 stemmer i minuttet.
  - Duellen du får kan ikke byttes.
- **Abonnement** skrives bare av Stripe-webhooken, og signaturen sjekkes.
- **Slett konto** fjerner alle data og avslutter et aktivt abonnement.
