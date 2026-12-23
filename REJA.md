# Onlayn maktabim — rivojlanish rejasi

Bu fayl loyiha rejasini saqlaydi: keyingi ish shu yerdan davom ettiriladi.
Har bir qadam bajarilgach, belgilab qo'yiladi.

## Hozirgi holat (2026-yil dekabr)

- [x] Telegram mini ilova: [@onlaynmaktabimbot](https://t.me/onlaynmaktabimbot), sayt GitHub Pages'da (`docs/`)
- [x] Biologiya: 20 modul, nazariya (Word qo'llanmadan) + 700 ta test (mashq daftaridan)
- [x] Server (Supabase): javoblar, statistika, admin tahrirlari, kunlik savol (16:00, Toshkent)
- [x] Admin panel: shubhali savollar, avtomatik qiyinlik, tahrirlash, video qo'shish (botda `/admin`)
- [x] Ko'p fanli tuzilma, kimyo uchun Excel shablon va konvertorlar
- [x] Tuzatildi: server roliga jadvallarga yozish ruxsati yo'q edi (2026-12-22)

## 1-bosqich: yo'lga qo'yish

- [ ] O'quvchilar natijalari serverga tushayotganini kuzatish, admin panelda shubhali savollarni tuzatish
- [ ] Kimyo: 7–11-sinf darsliklari asosida 20 modul (nazariya + 35 tadan test), birga tuziladi.
      Avval 1–2-modul namuna sifatida, muallif tasdiqlagach qolganlari
- [ ] Ochiq testlar (36–45) va yozma ishlar (46–47) ni ilovaga qo'shish
- [ ] Reklama: kanal, kunlik savolni kanalda ham chiqarish

## 2-bosqich: virtual laboratoriyalar

Muallif istagi: dastur yaxshi yo'lga qo'yilgach, virtual laboratoriyalar qo'shiladi.

Shakli: telefonda ishlaydigan interaktiv simulyatsiyalar (HTML5, internet tejamkor),
modulning nazariya va testlari yonida "3. Laboratoriya" bo'limi sifatida.
Har bir laboratoriya: maqsad → jihozlar → qadamlar (o'quvchi o'zi bajaradi) → natija jadvali → xulosa savollari.
Natijalar ham statistika va admin panelga tushadi.

Taklif qilingan dastlabki ro'yxat (muallif bilan aniqlashtiriladi):

Biologiya
- Mikroskop: kattalashtirish, fokus, preparat tayyorlash (1, 3-modul)
- Osmos: o'simlik hujayrasida plazmoliz va deplazmoliz (3, 9-modul)
- Fermentlar faolligiga harorat va pH ta'siri (2, 5-modul)
- Fotosintez tezligi: yorug'lik, CO₂, harorat (5, 9-modul)
- Mitoz va meyoz bosqichlari (6-modul)
- Mendel chatishtirishlari va Pennet panjarasi (15-modul)
- Qon guruhlari va moslik (14-modul)
- Populyatsiya dinamikasi: yirtqich-o'lja (19-modul)

Kimyo
- Laboratoriya xavfsizligi va idishlar
- Eritma tayyorlash va konsentratsiya
- Titrlash va indikatorlar (pH)
- Ion almashinish reaksiyalari: cho'kma, gaz, rang
- Reaksiya tezligi va muvozanat (Le Shatelye)
- Elektroliz
- Gazlarni olish va aniqlash (O₂, H₂, CO₂)
- Organik moddalarga sifat reaksiyalari

## 3-bosqich: premium va pullik tizim

- [ ] Bepul / premium chegarasini belgilash (to'liq imtihon simulyatsiyasi, batafsil yechimlar, laboratoriyalar, AI yordamchi)
- [ ] To'lov: Telegram Stars, Click/Payme
- [ ] Shaxsiy ma'lumotlarni mahalliy saqlash talabi bo'yicha huquqshunos maslahati (server hozir Frankfurtda)
- [ ] Boshqa fanlar: ona tili va adabiyot, matematika, O'zbekiston tarixi (har biriga hamkor o'qituvchi)
