
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  Events,
} = require("discord.js");

// ================================
// VEX ZONE BOT
// ================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
  ],
});

const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;

// ================================
// STAFF ROLE IDS
// ================================

const STAFF_ROLES = [
  { id: "1569700954465378456", name: "👑 KING OWNER" },
  { id: "1521507857185378398", name: "🐇 OWNER" },
  { id: "1524829774663651499", name: "👑 CO OWNER" },
  { id: "1521541620900565192", name: "💎 SERVER BOOSTER" },
  { id: "1569014968882565150", name: "💀 NUKE" },
  { id: "1525200205715341432", name: "🖥️ ASSISTANT" },
  { id: "1546855462044041296", name: "🌸 ADMIN" },
  { id: "1528446961982902362", name: "🛡️ STAFF" },
  { id: "1545991706590060594", name: "🎙️ MC ELITE" },
  { id: "1574204738323353620", name: "🤖 KING BOT" },
];

const STATUS = {
  online: "🟢 Online",
  idle: "🌙 Idle",
  dnd: "🔴 DND",
  offline: "⚫ Offline",
};

let updateTimer;
let statusMessage;

// ================================
// CREATE STAFF EMBED
// ================================

async function createStaffEmbed(guild) {
  const embed = new EmbedBuilder()
    .setColor("#5865F2")
    .setTitle("👑 VEX ZONE STAFF")
    .setDescription(
      "Welcome to VEX ZONE Staff List!\n" +
      "Staff status updates automatically."
    )
    .setThumbnail(guild.iconURL({ size: 256 }))
    .setTimestamp();

  let totalStaff = 0;
  const totals = {
    online: 0,
    idle: 0,
    dnd: 0,
    offline: 0,
  };

  for (const item of STAFF_ROLES) {
    const role = guild.roles.cache.get(item.id);

    if (!role) {
      console.log(`Role not found: ${item.name}`);
      continue;
    }

    const members = guild.members.cache.filter(
      member =>
        member.roles.cache.has(item.id) &&
        !member.user.bot
    );

    totalStaff += members.size;

    const lines = [];

    for (const member of members.values()) {
      const status = member.presence?.status || "offline";

      totals[status]++;

      lines.push(
        `• **${member.displayName}** — ${STATUS[status]}`
      );
    }

    const shown = lines.slice(0, 12);

    if (lines.length > 12) {
      shown.push(`...and ${lines.length - 12} more`);
    }

    embed.addFields({
      name: `${item.name} (${members.size})`,
      value: shown.length
        ? shown.join("\n").slice(0, 1024)
        : "No members.",
      inline: false,
    });
  }

  embed.addFields({
    name: "📊 STAFF STATISTICS",
    value:
      `👥 Total Staff: **${totalStaff}**\n` +
      `🟢 Online: **${totals.online}**\n` +
      `🌙 Idle: **${totals.idle}**\n` +
      `🔴 DND: **${totals.dnd}**\n` +
      `⚫ Offline: **${totals.offline}**`,
    inline: false,
  });

  embed.setFooter({
    text: "VEX ZONE • AUTO UPDATE",
  });

  return embed;
}

// ================================
// UPDATE STAFF MESSAGE
// ================================

async function updateStaff() {
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(CHANNEL_ID);

    if (!channel || !channel.isTextBased() ||
        !channel.messages) {
      console.log("Announcement channel not found!");
      return;
    }

    const embed = await createStaffEmbed(guild);

    if (!statusMessage) {
      const messages = await channel.messages.fetch({
        limit: 50,
      });

      statusMessage = messages.find(message =>
        message.author.id === client.user.id &&
        message.embeds.some(e =>
          e.footer?.text === "VEX ZONE • AUTO UPDATE"
        )
      );
    }

    if (statusMessage) {
      await statusMessage.edit({ embeds: [embed] });
    } else {
      statusMessage = await channel.send({
        embeds: [embed],
      });
    }

    console.log("VEX ZONE staff updated!");
  } catch (error) {
    console.error("Update failed:", error);
  }
}

// ================================
// AUTO UPDATE
// ================================

function scheduleUpdate() {
  clearTimeout(updateTimer);

  updateTimer = setTimeout(() => {
    updateStaff();
  }, 3000);
}

// ================================
// BOT READY
// ================================

client.once(Events.ClientReady, async () => {
  console.log(`VEX ZONE online as ${client.user.tag}`);

  try {
    const guild = await client.guilds.fetch(GUILD_ID);

    await guild.members.fetch({
      withPresences: true,
    });

    await updateStaff();

    console.log("VEX ZONE is ready!");
  } catch (error) {
    console.error("Startup error:", error);
  }
});

// ================================
// EVENTS
// ================================

client.on(Events.PresenceUpdate, () => {
  scheduleUpdate();
});

client.on(Events.GuildMemberAdd, () => {
  scheduleUpdate();
});

client.on(Events.GuildMemberRemove, () => {
  scheduleUpdate();
});

client.on(Events.GuildMemberUpdate, () => {
  scheduleUpdate();
});

// ================================
// LOGIN
// ================================

if (!process.env.DISCORD_TOKEN ||
    !process.env.GUILD_ID ||
    !process.env.CHANNEL_ID) {
  throw new Error("Missing environment variables!");
}

client.login(process.env.DISCORD_TOKEN);
