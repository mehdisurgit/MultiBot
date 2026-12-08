# MultiBot

### 🤖 An all-in-one Discord bot built with Node.js

MultiBot is a multipurpose Discord bot designed to bring server management, moderation, automation and entertainment together in one application.

With **300+ commands**, it provides a wide range of tools to help manage Discord communities without relying on multiple bots.

---

## ✨ Features

MultiBot includes several systems designed to cover different aspects of Discord server management.

- **Moderation** — Moderation tools, AutoMod and server protection.
- **Server Management** — Configuration and administration utilities.
- **Ticket System** — Support tickets and ticket management.
- **Giveaways** — Create and manage giveaways.
- **Birthdays** — Birthday tracking and notifications.
- **Voice Channels** — Temporary voice channels and voice utilities.
- **Economy** — Points and economy systems.
- **Leveling** — XP, levels and activity tracking.
- **Entertainment** — Games, fun commands and interactions.
- **Utilities** — Useful information and general-purpose commands.
- **Automation** — Automated tasks and server utilities.
- **Security** — Server protection features.
- **Backups** — Server configuration backups.
- **Profiles** — Avatar and user profile tools.

And much more.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|:--|:--|
| [Node.js](https://nodejs.org/) | Runtime environment |
| [Discord.js](https://discord.js.org/) | Discord API library |
| JavaScript | Main programming language |
| JSON | Data storage |

---

## 📥 Installation

### Requirements

- Node.js v18 or newer
- npm
- A Discord application and bot token

### 1. Clone the repository

```bash
git clone https://github.com/mehdisurgit/MultiBot.git
cd MultiBot
```

### 2. Install dependencies

```bash
npm install
```

---

## ⚙️ Configuration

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

Replace the example values with your own Discord application information.

> **Security notice:** Never publish your bot token. Make sure `config.js` is included in your `.gitignore`.

---

## 🚀 Running MultiBot

### Deploy slash commands

```bash
node deploy-commands.js
```

### Start the bot

```bash
node index.js
```

### Optional: PM2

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

---

## 🤝 Contributing

Contributions and suggestions are welcome.

- Report bugs through [GitHub Issues](https://github.com/mehdisurgit/MultiBot/issues).
- Suggest new features.
- Submit Pull Requests to improve the project.

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for more information.

---

## 👨‍💻 Author

Developed by **[Mehdi](https://github.com/mehdisurgit)**.

*An independent project built to explore Discord bot development and create an extensive collection of tools for Discord communities.*
