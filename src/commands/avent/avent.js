const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    PermissionsBitField
} = require("discord.js");

const aventManager = require("../../utils/aventManager");

function buildCalendar(guildId) {
    const date = aventManager.getParisDate();
    const availableDays = aventManager.getAvailableDays();

    const container = new ContainerBuilder()
        .setAccentColor(0x5865F2)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("# 🎄 Calendrier de l'Avent"),
            new TextDisplayBuilder().setContent(
                "• Chaque jour, ouvrez une case pour gagner **1 à 10 chocolats**.\n" +
                "• Le 25 décembre, remportez **25 à 50 chocolats** !"
            )
        )
        .addSeparatorComponents(new SeparatorBuilder())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `**Aujourd'hui :** ${date.day} décembre\n` +
                "**Les cases non récupérées expirent à minuit.**"
            )
        )
        .addSeparatorComponents(new SeparatorBuilder());

    for (let rowIndex = 0; rowIndex < 5; rowIndex++) {
        const row = new ActionRowBuilder();

        for (let columnIndex = 1; columnIndex <= 5; columnIndex++) {
            const day = rowIndex * 5 + columnIndex;
            const available = availableDays.includes(day);

            let style = ButtonStyle.Secondary;

            if (available) {
                style = day === date.day
                    ? ButtonStyle.Success
                    : ButtonStyle.Primary;
            }

            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`avent:${guildId}:${day}`)
                    .setLabel(String(day).padStart(2, "0"))
                    .setStyle(style)
                    .setDisabled(!available)
            );
        }

        container.addActionRowComponents(row);
    }

    return container;
}

async function refreshCalendar(client, guildId) {
    const data = aventManager.getGuildData(guildId);

    if (!data.messageId || !data.channelId) return;

    try {
        const channel = await client.channels.fetch(data.channelId);

        if (!channel || !channel.isTextBased() || !channel.messages) return;

        const message = await channel.messages.fetch(data.messageId);

        await message.edit({
            components: [buildCalendar(guildId)]
        });
    } catch (error) {
        console.error(`Erreur actualisation calendrier ${guildId} :`, error);
    }
}

async function refreshAllCalendars(client) {
    for (const calendar of aventManager.getAllCalendars()) {
        await refreshCalendar(client, calendar.guildId);
    }
}

async function handleInteraction(interaction) {
    if (!interaction.isButton() || !interaction.customId.startsWith("avent:")) return;

    const [, guildId, dayValue] = interaction.customId.split(":");
    const day = Number(dayValue);

    if (
        interaction.guildId !== guildId ||
        !interaction.guild ||
        !Number.isInteger(day) ||
        day < 1 ||
        day > 25
    ) return;

    const data = aventManager.getGuildData(guildId);

    if (data.messageId !== interaction.message.id) {
        return interaction.reply({
            content: "Ce calendrier n'est plus actif.",
            flags: MessageFlags.Ephemeral
        });
    }

    if (!aventManager.isDayAvailable(day)) {
        return interaction.reply({
            content: "Cette case n'est plus disponible.",
            flags: MessageFlags.Ephemeral
        });
    }

    await interaction.deferReply({
        flags: MessageFlags.Ephemeral
    });

    const result = aventManager.claimDay(guildId, interaction.user.id, day);

    if (!result.success) {
        return interaction.editReply(
            result.reason === "claimed"
                ? "Tu as déjà récupéré cette case."
                : "Cette case n'est plus disponible."
        );
    }

    let badgeMessage = "";

    if (result.needsBadge && result.roleId) {
        try {
            const member = await interaction.guild.members.fetch(interaction.user.id);
            const role = await interaction.guild.roles.fetch(result.roleId);

            if (role && !member.roles.cache.has(role.id)) {
                await member.roles.add(role);
            }

            if (role) {
                aventManager.setBadgeReceived(guildId, interaction.user.id);
                badgeMessage = "\nTu as obtenu le rôle spécial du calendrier !";
            }
        } catch {
            badgeMessage = "\nLe rôle spécial n'a pas pu être attribué. Contacte un administrateur.";
        }
    }

    return interaction.editReply(
        `# Case ${day} ouverte !\n` +
        `Tu remportes **${result.reward} chocolats**.\n` +
        `Ton solde est maintenant de **${result.chocolates} chocolats**.${badgeMessage}`
    );
}

module.exports = {
    name: "avent",
    description: "Publier le calendrier de l'Avent",

    init(client) {
        if (client.aventInteractionHandlerRegistered) return;

        client.aventInteractionHandlerRegistered = true;

        client.on("interactionCreate", interaction => {
            handleInteraction(interaction).catch(error => {
                console.error("Erreur calendrier de l'Avent :", error);
            });
        });

        client.once("ready", async () => {
            await refreshAllCalendars(client);

            let currentDate = aventManager.getDateKey();

            client.aventRefreshInterval = setInterval(async () => {
                const newDate = aventManager.getDateKey();

                if (newDate !== currentDate) {
                    currentDate = newDate;
                    await refreshAllCalendars(client);
                }
            }, 30000);
        });
    },

    async execute(client, message) {
        if (!message.guild) return;

        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
            return message.reply(
                "Tu dois avoir la permission **Gérer le serveur** pour publier le calendrier."
            );
        }

        const role = message.mentions.roles.first();

        if (!role) {
            return message.reply(
                "Indique le rôle à attribuer lors de la première case ouverte.\nExemple : `+avent @Rôle`"
            );
        }

        const botMember = message.guild.members.me;

        if (
            !botMember.permissions.has(PermissionsBitField.Flags.ManageRoles) ||
            role.position >= botMember.roles.highest.position
        ) {
            return message.reply(
                "Je ne peux pas attribuer ce rôle. Vérifie mes permissions et la position du rôle."
            );
        }

        const calendarMessage = await message.channel.send({
            components: [buildCalendar(message.guild.id)],
            flags: MessageFlags.IsComponentsV2
        });

        aventManager.setCalendar(
            message.guild.id,
            role.id,
            calendarMessage.id,
            message.channel.id
        );

        await message.reply("Le calendrier de l'Avent a été publié.");
    }
};
