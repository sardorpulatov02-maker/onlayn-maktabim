# Onlayn maktabim

O'zbek tilida fanlarni o'rganish uchun Telegram mini ilovasi: [@onlaynmaktabimbot](https://t.me/onlaynmaktabimbot).
Fanlar: biologiya (20 modul, 700 ta test), kimyo (tayyorlanmoqda). Har bir modulda avval nazariya, keyin testlar.

## Tuzilishi

| Papka | Nima bor |
|---|---|
| `docs/` | Ilovaning o'zi. GitHub Pages shu papkadan ochadi |
| `docs/admin.html` | O'qituvchi paneli: savollar tahlili, tahrirlash, video qo'shish. Botga `/admin` yozib ochiladi |
| `supabase/schema.sql` | Ma'lumotlar bazasi jadvallari |
| `supabase/functions/api/` | Server funksiyasi va Telegram bot |
| `docs/fanlar.json` | Fanlar ro'yxati. Yangi fan shu yerga qo'shiladi (`"tayyor": false` — o'quvchilarga hali yopiq) |
| `docs/fanlar/<fan>/` | Biologiyadan boshqa fanlarning testlari, nazariyasi va rasmlari |
| `shablon/` | Testlarni kiritish uchun Excel shablon |
| `data/` | Konvertorlar: Excel → testlar, Word → nazariya, mashq daftari PDF → testlar |

## Server sozlamalari (Supabase → Edge Functions → Secrets)

`BOT_TOKEN`, `ADMIN_IDS`, `WEBAPP_URL`, `WEBHOOK_SECRET`, `CRON_KEY`.
Kunlik savol har kuni 16:00 da (Toshkent) yuboriladi (`pg_cron`).

## Yangi fan qo'shish

1. Testlar: `shablon/kimyo_testlar_shabloni.xlsx` ni to'ldiring, keyin
   `python3 data/excel2testlar.py kimyo.xlsx kim docs/fanlar/kimyo/testlar.json`
2. Nazariya: Word fayl (modul — «Sarlavha 1», bo'lim — «Sarlavha 2»), keyin
   `python3 data/word2nazariya.py kimyo.docx docs/fanlar/kimyo fanlar/kimyo/`
3. `docs/fanlar.json` da fan uchun `"tayyor": false` ni olib tashlang.
