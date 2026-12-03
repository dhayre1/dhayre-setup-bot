// index.js — Standalone Discord Server Setup Bot (Discord.js v14)
// Commands (Server Owner or Administrator):
//   !setup-all        -> Creates all 34 roles, sets up Voice channels, and styles all channels
//   !setup-roles      -> Creates all 34 roles (33 DADDYCALLING roles verbatim + VC MOD)
//   !setup-vc         -> Creates the VOICE category + VCs/Stage with smart config (skips existing)
//   !style-channels   -> Styles categories (ใ───── ├⊴・NAME・⊵┤ ─────ไ) & channels (emoji・𝐼𝑡𝑎𝑙𝑖𝑐)
//   !style-serif      -> Alternate style: categories (《--¤-𝐍𝐚𝐦𝐞-¤--》) & channels (✧┊𝐧𝐚𝐦𝐞)
//   !post-role-info   -> Posts the formatted role-info messages (with Dhayre branding)
//
// Live Feature:
//   Joining "Pvt Generator" creates a locked private VC; joining "Create VC" creates an open VC.
//   Temporary VCs auto-delete when everyone leaves.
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
    GatewayIntentBits.GuildVoiceStates,
  ],
});

// Track temporary voice channels created by Pvt Generator / Create VC
const tempVoiceChannels = new Set();

// ---------------------------------------------------------------------------
// Unicode Font Converters (Matches NRZ Server: 𝑃𝑣𝑡 𝐺𝑒𝑛𝑒𝑟𝑎𝑡𝑜𝑟, 𝐴𝑛𝑛𝑜𝑢𝑛𝑐𝑒𝑚𝑒𝑛𝑡)
// ---------------------------------------------------------------------------
function toSerifItalic(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (ch === 'h') {
      out += '\u210e'; // ℎ (Mathematical Italic Small H)
    } else if (code >= 0x41 && code <= 0x5a) {
      out += String.fromCodePoint(0x1d434 + (code - 0x41)); // 𝐴-𝑍
    } else if (code >= 0x61 && code <= 0x7a) {
      out += String.fromCodePoint(0x1d44e + (code - 0x61)); // 𝑎-𝑧
    } else {
      out += ch;
    }
  }
  return out;
}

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

// Convert any fancy Unicode Discord font back to clean ASCII
const SMALL_CAPS_MAP = {
  'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ɢ': 'g',
  'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n',
  'ᴏ': 'o', 'ᴘ': 'p', 'ǫ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u',
  'ᴠ': 'v', 'ᴡ': 'w', 'x': 'x', 'ʏ': 'y', 'ᴢ': 'z',
};

const SPECIAL_MATH_MAP = {
  0x210e: 'h', 0x212c: 'B', 0x2130: 'E', 0x2131: 'F', 0x210b: 'H',
  0x2110: 'I', 0x2112: 'L', 0x2133: 'M', 0x211b: 'R', 0x212f: 'e',
  0x210a: 'g', 0x2134: 'o',
};

function normalizeUnicodeAscii(text) {
  let out = '';
  for (const ch of text) {
    if (SMALL_CAPS_MAP[ch]) {
      out += SMALL_CAPS_MAP[ch];
      continue;
    }
    const code = ch.codePointAt(0);
    if (SPECIAL_MATH_MAP[code]) {
      out += SPECIAL_MATH_MAP[code];
      continue;
    }
    const letterRanges = [
      [0x1d400, 0x1d419, 0x41], [0x1d41a, 0x1d433, 0x61], // Bold
      [0x1d434, 0x1d44d, 0x41], [0x1d44e, 0x1d467, 0x61], // Italic
      [0x1d468, 0x1d481, 0x41], [0x1d482, 0x1d49b, 0x61], // Bold Italic
      [0x1d49c, 0x1d4b5, 0x41], [0x1d4b6, 0x1d4cf, 0x61], // Script
      [0x1d4d0, 0x1d4e9, 0x41], [0x1d4ea, 0x1d503, 0x61], // Bold Script
      [0x1d504, 0x1d51d, 0x41], [0x1d51e, 0x1d537, 0x61], // Fraktur
      [0x1d56c, 0x1d585, 0x41], [0x1d586, 0x1d59f, 0x61], // Bold Fraktur
      [0x1d5a0, 0x1d5b9, 0x41], [0x1d5ba, 0x1d5d3, 0x61], // Sans
      [0x1d5d4, 0x1d5ed, 0x41], [0x1d5ee, 0x1d607, 0x61], // Sans Bold
      [0x1d608, 0x1d621, 0x41], [0x1d622, 0x1d63b, 0x61], // Sans Italic
      [0x1d63c, 0x1d655, 0x41], [0x1d656, 0x1d66f, 0x61], // Sans Bold Italic
      [0x1d670, 0x1d689, 0x41], [0x1d68a, 0x1d6a3, 0x61], // Monospace
      [0xff21, 0xff3a, 0x41],   [0xff41, 0xff5a, 0x61],   // Fullwidth
    ];
    let matched = false;
    for (const [start, end, base] of letterRanges) {
      if (code >= start && code <= end) {
        out += String.fromCodePoint(base + (code - start));
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const digitRanges = [0x1d7ce, 0x1d7d8, 0x1d7e2, 0x1d7ec, 0x1d7f6, 0xff10];
    for (const dStart of digitRanges) {
      if (code >= dStart && code <= dStart + 9) {
        out += String.fromCodePoint(0x30 + (code - dStart));
        matched = true;
        break;
      }
    }
    if (!matched) out += ch;
  }
  return out;
}

// Extract the single best emoji (if any) and the clean ASCII base name,
// stripping any old duplicate emojis, pipes (|, ||), dots (・, •), arrows (», ›), or box borders.
function extractLeadingEmojiAndBase(name) {
  let clean = normalizeUnicodeAscii(name);

  // Strip category wrappers (NRZ, Bold Serif, old box-drawing borders, leading dots)
  clean = clean
    .replace(/^ใ[―—─\-]+\s*├[⪋⊴]・/, '')
    .replace(/・[⪌⊵]┤\s*[―—─\-]+ไ$/, '')
    .replace(/^《--¤-/, '')
    .replace(/-¤--》$/, '')
    .replace(/^✧┊\s*/, '')
    .trim();

  // Strip box-drawing / star borders inside category names (e.g. "┌─⭐═⭐ GATEWAY ⭐═⭐─┐" or "| VISHNU PVT |")
  clean = clean
    .replace(/^[┌┐└┘─═⭐★☆|│┃「」.\s]+/, '')
    .replace(/[┌┐└┘─═⭐★☆|│┃「」\s]+$/, '')
    .trim();

  // Collect any leading emojis/decorative prefixes before the actual alphanumeric channel name
  const firstAlnumIdx = clean.search(/[a-zA-Z0-9]/);
  if (firstAlnumIdx > 0) {
    const prefix = clean.slice(0, firstAlnumIdx);
    const rest = clean.slice(firstAlnumIdx).trim();

    // Extract all pictographic emojis from the prefix (e.g. "📢・📢 ||" -> ["📢", "📢"], "👋・🥷 ||" -> ["👋", "🥷"])
    const emojis = prefix.match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu) || [];
    // If there were 2 emojis (from a previous double-prefix), keep the original inner one (the last emoji)
    const chosenEmoji = emojis.length > 0 ? emojis[emojis.length - 1] : null;
    return { emoji: chosenEmoji, base: rest || clean };
  }

  return { emoji: null, base: clean || name };
}

function pickDefaultEmoji(base, type) {
  const lower = base.toLowerCase();
  if (lower.includes('welcome')) return '👋';
  if (lower.includes('rule') || lower.includes('home')) return '📕';
  if (lower.includes('boost')) return '💎';
  if (lower.includes('verify') || lower.includes('verification')) return '✅';
  if (lower.includes('announce')) return '📢';
  if (lower.includes('alert') || lower.includes('upload') || lower.includes('update')) return '📌';
  if (lower.includes('staff')) return '👤';
  if (lower.includes('ticket') || lower.includes('support')) return '🎫';
  if (lower.includes('control')) return '🚨';
  if (lower.includes('general') || lower.includes('chat')) return '💬';
  if (lower.includes('media') || lower.includes('photo')) return '📷';
  if (lower.includes('bot') || lower.includes('command')) return '🤖';
  if (lower.includes('pvt') || lower.includes('create') || lower.includes('generator')) return '➕';
  if (lower.includes('hangout') || lower.includes('game') || lower.includes('gaming')) return '🎮';
  if (lower.includes('music')) return '🎵';
  if (lower.includes('afk')) return '📕';
  if (lower.includes('interface')) return '🌀';
  if (lower.includes('fun') || lower.includes('owo') || lower.includes('aki') || lower.includes('ttt')) return '🎲';
  if (lower.includes('private') || lower.includes('rec')) return '🔒';
  if (type === ChannelType.GuildVoice || type === ChannelType.GuildStageVoice) return '🔊';
  return '✦';
}

function toTitleCaseSlug(text, isVoice) {
  const words = text
    .replace(/[-_]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return isVoice ? words.join(' ') : words.join('-');
}

// NRZ style from screenshots:
//   Category: ใ―――― ├⊴・GENERAL・⊵┤ ――――ไ
//   Channel:  💬・𝐺𝑒𝑛𝑒𝑟𝑎𝑙-𝐶ℎ𝑎𝑡
function formatNrzName(channel) {
  const { emoji, base } = extractLeadingEmojiAndBase(channel.name);
  if (channel.type === ChannelType.GuildCategory) {
    return `ใ───── ├⊴・${base.toUpperCase()}・⊵┤ ─────ไ`;
  }
  if (channel.type === ChannelType.GuildStageVoice) {
    return toTitleCaseSlug(base, true);
  }
  const isVoice = channel.type === ChannelType.GuildVoice;
  const icon = emoji || pickDefaultEmoji(base, channel.type);
  const formattedBase = toTitleCaseSlug(base, isVoice);
  return `${icon}・${toSerifItalic(formattedBase)}`;
}

// Previous Bold Serif style (kept as !style-serif)
function formatSerifName(channel) {
  const { base } = extractLeadingEmojiAndBase(channel.name);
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
// Voice Category + Channels Setup (!setup-vc) — skips any already present
// ---------------------------------------------------------------------------
const VOICE_CATEGORY_NAME = 'ใ───── ├⊴・VOICE・⊵┤ ─────ไ';

const VOICE_CHANNELS = [
  {
    key: 'pvt generator',
    name: `➕・${toSerifItalic('Pvt Generator')}`,
    type: ChannelType.GuildVoice,
    userLimit: 0,
  },
  {
    key: 'create vc',
    name: `➕・${toSerifItalic('Create VC')}`,
    type: ChannelType.GuildVoice,
    userLimit: 0,
  },
  {
    key: 'hangout club',
    name: `🎮・${toSerifItalic('Hangout Club')}`,
    type: ChannelType.GuildVoice,
    userLimit: 0,
  },
  {
    key: 'music',
    name: `🎵・${toSerifItalic('Music')}`,
    type: ChannelType.GuildVoice,
    userLimit: 99,
  },
  {
    key: 'music',
    name: 'Music',
    type: ChannelType.GuildStageVoice,
    userLimit: 0,
  },
  {
    key: 'afk',
    name: `📕・${toSerifItalic('AFK')}`,
    type: ChannelType.GuildVoice,
    userLimit: 0,
    isAfk: true,
  },
];

async function runSetupVoice(guild) {
  const channels = await guild.channels.fetch();

  let voiceCategory = channels.find(
    (c) =>
      c &&
      c.type === ChannelType.GuildCategory &&
      extractLeadingEmojiAndBase(c.name).base.toLowerCase() === 'voice'
  );

  let categoryCreated = false;
  if (!voiceCategory) {
    voiceCategory = await guild.channels.create({
      name: VOICE_CATEGORY_NAME,
      type: ChannelType.GuildCategory,
      reason: 'Voice category setup via !setup-vc',
    });
    categoryCreated = true;
  }

  let created = 0;
  let skipped = 0;
  const failed = [];

  for (const spec of VOICE_CHANNELS) {
    const exists = channels.find(
      (c) =>
        c &&
        c.type === spec.type &&
        extractLeadingEmojiAndBase(c.name).base.toLowerCase() === spec.key
    );

    if (exists) {
      skipped += 1;
      continue;
    }

    try {
      const options = {
        name: spec.name,
        type: spec.type,
        parent: voiceCategory.id,
        reason: 'Voice channel setup via !setup-vc',
      };

      if (spec.userLimit && spec.type === ChannelType.GuildVoice) {
        options.userLimit = spec.userLimit;
      }

      if (spec.isAfk) {
        options.permissionOverwrites = [
          {
            id: guild.roles.everyone.id,
            deny: [P.Speak, P.Stream, P.UseSoundboard, P.UseExternalSounds],
          },
        ];
      }

      const ch = await guild.channels.create(options);
      if (spec.isAfk) {
        await guild.setAFKChannel(ch.id).catch(() => {});
        await guild.setAFKTimeout(300).catch(() => {});
      }
      created += 1;
      await sleep(500);
    } catch (err) {
      failed.push(`${spec.key} (${err.message})`);
    }
  }

  return { categoryCreated, created, skipped, failed };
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

async function runStyleChannels(guild, formatter) {
  let renamed = 0;
  let skipped = 0;
  const failed = [];

  const channels = await guild.channels.fetch();
  for (const [, channel] of channels) {
    if (!channel || channel.isThread()) continue;
    if (tempVoiceChannels.has(channel.id)) {
      skipped += 1;
      continue;
    }
    const newName = formatter(channel);
    if (channel.name === newName) {
      skipped += 1;
      continue;
    }
    try {
      await channel.setName(newName, 'Channel font styling');
      renamed += 1;
      await sleep(800);
    } catch (err) {
      failed.push(`${channel.name} (${err.message})`);
    }
  }
  return { renamed, skipped, failed };
}

// ---------------------------------------------------------------------------
// Live Join-to-Create Handler (Pvt Generator & Create VC)
// ---------------------------------------------------------------------------
client.on('voiceStateUpdate', async (oldState, newState) => {
  try {
    if (newState.channel && newState.member) {
      const baseName = extractLeadingEmojiAndBase(newState.channel.name).base.toLowerCase();
      const isPvt = baseName === 'pvt generator';
      const isCreate = baseName === 'create vc';

      if (isPvt || isCreate) {
        const guild = newState.guild;
        const member = newState.member;
        const displayName = member.displayName;

        const overwrites = isPvt
          ? [
              { id: guild.roles.everyone.id, deny: [P.Connect] },
              {
                id: member.id,
                allow: [P.Connect, P.ManageChannels, P.MoveMembers, P.MuteMembers],
              },
            ]
          : [
              {
                id: member.id,
                allow: [P.ManageChannels, P.MoveMembers, P.MuteMembers],
              },
            ];

        const vcName = isPvt
          ? `🔒・${displayName}'s VC`
          : `🔊・${displayName}'s VC`;

        const tempVc = await guild.channels.create({
          name: vcName,
          type: ChannelType.GuildVoice,
          parent: newState.channel.parentId,
          permissionOverwrites: overwrites,
          reason: `Temp VC created by ${member.user.tag}`,
        });

        tempVoiceChannels.add(tempVc.id);
        await member.voice.setChannel(tempVc).catch(() => {});
      }
    }

    if (
      oldState.channel &&
      tempVoiceChannels.has(oldState.channel.id) &&
      oldState.channel.members.size === 0
    ) {
      tempVoiceChannels.delete(oldState.channel.id);
      await oldState.channel.delete('Temporary VC is empty').catch(() => {});
    }
  } catch (err) {
    console.error('voiceStateUpdate error:', err.message);
  }
});

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const cmd = message.content.trim().toLowerCase();
  const validCmds = [
    '!setup-all',
    '!setup-roles',
    '!setup-vc',
    '!style-channels',
    '!style-serif',
    '!post-role-info',
  ];
  if (!validCmds.includes(cmd)) return;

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

  if (cmd === '!setup-vc') {
    const status = await message.reply(
      `Setting up Voice channels in **${guild.name}** (skipping existing ones)...`
    );
    const { categoryCreated, created, skipped, failed } = await runSetupVoice(guild);
    return status.edit(
      [
        `Voice setup done!`,
        `• Category: ${categoryCreated ? '**VOICE** created' : 'already existed'}`,
        `• Channels: **${created}** created, **${skipped}** skipped`,
        failed.length ? `• Errors: ${failed.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  if (cmd === '!style-channels' || cmd === '!style-serif') {
    const formatter = cmd === '!style-serif' ? formatSerifName : formatNrzName;
    const status = await message.reply(
      `Styling all categories & channels in **${guild.name}** (Note: Discord limits channel renames to 2 per 10 mins per channel)...`
    );
    const { renamed, skipped, failed } = await runStyleChannels(guild, formatter);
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
      `Setting up **${ROLES.length} roles**, Voice channels, and channel fonts in **${guild.name}**...`
    );
    const rRes = await runSetupRoles(guild);
    const vRes = await runSetupVoice(guild);
    const cRes = await runStyleChannels(guild, formatNrzName);
    return status.edit(
      [
        `All done!`,
        `• Roles: **${rRes.created}** created, **${rRes.skipped}** skipped`,
        `• Voice channels: **${vRes.created}** created, **${vRes.skipped}** skipped`,
        `• Channel styling: **${cRes.renamed}** styled, **${cRes.skipped}** skipped`,
        rRes.failed.length ? `• Role errors: ${rRes.failed.join(', ')}` : '',
        vRes.failed.length ? `• Voice errors: ${vRes.failed.join(', ')}` : '',
        cRes.failed.length ? `• Style errors: ${cRes.failed.join(', ')}` : '',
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
