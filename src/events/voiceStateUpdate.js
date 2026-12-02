
const guildConfig = require('../utils/guildConfig');
const voiceManager = require('../utils/voiceManager');
const { ChannelType } = require('discord.js');

const channelsBeingDeleted = new Set();
const channelsBeingCreated = new Set();

function getSessionKey(guildId, userId) {
    return `${guildId}:${userId}`;
}

async function createTemporaryChannel(newState) {
    if (!newState.guild || !newState.member) return;
    if (newState.member.user.bot) return;

    const guildId = newState.guild.id;
    const triggerId = guildConfig.get(guildId, 'voiceManagerTrigger');
    const categoryId = guildConfig.get(guildId, 'voiceManagerCategory');

    if (!triggerId || !categoryId) return;
    if (newState.channelId !== triggerId) return;

    const creationKey = getSessionKey(guildId, newState.member.id);

    if (channelsBeingCreated.has(creationKey)) return;

    channelsBeingCreated.add(creationKey);

    let channel;

    try {
        const category = newState.guild.channels.cache.get(categoryId);

        if (!category || category.type !== ChannelType.GuildCategory) {
            return;
        }

        channel = await newState.guild.channels.create({
            name: `🔊・${newState.member.user.username}`,
            type: ChannelType.GuildVoice,
            parent: category.id
        });

        voiceManager.addChannel(
            guildId,
            channel.id,
            newState.member.id
        );

        await newState.member.voice.setChannel(channel);
    } catch (error) {
        if (channel) {
            const currentChannel = newState.guild.channels.cache.get(channel.id);

            if (currentChannel && currentChannel.members.size === 0) {
                try {
                    await currentChannel.delete();
                    voiceManager.removeChannel(guildId, channel.id);
                } catch (deleteError) {
                    console.error(
                        '[VoiceManager] Impossible de supprimer le salon créé :',
                        deleteError
                    );
                }
            }
        }

        console.error(
            '[VoiceManager] Erreur lors de la création du salon temporaire :',
            error
        );
    } finally {
        channelsBeingCreated.delete(creationKey);
    }
}

async function deleteTemporaryChannel(oldState) {
    if (!oldState.channelId || !oldState.guild) return;

    const guildId = oldState.guild.id;
    const channelId = oldState.channelId;

    const temporaryChannel = voiceManager.getChannel(guildId, channelId);

    if (!temporaryChannel) return;
    if (channelsBeingDeleted.has(channelId)) return;

    const channel = oldState.guild.channels.cache.get(channelId);

    if (!channel) {
        voiceManager.removeChannel(guildId, channelId);
        return;
    }

    if (channel.type !== ChannelType.GuildVoice) return;
    if (channel.members.size > 0) return;

    channelsBeingDeleted.add(channelId);

    try {
        const currentChannel = await oldState.guild.channels.fetch(channelId).catch(() => null);

        if (!currentChannel) {
            voiceManager.removeChannel(guildId, channelId);
            return;
        }

        if (currentChannel.members.size > 0) return;

        await currentChannel.delete();

        voiceManager.removeChannel(guildId, channelId);
    } catch (error) {
        console.error(
            `[VoiceManager] Impossible de supprimer le salon ${channelId} :`,
            error
        );
    } finally {
        channelsBeingDeleted.delete(channelId);
    }
}

module.exports = {
    name: 'voiceStateUpdate',
    once: false,

    async execute(oldState, newState) {
        const oldChannelId = oldState.channelId;
        const newChannelId = newState.channelId;

        if (oldChannelId && oldChannelId !== newChannelId) {
            await deleteTemporaryChannel(oldState);
        }

        if (newChannelId && oldChannelId !== newChannelId) {
            await createTemporaryChannel(newState);
        }
    }
};
