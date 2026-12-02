// index.js — Standalone Discord Server Setup Bot (Discord.js v14)
// Commands (Server Owner or Administrator):
//   !setup-all        -> Creates all 34 roles AND styles all categories & channels
//   !setup-roles      -> Creates all 34 roles (33 DADDYCALLING roles verbatim + VC MOD)
//   !style-channels   -> Reformats all categories (《--¤-𝐍𝐚𝐦𝐞-¤--》) & channels (✧┊𝐧𝐚𝐦𝐞)
//   !post-role-info   -> Posts the formatted role-info messages (with Dhayre branding)
//
// Environment Variable required on Render:
//   DISCORD_TOKEN = your bot token from Discord Developer Portal

const http = require('http');
const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  ChannelType,
} = require('discord.js');

const P = PermissionFlagsBits;

// Keep-alive HTTP server for Render free tier
const PORT = process.env.PORT || 3000;
http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK - Dhayre Server Setup Bot is running');
  })
  .listen(PORT, () => console.log(`Health server listening on port ${PORT}`));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// ---------------------------------------------------------------------------
// Bold Serif Unicode converter (matches screenshot: ✧┊𝐰𝐞𝐥𝐜𝐨𝐦𝐞 & 《--¤-𝐈𝐍𝐅𝐎-¤--》)
// ---------------------------------------------------------------------------
function toBoldSerif(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code >= 0x41 && code <= 0x5a) {
      out += String.fromCodePoint(0x1d400 + (code - 0x41));
    } else if (code >= 0x61 && code <= 0x7a) {
      out += String.fromCodePoint(0x1d41a + (code - 0x61));
    } else if (code >= 0x30 && code <= 0x39) {
      out += String.fromCodePoint(0x1d7ce + (code - 0x30));
    } else {
      out += ch;
    }
  }
  return out;
}

function fromBoldSerif(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code >= 0x1d400 && code <= 0x1d419) {
      out += String.fromCodePoint(0x41 + (code - 0x1d400));
    } else if (code >= 0x1d41a && code <= 0x1d433) {
      out += String.fromCodePoint(0x61 + (code - 0x1d41a));
    } else if (code >= 0x1d7ce && code <= 0x1d7d7) {
      out += String.fromCodePoint(0x30 + (code - 0x1d7ce));
    } else {
      out += ch;
    }
  }
  return out;
}

function cleanChannelBaseName(name) {
  let base = fromBoldSerif(name);
  base = base
    .replace(/^《--¤-/, '')
    .replace(/-¤--》$/, '')
    .replace(/^✧┊\s*/, '')
    .trim();
  return base || name;
}

function formatChannelName(channel) {
  const base = cleanChannelBaseName(channel.name);
  if (channel.type === ChannelType.GuildCategory) {
    return `《--¤-${toBoldSerif(base)}-¤--》`;
  }
  if (
    channel.type === ChannelType.GuildVoice ||
    channel.type === ChannelType.GuildStageVoice
  ) {
    return `✧┊${toBoldSerif(base)}`;
  }
  const slug = base.toLowerCase().replace(/\s+/g, '-');
  return `✧┊${toBoldSerif(slug)}`;
}

// ---------------------------------------------------------------------------
// Exact 34 Roles (33 original DADDYCALLING roles verbatim + VC MOD)
// ---------------------------------------------------------------------------
const PERMS = {
  ADMIN_ALL: [P.Administrator],
  HEAD_MANAGEMENT: [
    P.ManageGuild, P.ManageRoles, P.ManageChannels, P.ViewAuditLog,
    P.BanMembers, P.KickMembers, P.ModerateMembers, P.ManageMessages,
    P.ManageNicknames, P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ManageEvents,
  ],
  MANAGEMENT: [
    P.ManageRoles, P.ViewAuditLog, P.BanMembers, P.KickMembers, P.ModerateMembers,
    P.ManageMessages, P.ManageNicknames, P.MuteMembers, P.DeafenMembers, P.MoveMembers,
    P.ManageEvents,
  ],
  DEVELOPER: [
    P.ManageGuild, P.ManageChannels, P.ManageRoles, P.ManageWebhooks,
    P.ViewAuditLog, P.ManageMessages,
  ],
  HEAD_ADMIN: [
    P.ManageChannels, P.ManageRoles, P.ViewAuditLog, P.BanMembers, P.KickMembers,
    P.ModerateMembers, P.ManageMessages, P.ManageNicknames, P.MuteMembers,
    P.DeafenMembers, P.MoveMembers, P.ManageEvents,
  ],
  ADMIN: [
    P.ViewAuditLog, P.BanMembers, P.KickMembers, P.ModerateMembers,
    P.ManageMessages, P.ManageNicknames, P.MuteMembers, P.DeafenMembers,
    P.MoveMembers, P.ManageEvents,
  ],
  SUPERIOR: [
    P.ViewAuditLog, P.BanMembers, P.KickMembers, P.ModerateMembers,
    P.ManageMessages, P.ManageNicknames, P.MuteMembers, P.DeafenMembers, P.MoveMembers,
  ],
  MOD: [
    P.KickMembers, P.ModerateMembers, P.ManageMessages, P.ManageNicknames,
    P.MuteMembers, P.DeafenMembers, P.MoveMembers,
  ],
  VC_MOD: [
    P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ModerateMembers, P.ManageMessages,
  ],
  LEAD_CREW: [
    P.ModerateMembers, P.ManageMessages, P.ManageNicknames, P.MuteMembers, P.MoveMembers,
  ],
  CREW: [
    P.ModerateMembers, P.ManageMessages, P.MuteMembers, P.MoveMembers,
  ],
  HELPER: [
    P.ModerateMembers, P.ManageMessages,
  ],
  EVENT_HOST: [
    P.ManageEvents, P.MoveMembers, P.MuteMembers, P.ChangeNickname,
    P.AttachFiles, P.EmbedLinks,
  ],
  PERKS: [
    P.ChangeNickname, P.AttachFiles, P.EmbedLinks, P.UseExternalEmojis, P.UseExternalStickers,
  ],
  VERIFIED_GIRLS: [
    P.ChangeNickname, P.AttachFiles, P.EmbedLinks,
  ],
  COSMETIC: [],
};

const ROLES = [
  // ⭐ SERVER TOP ROLES
  { name: 'SABKA MALIK 1', color: '#FF8C00', hoist: true, permissions: PERMS.ADMIN_ALL },
  { name: 'OWNER', color: '#FFFFFF', hoist: true, permissions: PERMS.ADMIN_ALL },
  { name: 'MASTERMIND', color: '#5865F2', hoist: true, permissions: PERMS.ADMIN_ALL },
  { name: 'HEAD MANAGEMENT', color: '#E11D48', hoist: true, permissions: PERMS.HEAD_MANAGEMENT },
  { name: 'MANAGEMENT', color: '#4C1D95', hoist: true, permissions: PERMS.MANAGEMENT },
  { name: 'DEVELOPER', color: '#6366F1', hoist: true, permissions: PERMS.DEVELOPER },

  // ⭐ SERVER STAFF ROLES
  { name: 'HEAD ADMIN', color: '#7C3AED', hoist: true, permissions: PERMS.HEAD_ADMIN },
  { name: 'ADMIN', color: '#5865F2', hoist: true, permissions: PERMS.ADMIN },
  { name: 'SUPERIOR', color: '#FDE68A', hoist: true, permissions: PERMS.SUPERIOR },
  { name: 'HEAD BOY', color: '#F43F5E', hoist: true, permissions: PERMS.MOD },
  { name: 'HEAD GIRL', color: '#EC4899', hoist: true, permissions: PERMS.MOD },
  { name: 'MOD', color: '#FACC15', hoist: true, permissions: PERMS.MOD },
  { name: 'GIRL MOD', color: '#DB2777', hoist: true, permissions: PERMS.MOD },
  { name: 'VC MOD', color: '#06B6D4', hoist: true, permissions: PERMS.VC_MOD },
  { name: 'LEAD CREW', color: '#22C55E', hoist: true, permissions: PERMS.LEAD_CREW },
  { name: 'GIRL LEAD CREW', color: '#F43F5E', hoist: true, permissions: PERMS.LEAD_CREW },
  { name: 'CREW', color: '#3B82F6', hoist: true, permissions: PERMS.CREW },
  { name: 'GIRL CREW', color: '#D946EF', hoist: true, permissions: PERMS.CREW },
  { name: 'TRIAL CREW', color: '#FB7185', hoist: true, permissions: PERMS.HELPER },
  { name: 'HELPER', color: '#A855F7', hoist: true, permissions: PERMS.HELPER },

  // ⭐ SERVER OTHER ROLES
  { name: "The Close One's", color: '#FACC15', hoist: true, permissions: PERMS.PERKS },
  { name: 'VIP', color: '#1F2937', hoist: true, permissions: PERMS.PERKS },
  { name: 'Special Guest', color: '#4ADE80', hoist: true, permissions: PERMS.PERKS },
  { name: "YOUTUBE CREATOR'S", color: '#FF0000', hoist: true, permissions: PERMS.PERKS },
  { name: "INSTA CREATOR'S", color: '#F472B6', hoist: true, permissions: PERMS.PERKS },
  { name: 'Event Host', color: '#EC4899', hoist: true, permissions: PERMS.EVENT_HOST },
  { name: 'ARTIST', color: '#A855F7', hoist: true, permissions: PERMS.PERKS },
  { name: 'FOREIGNER', color: '#38BDF8', hoist: false, permissions: PERMS.COSMETIC },
  { name: 'MARATHA', color: '#F97316', hoist: false, permissions: PERMS.COSMETIC },
  { name: 'HOMIES', color: '#7F1D1D', hoist: true, permissions: PERMS.PERKS },
  { name: "OG's", color: '#E5E7EB', hoist: true, permissions: PERMS.PERKS },
  { name: "Active Member's", color: '#22D3EE', hoist: false, permissions: PERMS.PERKS },

  // ⭐ SERVER GIRLS ROLES
  { name: 'HAWTIES', color: '#E11D48', hoist: false, permissions: PERMS.VERIFIED_GIRLS },
  { name: '𝓥𝓮𝓻𝓲𝓯𝓲𝓮𝓭 𝓒𝓾𝓽𝓲𝓮𝓼', color: '#F472B6', hoist: false, permissions: PERMS.VERIFIED_GIRLS },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function mentionRole(guild, name) {
  const role = guild.roles.cache.find((r) => r.name === name);
  return role ? `<@&${role.id}>` : `**@${name}**`;
}

async function runSetupRoles(guild) {
  let created = 0;
  let skipped = 0;
  const failed = [];

  for (const def of [...ROLES].reverse()) {
    const existing = guild.roles.cache.find((r) => r.name === def.name);
    if (existing) {
      skipped += 1;
      continue;
    }
    try {
      await guild.roles.create({
        name: def.name,
        color: def.color,
        hoist: def.hoist,
        permissions: def.permissions,
        mentionable: false,
        reason: 'Role setup via !setup-roles',
      });
      created += 1;
      await sleep(350);
    } catch (err) {
      failed.push(`${def.name} (${err.message})`);
    }
  }
  return { created, skipped, failed };
}

async function runStyleChannels(guild) {
  let renamed = 0;
  let skipped = 0;
  const failed = [];

  const channels = await guild.channels.fetch();
  for (const [, channel] of channels) {
    if (!channel || channel.isThread()) continue;
    const newName = formatChannelName(channel);
    if (channel.name === newName) {
      skipped += 1;
      continue;
    }
    try {
      await channel.setName(newName, 'Channel font styling via !style-channels');
      renamed += 1;
      await sleep(600);
    } catch (err) {
      failed.push(`${channel.name} (${err.message})`);
    }
  }
  return { renamed, skipped, failed };
}

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const cmd = message.content.trim().toLowerCase();
  if (
    cmd !== '!setup-all' &&
    cmd !== '!setup-roles' &&
    cmd !== '!style-channels' &&
    cmd !== '!post-role-info'
  ) {
    return;
  }

  // Allow both Server Owner and anyone with Administrator permission
  const isAllowed =
    message.author.id === message.guild.ownerId ||
    message.member?.permissions.has(P.Administrator);

  if (!isAllowed) {
    return message.reply('Only the **Server Owner** or an **Administrator** can run this command.');
  }

  const guild = message.guild;
  const botMember = guild.members.me;

  if (cmd !== '!post-role-info' && !botMember.permissions.has(P.Administrator)) {
    return message.reply(
      'Give this bot **Administrator** permission and drag its role to the top of **Server Settings → Roles**, then run the command again.'
    );
  }

  if (cmd === '!setup-roles') {
    const status = await message.reply(
      `Creating **${ROLES.length} roles** in **${guild.name}**... (~15s)`
    );
    const { created, skipped, failed } = await runSetupRoles(guild);
    return status.edit(
      [
        `Roles done! **${created}** created, **${skipped}** already existed.`,
        failed.length ? `Failed (${failed.length}): ${failed.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  if (cmd === '!style-channels') {
    const status = await message.reply(
      `Styling all categories & channels in **${guild.name}**...`
    );
    const { renamed, skipped, failed } = await runStyleChannels(guild);
    return status.edit(
      [
        `Channels done! **${renamed}** styled, **${skipped}** already styled.`,
        failed.length ? `Failed (${failed.length}): ${failed.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  if (cmd === '!setup-all') {
    const status = await message.reply(
      `Setting up **${ROLES.length} roles** and styling all channels in **${guild.name}**...`
    );
    const rRes = await runSetupRoles(guild);
    const cRes = await runStyleChannels(guild);
    return status.edit(
      [
        `All done!`,
        `• Roles: **${rRes.created}** created, **${rRes.skipped}** skipped`,
        `• Channels: **${cRes.renamed}** styled, **${cRes.skipped}** skipped`,
        rRes.failed.length ? `• Role errors: ${rRes.failed.join(', ')}` : '',
        cRes.failed.length ? `• Channel errors: ${cRes.failed.join(', ')}` : '',
        'Next, run `!post-role-info` inside your role-info channel.',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  if (cmd === '!post-role-info') {
    const r = (name) => mentionRole(guild, name);
    const noPing = { parse: [] };

    const msg1 = [
      '## ☑️ Server All Role Information ☑️',
      '### ⭐ SERVER TOP ROLES ➡️',
      'Greetings, everyone. 🤍\nPlease review the information regarding the highest-ranking roles within our server.\n',
      `⭐ ${r('SABKA MALIK 1')}`,
      `» The ${r('SABKA MALIK 1')} role is the highest and most powerful position in the server. This role is permanently reserved for the one and only legendary **DHAYRE** and cannot be obtained by any other member.\n`,
      `⭐ ${r('OWNER')}`,
      `» The ${r('OWNER')} role is granted exclusively to individuals who own and oversee the management of the **Dhayre** server. They are responsible for major decisions and the overall direction of the community.\n`,
      `⭐ ${r('MASTERMIND')}`,
      `» The ${r('MASTERMIND')} role is reserved for the closest and most trusted individuals who work alongside the Owners and assist in managing and developing the server.\n`,
      `⭐ ${r('HEAD MANAGEMENT')}`,
      `» The ${r('HEAD MANAGEMENT')} role is assigned to the highest-level management team responsible for overseeing the entire management department, supervising Management members, coordinating major operations, and ensuring discipline, efficiency, and smooth functioning across the server. They act as the bridge between the Owners and the Management team.\n`,
      `⭐ ${r('MANAGEMENT')}`,
      `» The ${r('MANAGEMENT')} role is assigned to members responsible for supervising staff operations, ensuring discipline, and maintaining smooth server management.\n`,
      `⭐ ${r('DEVELOPER')}`,
      `» The ${r('DEVELOPER')} role is exclusively for individuals who develop, maintain, and improve the server's bots, systems, and technical infrastructure.`,
    ].join('\n');

    const msg2 = [
      '### ⭐ SERVER STAFF ROLES ➡️',
      'Please review the Staff Hierarchy of our server.\n',
      `⭐ ${r('HEAD ADMIN')}`,
      `⭐ ${r('ADMIN')}`,
      `⭐ ${r('SUPERIOR')}`,
      `⭐ ${r('HEAD BOY')}`,
      `⭐ ${r('HEAD GIRL')}`,
      `⭐ ${r('MOD')}`,
      `⭐ ${r('GIRL MOD')}`,
      `⭐ ${r('VC MOD')}`,
      `⭐ ${r('LEAD CREW')}`,
      `⭐ ${r('GIRL LEAD CREW')}`,
      `⭐ ${r('CREW')}`,
      `⭐ ${r('GIRL CREW')}`,
      `⭐ ${r('TRIAL CREW')}`,
      `⭐ ${r('HELPER')}`,
    ].join('\n');

    const msg3a = [
      '### ⭐ SERVER OTHER ROLES ➡️',
      'Greetings, everyone. 🤍\nPlease review the eligibility criteria for the special roles available within our server.\n',
      `⭐ ${r("The Close One's")}`,
      `↪ Eligibility for the The Close One's Role requires you to be one of the closest and most trusted persons of **Dhayre**.\n`,
      `⭐ ${r('VIP')}`,
      '↪ Eligibility for the VIP Role requires ownership of a Discord server with 20,000 or more members.\n',
      `⭐ ${r('Special Guest')}`,
      '↪ Eligibility for the Special Guest Role requires ownership of a Discord server with 10,000 or more members.\n',
      `⭐ ${r("YOUTUBE CREATOR'S")}`,
      '↪ The YouTube Creator Role is granted to users who possess a YouTube channel with a minimum of 100,000 subscribers.\n',
      `⭐ ${r("INSTA CREATOR'S")}`,
      '↪ The Instagram Creator Role is available to individuals who maintain an Instagram account with 100,000 or more followers.\n',
      `⭐ ${r('Event Host')}`,
      '↪ The Event Host Role is exclusively provided to members who actively host and manage events within the community.',
    ].join('\n');

    const msg3b = [
      `⭐ ${r('ARTIST')}`,
      '↪ The Artist Role is available to talented individuals such as musicians, singers, voice artists and other.\n',
      `⭐ ${r('FOREIGNER')}`,
      '↪ The Foreigner Role is available to members who are from countries outside of India.\n',
      `⭐ ${r('MARATHA')}`,
      '↪ The Maratha Role is reserved exclusively for members belonging to the Maratha community.\n',
      `⭐ ${r('HOMIES')}`,
      '↪ The Homies Role is granted to old friends, long-time supporters, and veteran members of the **Dhayre** community.\n',
      `⭐ ${r("OG's")}`,
      "↪ The OG's Role is reserved for dedicated and loyal members who respond to even a single ping, always stand by the server, and show consistent support whenever the community needs them.\n",
      `⭐ ${r("Active Member's")}`,
      "↪ The Active Member's Role is a normal community role that can be obtained by members who are consistently active and regularly engage in the **Dhayre** server.\n",
      'If you meet the criteria for any of the above roles, kindly open a support ticket or contact the staff team for verification.',
    ].join('\n');

    const msg4 = [
      '### ⭐ SERVER GIRLS ROLES ➡️',
      '👑 **GIRLS ROLE** 👑',
      "Hello Girls! 💕\nWe're excited to introduce special roles exclusively for girls in our Discord server!\n",
      '**Available Roles & Criteria:**\n',
      `🎀 ${r('HAWTIES')}`,
      '» Criteria: Voice Verification',
      '» *(if you are comfortable you privacy always our first priority)*\n',
      `🎀 ${r('𝓥𝓮𝓻𝓲𝓯𝓲𝓮𝓭 𝓒𝓾𝓽𝓲𝓮𝓼')}`,
      '» Criteria: Face Verification',
      '» *(if you are comfortable you privacy always our first priority)*\n',
      '⚠️ **Important Note:**\nVerification is completely optional. We are not pressuring anyone in any way. Only proceed if you are comfortable. Your privacy and comfort are our top priority.',
    ].join('\n');

    for (const content of [msg1, msg2, msg3a, msg3b, msg4]) {
      await message.channel.send({ content, allowedMentions: noPing });
      await sleep(300);
    }
    await message.delete().catch(() => {});
  }
});

if (!process.env.DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN environment variable!');
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN);
