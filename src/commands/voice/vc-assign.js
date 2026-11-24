const { PermissionFlagsBits } = require('discord.js');
const voiceManager = require('../../utils/voiceManager');

module.exports = {
    name: "vc-assign",
    description: "Donner les permissions du salon vocal temporaire à un autre utilisateur",

    async execute(client, message, args) {
        if (!message.guild) return;

        const channel = message.member.voice.channel;
        if (!channel) {
            return message.reply('❌ Tu dois être dans un salon vocal.');
        }

        const data = voiceManager.getChannel(message.guild.id, channel.id);
        if (!data) {
            return message.reply('❌ Ce salon n\'est pas un salon vocal temporaire.');
        }

        if (data.ownerId !== message.author.id && !message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return message.reply('❌ Seul le propriétaire du salon vocal peut transférer les permissions.');
        }

        const targetMember = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
        if (!targetMember) {
            return message.reply('❌ Mentionne un membre valide ou indique son ID (ex: `!vc-assign @Utilisateur`).');
        }

        if (targetMember.user.bot) {
            return message.reply('❌ Tu ne peux pas attribuer le salon à un bot.');
        }

        if (targetMember.id === data.ownerId) {
            return message.reply('❌ Ce membre est déjà le propriétaire de ce salon.');
        }

        if (targetMember.voice.channelId !== channel.id) {
            return message.reply('❌ Ce membre doit être connecté dans ton salon vocal.');
        }

        try {
            await channel.permissionOverwrites.delete(data.ownerId).catch(() => null);

            await channel.permissionOverwrites.edit(targetMember.id, {
                ManageChannels: true,
                MoveMembers: true,
                MuteMembers: true,
                DeafenMembers: true,
                Connect: true
            });

            voiceManager.addChannel(message.guild.id, channel.id, targetMember.id);

            return message.reply(`✅ Les permissions de gestion du salon **${channel.name}** ont été transférées à ${targetMember}.`);

        } catch (error) {
            console.error(error);
            return message.reply('❌ Une erreur est survenue lors de la modification des permissions.');
        }
    }
};
