
const { AttachmentBuilder } = require('discord.js');
const profileGenerator = require('../../utils/profileGenerator');

module.exports = {
    name: 'profile',
    description: 'Affiche un profil Discord sous forme d’image',

    async execute(client, message, args) {
        if (!message.guild) {
            return message.reply('Cette commande doit être utilisée dans un serveur.');
        }

        const targetId = message.mentions.users.first()?.id || args[0];
        let member = message.member;

        if (targetId) {
            member = await message.guild.members.fetch(targetId).catch(() => null);

            if (!member) {
                return message.reply('Membre introuvable sur ce serveur.');
            }
        }

        try {
            const image = await profileGenerator.createProfileImage(member);

            const attachment = new AttachmentBuilder(image, {
                name: 'profile.png'
            });

            await message.reply({
                files: [attachment]
            });
        } catch (error) {
            console.error('[PROFILE] Erreur de génération :', error);
            await message.reply('Impossible de générer cette image de profil.');
        }
    }
};
