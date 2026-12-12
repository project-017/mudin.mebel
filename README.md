# mebel.mudin

Mebelchilar uchun tizim: **mebelchi paneli** (website), **ishchilar kabineti** (website) va mijozlar uchun **Telegram Mini App** (3D konstruktor, "Vizual ko'rish" kamera rejimi, jonli chek, usta chaqirish).

## Bo'limlar

| Manzil | Kim uchun | Nima bor |
|---|---|---|
| `/admin` | Mebelchi | Boshqaruv paneli, buyurtmalar (narx + muddat bilan tasdiqlash), bo'limlar va shablonlar, mahsulotlar (kelish/sotuv narxi), usta xizmatlari, mijozlar, ishchilar, reklama/yangiliklar tarqatish, qo'llab-quvvatlash chati, mijoz boti, mini app sozlamalari, to'lov usullari, sozlamalar (login/parol, **Bazani yangilash**) |
| `/worker` | Ishchi | Vazifalar (kutilmoqda / jarayonda / bajarildi), biriktirilgan buyurtmalar, ishlab chiqarish bosqichi, izoh, 3D ko'rish, profil, parol, Telegram bildirishnomalari |
| `/app` | Mijoz (Telegram Mini App) | Katalog, 3D konstruktor (9 tur), Vizual ko'rish (kamera), chek, buyurtma, usta chaqirish, buyurtmalarim, yordam chati, profil |

**Panelga kirish:** login `imradjabov`, parol `zdrrgb12` (Sozlamalar bo'limida o'zgartiriladi).
**Demo ishchilar:** `jasur`, `dilnoza`, `bekzod` — parol `123456`.

## Lokal ishga tushirish

```bash
npm install
npm run dev
```

Supabase kalitlari bo'lmasa ma'lumotlar `.data/db.json` faylida saqlanadi.

## Deploy (Vercel + Supabase)

1. Supabase'da loyiha yarating, **SQL Editor**da `supabase/migrations/0001_init.sql` ni ishga tushiring.
2. Vercel'da loyihani import qiling va muhit o'zgaruvchilarini qo'shing (`.env.example` ga qarang):
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`.
3. Deploy qiling, `/admin` ga kiring.
4. **Mijoz boti** bo'limiga @BotFather tokenini joylang — webhook, menyu tugmasi (Mini App) va buyruqlar avtomatik sozlanadi.
5. Bot bo'limidagi "admin havolasi" orqali o'z Telegramingizni ulang — yangi buyurtmalar haqida xabar keladi.

> Vercel'da Supabase'siz ishlatilsa ma'lumotlar vaqtinchalik (`/tmp`) saqlanadi va qayta ishga tushganda yo'qoladi.

## Buyurtma oqimi

1. Mijoz mini app'da mebelni yig'adi → narx sotuv narxlarida chekda hisoblanadi.
2. "Buyurtma berish" → mebelchiga panel va Telegram orqali bildirishnoma.
3. Mebelchi yakuniy narx va muddatni kiritib tasdiqlaydi → mijoz botiga "Buyurtma tasdiqlandi" xabari va ilovani ochish tugmasi boradi.
4. Mebelchi ishchilarni biriktiradi → ishchiga vazifa va Telegram xabari; ishchi bosqichlarni yangilaydi.
