
const fs = require("fs");
const path = require("path");

const {
    InteractionContextType,
    ApplicationIntegrationType
} = require("discord.js");

function getSlashCommandFiles(dir) {
    let files = [];

    if (!fs.existsSync(dir)) return files;

    for (const item of fs.readdirSync(dir)) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            files.push(...getSlashCommandFiles(fullPath));
        } else if (item.endsWith(".js")) {
            files.push(fullPath);
        }
    }

    return files;
}

module.exports = (client) => {
    const slashPath = path.join(__dirname, "../slashCommands");

    client.slashCommands.clear();

    const slashFiles = getSlashCommandFiles(slashPath);

    for (const file of slashFiles) {
        try {
            const command = require(file);

            if (!command.data?.name || typeof command.execute !== "function") {
                console.error(`Commande invalide : ${file}`);
                continue;
            }

            command.data
                .setContexts(
                    InteractionContextType.Guild,
                    InteractionContextType.BotDM,
                    InteractionContextType.PrivateChannel
                )
                .setIntegrationTypes(
                    ApplicationIntegrationType.GuildInstall,
                    ApplicationIntegrationType.UserInstall
                );

            client.slashCommands.set(command.data.name, command);

            console.log(`Slash command loaded: ${command.data.name}`);
        } catch (error) {
            console.error(`Impossible de charger ${file}:`, error);
        }
    }

    client.on("interactionCreate", async (interaction) => {
        if (!interaction.isChatInputCommand()) return;

        const command = client.slashCommands.get(interaction.commandName);

        if (!command) return;

        try {
            await command.execute(interaction, client);
        } catch (error) {
            console.error(`Erreur avec /${interaction.commandName}:`, error);

            if (!interaction.isRepliable()) return;

            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: "Une erreur est survenue.",
                        ephemeral: true
                    });
                } else {
                    await interaction.reply({
                        content: "Une erreur est survenue.",
                        ephemeral: true
                    });
                }
            } catch (replyError) {
                console.error("Impossible de répondre à l'interaction :", replyError);
            }
        }
    });
};
