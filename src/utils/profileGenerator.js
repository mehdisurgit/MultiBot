
const fs = require('fs');
const path = require('path');
const { Readable, PassThrough } = require('stream');
const PImage = require('pureimage');

const WIDTH = 760;
const HEIGHT = 1120;

const DEFAULT_ACCENT = '#5865F2';

let fontLoaded = false;

function findFont(directory) {
    if (!fs.existsSync(directory)) return null;

    for (const item of fs.readdirSync(directory)) {
        const fullPath = path.join(directory, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            const result = findFont(fullPath);
            if (result) return result;
        }

        if (stat.isFile() && item.toLowerCase().endsWith('.ttf')) {
            return fullPath;
        }
    }

    return null;
}

function loadFont() {
    if (fontLoaded) return;

    const fontPath = findFont(path.join(__dirname, '../assets/fonts'));

    if (!fontPath) {
        throw new Error('Aucune police TTF trouvée dans src/assets/fonts.');
    }

    PImage.registerFont(fontPath, 'DiscordProfile').loadSync();
    fontLoaded = true;
}

function darkenColor(hex, amount = 0.65) {
    const value = hex.replace('#', '');

    if (!/^[0-9a-fA-F]{6}$/.test(value)) {
        return '#232428';
    }

    const red = Math.round(parseInt(value.slice(0, 2), 16) * amount);
    const green = Math.round(parseInt(value.slice(2, 4), 16) * amount);
    const blue = Math.round(parseInt(value.slice(4, 6), 16) * amount);

    return `#${[red, green, blue]
        .map(channel => channel.toString(16).padStart(2, '0'))
        .join('')}`;
}

async function fetchImage(url) {
    if (!url) return null;

    try {
        const response = await fetch(url);

        if (!response.ok) return null;

        const buffer = Buffer.from(await response.arrayBuffer());

        return await PImage.decodePNGFromStream(
            Readable.from(buffer)
        );
    } catch (error) {
        console.error('[PROFILE] Erreur de chargement image :', error);
        return null;
    }
}

function drawCover(ctx, image, x, y, width, height) {
    if (!image) return;

    const scale = Math.max(width / image.width, height / image.height);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;

    ctx.drawImage(
        image,
        (image.width - sourceWidth) / 2,
        (image.height - sourceHeight) / 2,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height
    );
}

function drawText(ctx, text, x, y, maxWidth, fontSize, color) {
    let value = String(text ?? '');

    ctx.font = `${fontSize}pt DiscordProfile`;

    while (
        value.length > 0 &&
        ctx.measureText(value).width > maxWidth
    ) {
        value = value.slice(0, -1);
    }

    if (value !== String(text ?? '')) {
        while (
            value.length > 0 &&
            ctx.measureText(`${value}…`).width > maxWidth
        ) {
            value = value.slice(0, -1);
        }

        value += '…';
    }

    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
}

function getBadges(user) {
    const labels = {
        Staff: 'Discord Staff',
        Partner: 'Discord Partner',
        Hypesquad: 'HypeSquad Events',
        BugHunterLevel1: 'Bug Hunter',
        BugHunterLevel2: 'Bug Hunter niveau 2',
        HouseBravery: 'Bravery',
        HouseBrilliance: 'Brilliance',
        HouseBalance: 'Balance',
        PremiumEarlySupporter: 'Early Supporter',
        VerifiedBot: 'Verified Bot',
        VerifiedDeveloper: 'Early Verified Bot Developer',
        CertifiedModerator: 'Certified Moderator',
        ActiveDeveloper: 'Active Developer'
    };

    const flags = user.flags?.toArray() || [];

    return flags
        .filter(flag => labels[flag])
        .map(flag => labels[flag]);
}

function drawBadges(ctx, badges, accent) {
    let x = 65;
    let y = 665;

    ctx.font = '13pt DiscordProfile';

    for (const badge of badges) {
        const width = ctx.measureText(badge).width + 34;

        if (x + width > WIDTH - 65) {
            x = 65;
            y += 48;
        }

        ctx.fillStyle = '#3A3C43';
        ctx.fillRect(x, y - 25, width, 34);

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + 13, y - 8, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F2F3F5';
        ctx.fillText(badge, x + 24, y - 3);

        x += width + 9;
    }

    return badges.length ? y + 35 : 665;
}

function formatDate(date) {
    if (!date) return 'Inconnue';

    return new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(date);
}

async function createProfileImage(member) {
    loadFont();

    const user = await member.user.fetch();

    const accent = user.hexAccentColor || DEFAULT_ACCENT;
    const background = darkenColor(accent, 0.28);
    const panel = darkenColor(accent, 0.48);

    const avatarUrl = member.avatarURL({
        extension: 'png',
        size: 512
    }) || user.displayAvatarURL({
        extension: 'png',
        size: 512
    });

    const bannerUrl = user.bannerURL({
        extension: 'png',
        size: 1024
    });

    const decorationUrl =
        user.avatarDecorationURL?.({
            extension: 'png',
            size: 512
        }) || null;

    const [avatar, banner, decoration] = await Promise.all([
        fetchImage(avatarUrl),
        fetchImage(bannerUrl),
        fetchImage(decorationUrl)
    ]);

    const image = PImage.make(WIDTH, HEIGHT);
    const ctx = image.getContext('2d');

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = panel;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    if (banner) {
        drawCover(ctx, banner, 0, 0, WIDTH, 330);
    } else {
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, WIDTH, 330);
    }

    ctx.fillStyle = panel;
    ctx.fillRect(0, 275, WIDTH, HEIGHT - 275);

    if (avatar) {
        ctx.save();

        ctx.beginPath();
        ctx.arc(145, 300, 112, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        ctx.drawImage(
            avatar,
            33,
            188,
            224,
            224
        );

        ctx.restore();
    }

    if (decoration) {
        ctx.drawImage(
            decoration,
            20,
            175,
            250,
            250
        );
    }

    const displayName =
        member.displayName ||
        user.globalName ||
        user.username;

    ctx.textAlign = 'left';

    drawText(
        ctx,
        displayName,
        65,
        485,
        WIDTH - 130,
        34,
        '#FFFFFF'
    );

    drawText(
        ctx,
        `@${user.username}`,
        65,
        525,
        WIDTH - 130,
        19,
        '#D1D3D7'
    );

    const badges = getBadges(user);
    const badgesEnd = drawBadges(ctx, badges, accent);

    const separatorY = Math.max(750, badgesEnd + 35);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(65, separatorY, WIDTH - 130, 2);

    const firstDateY = separatorY + 75;

    ctx.font = '15pt DiscordProfile';
    ctx.fillStyle = '#B5BAC1';
    ctx.fillText('MEMBRE DEPUIS', 65, firstDateY);

    drawText(
        ctx,
        formatDate(user.createdAt),
        65,
        firstDateY + 38,
        WIDTH - 130,
        21,
        '#FFFFFF'
    );

    const secondDateY = firstDateY + 125;

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(65, secondDateY - 38, WIDTH - 130, 2);

    ctx.font = '15pt DiscordProfile';
    ctx.fillStyle = '#B5BAC1';
    ctx.fillText('A REJOINT LE SERVEUR', 65, secondDateY);

    drawText(
        ctx,
        formatDate(member.joinedAt),
        65,
        secondDateY + 38,
        WIDTH - 130,
        21,
        '#FFFFFF'
    );

    const stream = new PassThrough();
    const chunks = [];

    const bufferPromise = new Promise((resolve, reject) => {
        stream.on('data', chunk => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });

    PImage.encodePNGToStream(image, stream).catch(error => {
        stream.destroy(error);
    });

    return bufferPromise;
}

module.exports = {
    createProfileImage
};
