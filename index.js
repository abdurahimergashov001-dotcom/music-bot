const { Telegraf, session, Markup } = require('telegraf');
const nodeID3 = require('node-id3');
const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const express = require('express'); // Added for Render
require('dotenv').config();

// Simple Express server for Render
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Bot is running!'));
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));

const bot = new Telegraf(process.env.BOT_TOKEN);
const TEMP_DIR = path.join(__dirname, 'temp');

// Ensure temp directory exists
fs.ensureDirSync(TEMP_DIR);

// Middleware for session
bot.use(session());

// Main Menu Keyboard
const getMainMenu = (ctx) => {
    return Markup.inlineKeyboard([
        [Markup.button.callback('✍️ Teglar tahriri', 'edit_tags')],
        [Markup.button.callback('✂️ Kesish', 'coming_soon'), Markup.button.callback('🖼 Rasm', 'edit_cover')],
        [Markup.button.callback('🎸 Bassoq qo\'shish', 'coming_soon')],
        [Markup.button.callback('🎤 Ovozga o\'zgartiish', 'coming_soon')],
        [Markup.button.callback('🔊 Echo', 'coming_soon'), Markup.button.callback('🎧 8D ta\'siri', 'coming_soon')],
        [Markup.button.callback('🎵 Tinglov balandligi', 'coming_soon'), Markup.button.callback('⌚ Tezlik', 'coming_soon')],
        [Markup.button.callback('💾 Saqlash', 'process_save')]
    ]);
};

// Start command
bot.start((ctx) => {
    ctx.session = {};
    ctx.replyWithMarkdownV2(
        '👋 *Xush kelibsiz\\!*\n\n' +
        'Audio fayllarni tahrirlash uchun `.mp3` fayl yuboring\\.'
    );
});

// Handle Audio
bot.on('audio', async (ctx) => {
    const audio = ctx.message.audio;
    if (!audio.file_name.toLowerCase().endsWith('.mp3')) {
        return ctx.reply('⚠️ Iltimos, faqat .mp3 formatidagi fayl yuboring.');
    }
    if (audio.file_size > 20 * 1024 * 1024) {
        return ctx.reply('⚠️ Fayl hajmi 20MB dan oshmasligi kerak.');
    }

    const msg = await ctx.reply('⏳ Fayl yuklab olinmoqda...');
    
    const fileLink = await ctx.telegram.getFileLink(audio.file_id);
    const audioPath = path.join(TEMP_DIR, `${ctx.chat.id}_${audio.file_id}.mp3`);
    
    const response = await axios({ url: fileLink.href, responseType: 'stream' });
    await new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(audioPath);
        response.data.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
    });

    ctx.session = {
        state: 'MAIN_MENU',
        audioPath,
        originalName: audio.file_name,
        artist: audio.performer || '',
        title: audio.title || '',
        album: '',
        coverPath: null
    };

    await ctx.telegram.editMessageText(ctx.chat.id, msg.message_id, null, '🎵 Fayl qabul qilindi. Kerakli amalni tanlang:', getMainMenu());
});

// Handle Manual Edit Button - instead of a sub-menu, we'll ask for Artist -> Title -> Album sequentially
bot.action('edit_tags', async (ctx) => {
    ctx.session.state = 'WAIT_ARTIST';
    await ctx.editMessageText('✍️ *Musiqa ijrochisini (Artist) kiriting:*', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([[Markup.button.callback('Oʻtkazib yuborish ➡️', 'skip_artist')]])
    });
    await ctx.answerCbQuery();
});

bot.action('edit_cover', async (ctx) => {
    ctx.session.state = 'WAIT_COVER';
    await ctx.editMessageText('🌄 *Musiqa uchun yangi muqova rasmini yuboring:*', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([[Markup.button.callback('Orqaga ⬅️', 'back_to_menu')]])
    });
    await ctx.answerCbQuery();
});

bot.action('back_to_menu', async (ctx) => {
    ctx.session.state = 'MAIN_MENU';
    await ctx.editMessageText('🎵 Menyudan kerakli amalni tanlang:', getMainMenu());
    await ctx.answerCbQuery();
});

bot.action('coming_soon', async (ctx) => {
    await ctx.answerCbQuery('Bu funksiya tez orada qo\'shiladi! 🛠', { show_alert: true });
});

// Handle Tag Logic in sequential flow
bot.action('skip_artist', async (ctx) => {
    ctx.session.state = 'WAIT_TITLE';
    await ctx.editMessageText('📝 *Qoʻshiq nomini (Title) kiriting:*', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([[Markup.button.callback('Oʻtkazib yuborish ➡️', 'skip_title')]])
    });
});

bot.action('skip_title', async (ctx) => {
    ctx.session.state = 'WAIT_ALBUM';
    await ctx.editMessageText('🌐 *Albom nomini kiriting (Album):*', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([[Markup.button.callback('Oʻtkazib yuborish ➡️', 'skip_album')]])
    });
});

bot.action('skip_album', async (ctx) => {
    ctx.session.state = 'MAIN_MENU';
    await ctx.editMessageText('🎵 Menyudan kerakli amalni tanlang:', getMainMenu());
});

// Combined Text Handler
bot.on('text', async (ctx, next) => {
    const state = ctx.session?.state;
    if (!state || state === 'MAIN_MENU') return next();

    if (state === 'WAIT_ARTIST') {
        ctx.session.artist = ctx.message.text;
        ctx.session.state = 'WAIT_TITLE';
        await ctx.reply('📝 *Qoʻshiq nomini (Title) kiriting:*', {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([[Markup.button.callback('Oʻtkazib yuborish ➡️', 'skip_title')]])
        });
    } else if (state === 'WAIT_TITLE') {
        ctx.session.title = ctx.message.text;
        ctx.session.state = 'WAIT_ALBUM';
        await ctx.reply('🌐 *Albom nomini kiriting (Album):*', {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([[Markup.button.callback('Oʻtkazib yuborish ➡️', 'skip_album')]])
        });
    } else if (state === 'WAIT_ALBUM') {
        ctx.session.album = ctx.message.text;
        ctx.session.state = 'MAIN_MENU';
        await ctx.reply('✅ Teglar saqlandi! Menyudan boshqa amallarni tanlashingiz mumkin:', getMainMenu());
    } else if (state === 'WAIT_CHANNEL') {
        const channelId = ctx.message.text.startsWith('@') ? ctx.message.text : `@${ctx.message.text}`;
        const fileId = ctx.session.sentFileId;
        if (!fileId) return;

        try {
            await ctx.reply('⏳ Yuborilmoqda...');
            await ctx.telegram.sendAudio(channelId, fileId);
            await ctx.reply(`✅ Fayl ${channelId} kanaliga muvaffaqiyatli yuborildi!`);
            ctx.session = {};
        } catch (err) {
            await ctx.reply(`❌ Xatolik: ${err.message}`);
        }
    }
});

// Handle Photo/Document for Cover
bot.on(['photo', 'document'], async (ctx) => {
    if (ctx.session?.state !== 'WAIT_COVER') return;

    let fileId;
    if (ctx.message.photo) {
        fileId = ctx.message.photo[ctx.message.photo.length - 1].file_id;
    } else if (ctx.message.document && ctx.message.document.mime_type.startsWith('image/')) {
        fileId = ctx.message.document.file_id;
    } else return;

    const fileLink = await ctx.telegram.getFileLink(fileId);
    const coverPath = path.join(TEMP_DIR, `${ctx.chat.id}_${fileId}.jpg`);
    
    const response = await axios({ url: fileLink.href, responseType: 'stream' });
    await new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(coverPath);
        response.data.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
    });

    ctx.session.coverPath = coverPath;
    ctx.session.state = 'MAIN_MENU';
    await ctx.reply('✅ Rasm qabul qilindi! Menyudan davom eting:', getMainMenu());
});

// Final Processing
bot.action('process_save', async (ctx) => {
    const { audioPath, coverPath, artist, title, album, originalName } = ctx.session;
    if (!audioPath) return ctx.answerCbQuery('Fayl topilmadi.');

    await ctx.editMessageText('⚙️ Fayl saqlanmoqda, iltimos kuting...');

    try {
        const tags = {
            artist: artist || "",
            title: title || "",
            album: album || ""
        };

        if (coverPath) {
            tags.image = {
                mime: 'image/jpeg',
                type: { id: 3, name: 'front cover' },
                description: 'Cover',
                imageBuffer: await fs.readFile(coverPath)
            };
        }

        const success = nodeID3.write(tags, audioPath);
        
        if (success) {
            const sentAudio = await ctx.replyWithAudio({ source: audioPath }, {
                filename: originalName,
                thumbnail: coverPath ? { source: coverPath } : undefined
            });
            
            ctx.session.sentFileId = sentAudio.audio.file_id;
            ctx.session.state = 'FINISH_OR_SEND';
            
            await ctx.reply('✅ Tayyor!', Markup.inlineKeyboard([
                [Markup.button.callback('Kanalga yuborish 📢', 'send_to_channel')],
                [Markup.button.callback('Yangi tahrirlash 🔄', 'cancel_all')]
            ]));
        } else {
            await ctx.reply('❌ Xatolik yuz berdi (Tags write failed).');
        }
    } catch (err) {
        console.error(err);
        await ctx.reply('❌ Xatolik yuz berdi.');
    }

    await fs.remove(audioPath).catch(() => {});
    if (coverPath) await fs.remove(coverPath).catch(() => {});
});

bot.action('send_to_channel', async (ctx) => {
    ctx.session.state = 'WAIT_CHANNEL';
    await ctx.editMessageText('📢 Kanal usernameni yuboring (masalan: `@kanal_nomi`):', Markup.inlineKeyboard([[Markup.button.callback('Bekor qilish 🛑', 'cancel_all')]]));
});

bot.action('cancel_all', async (ctx) => {
    if (ctx.session?.audioPath) await fs.remove(ctx.session.audioPath).catch(() => {});
    if (ctx.session?.coverPath) await fs.remove(ctx.session.coverPath).catch(() => {});
    ctx.session = {};
    await ctx.editMessageText('Bosh sahifa. Yangi fayl yuborishingiz mumkin.');
});

bot.launch().then(() => {
    console.log('Bot Menyusi bilan ishga tushdi!');
    // Set bot commands
    bot.telegram.setMyCommands([
        { command: 'start', description: 'Botni ishga tushirish' },
        { command: 'cancel', description: 'Jarayonni bekor qilish' }
    ]);
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
