# Onlayn maktabim

O'zbek tilida fanlarni o'rganish uchun Telegram mini ilovasi: [@onlaynmaktabimbot](https://t.me/onlaynmaktabimbot).
Hozircha fan biologiya: 20 modul, har birida avval nazariya, keyin testlar (jami 700 ta).

## Tuzilishi

| Papka | Nima bor |
|---|---|
| `docs/` | Ilovaning o'zi. GitHub Pages shu papkadan ochadi |
| `docs/admin.html` | O'qituvchi paneli: savollar tahlili, tahrirlash, video qo'shish. Botga `/admin` yozib ochiladi |
| `supabase/schema.sql` | Ma'lumotlar bazasi jadvallari |
| `supabase/functions/api/` | Server funksiyasi va Telegram bot |
| `data/` | Qo'llanma (Word) va mashq daftari (PDF) dan nazariya va testlarni ajratib oladigan skriptlar |

## Server sozlamalari (Supabase → Edge Functions → Secrets)

`BOT_TOKEN`, `ADMIN_IDS`, `WEBAPP_URL`, `WEBHOOK_SECRET`, `CRON_KEY`.
Kunlik savol har kuni 16:00 da (Toshkent) yuboriladi (`pg_cron`).
