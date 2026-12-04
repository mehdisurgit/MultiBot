const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags
} = require("discord.js");

const aventManager = require("../../utils/aventManager");

module.exports = {
    name: "chocolats",
    description: "Afficher son solde de chocolats",

    async execute(client, message) {
        if (!message.guild) return;

        const target = message.mentions.users.first() || message.author;
        const user = aventManager.getUserData(message.guild.id, target.id);

        const container = new ContainerBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent("# 🍫 Mes chocolats"),
                new TextDisplayBuilder().setContent(
                    `Voici les statistiques de **${target.username}** pour le calendrier de l'Avent.`
                )
            )
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `## ${user.chocolates} chocolats\n` +
                    "Solde total accumulé"
                )
            )
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `**Cases récupérées :** ${user.claimedDays.length}/25\n` +
                    `**Cases ouvertes :** ${user.claimedDays.length > 0 ? user.claimedDays.map(day => `\`${day}\``).join(", ") : "Aucune"}`
                )
            );

        await message.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2
        });
    }
};
