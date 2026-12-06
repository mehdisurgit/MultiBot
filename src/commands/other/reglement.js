const {
    ContainerBuilder,
    TextDisplayBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    AttachmentBuilder,
    MessageFlags
} = require('discord.js');

const PImage = require('pureimage');
const fs = require('fs');
const path = require('path');
const { PassThrough } = require('stream');
const guildConfig = require('../../utils/guildConfig');

const FONT_DIRECTORY = path.join(__dirname, '../../assets/fonts');
const LOGO_COLOR = '#5865F2';

function getReglement(guild) {
    const saved = guildConfig.getAll(guild.id)?.reglementText;

    if (typeof saved === 'string') {
        return {
            title: 'Règlement du serveur',
            text: saved,
            imageEnabled: false,
            imageColor: LOGO_COLOR
        };
    }

    return {
        title: saved?.title || 'Règlement du serveur',
        text: saved?.text || '',
        imageEnabled: saved?.imageEnabled || false,
        imageColor: saved?.imageColor || LOGO_COLOR
    };
}

function saveReglement(guild, data) {
    guildConfig.set(guild.id, 'reglementText', data);
}

function buildPanel(data, disabled = false) {
    const container = new ContainerBuilder()
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                '## Configuration du règlement\n' +
                'Configure le contenu de ton règlement avec les boutons ci-dessous.\n\n' +
                `**Titre :** ${data.title || 'Non défini'}\n` +
                `**Texte :** ${data.text ? 'Configuré' : 'Non configuré'}\n` +
                `**Image :** ${data.imageEnabled ? 'Activée' : 'Désactivée'}\n` +
                `**Couleur :** \`${data.imageColor}\``
            )
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('reglement:edit')
                    .setLabel('Modifier le texte')
                    .setStyle(ButtonStyle.Primary)
                    .setDisabled(disabled),
                new ButtonBuilder()
                    .setCustomId('reglement:image')
                    .setLabel(data.imageEnabled ? 'Désactiver l’image' : 'Activer l’image')
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(disabled),
                new ButtonBuilder()
                    .setCustomId('reglement:color')
                    .setLabel('Couleur')
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(disabled)
            )
        )
        .addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('reglement:publish')
                    .setLabel('Publier le règlement')
                    .setStyle(ButtonStyle.Success)
                    .setDisabled(disabled || !data.text.trim()),
                new ButtonBuilder()
                    .setCustomId('reglement:reset')
                    .setLabel('Réinitialiser')
                    .setStyle(ButtonStyle.Danger)
                    .setDisabled(disabled)
            )
        );

    return container;
}

function getFont() {
    const candidates = [
        path.join(FONT_DIRECTORY, 'DejaVuSans.ttf'),
        path.join(FONT_DIRECTORY, 'Arial.ttf'),
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        'C:\\Windows\\Fonts\\arial.ttf'
    ];

    if (fs.existsSync(FONT_DIRECTORY)) {
        const fontFile = fs.readdirSync(FONT_DIRECTORY)
            .find(file => file.toLowerCase().endsWith('.ttf'));

        if (fontFile) {
            candidates.unshift(path.join(FONT_DIRECTORY, fontFile));
        }
    }

    const fontPath = candidates.find(file => fs.existsSync(file));

    if (!fontPath) {
        throw new Error('Aucune police TTF trouvée.');
    }

    const font = PImage.registerFont(fontPath, 'ReglementFont');
    font.loadSync();

    return font;
}

function imageToBuffer(image) {
    return new Promise((resolve, reject) => {
        const stream = new PassThrough();
        const chunks = [];

        stream.on('data', chunk => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);

        PImage.encodePNGToStream(image, stream).catch(reject);
    });
}

async function generateReglementImage(guild, color) {
    getFont();

    const image = PImage.make(1200, 360);
    const ctx = image.getContext('2d');

    ctx.fillStyle = '#18191F';
    ctx.fillRect(0, 0, 1200, 360);

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1200, 12);
    ctx.fillRect(90, 100, 8, 160);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '42pt ReglementFont';
    ctx.textAlign = 'center';
    ctx.fillText('Règlement du serveur', 600, 165);

    ctx.fillStyle = color;
    ctx.font = '25pt ReglementFont';

    const serverName = guild.name.length > 35
        ? `${guild.name.slice(0, 32)}...`
        : guild.name;

    ctx.fillText(serverName, 600, 225);

    ctx.fillStyle = '#A0A0A0';
    ctx.font = '15pt ReglementFont';
    ctx.fillText('Merci de prendre connaissance des règles', 600, 290);

    return imageToBuffer(image);
}

module.exports = {
    name: 'reglement',
    usage: 'reglement',
    description: 'Configure et publie le règlement du serveur.',

    async execute(client, message) {
        if (!message.guild) return;

        if (!message.member.permissions.has('ManageGuild')) {
            return message.reply('Vous devez avoir la permission **Gérer le serveur**.');
        }

        let data = getReglement(message.guild);

        const panel = await message.channel.send({
            components: [buildPanel(data)],
            flags: MessageFlags.IsComponentsV2
        });

        const collector = panel.createMessageComponentCollector({
            time: 15 * 60 * 1000,
            filter: interaction => interaction.user.id === message.author.id
        });

        collector.on('collect', async interaction => {
            try {
                if (interaction.customId === 'reglement:edit') {
                    const modal = new ModalBuilder()
                        .setCustomId('reglement:editModal')
                        .setTitle('Modifier le règlement')
                        .addComponents(
                            new ActionRowBuilder().addComponents(
                                new TextInputBuilder()
                                    .setCustomId('title')
                                    .setLabel('Titre du règlement')
                                    .setStyle(TextInputStyle.Short)
                                    .setMaxLength(100)
                                    .setRequired(true)
                                    .setValue(data.title)
                            ),
                            new ActionRowBuilder().addComponents(
                                new TextInputBuilder()
                                    .setCustomId('text')
                                    .setLabel('Contenu du règlement')
                                    .setStyle(TextInputStyle.Paragraph)
                                    .setMaxLength(4000)
                                    .setRequired(true)
                                    .setValue(data.text.slice(0, 4000))
                            )
                        );

                    await interaction.showModal(modal);

                    const submitted = await interaction.awaitModalSubmit({
                        time: 120000,
                        filter: i => i.user.id === message.author.id
                    }).catch(() => null);

                    if (!submitted) return;

                    data.title = submitted.fields.getTextInputValue('title').trim();
                    data.text = submitted.fields.getTextInputValue('text').trim();

                    saveReglement(message.guild, data);

                    await submitted.reply({
                        content: 'Le règlement a été enregistré.',
                        flags: MessageFlags.Ephemeral
                    });

                    await panel.edit({
                        components: [buildPanel(data)]
                    });

                    return;
                }

                if (interaction.customId === 'reglement:image') {
                    data.imageEnabled = !data.imageEnabled;
                    saveReglement(message.guild, data);

                    await interaction.update({
                        components: [buildPanel(data)]
                    });

                    return;
                }

                if (interaction.customId === 'reglement:color') {
                    const modal = new ModalBuilder()
                        .setCustomId('reglement:colorModal')
                        .setTitle('Couleur de l’image')
                        .addComponents(
                            new ActionRowBuilder().addComponents(
                                new TextInputBuilder()
                                    .setCustomId('color')
                                    .setLabel('Couleur HEX (exemple : #5865F2)')
                                    .setStyle(TextInputStyle.Short)
                                    .setMaxLength(7)
                                    .setRequired(true)
                                    .setValue(data.imageColor)
                            )
                        );

                    await interaction.showModal(modal);

                    const submitted = await interaction.awaitModalSubmit({
                        time: 120000,
                        filter: i => i.user.id === message.author.id
                    }).catch(() => null);

                    if (!submitted) return;

                    const color = submitted.fields.getTextInputValue('color').trim();

                    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
                        return submitted.reply({
                            content: 'Couleur invalide. Utilise le format `#5865F2`.',
                            flags: MessageFlags.Ephemeral
                        });
                    }

                    data.imageColor = color.toUpperCase();
                    saveReglement(message.guild, data);

                    await submitted.reply({
                        content: 'La couleur a été modifiée.',
                        flags: MessageFlags.Ephemeral
                    });

                    await panel.edit({
                        components: [buildPanel(data)]
                    });

                    return;
                }

                if (interaction.customId === 'reglement:reset') {
                    data = {
                        title: 'Règlement du serveur',
                        text: '',
                        imageEnabled: false,
                        imageColor: LOGO_COLOR
                    };

                    saveReglement(message.guild, data);

                    await interaction.update({
                        components: [buildPanel(data)]
                    });

                    return;
                }

                if (interaction.customId === 'reglement:publish') {
                    if (!data.text.trim()) {
                        return interaction.reply({
                            content: 'Configure d’abord le texte du règlement.',
                            flags: MessageFlags.Ephemeral
                        });
                    }

                    await interaction.deferUpdate();

                    const container = new ContainerBuilder();

                    const files = [];

                    if (data.imageEnabled) {
                        const buffer = await generateReglementImage(
                            message.guild,
                            data.imageColor
                        );

                        files.push(
                            new AttachmentBuilder(buffer, {
                                name: 'reglement.png'
                            })
                        );

                        container.addMediaGalleryComponents(
                            new MediaGalleryBuilder().addItems(
                                new MediaGalleryItemBuilder()
                                    .setURL('attachment://reglement.png')
                            )
                        );
                    }

                    container
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `# ${data.title}\n\n${data.text}`
                            )
                        );

                    await message.channel.send({
                        components: [container],
                        files,
                        flags: MessageFlags.IsComponentsV2
                    });

                    return;
                }
            } catch (error) {
                console.error('[REGLEMENT]', error);

                if (interaction.deferred || interaction.replied) {
                    await interaction.followUp({
                        content: 'Une erreur est survenue pendant cette opération.',
                        flags: MessageFlags.Ephemeral
                    }).catch(() => {});
                } else {
                    await interaction.reply({
                        content: 'Une erreur est survenue pendant cette opération.',
                        flags: MessageFlags.Ephemeral
                    }).catch(() => {});
                }
            }
        });

        collector.on('end', async () => {
            await panel.edit({
                components: [buildPanel(data, true)]
            }).catch(() => {});
        });
    }
};
