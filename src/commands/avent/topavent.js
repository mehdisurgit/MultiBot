
const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require("discord.js");

const aventManager = require("../../utils/aventManager");

module.exports = {
    name: "topavent",
    description: "Afficher le classement du calendrier",

    async execute(client, message, args) {
        if (!message.guild) return;

        const leaderboard = aventManager
            .getLeaderboard(message.guild.id)
            .sort((a, b) => b.chocolates - a.chocolates);

        const perPage = 10;
        const totalPages = Math.max(1, Math.ceil(leaderboard.length / perPage));
        let page = 0;

        const medals = ["🥇", "🥈", "🥉"];

        const createComponents = () => {
            const start = page * perPage;
            const participants = leaderboard.slice(start, start + perPage);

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
                const lines = participants.map((user, index) => {
                    const position = start + index;
                    const rank = medals[position] || `**${position + 1}.**`;

                    return `${rank} <@${user.userId}> — **${user.chocolates}** chocolats`;
                });

                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(lines.join("\n"))
                );
            }

            container.addSeparatorComponents(new SeparatorBuilder());

            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `*Classement de ${message.guild.name} • Page ${page + 1}/${totalPages} • ${leaderboard.length} participants*`
                )
            );

            const buttons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("topavent_previous")
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page === 0),

                new ButtonBuilder()
                    .setCustomId("topavent_next")
                    .setEmoji("▶️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page >= totalPages - 1)
            );

            return [container, buttons];
        };

        const reply = await message.reply({
            components: createComponents(),
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: {
                parse: []
            }
        });

        if (totalPages <= 1) return;

        const collector = reply.createMessageComponentCollector({
            time: 120000
        });

        collector.on("collect", async interaction => {
            if (interaction.user.id !== message.author.id) {
                return interaction.reply({
                    content: "Seul l'auteur de la commande peut utiliser ces boutons.",
                    ephemeral: true
                });
            }

            if (interaction.customId === "topavent_previous") {
                page = Math.max(0, page - 1);
            } else if (interaction.customId === "topavent_next") {
                page = Math.min(totalPages - 1, page + 1);
            }

            await interaction.update({
                components: createComponents(),
                allowedMentions: {
                    parse: []
                }
            });
        });

        collector.on("end", async () => {
            const components = createComponents();
            components[1].components.forEach(button => button.setDisabled(true));

            await reply.edit({
                components,
                allowedMentions: {
                    parse: []
                }
            }).catch(() => {});
        });
    }
};
