# MultiBot

**A multipurpose Discord bot built with Node.js and Discord.js.**

MultiBot is an all-in-one Discord bot designed to provide server management, moderation, automation and entertainment features in a single application.

With over **300 commands**, it brings together a wide range of tools to help manage Discord communities and improve the overall server experience.

## Features

MultiBot includes several systems and utilities:

- **Moderation** — Moderation tools and automated moderation.
- **Server Management** — Server configuration and management utilities.
- **Ticket System** — Support and ticket management.
- **Giveaways** — Giveaway creation and management.
- **Birthday System** — Birthday tracking and notifications.
- **Voice Management** — Temporary voice channels and voice utilities.
- **Economy System** — Virtual currency and economy features.
- **Leveling System** — User activity tracking and progression.
- **Entertainment** — Games and fun commands.
- **Utilities** — Server, user and bot information.
- **Automation** — Automated server operations.
- **Security** — Server protection features.
- **Backup System** — Server configuration backups.
- **Profile Tools** — Avatars, profiles and related utilities.

And much more.

## Tech Stack

- [Node.js](https://nodejs.org/)
- [Discord.js](https://discord.js.org/)
- JavaScript
- JSON-based data storage

## Installation

### Requirements

- Node.js v18 or newer
- npm
- A Discord application and bot token
- A Discord server where you have permission to add bots

### Clone the repository

```bash
git clone https://github.com/mehdisurgit/MultiBot.git
cd MultiBot
```

You can rename the cloned directory to anything you want.

### Install dependencies

```bash
npm install
```

## Configuration

Create or edit the `config.js` file in the project root.

```js
module.exports = {
    token: "YOUR_DISCORD_TOKEN",
    prefix: "+",
    clientId: "YOUR_BOT_ID",
    embedColor: "#49ff02",
    ownerId: "YOUR_DISCORD_ID",
    supportServerInvite: "https://discord.gg/your-server"
};
```

Replace the example values with your own Discord application details.

**Security notice:** Never commit your bot token or other private credentials to a public repository. Keep `config.js` excluded through `.gitignore` or use environment variables.

## Running the Bot

### Deploy slash commands

```bash
node deploy-commands.js
```

### Start MultiBot

```bash
node index.js
```

Make sure the entry-point and deployment filenames match your project structure.

### Process Management with PM2

To keep the bot running in the background, you can use PM2.

```bash
npm install -g pm2
pm2 start index.js --name multibot
pm2 save
```

Useful commands:

```bash
pm2 restart multibot
pm2 stop multibot
pm2 logs multibot
```

## Contributing

Contributions and suggestions are welcome.

If you encounter a bug, have an idea for a feature or want to improve the project, feel free to open an Issue or submit a Pull Request.

## License

MultiBot is distributed under the **MIT License**.

You are free to use, modify and distribute the project under the terms of this license.

See the [LICENSE](LICENSE) file for more information.

---

## About

MultiBot is an independent project developed as a way to learn, experiment and explore Discord bot development.

Built with Node.js, continuously improved through development and experimentation.

**Developed by [Sayo](https://github.com/mehdisurgit).**
