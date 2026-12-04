const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "../../data/avent");

function getParisDate() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Paris",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).formatToParts(new Date());

    return {
        day: Number(parts.find(part => part.type === "day").value),
        month: Number(parts.find(part => part.type === "month").value),
        year: Number(parts.find(part => part.type === "year").value)
    };
}

function getDateKey() {
    const date = getParisDate();
    return `${date.year}-${date.month}-${date.day}`;
}

function getDefaultData() {
    return {
        roleId: null,
        messageId: null,
        channelId: null,
        users: {}
    };
}

function getGuildData(guildId) {
    const filePath = path.join(dataDirectory, `${guildId}.json`);

    if (!fs.existsSync(filePath)) {
        return getDefaultData();
    }

    try {
        const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

        return {
            ...getDefaultData(),
            ...data,
            users: data.users || {}
        };
    } catch {
        return getDefaultData();
    }
}

function saveGuildData(guildId, data) {
    fs.mkdirSync(dataDirectory, { recursive: true });

    const filePath = path.join(dataDirectory, `${guildId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
}

function getUserData(guildId, userId) {
    const data = getGuildData(guildId);

    return data.users[userId] || {
        chocolates: 0,
        claimedDays: [],
        badgeReceived: false
    };
}

function isDayAvailable(day) {
    const date = getParisDate();

    if (date.month !== 12 || date.day < 1 || date.day > 25) {
        return false;
    }

    if (date.day === 3 && (day === 1 || day === 2 || day === 3)) {
        return true;
    }

    return day === date.day;
}

function getAvailableDays() {
    return Array.from({ length: 25 }, (_, index) => index + 1)
        .filter(isDayAvailable);
}

function claimDay(guildId, userId, day) {
    if (!isDayAvailable(day)) {
        return { success: false, reason: "unavailable" };
    }

    const data = getGuildData(guildId);

    if (!data.users[userId]) {
        data.users[userId] = {
            chocolates: 0,
            claimedDays: [],
            badgeReceived: false
        };
    }

    const user = data.users[userId];

    if (user.claimedDays.includes(day)) {
        return { success: false, reason: "claimed" };
    }

    const reward = day === 25
        ? Math.floor(Math.random() * 26) + 25
        : Math.floor(Math.random() * 10) + 1;

    user.chocolates += reward;
    user.claimedDays.push(day);
    user.claimedDays.sort((a, b) => a - b);

    saveGuildData(guildId, data);

    return {
        success: true,
        reward,
        chocolates: user.chocolates,
        needsBadge: !user.badgeReceived,
        roleId: data.roleId
    };
}

function setBadgeReceived(guildId, userId) {
    const data = getGuildData(guildId);

    if (!data.users[userId]) {
        return;
    }

    data.users[userId].badgeReceived = true;
    saveGuildData(guildId, data);
}

function setCalendar(guildId, roleId, messageId, channelId) {
    const data = getGuildData(guildId);

    data.roleId = roleId;
    data.messageId = messageId;
    data.channelId = channelId;

    saveGuildData(guildId, data);
}

function getLeaderboard(guildId) {
    const data = getGuildData(guildId);

    return Object.entries(data.users)
        .map(([userId, user]) => ({
            userId,
            chocolates: user.chocolates || 0
        }))
        .sort((a, b) => b.chocolates - a.chocolates)
        .slice(0, 10);
}

function getAllCalendars() {
    if (!fs.existsSync(dataDirectory)) {
        return [];
    }

    return fs.readdirSync(dataDirectory)
        .filter(file => file.endsWith(".json"))
        .map(file => ({
            guildId: file.slice(0, -5),
            ...getGuildData(file.slice(0, -5))
        }))
        .filter(data => data.messageId && data.channelId);
}

module.exports = {
    getParisDate,
    getDateKey,
    getGuildData,
    getUserData,
    getAvailableDays,
    isDayAvailable,
    claimDay,
    setBadgeReceived,
    setCalendar,
    getLeaderboard,
    getAllCalendars
};
