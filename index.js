
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  Events,
} = require("discord.js");

// =================================
// VEX ZONE ONLINE ROLE BOT
// =================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
  ],
});

const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;

// =================================
// ROLE CONFIGURATION
// =================================

const STAFF_ROLES = [
  { id: "1569700954465378456", name: "👑 KING OWNER 👑" },
  { id: "1521507857185378398", name: "🐇 OWNER 🐇" },
  { id: "1524829774663651499", name: "👑 CO OWNER 👑" },
  { id: "1521541620900565192", name: "💎 SERVER BOOSTER 💎" },
  { id: "1569014968882565150", name: "💀 NUKE" },
  { id: "1525200205715341432", name: "🖥️ Assistant 🖥️" },
  { id: "1546855462044041296", name: "🌸 Admin 🌸" },
  { id: "1528446961982902362", name: "🛡️ Staff 🛡️" },
  { id: "1545991706590060594", name: "🎙️ MC ELITE 🎙️" },
  { id: "1574204738323353620", name: "🤖 KING BOT" },
];

const STATUS = {
  online: "🟢 Online",
  idle: "🌙 Idle",
  dnd: "🔴 DND",
  offline: "⚫ Offline",
};

let statusMessage;
let updateTimer;
let updating = false;

// =================================
// FETCH ALL SERVER DATA
// =================================

async function fetchServerData(guild) {
  const roles = await guild.roles.fetch();

  console.log("========== VEX ZONE ==========");
  console.log("SERVER NAME:", guild.name);
  console.log("SERVER ID:", guild.id);
  console.log("TOTAL ROLES:", roles.size);
  console.log("========== ALL ROLE IDS ==========");

  for (const [id, role] of roles) {
    console.log(`${role.name} | ${id}`);
  }

  await guild.members.fetch({
    withPresences: true,
  });

  console.log("MEMBERS FETCHED:", guild.members.cache.size);
}

  await guild.members.fetch({
    withPresences: true,
  });

  console.log("TOTAL MEMBERS:", guild.members.cache.size);
}

// =================================
// CREATE EMBED
// =================================

async function createStaffEmbed(guild) {
  await fetchServerData(guild);

  const embed = new EmbedBuilder()
    .setColor("#8B5CF6")
    .setTitle("👑 VEX ZONE STAFF")
    .setDescription(
      "Meet our staff members here.\n" +
      "All staff members and bots are displayed below."
    )
    .setThumbnail(guild.iconURL({ size: 256 }))
    .setTimestamp();

  const uniqueStaff = new Map();

  for (const item of STAFF_ROLES) {
    const role = guild.roles.cache.get(item.id);

    if (!role) {
      console.error(`ROLE NOT FOUND: ${item.name} (${item.id})`);
      embed.addFields({
        name: item.name,
        value: "⚠️ Role ID not found!",
        inline: false,
      });
      continue;
    }

    const members = guild.members.cache.filter(member =>
      member.roles.cache.has(item.id)
    );

    const lines = [];

    for (const member of members.values()) {
      const status = member.presence?.status || "offline";

      uniqueStaff.set(member.id, status);

      const name = member.user.bot
        ? `🤖 ${member.displayName}`
        : member.displayName;

      lines.push(`• **${name}** — ${STATUS[status]}`);
    }

    const value = lines.length
      ? lines.join("\n")
      : "No members in this role.";

    embed.addFields({
      name: `${item.name} (${members.size})`,
      value: value.length <= 1024
        ? value
        : value.slice(0, 950) + "\n...List exceeds embed limit.",
      inline: false,
    });

    console.log(`${item.name}: ${members.size} members`);
  }

  // Unique staff statistics
  const totals = {
    online: 0,
    idle: 0,
    dnd: 0,
    offline: 0,
  };

  for (const status of uniqueStaff.values()) {
    totals[status]++;
  }

  embed.addFields({
    name: "📊 STAFF STATISTICS",
    value:
      `👥 Total Staff: **${uniqueStaff.size}**\n` +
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

// =================================
// UPDATE MESSAGE
// =================================

async function updateStaff() {
  if (updating) return;

  updating = true;

  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(CHANNEL_ID);

    if (!channel || !channel.isTextBased()) {
      throw new Error("Announcement channel not found!");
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
      await statusMessage.edit({
        embeds: [embed],
      });
    } else {
      statusMessage = await channel.send({
        embeds: [embed],
      });
    }

    console.log("VEX ZONE STAFF UPDATED!");
  } catch (error) {
    console.error("UPDATE ERROR:", error);
  } finally {
    updating = false;
  }
}

// =================================
// AUTO UPDATE
// =================================

function scheduleUpdate() {
  clearTimeout(updateTimer);

  updateTimer = setTimeout(() => {
    updateStaff();
  }, 5000);
}

// =================================
// BOT READY
// =================================

client.once(Events.ClientReady, async () => {
  console.log(`VEX ZONE ONLINE: ${client.user.tag}`);

  await updateStaff();

  console.log("VEX ZONE SYSTEM READY!");
});

// =================================
// EVENTS
// =================================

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

client.on(Events.GuildRoleCreate, () => {
  scheduleUpdate();
});

client.on(Events.GuildRoleDelete, () => {
  scheduleUpdate();
});

client.on(Events.GuildRoleUpdate, () => {
  scheduleUpdate();
});

// =================================
// LOGIN
// =================================

if (
  !process.env.DISCORD_TOKEN ||
  !GUILD_ID ||
  !CHANNEL_ID
) {
  throw new Error("Missing environment variables!");
}

client.login(process.env.DISCORD_TOKEN);
