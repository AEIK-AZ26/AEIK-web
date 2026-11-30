# AEİK — Elm və İnnovasiya Proqramı

**Azərbaycan Elm və İnnovasiya Könüllüləri (AEİK)** təşkilatının rəsmi veb saytı və idarə heyəti üçün şəxsi kabinet.

Layihə iki hissədən ibarətdir:

| Hissə | Texnologiya | İşə salma |
|---|---|---|
| **Frontend** — sayt, login, kabinet, menecer paneli, sertifikat generatoru | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS | `npm run dev` → `http://localhost:3000` |
| **Web API** — autentifikasiya və məlumatlar | Node.js + Express 5 + MongoDB (native driver) | `npm run server` → `http://localhost:4000/api/v1` |

Vercel-də hər ikisi **tək layihə** kimi yayımlanır: Next.js səhifələri + `api/v1/*` serverless funksiyası. Saytın öz daxili API route-ları (`src/app/api/*`) MongoDB ilə birbaşa işləyir.

---

## Səhifələr

| Yol | Təsvir |
|---|---|
| `/` | Əsas landing səhifəsi (proqram, istiqamətlər, statistika, əlaqə) |
| `/haqqimizda` | Təşkilat haqqında, komanda bölməsi, dəyərlər |
| `/komanda` | “Layihələri idarə edən komanda” — kartlarda bio 4 sətirlə limitlənir, tam mətn detal səhifəsindədir |
| `/komanda/<slug>` | Komanda üzvünün tam profili (məs. `/komanda/gulchin-mirzeyeva`) |
| `/tedbirler` | Tədbirlər siyahısı |
| `/tedbirler/<slug>` | Tədbirin detal səhifəsi |
| `/tedbirler/arxiv`, `/tedbirler/tezis` | Keçmiş tədbirlər və tezis tələbləri |
| `/layiheler`, `/layiheler/<id>` | Layihələr və layihə detalı |
| `/elanlar`, `/elanlar/<id>` | Elanlar və elan detalı |
| `/xeberler`, `/xeberler/<id>` | Xəbərlər və xəbər detalı |
| `/jurnal`, `/elmi-imkanlar`, `/resurslar` | Jurnal, elmi imkanlar, resurslar |
| `/terefdaslar`, `/muraciet`, `/elaqe`, `/mexfilik` | Tərəfdaşlıq, müraciət formu, əlaqə, məxfilik |
| `/sertifikat` | Sertifikatın kodla yoxlanması |
| `/sertifikat/<slug>` | İştirakçının sertifikat səhifəsi (ad yazılır → JPEG/PDF) |
| `/login` | Email və şifrə ilə giriş |
| `/kabinet` | İdarə heyəti kabineti (10 modul) |
| `/kabinet/users` | İstifadəçi və rol idarəetməsi (owner/admin) |
| `/menecer` | Məzmun, komanda və sertifikat proqramlarının idarəsi (owner/admin) |
| `/media` | Media faylları (daxili anbar) |
| 404 | `src/app/not-found.tsx` — bütün sayt üçün dizaynlı “səhifə tapılmadı” ekranı (noindex) |

### Kabinet modulları

Hesabatlar, davamiyyət, layihələr, təqvim, post planı, əməkdaşlıq, nəticələr, iclaslar, tapşırıqlar və qeydlər — hər modul üçün məlumat `items` kolleksiyasında `sec` sahəsi ilə saxlanılır.

### Menecer paneli (`/menecer`)

Owner/admin rolları üçün ayrıca idarəetmə paneli. Bütün CRUD əməliyyatları bir yerdə:

| Bölmə | Nə idarə olunur |
|---|---|
| Elanlar | Başlıq, **slug**, mətn, tarix, keçid, şəkil, sıra, dərc/qaralama |
| Xəbərlər | Eyni sahələr + şəkil və **slug** |
| Üzvlük proqramı | Addımlar (başlıq, mətn, müddət, sıra) |
| Layihələr | Layihə kartı (başlıq, **slug**, alt başlıq, mətn, şəkil, keçid) |
| Haqqımızda | Tək qeyd: başlıq, mətn, bəndlər, şəkil |
| Fəaliyyət planı | Aylıq mərhələlər (ay, mətn, etiket, sıra) |
| Komanda | Ad, **slug**, rol, layihə, bio, foto, sıra, dərc |
| Sertifikat proqramları | Tədbir adı/tarixi, qonaqlar, loqolar, tema və fon, mətn elementləri, aktivlik |

**Slug qaydası:** elan, xəbər, layihə və komanda üzvü yaradılarkən/redaktə edilərkən `slug` **məcburidir** (kiçik latın hərfləri, rəqəmlər, tək tire; 2–80 simvol). Slug həm axtarışda, həm URL-də istifadə olunur:

- məzmun: `/elanlar/<slug>`, `/xeberler/<slug>`, `/layiheler/<slug>`
- komanda: `/komanda/<slug>`

Ad/başlıq yazıldıqda slug avtomatik təklif olunur (Azərbaycan hərfləri transliterasiya olunur: `ç→ch`, `ş→sh`, `ə→e`, `ı→i`, `ğ→g`, `ö→o`, `ü→u`). Eyni bölmədə təkrar slug `409` xətası ilə rədd edilir. Köhnə qeydlər üçün slug başlıqdan avtomatik qurulur.

Məzmun `sitecontents`, komanda `teammembers` kolleksiyalarında saxlanılır (`/api/content`, `/api/team`). Şəkillər imgbb-yə server tərəfindən yüklənir (`/api/upload`), açar olmadıqda MongoDB-də saxlanılıb `/api/media/<id>` ilə verilir. API əlçatmaz olduqda ana səhifə `src/lib/siteContent.ts` faylındakı statik məzmuna və `public/assets` şəkillərinə keçir.

### Sertifikat sistemi

Sertifikat dizaynı 2000×1414 (A4 üfüqi) canvas üzərində qurulur; bütün elementlər faizlə mövqelənir (`src/lib/certificateConfig.ts`).

- **Elementlər:** təşkilat adı, başlıq, iştirakçı adı (`{name}`), tədbir mətni (`{event}`, `{date}`), tarix, loqo(lar), sol/sağ imza mətni, yoxlama kodu (`{code}`) və qonaq adları (`{guest1}`, `{guest2}`, …).
- **Loqolar:** bir sertifikata 12-yə qədər ayrı loqo; hər biri ayrıca dəyişdirilə/silinə bilər, sıra saxlanılır.
- **Qonaqlar:** 30-a qədər qonaq; hər qonaq ayrı element kimi çıxır və redaktorda fərdi sürüşdürülür/ölçüləndirilir.
- **Temalar:** `classic` (haşiyəli), `ribbon` (künc lentli), `distinction` (qızıl ornamentli) və **`custom`** — öz fon şəkliniz.
- **Custom tema:** yüklənən şəkil sertifikatın tam fonunu örtür (cover), bütün yazılar və loqolar həmin şəklin üzərinə çəkilir. Fon URL-i `backgroundUrl` sahəsində saxlanılır və redaktə yenidən açıldıqda olduğu kimi qayıdır.
- **İştirakçı axını:** `/sertifikat/<slug>` səhifəsində ad yazılır → `certificates` kolleksiyasında qeyd və unikal yoxlama kodu yaranır → sertifikat canvas-da çəkilir və **JPEG** və ya **PDF** kimi yüklənir (`src/lib/certificatePdf.ts`).
- **Yoxlama:** `/sertifikat` səhifəsində kod daxil edilərək sertifikatın etibarlılığı yoxlanılır (`/api/sertifikat?code=`).

> `certificateprograms` / `certificates` sxemlərində dəyişiklik etdikdən sonra dev server-i yenidən başladın — Mongoose model keşi köhnə sxemi saxlayır.

### Rollar

- **owner / admin** — məlumat əlavə etmək, redaktə etmək, silmək, istifadəçiləri idarə etmək. Yeni hesablar **yalnız** bu rollar tərəfindən `/kabinet/users` səhifəsindən yaradılır; açıq qeydiyyat (self-register) bağlıdır.
- **member** — kabinet məlumatlarını oxumaq.

---

## Layihə strukturu

```
.
├── api/v1/                # Vercel serverless körpüsü (Express app-i ixrac edir)
├── server/                # Ayrıca Web API
│   ├── app.js             # Express app (CORS, JSON, xəta emalı)
│   ├── index.js           # Lokal server
│   ├── config.js          # Env, CORS, baza adı
│   ├── db.js              # MongoDB bağlantısı (keş + indekslər + seed)
│   ├── auth.js            # JWT (Bearer) + bcrypt + rol middleware-ləri
│   ├── collections.js     # CRUD resurs sxemləri
│   ├── data/seed.js       # Boş baza üçün ilkin məlumatlar
│   └── routes/            # auth, users, crud, data, public
├── src/
│   ├── app/               # Next.js səhifələri (App Router) + daxili API route-ları
│   ├── components/        # Navbar, Footer, TeamGrid, kabinet və menecer komponentləri
│   ├── data/program.ts    # Landing-in statik məzmunu
│   ├── lib/               # Köməkçi funksiyalar (siteContent, team, certificate*, mongodb, jwt)
│   └── models/            # Mongoose sxemləri (SiteContent, TeamMember, CertificateProgram, Certificate, MediaAsset, …)
└── public/                # Şəkillər və şriftlər
```

`server/README.md` — API-nin ətraflı sənədləşməsi (bütün endpoint-lər, yeni modul əlavə etmə qaydası).

---

## Lokal işə salma

```bash
# 1. Asılılıqlar
npm install

# 2. Mühit dəyişənləri — layihə kökündə .env faylı yaradın
```

`.env` faylında ən azı bunlar olmalıdır:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/aeik_database?retryWrites=true&w=majority
JWT_SECRET=uzun_tesadufi_acar
```

Sonra iki prosesi ayrı-ayrı terminallarda başladın:

```bash
npm run dev          # Next.js  → http://localhost:3000
npm run server       # Web API  → http://localhost:4000/api/v1
# və ya canlı yenilənmə ilə:
npm run server:dev
```

API-nin işlədiyini yoxlamaq:

```bash
curl http://localhost:4000/api/v1/health
```

---

## Mühit dəyişənləri

| Dəyişən | Tələb | Təsvir |
|---|---|---|
| `MONGODB_URI` | bəli | MongoDB Atlas bağlantı sətri |
| `MONGODB_DB` | yox | Baza adı (URI-də göstərilməyibsə) |
| `JWT_SECRET` | bəli | Token imzalama açarı (uzun və təsadüfi) |
| `CORS_ORIGINS` | yox | İcazəli origin-lər, vergüllə. Default: `https://aeik.vercel.app`, `http://localhost:3000` |
| `IMGBB_API_KEY` | opsional | imgbb açarı. Boş olduqda şəkillər MongoDB-də saxlanılır və `/api/media/<id>` ünvanı ilə verilir (maks. 3.5 MB) |
| `NEXT_PUBLIC_SITE_URL` | yox | Saytın tam ünvanı — canonical/OpenGraph/sitemap üçün (default `SITE.url`, yəni `https://aeik.az`) |
| `NEXT_PUBLIC_APP_URL` | yox | Express API-nin CORS siyahısına əlavə olunan ünvan |
| `PORT` | yox | Lokal API portu (default `4000`) |

> `.env`, `.env.local` və `info.txt` `.gitignore`-dadır — real açarlar yalnız mühit fayllarında saxlanılır və heç vaxt repoya düşməməlidir.

---

## API xülasəsi

### Saytın daxili Next.js route-ları (`src/app/api`)

| Metod | Yol | İcazə |
|---|---|---|
| GET | `/api/content`, `/api/team` | açıq (yalnız dərc olunmuşlar) |
| GET (all) | `/api/content?all=1`, `/api/team?all=1` | owner/admin |
| POST / PATCH / DELETE | `/api/content`, `/api/content/:id`, `/api/team`, `/api/team/:id` | owner/admin — `slug` məcburi, təkrar slug → `409` |
| GET | `/api/certificate-programs?slug=…`, `?active=1` | açıq (yalnız aktiv proqram) |
| GET / POST / PATCH / DELETE | `/api/certificate-programs`, `/api/certificate-programs/:id` | owner/admin; dizayn, tema, `backgroundUrl` burada saxlanılır |
| POST | `/api/certificates/issue` | açıq — iştirakçı adı ilə sertifikat qeydi yaradır |
| GET | `/api/sertifikat?code=…` | açıq — sertifikatın kodla yoxlanması |
| POST | `/api/upload` | owner/admin — imgbb, alınmasa MongoDB |
| GET | `/api/media/<id>` | açıq — daxili anbardaki şəkil |
| GET | `/api/image-proxy?url=…` | açıq — canvas üçün xarici şəkli eyni mənşədən verir (yalnız https) |
| GET / POST | `/api/applications`, `/api/submissions` | oxu: owner/admin, göndərmə: açıq |
| DELETE | `/api/applications/:id` | owner/admin |
| GET / PUT | `/api/form` | oxu: açıq, yazma: owner/admin |
| POST | `/api/auth/login`, `/api/auth/register` | login açıq, register owner/admin |
| GET / POST, PUT / DELETE | `/api/users`, `/api/users/:id` | owner/admin |
| POST | `/api/sync` | owner/admin |

### Express Web API

Baza yol: `/api/v1` (lokal serverdə `/v1` da işləyir). Autentifikasiya: `Authorization: Bearer <token>`, token 30 gün etibarlıdır.

| Metod | Yol | İcazə |
|---|---|---|
| GET | `/health` | açıq |
| POST | `/auth/register` | owner/admin |
| POST | `/auth/login` | açıq |
| GET | `/auth/me` | token |
| GET/POST | `/users`, PATCH/DELETE `/users/:id` | owner/admin |
| GET | `/data` | token |
| POST | `/sync` | owner/admin |
| GET | `/public/projects`, `/public/members` | açıq |
| CRUD | `/members`, `/projects`, `/events`, `/attendance`, `/links`, `/items` | oxu: token, yazma: owner/admin |

Hər CRUD resursunda `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PUT /:id`, `DELETE /:id` mövcuddur. Siyahılarda `?limit=`, `?skip=` və sahə filtri (məs. `/items?sec=posts`) dəstəklənir.

**Yeni modul əlavə etmək:** `server/collections.js` faylına bir giriş yazın — CRUD route-ları avtomatik yaranır:

```js
budgets: {
  collection: 'budgets',
  idPrefix: 'b',
  idField: 'id',
  fields: ['id', 'title', 'amount', 'ts'],
  sort: { ts: -1 },
}
```

---

## Yoxlama

```bash
npm run build        # production build
npx tsc --noEmit     # tip yoxlaması
```

> `npm run lint` bu repoda ESLint konfiqurasiyası olmadığı üçün ilk dəfə interaktiv quraşdırma tələb edir.

---

## Vercel-də yayımlama

1. Repo-nu GitHub-a push edin (`main` branch-i production branch-idir).
2. Vercel-də layihəni repo-ya bağlayın — framework avtomatik `Next.js` seçilir.
3. **Environment Variables** bölməsinə `MONGODB_URI` və `JWT_SECRET` əlavə edin (production üçün). Tövsiyə olunur: `NEXT_PUBLIC_SITE_URL` və `IMGBB_API_KEY`.
4. Deploy edin. `api/v1/*` avtomatik serverless funksiya kimi tanınır, əlavə konfiqurasiya lazım deyil.

Deploy-dan sonra yoxlayın:

```
GET https://aeik.vercel.app/api/v1/health
```

Canlı ünvan: **https://aeik.az**

> `IMGBB_API_KEY` Vercel-də təyin edilməsə də sertifikat fonu itmir — şəkillər MongoDB-də saxlanılır və `/api/media/<id>` ilə verilir. imgbb istifadə etmək üçün açarı Vercel → Environment Variables bölməsinə əlavə edin.

---

## Qeydlər

- Landing məzmunu hazırda `src/data/program.ts` faylında statik saxlanılır; idarə olunan hissələr MongoDB-dən gəlir.
- `src/app/api/*` route-ları əsas sayt funksionallığını (məzmun, komanda, sertifikat, media) təmin edir; `server/` qovluğundaki Express API kabinet və istifadəçi idarəsi üçündür.
- Komanda kartlarında bio 4 sətirlə məhdudlaşdırılır (`line-clamp`), tam mətn `/komanda/<slug>` səhifəsindədir.
- Yeni ünvanlar üçün `src/app/sitemap.ts` və `robots.ts` avtomatik yenilənir; komanda URL-ləri də sitemap-a daxildir.
- Şrift (Manrope) `public/fonts/` qovluğunda self-host edilib.
