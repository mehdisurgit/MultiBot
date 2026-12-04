const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags
} = require("discord.js");

const aventManager = require("../../utils/aventManager");

module.exports = {
    name: "topavent",
    description: "Afficher le classement du calendrier",

    async execute(client, message) {
        if (!message.guild) return;

        const leaderboard = aventManager.getLeaderboard(message.guild.id);

        const container = new ContainerBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent("# 🏆 Classement de l'Avent"),
                new TextDisplayBuilder().setContent(
                    "Les joueurs ayant accumulé le plus de chocolats sur le calendrier."
                )
            )
            .addSeparatorComponents(new SeparatorBuilder());

        if (leaderboard.length === 0) {
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    "Aucun joueur n'a encore récupéré de chocolats."
                )
            );
        } else {
            const medals = ["🥇", "🥈", "🥉"];

            const lines = leaderboard.map((user, index) => {
                const position = medals[index] || `**${index + 1}.**`;

                return `${position} <@${user.userId}> — **${user.chocolates}** chocolats`;
            });

            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    lines.join("\n")
                )
            );
        }

        container.addSeparatorComponents(new SeparatorBuilder());

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `*Classement de ${message.guild.name}*`
            )
        );

        await message.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: {
                parse: []
            }
        });
    }
};
