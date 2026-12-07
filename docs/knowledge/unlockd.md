# Unlockd: სესიის შეჯამება

> გადაცემის დოკუმენტი AI გუნდისთვის (Paperclip). ჩატზე წვდომა არ გაქვთ, ამიტომ ყველაფერი, რაც საჭიროა, აქ წერია.
> წყარო: repo-ს მდგომარეობა და git ისტორია (ბოლო commit `5752384`, 2026-10-18). სადაც ფაქტი უცნობია, წერია „უცნობია“.

## 0. პროექტის ბარათი

**Repo და branch-ები**
- Repo: `easyvibesuxui-sketch/Lustyones1` (GitHub).
- Branch: მხოლოდ `main`. ეს არის უახლესი. ბოლო commit: `5752384`.
- `claude/nifty-ritchie-wp6v2n` ჯერ კიდევ ჩაწერილია `.github/workflows/pages.yml`-ის trigger-ებში. ეს ძველი, წაშლილი repo-ს (`easyvibesuxui-sketch/Lustyones`) branch-ი იყო. `Lustyones1`-ში ასეთი branch არ არსებობს.
- ძველი repo `easyvibesuxui-sketch/Lustyones` მომხმარებელმა წაშალა. პროექტი გადავიდა `Lustyones1`-ში (commit `ea3643b`).

**Pull request-ები**
- არცერთი. ყველა ცვლილება პირდაპირ `main`-ში ჩავიდა. API-ით შემოწმებისას PR-ების სია ცარიელი იყო.

**ლინკები**
- GitHub Pages (showroom): https://easyvibesuxui-sketch.github.io/Lustyones1/
  - ამ სესიიდან ლინკის გახსნა ვერ შევამოწმე, რადგან proxy ჰოსტს ბლოკავს. deploy ხდება ყოველ push-ზე `main`-ში, workflow-ით `pages.yml`.
- Vercel და Netlify არ გამოიყენება (მომხმარებლის წესი).
- Figma: არ გამოგვიყენებია, ლინკები და node id-ები არ არსებობს.
- Kit-ის (ნამდვილი საიტის) live ვერსია: არ არსებობს. ჯერ არცერთ კლიენტზე არ დაყენებულა.

**ტექნოლოგიები**

| ნაწილი | სტეკი |
|---|---|
| Showroom (repo root) | Next.js 16.4.0 App Router, React 19.3.0, Tailwind CSS v4 (`@tailwindcss/turbopack`), TypeScript 5. სტატიკური export (`output: "export"`) GitHub Pages-ზე. |
| Kit (`kit/`) | ცალკე Next.js 16.4.0 აპი (`output: "standalone"`), PostgreSQL 16 (`postgres` driver), `sharp`, Bunny.net Storage/CDN, CCBill და Verotel. Docker image `node:22-slim`. |

**გაშვება, build და შემოწმება: showroom (repo root)**
```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # სტატიკური საიტი out/-ში
npm run lint
npx tsc --noEmit     # build-ის შემდეგ
# Pages-ის მსგავსი build: NEXT_PUBLIC_BASE_PATH=/Lustyones1 npm run build
```

**გაშვება, build და შემოწმება: kit**
```bash
cd kit
cp .env.example .env.local     # DATABASE_URL ლოკალურ Postgres-ზე
npm install
npm run dev                    # http://localhost:3400 → /setup (production-ის გარეთ ნებისმიერი კოდი გადის)
npm run build
npm start                      # პორტი 3400
npm run lint
npm run typecheck
docker compose up --build      # http://localhost:3000/setup, კოდი: local-setup
```

Kit-ს ავტომატური ტესტები repo-ში არ აქვს. სესიაში Playwright-ის e2e სკრიპტებით შემოწმდა (სია §2-ში), მაგრამ ის სკრიპტები დროებით საქაღალდეში იყო და დაიკარგა. repo-ში არ არის.

## 1. მიზანი: რას ვაკეთებდით და რატომ

- **Unlockd** სააგენტოა. ყიდის კრეატორის გამოწერის საიტებს (OnlyFans-ის ალტერნატივა): საკუთარ დომენზე, საკუთარი ადმინით, საკუთარი adult გადახდის პროცესორით.
- **Showroom** სტატიკური მარკეტინგული საიტია GitHub Pages-ზე. აჩვენებს 4 შაბლონს (Velvet, Bloom, Neon, Editorial) live დემოებით, ფასებს, პროცესს, FAQ-ს და შეკვეთის ფორმას. 6 ენაზეა.
- **Kit** ნამდვილი, გადასაცემად მზა პროდუქტია. ეს არის Velvet შაბლონი სრული ბექენდით: ფან-საიტი, კრეატორის სტუდია (ადმინი), გამოწერები, გადახდები და compliance.
- **ბიზნეს მოდელი:** ერთჯერადი აწყობა და გადაცემა (handover). საიტი იდგმება კრეატორის საკუთარ ანგარიშებზე, მერე სააგენტო წვდომას იღებს და აღარ ერევა. არ არის ყოველთვიური გადასახადი და არ არის სააგენტოზე დამოკიდებული სერვისი.
- რატომ: adult კრეატორებს სჭირდებათ საკუთარი პლატფორმა, ბლოკირებისა და კომისიის გარეშე. სააგენტოს მფლობელს არ უნდა შეეხოს მხარდაჭერა გადაცემის შემდეგ.

## 2. რა გაკეთდა

### Showroom (repo root)
- გვერდები, `app/[lang]/(showroom)/` (მენიუს რიგი: `lib/pages.ts`):
  - მთავარი გვერდი;
  - `templates`, `how-it-works`, `admin`, `pricing`, `faq`;
  - `order` (შეკვეთის ფორმა, `components/order-form.tsx`).
- Redirect-ები: `app/(redirect)/` (`/` და `/templates`) ვიზიტორს მის ენაზე გადაიყვანს.
- Live დემოები:
  - `app/[lang]/demo/[template]/` არის ფან-საიტი, `app/[lang]/demo/[template]/admin/` კი კრეატორის ადმინი.
  - მდგომარეობას ინახავს ბრაუზერის localStorage (`lib/demo-store.ts`), ბექენდი არ არის.
  - ფუნქციები: tier-ები (Fan/VIP), trial, promo კოდები, compliance და ფანების სია.
- მთავარი გვერდი „ჩაპტერებადაა“ დაყოფილი:
  - pinned სცენაა, ბუნდოვანი ფოტო და იგივე ფოტო მკვეთრად keyhole-ში (`components/chapter-stage.tsx`).
  - ყოველი scroll-ის ნაბიჯი შემდეგ ჩაპტერზე გადადის.
  - „View live demo“ keyhole-ის გაფართოებით იხსნება.
- 6 ენა: en, de, es, pt, ru, uk. ტექსტები `lib/i18n/dictionaries/<lang>.ts`-შია; ენა ავტომატურად ირჩევა ქვეყნის, დროის ზონის და ბრაუზერის მიხედვით (`lib/i18n/config.ts`).
- დემო სურათები `public/demo/<template>/`-შია (AI-ით გენერირებული, აშკარად ზრდასრული პერსონაჟები, არა-ნუდი).

### Kit (`kit/`): ნამდვილი Velvet საიტი
- **ფან-საიტი**, `kit/app/(site)/`:
  - age gate, პროფილი და ფიდი (`page.tsx`), პოსტის გვერდი `p/[id]`;
  - `join`: tier, გეგმა, trial, promo კოდი და განახლების ფასზე თანხმობის checkbox;
  - `login`, `signup`, `account` (სტატუსი, გადახდების ისტორია, პაროლის შეცვლა, ანგარიშის წაშლა);
  - `legal` (terms/privacy), `records` (2257), `report`;
  - `checkout/test/[id]` (სატესტო გადახდა).
- **Setup**, `kit/app/setup/page.tsx`: კრეატორი ერთხელ იღებს საიტს `SETUP_CODE`-ით (production-ში სავალდებულოა). ირჩევს საიტის სახელს, handle-ს, ელფოსტას და პაროლს (12+ სიმბოლო). ამის შემდეგ `/setup` იხურება.
- **Studio**, `kit/app/studio/` (მხოლოდ კრეატორისთვის):
  - overview და launch checklist;
  - `posts`: 20-მდე ფოტო თითო პოსტზე, ხილვადობა, pin;
  - `fans`: ფილტრები, ძებნა, წყარო, CSV export (`fans/export`);
  - `memberships`, `payments`, `compliance`, `settings`;
  - `export`: ყველა მონაცემის JSON export-ი, პაროლის hash-ებისა და საიდუმლოების გარეშე.
- **Route-ები:**
  - `kit/app/api/payments/[provider]/route.ts`: პროცესორის webhook-ები;
  - `kit/app/media/[id]/route.ts`: დაცული ფოტოები, წვდომის შემოწმებით;
  - `kit/app/site-media/[slot]/route.ts`: avatar და cover.
- **ბიბლიოთეკები**, `kit/lib/`:
  - `db.ts`, `migrations.ts`, `auth.ts`, `plans.ts`, `settings.ts`;
  - `storage.ts`, `images.ts`, `serve.ts`, `content.ts`, `fans.ts`;
  - `format.ts`, `legal-defaults.ts`, `payments/` (`types.ts`, `ccbill.ts`, `verotel.ts`, `index.ts`).
- **კომპონენტები**, `kit/components/`: `action-form.tsx`, `auto-submit.tsx`, `age-gate.tsx`, `auth-shell.tsx`, `post-card.tsx`, `site-chrome.tsx`, `studio-nav.tsx`, `studio-ui.tsx`.
- **Deploy:** `kit/Dockerfile`, `kit/docker-compose.yml`, `kit/.env.example`.
- **დოკუმენტაცია:** `kit/README.md`, სრული handover გზამკვლევი სააგენტოსთვის (deploy checklist).

### Playwright-ით შემოწმებული (kit, სესიის განმავლობაში)
- **Setup:** არასწორი კოდი უარყოფილია, სწორი კოდი სტუდიას ხსნის.
- **ფოტოები:**
  - დახურული ფოტო მხოლოდ ბუნდოვანი preview-ით ჩანს;
  - სრული ფოტოს პირდაპირი მოთხოვნა 403-ს აბრუნებს;
  - WebP ფაილს EXIF არ აქვს.
- **გამოწერა:** promo კოდით `WELCOME20` ჯამი სწორად ითვლება ($20.38). სატესტო გადახდა Fan წვდომას აძლევს, VIP დახურული რჩება.
- **Report:** ასაკის თემაზე report პოსტს მალავს; კრეატორი თუ „keep“-ს აირჩევს, პოსტი ისევ ჩანს.
- **CCBill:**
  - formDigest სწორია, არასწორი key 403-ს აბრუნებს;
  - sale აძლევს VIP წვდომას, დუბლიკატი იგნორირდება;
  - renewal აგრძელებს წვდომას, chargeback კი ართმევს.
- **Verotel:**
  - არასწორი ხელმოწერა 403-ს აბრუნებს;
  - initial აძლევს წვდომას;
  - cancel წვდომას ინახავს ვადის ბოლომდე, expiry კი ამთავრებს.
- **სტუდია:**
  - 390px სიგანეზე ჰორიზონტალური overflow არ არის;
  - ფანს სტუდიაზე და export-ზე წვდომა არ აქვს;
  - კონსოლში შეცდომა არ არის.
- **ორივე აპი:** lint და typecheck სუფთაა; showroom-ის build გადის.

### ბოლო commit-ები (`main`)

| Hash | თარიღი | აღწერა |
|---|---|---|
| `5752384` | 2026-10-18 | Add the creator kit: the real Velvet site with studio, payments and handover guide |
| `2288014` | — | Describe the offer as a one-time build and handover |
| `0a69f66` | — | Add tiers, trials, promo codes, compliance and a creator admin to the demos |
| `fb1cb63` | — | Add an order form to the order page |
| `005697c` | — | Use art photos for Bloom and Editorial, and hash stage file names |
| `88337ed` | — | Replace the Bloom and Editorial keyhole photos |
| `13610ba` | — | Use sharper, higher-resolution photos in the home keyhole |
| `1a0eae1` | — | Light each home chapter through the keyhole and open the next from it |
| `ea3643b` | — | Point the README at the new Lustyones1 repository |
| `0a5f769` | — | Replace demo images that could read as underage |
| `7d1f416` | — | Redesign the showroom as a cinematic, chapter-based site |
| `8a36b96` | 2026-10-08 | Publish the showroom on GitHub Pages |
| `f2f6904` | 2026-10-07 | Initial commit from Create Next App |

## 3. გადაწყვეტილებები და მიზეზები

**მომხმარებლის წესები და პრეფერენციები**
- კომუნიკაცია ქართულად. კოდი, ფაილები, branch-ები და პროდუქტის სახელები ინგლისურად.
- ჰოსტინგი: showroom მხოლოდ GitHub Pages-ზე. Vercel და Netlify არ გამოიყენება (adult კონტენტის პოლიტიკის და მომხმარებლის არჩევანის გამო).
- ბიზნესი: ერთჯერადი build და handover. მომხმარებელი გადაცემის შემდეგ არ უნდა შეაწუხონ: არ არის cron job, არ არის სააგენტოს სერვისი და არ არის განსაახლებელი რამე სააგენტოს მხარეს.
- adult გადახდის პროცესორის ანგარიშს კრეატორი თავად ხსნის, საკუთარი სახელით. ფული პირდაპირ მას მიდის.
- ყველა ანგარიში (ჰოსტინგი, ბაზა, Bunny) იხსნება კრეატორის სახელზე და მისი ბარათით. ბოლოს სააგენტო საკუთარ წვდომას აუქმებს.
- დემო სურათები: მხოლოდ არა-ნუდი და აშკარად ზრდასრული (commit `0a5f769`-მა შეცვალა ის სურათები, რომლებიც შეიძლება არასრულწლოვნად აღქმულიყო).
- Kit აიწყო იმავე repo-ში, ცალკე საქაღალდეში (`kit/`). ეს მომხმარებლის არჩევანი იყო: „Lustyones1-ში, ცალკე ფოლდერში“.
- საიდუმლოებები (პაროლები, token-ები, key-ები) არასოდეს იწერება repo-ში ან დოკუმენტაციაში.

**ტექნიკური გადაწყვეტილებები**

| გადაწყვეტილება | მიზეზი |
|---|---|
| Kit მხოლოდ Velvet შაბლონით | ჯერ ერთი სრულად მომუშავე პროდუქტი; დანარჩენი შაბლონები მოგვიანებით. |
| საკუთარი auth (scrypt + DB session) | არ არის გარე სერვისი, რომლის გადახდა ან დაკარგვა შეიძლება. |
| მიგრაციები აპის სტარტზე (`instrumentation.ts`, advisory lock) | კრეატორს არ სჭირდება ბრძანებების გაშვება. |
| წვდომა = `access_expires_at > now()` | scheduled job-ის გარეშე მუშაობს. renewal უბრალოდ თარიღს აგრძელებს. |
| CCBill და Verotel | adult merchant ანგარიშები. Stripe, PayPal და Paddle adult კონტენტს კრძალავენ. |
| Bunny.net Storage და CDN token-ით | მისი პირობები adult კონტენტს უშვებს. ლინკები 10 წუთში იწურება. |
| ბუნდოვანი preview სერვერზე (sharp) | CSS blur-ით ორიგინალი მაინც ჩამოიტვირთება; სერვერული preview ამას გამორიცხავს. |
| EXIF-ის წაშლა | კრეატორის GPS და ტელეფონის მონაცემები არ უნდა გაჟონოს. |
| რეკომენდებული ჰოსტინგი: DigitalOcean App Platform + managed Postgres | დაახლოებით $25–35 თვეში, პლუს Bunny ~$1–10. საჭიროა წერილობითი დადასტურება, რომ adult კონტენტი დაშვებულია. Hetzner, Fly.io და Mux აკრძალულია. |
| ელფოსტა მომავალში Amazon SES-ით | SendGrid, Resend, Postmark და Brevo adult კონტენტს კრძალავენ. |
| მკაცრი ასაკის ვერიფიკაცია მომავალში Go.cam ან Didit-ით | UK და აშშ-ის ზოგიერთი შტატის მოთხოვნა. |
| `ActionForm`, `startTransition`-ით | React 19 წარუმატებელი action-ის შემდეგ ფორმას ასუფთავებდა. ახლა ფორმა მხოლოდ `resetOnSuccess`-ით სუფთავდება. |
| პროცესორის ველები CSS `:has()`-ით | `<details>`-ში დამალული ველები UX-ის პრობლემა იყო. |
| postback-ები ყველა იმ პროცესორიდან მიიღება, ვისი key-ებიც შენახულია | პროცესორის შეცვლის შემდეგ ძველი გამოწერების renewal-ები არ წყდება. |

## 4. ტექნიკური დეტალები

**არქიტექტურა**
- **Showroom:** სუფთა სტატიკური საიტი, სერვერი არ აქვს.
  - `basePath` მოდის `NEXT_PUBLIC_BASE_PATH`-დან (Pages-ზე `/Lustyones1`); `trailingSlash: true`.
  - შეკვეთის ფორმა მუშაობს ორნაირად: Web3Forms key-ით პირდაპირ აგზავნის, key-ის გარეშე `mailto`-ს ხსნის.
- **Kit:** Next.js 16 სერვერი (standalone). `export const dynamic = "force-dynamic"` დგას root layout-ში. cacheComponents არ გამოიყენება.
  - `next.config.ts`:
    - `outputFileTracingRoot` და `turbopack.root` = `__dirname`;
    - `serverExternalPackages: ["sharp"]`;
    - server actions `bodySizeLimit: "90mb"`.
  - Next 16-ის თავისებურებები:
    - middleware-ის ნაცვლად `proxy.ts` (აყენებს `ref` cookie-ს `/`-ზე, ფანის წყაროსთვის);
    - გლობალური `PageProps` / `LayoutProps` / `RouteContext` ტიპები (`next typegen`).
  - Repo-ს `AGENTS.md` ამბობს: Next.js-ის ეს ვერსია ტრენინგის მონაცემებისგან განსხვავდება. კოდის წერამდე წაიკითხეთ `node_modules/next/dist/docs/`.

**მონაცემები (PostgreSQL, `kit/lib/migrations.ts`)**
- მიგრაციები `migrations: string[]` მასივია. გამოყენებულები ჩაიწერება `schema_migrations`-ში.
- ცხრილები:
  - `settings` (ერთი სტრიქონი, id=1), `users`, `sessions`;
  - `posts` (`hidden` ველით), `media`, `codes`, `checkouts`;
  - `subscriptions` (`checkout_id`, `renew_days`), `payments`, `payment_events`, `reports`.
- `users`-ში როლებია `creator` და `fan`. unique index უშვებს მხოლოდ ერთ creator-ს.
- იდემპოტენტობისთვის unique ინდექსი დგას `(provider, provider_txn)`-ზე.

**Auth (`kit/lib/auth.ts`)**
- პაროლის ფორმატი: `scrypt$salt$hash` (node:crypto).
- Session cookie `session`: 32 შემთხვევითი ბაიტი, ბაზაში ინახება SHA-256, 30 დღე, httpOnly.
- Login rate limit მეხსიერებაშია: 8 წარუმატებელი ცდა 15 წუთში.

**გეგმები და ფასები (`kit/lib/plans.ts`)**
- Tier-ები: `fan`, `vip`. გეგმები: `month`, `three`, `six`, `twelve`, დამატებით `trial`.
- promo კოდი ამცირებს მხოლოდ პირველ გადახდას.
- trial იხდის trial-ის ფასს, შემდეგ კი თვიურად, 30 დღეში ერთხელ.
- Showroom-ის დემო ფასები: $9.99 / $25.47 / $44.95 / $77.92 (1/3/6/12 თვე).

**ფოტოები (`kit/lib/images.ts`, `storage.ts`, `serve.ts`)**
- სრული ფოტო: WebP, მაქს. 2400px, quality 84, metadata წაშლილია.
- Preview: დაპატარავებულია 32px-მდე, გადიდებულია 640px სიგანემდე, ბუნდოვანი და ჩამუქებული.
- Bunny Storage API: PUT/GET/DELETE, `AccessKey` header-ით.
- CDN token: `base64url(sha256(key + path + expires))`, ვადა 10 წუთი.
- Bunny-ის გარეშე ფოტოები ინახება `data/media`-ში. ეს მხოლოდ development-ისთვისაა.

**გადახდები (`kit/lib/payments/`)**
- **CCBill FlexForms:**
  - `formDigest = md5(initialPrice + initialPeriod + recurringPrice + recurringPeriod + numRebills(99) + currencyCode(840) + salt)`.
  - webhook-ი მოწმდება `?key=` პარამეტრით, `eventType` მოდის query-ში.
  - მოვლენები: NewSaleSuccess, RenewalSuccess, Cancellation, Expiration, Refund, Void, Chargeback.
- **Verotel FlexPay v4:**
  - ხელმოწერა `sha256(signatureKey:k=v:…)`, პარამეტრები დალაგებულია; პასუხი არის „OK“.
  - მოვლენები: initial, rebill, extend, cancel, expiry, credit, chargeback.
- **Test რეჟიმი:** `checkout/test/[id]`.
- **წესები:**
  - cancel წვდომას ინახავს ვადის ბოლომდე; expire, refund და chargeback წვდომას მაშინვე წყვეტენ.
  - ყველა შეტყობინება ილოგება `payment_events`-ში.

**Compliance**
- Age gate (`age_ok` cookie), 2257 გვერდი, terms/privacy-ის ნაგულისხმევი ტექსტები (`legal-defaults.ts`).
- Report-ები: age და consent მიზეზი პოსტს ავტომატურად მალავს.
- CSV export დაცულია formula injection-ისგან.
- `robots: noindex`.

**გარემოს ცვლადები (kit)**
- `DATABASE_URL`, `SETUP_CODE`;
- `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_KEY`, `BUNNY_STORAGE_HOST`, `BUNNY_CDN_URL`, `BUNNY_TOKEN_KEY`;
- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
- მნიშვნელობები repo-ში არ არის, მხოლოდ `kit/.env.example`-ის placeholder-ები.

**დიზაინ ტოკენები**
- Showroom (`app/globals.css`, `@theme`):
  - ფერები: `--color-night #0b0a0a`, `--color-surface #161413`, `--color-line #34302c`, `--color-heading #f3ece4`, `--color-ink #e8e1d9`, `--color-muted #a69d94`, `--color-accent #c9a352`, `--color-accent-deep #b08d42`, `--color-accent-soft #e2c47e`.
  - ფონტები: Fira Sans Extra Condensed (სათაურები), Lora (ტექსტი), Cormorant Garamond (outlined ციფრები); დემოებში Onest და Unbounded.
  - რადიუსები: `--radius-control 2px`, `--radius-panel 3px`, `--radius-device 36px`.
  - Keyhole: CSS mask (`--keyhole`), film grain `public/showroom/grunge.png`.
- Kit, Velvet (`kit/app/globals.css`):
  - ფერები: `--color-bg #1a0b14`, `surface #2b1220`, `raised #3a1a2b`, `text #f5e6d3`, `muted #b89a8c`, `accent var(--accent, #c9a25e)` (კრეატორი თავად ცვლის), `on-accent #1a0b14`, `danger #f08a8a`, `ok #9fd4a8`.
  - ფონტები: Cormorant Garamond და Onest.
  - კლასები: `.btn`, `.btn-ghost`, `.btn-danger`, `.field`, `.label`, `.card`, `.link`, `.processor-fields`.
- შაბლონები (`lib/templates.ts`):
  - Velvet: dark, accent `#C9A25E`;
  - Bloom: light, accent `#C2477A`;
  - Neon: dark, accent `#3DF2E0`;
  - Editorial: light, bg `#F2F0EC`.

**ინტეგრაციები**
- GitHub Actions, `pages.yml`: Node 22, `npm ci`, `npm run build`, შემდეგ deploy Pages-ზე.
- Web3Forms: key ცარიელია.
- Bunny.net, CCBill, Verotel: კოდი მზადაა, ნამდვილი ანგარიშებით არ შემოწმებულა.

## 5. რა დარჩა და ცნობილი პრობლემები

**შემდეგი დავალება (მომხმარებელმა დაადასტურა, ჯერ არ დაწყებულა):** ელფოსტა და პაროლის აღდგენა kit-ში.
- გაგზავნა Amazon SES-ით: ცვლადები `SES_REGION`, access key-ები და `MAIL_FROM` ჩაემატება `.env.example`-ში.
- ახალი მიგრაცია `password_resets` ცხრილისთვის: token-ის SHA-256 hash, ვადა დაახლოებით 1 საათი, ერთჯერადი.
- გვერდები:
  - `/forgot`: ყოველთვის ერთი და იგივე პასუხი, რომ არსებული ანგარიშები ვერ გამოიცნონ; rate limit;
  - `/reset?token=`: წარმატების შემდეგ სხვა session-ები უქმდება.
- წერილის შაბლონები ნეიტრალური, არა-explicit ტექსტით (ეს deliverability-სთვისაა საჭირო).
- სტუდიაში: „ტესტ-წერილის გაგზავნა“ და launch checklist-ში ახალი პუნქტი.
- `kit/README.md`-ის „Not in this version yet“ სექციის განახლება.
- სურვილისამებრ: შეტყობინება ფანებს ახალ პოსტზე.

**დაუსრულებელი ფუნქციები (kit)**
- ვიდეო (გეგმა: Bunny Stream).
- მკაცრი ასაკის ვერიფიკაცია UK-სა და აშშ-ის ზოგიერთ შტატში (Go.cam ან Didit).
- Segpay, pay-per-view, tips, პირადი შეტყობინებები.
- მრავალენოვნება: kit მხოლოდ ინგლისურია, showroom კი 6-ენოვანი.
- დანარჩენი 3 შაბლონი (Bloom, Neon, Editorial) ნამდვილ kit-ად ჯერ არ არსებობს.

**ცნობილი რისკები და შეუმოწმებელი რამ**
- CCBill და Verotel მხოლოდ სიმულირებული შეტყობინებებით შემოწმდა. პირველ კლიენტზე საჭიროა ერთი ნამდვილი ყიდვა და ერთი გაუქმება, შემდეგ Studio → Payments → Processor messages-ის შემოწმება.
- Docker image-ის build არ შემოწმებულა, რადგან სესიაში Docker daemon არ იყო. შემოწმდა standalone სერვერი, ის მუშაობს.
- Login rate limit მეხსიერებაშია. რამდენიმე instance-ზე ან რესტარტის შემდეგ ის არ ინახება.
- ავტომატური ტესტები repo-ში არ არის.

**Showroom: გასასწორებელი**
- `lib/site.ts`-ში placeholder-ებია: `unlockd.example` დომენი, `hello@unlockd.example`, Telegram `t.me/unlockd_studio`. ნამდვილი მნიშვნელობები უცნობია.
- `web3formsKey` ცარიელია, ამიტომ შეკვეთის ფორმა ელფოსტის აპს ხსნის.
- Showroom-ის `admin` გვერდის ტექსტში (`lib/i18n/dictionaries/*.ts`) გადახდებში ჩამოთვლილია „Stripe“ და „crypto“. Stripe adult კონტენტს კრძალავს, ხოლო kit მხოლოდ CCBill-სა და Verotel-ს უჭერს მხარს. ტექსტი kit-ის რეალობას უნდა შევუსაბამოთ.
- `pages.yml`-ში ზედმეტად დევს trigger `claude/nifty-ritchie-wp6v2n`.

**მომხმარებლის ღია კითხვები და იდეები**
- დიზაინ-კვლევის (ჰოსტინგი, პროცესორები, compliance) გამოქვეყნება ცალკე გვერდად: იდეაა, გადაწყვეტილება არ არის.
- შიდა გვერდების გადაკეთება ახალი „cinematic“ art direction-ით: იდეაა, გადაწყვეტილება არ არის.
- სააგენტოს რეალური დომენი, საკონტაქტო ინფორმაცია და პირველი კლიენტი: უცნობია.

## 6. ტერმინები და ბიზნეს-ლოგიკა

| ტერმინი | მნიშვნელობა |
|---|---|
| Unlockd | სააგენტოს (სტუდიის) სახელი. |
| Showroom | სააგენტოს მარკეტინგული საიტი შაბლონების დემოებით (repo root, GitHub Pages). |
| Kit | ნამდვილი, გადასაცემი კრეატორის საიტი (`kit/`). Velvet + სტუდია + გადახდები. |
| Template / შაბლონი | Velvet, Bloom, Neon, Editorial: ვიზუალური სტილები. kit-ად მხოლოდ Velvet არსებობს. |
| Creator / კრეატორი | კლიენტი, საიტის მფლობელი. ერთ საიტს ერთი კრეატორი ჰყავს. |
| Fan / ფანი | გამომწერი, ვინც კონტენტზე იხდის. |
| Studio | კრეატორის ადმინი (`/studio`). |
| Tier | წვდომის დონე: Fan (საბაზისო) ან VIP (ყველაფერი). |
| Plan | გამოწერის ხანგრძლივობა: 1, 3, 6 ან 12 თვე, ფასდაკლებით. |
| Trial | საცდელი პერიოდი შემცირებულ ფასად, შემდეგ თვიური გადახდა. |
| Promo code | ფასდაკლების კოდი, მხოლოდ პირველ გადახდაზე. |
| Processor | adult გადახდის კომპანია (CCBill, Verotel). merchant ანგარიში კრეატორისაა. |
| Postback / webhook | პროცესორის შეტყობინება საიტზე: sale, renewal, cancel და ა.შ. |
| `access_expires_at` | თარიღი, რომლამდეც ფანს წვდომა აქვს. ერთადერთი წყარო წვდომის შესამოწმებლად. |
| Handover | საიტის და ყველა ანგარიშის გადაცემა კრეატორზე, რის შემდეგაც სააგენტო აღარ ერევა. |
| `SETUP_CODE` | ერთჯერადი კოდი, რომლითაც კრეატორი `/setup`-ზე იღებს საიტს. |
| 2257 | აშშ-ის მოთხოვნა (18 U.S.C. §2257): მონაწილეთა ასაკის ჩანაწერები და custodian-ის მითითება. |
| Age gate | 18+ დადასტურების ეკრანი შესვლისას. |
| Keyhole | showroom-ის ვიზუალური მოტივი: გასაღების ხვრელში მკვეთრი ფოტო, გარშემო ბუნდოვანი. |
| `ref` | ფანის წყარო (`/?ref=reddit` და ა.შ.), რომელიც სტუდიის ფანების სიაში ჩანს. |

**ფასები (showroom-ის `pricing` გვერდიდან)**
- Starter: $490. შაბლონი კრეატორის ბრენდში, დაყენებული მის ჰოსტინგზე, ადმინი და გზამკვლევი.
- Pro: $1,290. Starter-ს ემატება legal, ასაკის შემოწმება და consent-ის ჩანაწერები, პროცესორზე განაცხადის checklist და ადმინის ვიდეო-walkthrough.
- Custom: $2,500-დან. ინდივიდუალური დიზაინი და დამატებითი ფუნქციები.
- პირობები:
  - ნახევარი წინასწარ, ნახევარი გადაცემისას;
  - ყოველთვიური გადასახადი არ არის;
  - პირველი 30 დღის ბაგები უფასოდ სწორდება.

**შეკვეთის პროცესი:** Brief → Build → Review (პირადი preview ლინკი) → Handover.
