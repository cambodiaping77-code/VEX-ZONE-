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
  { id: "1562391817436012544", name: "👑 𝐊𝐈𝐍𝐆 𝐎𝐖𝐍𝐄𝐑 👑" },
  { id: "1557602637615079424", name: "👑 𝐎𝐖𝐍𝐄𝐑 👑" },
  { id: "1557603168597057718", name: "👑 𝐂𝐎 𝐎𝐖𝐍𝐄𝐑 👑" },
  { id: "1557603438030753873", name: " 𝐂𝐄𝐎 𝐎𝐖𝐍𝐄𝐑 " },
  { id: "1557603764951711874", name: "✨ 𝐀𝐒𝐒𝐈𝐒𝐓𝐀𝐍𝐓𝐒 ✨" },
  { id: "1557604051435266058", name: "✅ 𝐀𝐃𝐌𝐈𝐍 ✅" },
  { id: "1557604262861602856", name: "🛡️ 𝐒𝐓𝐀𝐅𝐅 🛡️" },
  { id: "1557795149772234864", name: "🧑‍💻𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑🧑‍💻" },
  { id: "1558112564200603698", name: "𝐌𝐀𝐍𝐀𝐆𝐄𝐑 𝐌𝐂" },
  { id: "1558112376685994114", name: "𝐌𝐂 𝐒𝐄𝐑𝐕𝐄𝐑 " },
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
  console.log("========== VEX ZONE DEBUG ==========");
  console.log("SERVER NAME:", guild.name);
  console.log("SERVER ID:", guild.id);

  const roles = await guild.roles.fetch();

  console.log("TOTAL ROLES:", roles.size);

  for (const role of STAFF_ROLES) {
    const found = roles.get(role.id);

    console.log(
      found
        ? `✅ FOUND: ${found.name} | ${found.id}`
        : `❌ NOT FOUND: ${role.name} | ${role.id}`
    );
  }

  await guild.members.fetch({
    withPresences: true,
  });

  console.log("TOTAL MEMBERS:", guild.members.cache.size);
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
