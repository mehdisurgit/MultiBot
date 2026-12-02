
const {
    ContainerBuilder,
    SectionBuilder,
    TextDisplayBuilder,
    ThumbnailBuilder,
    SeparatorBuilder,
    MediaGalleryBuilder,
    MessageFlags
} = require('discord.js');

const guildConfig = require('../../utils/guildConfig');
const statsTracker = require('../../utils/statsTracker');
const points = require('../../utils/points');

module.exports = {
    name: 'rank',
    description: 'Afficher le niveau et les statistiques d\'un utilisateur',

    async execute(client, message, args) {
        const member =
            message.mentions.members.first() ||
            message.guild.members.cache.get(args[0]) ||
            message.member;

        const user = member.user;
        const guildId = message.guild.id;

        const data = guildConfig.getAll(guildId);

        const levelData = data.levels?.[user.id] || {
            level: 0,
            xp: 0
        };

        const level = Math.max(0, Number(levelData.level) || 0);
        const xp = Math.max(0, Number(levelData.xp) || 0);

        const nextLevelXp = (level + 1) * 100;
        const neededXp = Math.max(0, nextLevelXp - xp);

        const progress = Math.min(
            1,
            Math.max(0, xp / nextLevelXp)
        );

        const barLength = 20;
        const filledLength = Math.round(progress * barLength);

        const progressBar =
            '█'.repeat(filledLength) +
            '░'.repeat(barLength - filledLength);

        const stats = statsTracker.getStats(guildId, 14);

        const messageCount = stats.messages.filter(
            entry => entry.userId === user.id
        ).length;

        const voiceDuration = stats.voice
            .filter(entry => entry.userId === user.id)
            .reduce((total, entry) => total + entry.duration, 0);

        const totalMinutes = Math.floor(voiceDuration / 60000);
        const voiceHours = Math.floor(totalMinutes / 60);
        const voiceMinutes = totalMinutes % 60;

        const voiceTime = `${voiceHours}h ${voiceMinutes}min`;

        const userPoints = points.getUserPoints(
            guildId,
            user.id
        );

        const currentPoints = Number(userPoints.current) || 0;
        const totalPoints = Number(userPoints.total) || 0;

        const avatar = user.displayAvatarURL({
            extension: 'png',
            size: 512
        });

        const fetchedUser = await client.users.fetch(user.id, {
            force: true
        }).catch(() => null);

        const banner = fetchedUser?.bannerURL({
            extension: 'png',
            size: 1024
        });

        const container = new ContainerBuilder();

        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `# Profil de ${user.username}\n` +
                        `Niveau **${level}**`
                    )
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: {
                            url: avatar
                        }
                    })
                )
        );

        if (banner) {
            container.addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({
                    media: {
                        url: banner
                    }
                })
            );
        }

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## Progression XP\n` +
                `\`${progressBar}\` **${Math.floor(progress * 100)}%**\n` +
                `**${xp.toLocaleString('fr-FR')} / ${nextLevelXp.toLocaleString('fr-FR')} XP**\n` +
                `Il reste **${neededXp.toLocaleString('fr-FR')} XP** avant le niveau ${level + 1}.`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## Activité (14 derniers jours)\n` +
                `**Messages envoyés :** ${messageCount.toLocaleString('fr-FR')}\n` +
                `**Temps passé en vocal :** ${voiceTime}`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## Points\n` +
                `**Points actuels :** ${currentPoints.toLocaleString('fr-FR')}\n` +
                `**Points cumulés :** ${totalPoints.toLocaleString('fr-FR')}`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `-# Profil demandé par ${message.author.username}`
            )
        );

        return message.channel.send({
            components: [container],
            flags: MessageFlags.IsComponentsV2
        });
    }
};
