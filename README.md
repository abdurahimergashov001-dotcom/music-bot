# Audio Tag Editor Bot 🎵

Ushbu Telegram bot foydalanuvchilarga `.mp3` fayllarning metamaʼlumotlarini (Artist, Title, Album) va muqova rasmini (Cover Art) oson tahrir qilish imkonini beradi.

## ✨ Xususiyatlar
- Artist (Ijrochi) ismini o'zgartirish.
- Title (Qo'shiq nomi)ni o'zgartirish.
- Album (Albom/Link) ma'lumotlarini qo'shish.
- Muqova rasmini (Cover Art) qo'shish yoki almashtirish.
- FSM (Finite State Machine) asosida bosqichma-bosqich ishlash.
- Vaqtinchalik fayllarni avtomatik o'chirish.

## 🚀 O'rnatish

1.  Repozitoriyani yuklab oling:
    ```bash
    git clone https://github.com/yourusername/audio-tag-editor-bot.git
    cd audio-tag-editor-bot
    ```

2.  Zarur kutubxonalarni o'rnating:
    ```bash
    pip install -r requirements.txt
    ```

3.  `.env` faylini yarating va bot tokenini kiriting:
    ```env
    BOT_TOKEN=Sizning_Bot_Tokeningiz
    ```

4.  Botni ishga tushiring:
    ```bash
    python main.py
    ```

## 🛠 Texnologiyalar
- **aiogram (v3.x)** - Asinxron Telegram Bot framework.
- **mutagen** - Audio metadata bilan ishlash uchun.
- **Pillow** - Rasmlarni qayta ishlash uchun.
- **python-dotenv** - Muhit o'zgaruvchilarini boshqarish.

## ⚠️ Eslatma
Telegram Bot API orqali fayl yuklash hajmi **20MB** bilan cheklangan.
