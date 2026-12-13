const http = require('http');
const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits: P,
  EmbedBuilder,
} = require('discord.js');

// ============================================================================
// 1. BUILT-IN HTTP KEEP-ALIVE SERVER (ZERO EXTRA DEPENDENCIES FOR RENDER)
// ============================================================================
const PORT = process.env.PORT || 3000;

http
  .createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', uptime: process.uptime() }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK - Dhayre Server Setup Bot is running');
  })
  .listen(PORT, () => {
    console.log(`Keep-alive server listening on port ${PORT}`);
  });

// ============================================================================
// 2. DISCORD CLIENT
// ============================================================================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Track temporary Join-To-Create voice channel IDs
const tempVoiceChannels = new Set();

// ============================================================================
// 3. UNICODE FONT & STYLE ENGINE
// ============================================================================

// Mathematical Bold Serif (A-Z, a-z, 0-9) for Category Headers & Featured VCs
const BOLD_SERIF_UPPER = 0x1d400; // 𝐀
const BOLD_SERIF_LOWER = 0x1d41a; // 𝐚
const BOLD_SERIF_DIGIT = 0x1d7ce; // 𝟎

function toBoldSerif(str) {
  let out = '';
  for (const ch of str) {
    const code = ch.codePointAt(0);
    if (code >= 65 && code <= 90) {
      out += String.fromCodePoint(BOLD_SERIF_UPPER + (code - 65));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCodePoint(BOLD_SERIF_LOWER + (code - 97));
    } else if (code >= 48 && code <= 57) {
      out += String.fromCodePoint(BOLD_SERIF_DIGIT + (code - 48));
    } else {
      out += ch;
    }
  }
  return out;
}

// Mathematical Serif Italic (A-Z, a-z) for Channel Names
// Note: Unicode has no U+1D455 for italic 'h'; the canonical character is U+210E (ℎ)
const ITALIC_SERIF_UPPER = 0x1d434; // 𝐴
const ITALIC_SERIF_LOWER = 0x1d44e; // 𝑎

function toItalicSerif(str) {
  let out = '';
  for (const ch of str) {
    const code = ch.codePointAt(0);
    if (code >= 65 && code <= 90) {
      out += String.fromCodePoint(ITALIC_SERIF_UPPER + (code - 65));
    } else if (code >= 97 && code <= 122) {
      if (ch === 'h') {
        out += '\u210e'; // ℎ
      } else {
        out += String.fromCodePoint(ITALIC_SERIF_LOWER + (code - 97));
      }
    } else {
      out += ch;
    }
  }
  return out;
}

// Convert fancy Unicode mathematical alphabets back to plain ASCII
function normalizeUnicodeToAscii(str) {
  let out = '';
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp === 0x210e) {
      out += 'h';
    } else if (cp >= 0x1d400 && cp <= 0x1d419) {
      out += String.fromCharCode(65 + (cp - 0x1d400));
    } else if (cp >= 0x1d41a && cp <= 0x1d433) {
      out += String.fromCharCode(97 + (cp - 0x1d41a));
    } else if (cp >= 0x1d434 && cp <= 0x1d44d) {
      out += String.fromCharCode(65 + (cp - 0x1d434));
    } else if (cp >= 0x1d44e && cp <= 0x1d467) {
      out += String.fromCharCode(97 + (cp - 0x1d44e));
    } else if (cp >= 0x1d468 && cp <= 0x1d481) {
      out += String.fromCharCode(65 + (cp - 0x1d468));
    } else if (cp >= 0x1d482 && cp <= 0x1d49b) {
      out += String.fromCharCode(97 + (cp - 0x1d482));
    } else if (cp >= 0x1d5d4 && cp <= 0x1d5ed) {
      out += String.fromCharCode(65 + (cp - 0x1d5d4));
    } else if (cp >= 0x1d5ee && cp <= 0x1d607) {
      out += String.fromCharCode(97 + (cp - 0x1d5ee));
    } else if (cp >= 0x1d7ce && cp <= 0x1d7d7) {
      out += String.fromCharCode(48 + (cp - 0x1d7ce));
    } else {
      out += ch;
    }
  }
  return out.normalize('NFKC');
}

// Strip decorative borders, emojis, separators to get clean comparison key
function stripToPlain(name) {
  let s = normalizeUnicodeToAscii(name);
  // Remove emojis & pictographs
  s = s.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ');
  // Remove decorative border & symbol characters (old & new category styles)
  s = s.replace(/[၇ใไʅʃƪ╭╮꧁꧂├┤⊴⊵⪨⪩⪋⪌⪬⪭◅▻・•·✦✧┊┃│║《》¤─━―—=┌┐⭐]/g, ' ');
  // Remove leading/trailing pipes, dashes, punctuation
  s = s.replace(/\|+/g, ' ');
  s = s.replace(/^[\s\-_.•:]+|[\s\-_.•:]+$/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function canonicalKey(name) {
  return stripToPlain(name).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

// New category style: ၇————— ├⪨ • 𝐕𝐄𝐑𝐈𝐅𝐘 • ⪩┤ —————၇
function formatCategoryName(plainName) {
  const upper = plainName.trim().toUpperCase();
  const styled = toBoldSerif(upper);
  // Adaptive dash count so longer category names fit cleanly on mobile
  const dashes = upper.length >= 11 ? '———' : upper.length >= 8 ? '————' : '—————';
  return `၇${dashes} ├⪨ • ${styled} • ⪩┤ ${dashes}၇`;
}

function toTitleCasePreservingAcronyms(text, isTextChannel = true) {
  const acronyms = new Set(['VC', 'AFK', 'YT', 'PVT', 'PENTA', 'STAFF', 'PRIVATE', 'OP']);
  const sep = isTextChannel ? '-' : ' ';
  return text
    .trim()
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (acronyms.has(upper)) return upper;
      if (/^[0-9]+$/.test(word)) return word;
      if (/^[/(,)]+$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(sep);
}

// Smart emoji picker when restyling existing channels that lack an emoji
function pickEmojiForChannel(plainName, type) {
  const k = plainName.toLowerCase();
  if (k.includes('announce')) return '📣';
  if (k.includes('owner')) return '👑';
  if (k.includes('rule')) return '📝';
  if (k.includes('welcome')) return '🥷';
  if (k.includes('yt') || k.includes('youtube')) return '📢';
  if (k.includes('kick') || k.includes('alert')) return '📌';
  if (k.includes('giveaway')) return '🎁';
  if (k.includes('donat')) return '🏦';
  if (k.includes('boost')) return '💎';
  if (k.includes('birth')) return '🎂';
  if (k.includes('general') || k.includes('chat')) return '💬';
  if (k.includes('media') || k.includes('photo')) return '📸';
  if (k.includes('level') || k.includes('rank')) return '🏅';
  if (k.includes('bot') || k.includes('command')) return '🍨';
  if (k.includes('private') || k.includes('only')) return '🔒';
  if (k.includes('live') || k.includes('friend')) return '🔊';
  if (k.includes('gaming') || k.includes('game')) return '🎮';
  if (k.includes('solo') || k.includes('duo') || k.includes('trio') || k.includes('squad') || k.includes('penta')) return '🎧';
  if (k.includes('join') || k.includes('create') || k.includes('generator')) return '➕';
  if (k.includes('music') || k.includes('bella') || k.includes('argo')) return '🎶';
  if (k.includes('afk')) return '📕';
  if (k.includes('movie')) return '🎬';
  if (k.includes('casino')) return '🎰';
  if (k.includes('owo')) return '🪙';
  if (k.includes('staff')) return '🏝️';
  if (k.includes('log') || k.includes('mod') || k.includes('setup') || k.includes('automod')) return '✦';
  return type === ChannelType.GuildVoice ? '🔊' : '✦';
}

function extractLeadingEmoji(rawName) {
  const match = rawName.match(/^[\s✦]*(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u);
  if (match) return match[1];
  if (rawName.trim().startsWith('✦')) return '✦';
  return null;
}

function formatChannelName(emoji, displayName, styleMode = 'italic') {
  if (styleMode === 'ornate-bold') {
    return `${emoji}・꧁✦ ${toBoldSerif(displayName)} ✦꧂`;
  }
  if (styleMode === 'ornate-italic') {
    return `${emoji}・꧁✦ ${toItalicSerif(displayName)} ✦꧂`;
  }
  return `${emoji}・${toItalicSerif(displayName)}`;
}

// Channels that bots rely on by exact plain name (never rename these)
const PROTECTED_CHANNEL_KEYS = new Set(['birthdaydata']);

// ============================================================================
// 4. 34-ROLE HIERARCHY (EXACT DADDYCALLING STRUCTURE + VC MOD, DHAYRE BRANDED)
// ============================================================================
const PERM_SETS = {
  ADMIN: [P.Administrator],
  HEAD_MGMT: [
    P.ManageGuild, P.ManageRoles, P.ManageChannels, P.ViewAuditLog,
    P.BanMembers, P.KickMembers, P.ModerateMembers, P.ManageMessages,
    P.ManageNicknames, P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ManageEvents,
  ],
  MGMT: [
    P.ManageRoles, P.ViewAuditLog, P.BanMembers, P.KickMembers,
    P.ModerateMembers, P.ManageMessages, P.ManageNicknames,
    P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ManageEvents,
  ],
  DEV: [
    P.ManageGuild, P.ManageChannels, P.ManageRoles, P.ManageWebhooks,
    P.ViewAuditLog, P.ManageMessages,
  ],
  HEAD_ADMIN: [
    P.ManageChannels, P.ManageRoles, P.ViewAuditLog, P.BanMembers,
    P.KickMembers, P.ModerateMembers, P.ManageMessages, P.ManageNicknames,
    P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ManageEvents,
  ],
  STAFF_ADMIN: [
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
    P.MuteMembers, P.DeafenMembers, P.MoveMembers, P.ModerateMembers, P.PrioritySpeaker,
  ],
  LEAD_CREW: [
    P.ModerateMembers, P.ManageMessages, P.ManageNicknames, P.MuteMembers, P.MoveMembers,
  ],
  CREW: [
    P.ModerateMembers, P.ManageMessages, P.MuteMembers, P.MoveMembers,
  ],
  HELPER: [P.ModerateMembers, P.ManageMessages],
  EVENT_HOST: [
    P.ManageEvents, P.MoveMembers, P.MuteMembers,
    P.ChangeNickname, P.AttachFiles, P.EmbedLinks,
  ],
  PERK: [
    P.ChangeNickname, P.AttachFiles, P.EmbedLinks,
    P.UseExternalEmojis, P.UseExternalStickers,
  ],
  VERIFIED: [P.ChangeNickname, P.AttachFiles, P.EmbedLinks],
  COSMETIC: [],
};

// Ordered top-to-bottom in hierarchy
const ROLES_CONFIG = [
  { name: 'SABKA MALIK 1', color: '#FF8C00', hoist: true, perms: PERM_SETS.ADMIN, tier: 'owner' },
  { name: 'OWNER', color: '#FFFFFF', hoist: true, perms: PERM_SETS.ADMIN, tier: 'owner' },
  { name: 'MASTERMIND', color: '#5865F2', hoist: true, perms: PERM_SETS.ADMIN, tier: 'owner' },
  { name: 'HEAD MANAGEMENT', color: '#E11D48', hoist: true, perms: PERM_SETS.HEAD_MGMT, tier: 'staff' },
  { name: 'MANAGEMENT', color: '#4C1D95', hoist: true, perms: PERM_SETS.MGMT, tier: 'staff' },
  { name: 'DEVELOPER', color: '#6366F1', hoist: true, perms: PERM_SETS.DEV, tier: 'staff' },
  { name: 'HEAD ADMIN', color: '#7C3AED', hoist: true, perms: PERM_SETS.HEAD_ADMIN, tier: 'staff' },
  { name: 'ADMIN', color: '#5865F2', hoist: true, perms: PERM_SETS.STAFF_ADMIN, tier: 'staff' },
  { name: 'SUPERIOR', color: '#FDE68A', hoist: true, perms: PERM_SETS.SUPERIOR, tier: 'staff' },
  { name: 'HEAD BOY', color: '#F43F5E', hoist: true, perms: PERM_SETS.MOD, tier: 'staff' },
  { name: 'HEAD GIRL', color: '#EC4899', hoist: true, perms: PERM_SETS.MOD, tier: 'staff' },
  { name: 'MOD', color: '#FACC15', hoist: true, perms: PERM_SETS.MOD, tier: 'staff' },
  { name: 'GIRL MOD', color: '#DB2777', hoist: true, perms: PERM_SETS.MOD, tier: 'staff' },
  { name: 'VC MOD', color: '#14B8A6', hoist: true, perms: PERM_SETS.VC_MOD, tier: 'staff' },
  { name: 'LEAD CREW', color: '#22C55E', hoist: true, perms: PERM_SETS.LEAD_CREW, tier: 'staff' },
  { name: 'GIRL LEAD CREW', color: '#F43F5E', hoist: true, perms: PERM_SETS.LEAD_CREW, tier: 'staff' },
  { name: 'CREW', color: '#3B82F6', hoist: true, perms: PERM_SETS.CREW, tier: 'staff' },
  { name: 'GIRL CREW', color: '#D946EF', hoist: true, perms: PERM_SETS.CREW, tier: 'staff' },
  { name: 'TRIAL CREW', color: '#FB7185', hoist: true, perms: PERM_SETS.HELPER, tier: 'staff' },
  { name: 'HELPER', color: '#A855F7', hoist: true, perms: PERM_SETS.HELPER, tier: 'staff' },
  { name: "The Close One's", color: '#FACC15', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: 'VIP', color: '#1F2937', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: 'Special Guest', color: '#4ADE80', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: "YOUTUBE CREATOR'S", color: '#FF0000', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: "INSTA CREATOR'S", color: '#F472B6', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: 'Event Host', color: '#EC4899', hoist: true, perms: PERM_SETS.EVENT_HOST, tier: 'vip' },
  { name: 'ARTIST', color: '#A855F7', hoist: true, perms: PERM_SETS.PERK, tier: 'member' },
  { name: 'FOREIGNER', color: '#38BDF8', hoist: false, perms: PERM_SETS.COSMETIC, tier: 'member' },
  { name: 'MARATHA', color: '#F97316', hoist: false, perms: PERM_SETS.COSMETIC, tier: 'member' },
  { name: 'HOMIES', color: '#7F1D1D', hoist: true, perms: PERM_SETS.PERK, tier: 'vip' },
  { name: "OG's", color: '#E5E7EB', hoist: true, perms: PERM_SETS.PERK, tier: 'member' },
  { name: "Active Member's", color: '#22D3EE', hoist: false, perms: PERM_SETS.PERK, tier: 'member' },
  { name: 'HAWTIES', color: '#E11D48', hoist: false, perms: PERM_SETS.VERIFIED, tier: 'member' },
  { name: '𝓥𝓮𝓻𝓲𝓯𝓲𝓮𝓭 𝓒𝓾𝓽𝓲𝓮𝓼', color: '#F472B6', hoist: false, perms: PERM_SETS.VERIFIED, tier: 'member' },
];

// ============================================================================
// 5. SERVER CHANNEL BLUEPRINT
// ============================================================================
function buildServerBlueprint(ownerLabel = 'OWNER') {
  const cleanOwner = ownerLabel.trim().toUpperCase();
  const titleOwner =
    cleanOwner.charAt(0).toUpperCase() + cleanOwner.slice(1).toLowerCase();

  return [
    {
      name: 'GATEWAY',
      access: 'readonly',
      channels: [
        { emoji: '📣', name: 'Announcement', type: 'announcement' },
        { emoji: '👑', name: 'About-Owner', type: 'text' },
        { emoji: '📝', name: 'Rules', type: 'text' },
        { emoji: '🥷', name: 'Welcome', type: 'text' },
      ],
    },
    {
      name: 'NOTIFY',
      access: 'readonly',
      channels: [
        { emoji: '📢', name: 'Yt-Updates', type: 'announcement' },
        { emoji: '📌', name: 'Kick-Alerts', type: 'announcement' },
        { emoji: '🎁', name: 'Giveaway', type: 'text' },
        { emoji: '🏦', name: 'Donations', type: 'text', privateStaff: true },
        { emoji: '💎', name: 'Boosters', type: 'text' },
        { emoji: '🎂', name: 'Birthdays', type: 'text' },
      ],
    },
    {
      name: 'CHIT CHAT',
      access: 'public',
      channels: [
        { emoji: '💬', name: 'General-Chat', type: 'text' },
        { emoji: '📸', name: 'Media', type: 'text' },
        { emoji: '🏅', name: 'Level-Up', type: 'text' },
        { emoji: '🍨', name: 'Bot-Commands', type: 'text' },
      ],
    },
    {
      name: 'MEMBERS AREA',
      access: 'members',
      channels: [
        { emoji: '💬', name: 'Members-Chat-Yt', type: 'text' },
        { emoji: '🔒', name: "Member's Only Private Channel", type: 'voice' },
      ],
    },
    {
      name: `${cleanOwner} PVT`,
      access: 'owner',
      channels: [
        { emoji: '🔊', name: 'Friends VC', type: 'voice', styleMode: 'ornate-bold' },
        { emoji: '🔊', name: `${titleOwner} Live`, type: 'voice', styleMode: 'ornate-italic' },
        { emoji: '🔒', name: 'PRIVATE VC', type: 'voice' },
      ],
    },
    {
      name: 'PRIVATE ZONE',
      access: 'public',
      channels: [
        { emoji: '💬', name: 'General VC', type: 'voice', userLimit: 69 },
        { emoji: '🎮', name: 'Gaming VC', type: 'voice', userLimit: 69 },
        { emoji: '🎧', name: 'Solo VC', type: 'voice', userLimit: 1 },
        { emoji: '🎧', name: 'Duo', type: 'voice', userLimit: 2 },
        { emoji: '🎧', name: 'Duo 2', type: 'voice', userLimit: 2 },
        { emoji: '🎧', name: 'Trio', type: 'voice', userLimit: 3 },
        { emoji: '🎧', name: 'Trio 2', type: 'voice', userLimit: 3 },
        { emoji: '🎧', name: 'Squad', type: 'voice', userLimit: 4 },
        { emoji: '🎧', name: 'Squad 2', type: 'voice', userLimit: 4 },
        { emoji: '🎧', name: 'PENTA VC', type: 'voice', userLimit: 5 },
        { emoji: '➕', name: 'Join To Create', type: 'voice', isJtc: true },
      ],
    },
    {
      name: 'MUSIC-ZONE',
      access: 'public',
      channels: [
        { emoji: '🎶', name: 'Music-Cmnd', type: 'text' },
        { emoji: '🎶', name: 'BellA (/)', type: 'voice' },
        { emoji: '🎶', name: 'Argo (,)', type: 'voice' },
      ],
    },
    {
      name: 'CHILL ZONE',
      access: 'public',
      channels: [
        { emoji: '📕', name: 'AFK', type: 'voice', isAfk: true },
        { emoji: '🎬', name: 'Movies', type: 'voice' },
      ],
    },
    {
      name: 'GAMES',
      access: 'public',
      channels: [
        { emoji: '🎰', name: 'Casino', type: 'text' },
        { emoji: '🪙', name: 'Owo', type: 'text' },
      ],
    },
    {
      name: 'STAFF AREA',
      access: 'staff',
      channels: [
        { emoji: '🏝️', name: 'Staff-Announcement', type: 'text' },
        { emoji: '🏝️', name: 'Staff-Chat', type: 'text' },
        { emoji: '🏝️', name: 'STAFF VC', type: 'voice', userLimit: 15 },
      ],
    },
    {
      name: 'LOGS',
      access: 'staff',
      channels: [
        { emoji: '✦', name: 'Modlogs', type: 'text' },
        { emoji: '✦', name: 'Setup', type: 'text' },
        { emoji: '✦', name: 'Prismo-Logs', type: 'text' },
        { emoji: '✦', name: 'Moderator-Only', type: 'text' },
        { emoji: '✦', name: 'Automod-Logs', type: 'text' },
      ],
    },
  ];
}

// ============================================================================
// 6. CORE SETUP FUNCTIONS
// ============================================================================

async function runSetupRoles(guild) {
  await guild.roles.fetch();
  let created = 0;
  let skipped = 0;

  // Create from bottom to top so role hierarchy stacks cleanly
  const reversed = [...ROLES_CONFIG].reverse();
  for (const cfg of reversed) {
    const existing = guild.roles.cache.find(
      (r) => r.name.toLowerCase() === cfg.name.toLowerCase()
    );
    if (existing) {
      skipped++;
      continue;
    }
    try {
      await guild.roles.create({
        name: cfg.name,
        color: cfg.color,
        hoist: cfg.hoist,
        permissions: cfg.perms,
        reason: 'Dhayre Setup Bot - Automatic Role Setup',
      });
      created++;
      await delay(350);
    } catch (err) {
      console.error(`Failed creating role ${cfg.name}:`, err.message);
    }
  }

  return { created, skipped, total: ROLES_CONFIG.length };
}

function buildPermissionOverwrites(guild, access) {
  const everyoneId = guild.roles.everyone.id;
  const botId = guild.members.me?.id;

  const findRoleIdsByTiers = (tiers) => {
    const targetNames = new Set(
      ROLES_CONFIG.filter((r) => tiers.includes(r.tier)).map((r) => r.name.toLowerCase())
    );
    return guild.roles.cache
      .filter((r) => targetNames.has(r.name.toLowerCase()))
      .map((r) => r.id);
  };

  const overwrites = [];

  if (access === 'readonly') {
    overwrites.push({
      id: everyoneId,
      allow: [P.ViewChannel, P.ReadMessageHistory, P.AddReactions],
      deny: [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads],
    });
    for (const rid of findRoleIdsByTiers(['owner', 'staff'])) {
      overwrites.push({ id: rid, allow: [P.ViewChannel, P.SendMessages] });
    }
  } else if (access === 'staff') {
    overwrites.push({ id: everyoneId, deny: [P.ViewChannel] });
    for (const rid of findRoleIdsByTiers(['owner', 'staff'])) {
      overwrites.push({
        id: rid,
        allow: [P.ViewChannel, P.SendMessages, P.Connect, P.Speak],
      });
    }
  } else if (access === 'members') {
    overwrites.push({ id: everyoneId, deny: [P.ViewChannel] });
    for (const rid of findRoleIdsByTiers(['owner', 'staff', 'vip'])) {
      overwrites.push({
        id: rid,
        allow: [P.ViewChannel, P.SendMessages, P.Connect, P.Speak],
      });
    }
  } else if (access === 'owner') {
    overwrites.push({ id: everyoneId, deny: [P.ViewChannel] });
    for (const rid of findRoleIdsByTiers(['owner'])) {
      overwrites.push({
        id: rid,
        allow: [P.ViewChannel, P.SendMessages, P.Connect, P.Speak],
      });
    }
    const closeOnes = guild.roles.cache.find(
      (r) => r.name.toLowerCase() === "the close one's"
    );
    if (closeOnes) {
      overwrites.push({
        id: closeOnes.id,
        allow: [P.ViewChannel, P.Connect, P.Speak],
      });
    }
  }

  if (botId && overwrites.length > 0) {
    overwrites.push({
      id: botId,
      allow: [P.ViewChannel, P.SendMessages, P.ManageChannels, P.Connect, P.MoveMembers],
    });
  }

  return overwrites;
}

async function runSetupChannels(guild, ownerLabel = 'OWNER') {
  await guild.roles.fetch();
  await guild.channels.fetch();

  const isCommunity = guild.features.includes('COMMUNITY');
  const blueprint = buildServerBlueprint(ownerLabel);

  let categoriesCreated = 0;
  let channelsCreated = 0;
  let skipped = 0;

  for (const catSpec of blueprint) {
    const formattedCatName = formatCategoryName(catSpec.name);
    const catKey = canonicalKey(catSpec.name);

    let category = guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildCategory && canonicalKey(c.name) === catKey
    );

    if (!category) {
      try {
        category = await guild.channels.create({
          name: formattedCatName,
          type: ChannelType.GuildCategory,
          permissionOverwrites: buildPermissionOverwrites(guild, catSpec.access),
          reason: 'Dhayre Setup Bot - Category Setup',
        });
        categoriesCreated++;
        await delay(400);
      } catch (err) {
        console.error(`Failed creating category ${catSpec.name}:`, err.message);
        continue;
      }
    } else {
      skipped++;
      if (category.name !== formattedCatName) {
        await category.setName(formattedCatName).catch(() => {});
        await delay(350);
      }
    }

    for (const chSpec of catSpec.channels) {
      const formattedChName = formatChannelName(
        chSpec.emoji,
        chSpec.name,
        chSpec.styleMode || 'italic'
      );
      const chKey = canonicalKey(chSpec.name);
      const discordType =
        chSpec.type === 'voice'
          ? ChannelType.GuildVoice
          : chSpec.type === 'announcement' && isCommunity
            ? ChannelType.GuildAnnouncement
            : ChannelType.GuildText;

      const existing = guild.channels.cache.find(
        (c) =>
          c.parentId === category.id &&
          canonicalKey(c.name) === chKey &&
          ((chSpec.type === 'voice') === (c.type === ChannelType.GuildVoice))
      );

      if (existing) {
        skipped++;
        if (existing.name !== formattedChName) {
          await existing.setName(formattedChName).catch(() => {});
          await delay(350);
        }
        continue;
      }

      try {
        const createOpts = {
          name: formattedChName,
          type: discordType,
          parent: category.id,
          reason: 'Dhayre Setup Bot - Channel Setup',
        };

        if (chSpec.userLimit) {
          createOpts.userLimit = chSpec.userLimit;
        }

        if (chSpec.privateStaff) {
          createOpts.permissionOverwrites = buildPermissionOverwrites(guild, 'staff');
        } else if (chSpec.isAfk) {
          createOpts.permissionOverwrites = [
            {
              id: guild.roles.everyone.id,
              allow: [P.ViewChannel, P.Connect],
              deny: [P.Speak, P.Stream, P.UseVAD],
            },
          ];
        }

        const createdCh = await guild.channels.create(createOpts);
        channelsCreated++;

        if (chSpec.isAfk) {
          await guild.setAFKChannel(createdCh.id).catch(() => {});
          await guild.setAFKTimeout(300).catch(() => {});
        }

        await delay(400);
      } catch (err) {
        console.error(`Failed creating channel ${chSpec.name}:`, err.message);
      }
    }
  }

  return { categoriesCreated, channelsCreated, skipped };
}

// Style ONLY categories (leaves all text, voice, announcement & stage channels untouched)
async function runStyleCategories(guild) {
  await guild.channels.fetch();
  let renamed = 0;
  let skipped = 0;
  let failed = 0;

  for (const [, channel] of guild.channels.cache) {
    if (channel.type !== ChannelType.GuildCategory) {
      continue;
    }

    const plain = stripToPlain(channel.name);
    if (!plain) {
      skipped++;
      continue;
    }

    const targetName = formatCategoryName(plain);

    if (channel.name === targetName) {
      skipped++;
      continue;
    }

    try {
      await channel.setName(targetName, 'Dhayre Setup Bot - Category Styling');
      renamed++;
      await delay(500);
    } catch (err) {
      failed++;
      console.error(`Could not rename category ${channel.name}:`, err.message);
    }
  }

  return { renamed, skipped, failed };
}

async function runStyleChannels(guild) {
  await guild.channels.fetch();
  let renamed = 0;
  let skipped = 0;
  let failed = 0;

  for (const [, channel] of guild.channels.cache) {
    if (
      channel.type !== ChannelType.GuildCategory &&
      channel.type !== ChannelType.GuildText &&
      channel.type !== ChannelType.GuildVoice &&
      channel.type !== ChannelType.GuildAnnouncement &&
      channel.type !== ChannelType.GuildStageVoice
    ) {
      continue;
    }

    const plain = stripToPlain(channel.name);
    const key = canonicalKey(channel.name);

    if (!plain || PROTECTED_CHANNEL_KEYS.has(key)) {
      skipped++;
      continue;
    }

    let targetName;
    if (channel.type === ChannelType.GuildCategory) {
      targetName = formatCategoryName(plain);
    } else {
      const isText =
        channel.type === ChannelType.GuildText ||
        channel.type === ChannelType.GuildAnnouncement;
      const emoji = extractLeadingEmoji(channel.name) || pickEmojiForChannel(plain, channel.type);
      const cleanTitle = toTitleCasePreservingAcronyms(plain, isText);

      // Keep ornate flourish style on Friends VC and Live VC inside PVT categories
      const parentPlain = channel.parent ? stripToPlain(channel.parent.name) : '';
      if (/\bPVT\b/i.test(parentPlain) && /friends\s*vc/i.test(plain)) {
        targetName = formatChannelName('🔊', 'Friends VC', 'ornate-bold');
      } else if (/\bPVT\b/i.test(parentPlain) && /\blive\b/i.test(plain)) {
        targetName = formatChannelName('🔊', cleanTitle, 'ornate-italic');
      } else {
        targetName = formatChannelName(emoji, cleanTitle, 'italic');
      }
    }

    if (channel.name === targetName) {
      skipped++;
      continue;
    }

    try {
      await channel.setName(targetName, 'Dhayre Setup Bot - Channel Styling');
      renamed++;
      await delay(500);
    } catch (err) {
      failed++;
      console.error(`Could not rename ${channel.name}:`, err.message);
    }
  }

  return { renamed, skipped, failed };
}

// ============================================================================
// 7. ROLE INFO POSTER (DHAYRE BRANDED, AUTO-CHUNKED UNDER 2000 CHARS)
// ============================================================================
const ROLE_INFO_BLOCKS = [
  `## 👑 **SERVER ROLE INFORMATION — DHAYRE COMMUNITY**\n\n` +
    `🔸 **SABKA MALIK 1** — Exclusive top role reserved for **Dhayre**.\n` +
    `🔸 **OWNER** — Server Owners & core founders of **Dhayre**.\n` +
    `🔸 **MASTERMIND** — Core strategist & co-lead with full admin control.\n` +
    `🔸 **HEAD MANAGEMENT** — Leads server management, staff structure & events.\n` +
    `🔸 **MANAGEMENT** — Oversees staff operations, roles & community events.\n` +
    `🔸 **DEVELOPER** — Bot, automation & technical setup team.\n` +
    `🔸 **HEAD ADMIN** — Senior administrators managing channels & moderation.\n` +
    `🔸 **ADMIN** — Server administrators handling escalations & safety.\n` +
    `🔸 **SUPERIOR** — Senior moderation authority across text & voice.`,

  `### 🛡️ **MODERATION & CREW**\n` +
    `🔹 **HEAD BOY / HEAD GIRL** — Leads the moderation & crew teams.\n` +
    `🔹 **MOD / GIRL MOD** — Moderates chats, handles timeouts, kicks & reports.\n` +
    `🔹 **VC MOD** — Dedicated voice channel moderators keeping VCs clean & fun.\n` +
    `🔹 **LEAD CREW / GIRL LEAD CREW** — Senior crew guiding helpers & daily chat.\n` +
    `🔹 **CREW / GIRL CREW** — Active community crew assisting members.\n` +
    `🔹 **TRIAL CREW** — Newly inducted crew members on trial.\n` +
    `🔹 **HELPER** — Friendly community helpers answering member questions.`,

  `### 🌟 **VIP, CREATORS & COMMUNITY ROLES**\n` +
    `✨ **The Close One's** — Closest friends & inner circle of **Dhayre**.\n` +
    `✨ **VIP** — Special supporters & VIP community members.\n` +
    `✨ **Special Guest** — Invited creators, streamers & special guests.\n` +
    `✨ **YOUTUBE CREATOR'S / INSTA CREATOR'S** — Verified content creators.\n` +
    `✨ **Event Host** — Hosts tournaments, customs & community events.\n` +
    `✨ **ARTIST** — Designers, editors & creative artists.\n` +
    `✨ **HOMIES** — Trusted long-time friends of **Dhayre**.\n` +
    `✨ **OG's** — Original day-one members of the server.\n` +
    `✨ **Active Member's** — Most active supporters in **Dhayre**'s server.\n` +
    `✨ **FOREIGNER / MARATHA** — Special community identity badges.\n` +
    `✨ **HAWTIES** — Voice-verified female members.\n` +
    `✨ **𝓥𝓮𝓻𝓲𝓯𝓲𝓮𝓭 𝓒𝓾𝓽𝓲𝓮𝓼** — Face-verified female members.`,
];

// ============================================================================
// 8. LIVE JOIN-TO-CREATE VOICE CHANNEL HANDLER
// ============================================================================
client.on('voiceStateUpdate', async (oldState, newState) => {
  try {
    // 1) User joined a Join-To-Create trigger VC
    if (newState.channel && newState.channelId !== oldState.channelId) {
      const key = canonicalKey(newState.channel.name);
      if (key === 'jointocreate' || key === 'createvc' || key === 'pvtgenerator') {
        const guild = newState.guild;
        const member = newState.member;
        const isPrivate = key === 'pvtgenerator';
        const displayName = member.displayName.slice(0, 20);
        const tempName = formatChannelName(isPrivate ? '🔒' : '🔊', `${displayName}'s VC`, 'italic');

        const overwrites = [
          {
            id: member.id,
            allow: [P.ViewChannel, P.Connect, P.Speak, P.ManageChannels, P.MoveMembers],
          },
        ];
        if (isPrivate) {
          overwrites.push({
            id: guild.roles.everyone.id,
            deny: [P.Connect],
          });
        }

        const tempChannel = await guild.channels.create({
          name: tempName,
          type: ChannelType.GuildVoice,
          parent: newState.channel.parentId,
          permissionOverwrites: overwrites,
          reason: 'Join To Create temporary VC',
        });

        tempVoiceChannels.add(tempChannel.id);
        await member.voice.setChannel(tempChannel).catch(() => {});
      }
    }

    // 2) Clean up empty temporary VCs
    if (oldState.channel && tempVoiceChannels.has(oldState.channelId)) {
      if (oldState.channel.members.size === 0) {
        tempVoiceChannels.delete(oldState.channelId);
        await oldState.channel.delete('Temporary VC empty').catch(() => {});
      }
    }
  } catch (err) {
    console.error('Join-To-Create error:', err.message);
  }
});

// ============================================================================
// 9. COMMAND ROUTER (SERVER OWNER OR ADMINISTRATOR)
// ============================================================================
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith('!')) return;

  const args = message.content.trim().split(/\s+/);
  const cmd = args.shift().toLowerCase();

  const validCommands = new Set([
    '!setup-all',
    '!setup-roles',
    '!setup-channels',
    '!style-categories',
    '!style-channels',
    '!post-role-info',
    '!help-setup',
  ]);
  if (!validCommands.has(cmd)) return;

  const isAuthorized =
    message.author.id === message.guild.ownerId ||
    message.member?.permissions.has(P.Administrator);

  if (!isAuthorized) {
    return message.reply('❌ Only the **Server Owner** or an **Administrator** can run setup commands.');
  }

  const ownerLabel = args.join(' ').trim() || 'OWNER';

  if (cmd === '!help-setup') {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('⚙️ Dhayre Server Setup Bot — Commands')
      .setDescription(
        [
          '`!style-categories` — Restyles **only categories** into `၇————— ├⪨ • 𝐓𝐄𝐗𝐓 • ⪩┤ —————၇` without touching any channels.',
          '`!setup-all [Name]` — Full new-server setup: creates all **34 roles**, all **11 categories & 39 channels**, sets permissions/VC limits/AFK/Join-To-Create, and styles existing channels.',
          '`!setup-roles` — Creates all 34 roles (skips existing ones).',
          '`!setup-channels [Name]` — Creates all categories & channels (skips existing ones).',
          '`!style-channels` — Restyles all existing categories & channels.',
          '`!post-role-info` — Posts the Dhayre role info guide in this channel.',
          '',
          '*Tip: Pass a name like `!setup-all Dhayre` to customize the `OWNER PVT` & `Owner Live` channels!*',
        ].join('\n')
      );
    return message.reply({ embeds: [embed] });
  }

  if (cmd === '!style-categories') {
    const status = await message.reply(
      '⏳ Styling **categories only** into `၇————— ├⪨ • 𝐓𝐄𝐗𝐓 • ⪩┤ —————၇` (channels will not be touched)...'
    );
    const res = await runStyleCategories(message.guild);
    return status.edit(
      `✅ **Categories Styled!** Renamed: **${res.renamed}** | Already matched/skipped: **${res.skipped}**` +
        (res.failed > 0
          ? ` | Rate-limited/failed: **${res.failed}** *(wait ~10 min for Discord's rename limit and run \`!style-categories\` again)*`
          : '')
    );
  }

  if (cmd === '!setup-roles') {
    const status = await message.reply('⏳ Setting up all **34 roles**... (skipping existing ones)');
    const res = await runSetupRoles(message.guild);
    return status.edit(
      `✅ **Roles Ready!** Created: **${res.created}** | Skipped (already existed): **${res.skipped}**`
    );
  }

  if (cmd === '!setup-channels') {
    const status = await message.reply(
      `⏳ Setting up all categories & channels with **${ownerLabel.toUpperCase()} PVT** styling...`
    );
    const res = await runSetupChannels(message.guild, ownerLabel);
    return status.edit(
      `✅ **Channels Ready!** Categories created: **${res.categoriesCreated}** | Channels created: **${res.channelsCreated}** | Skipped: **${res.skipped}**`
    );
  }

  if (cmd === '!style-channels') {
    const status = await message.reply('⏳ Styling all categories & channels...');
    const res = await runStyleChannels(message.guild);
    return status.edit(
      `✅ **Styling Done!** Renamed: **${res.renamed}** | Already matched/skipped: **${res.skipped}**` +
        (res.failed > 0
          ? ` | Rate-limited/failed: **${res.failed}** *(wait ~10 min for Discord's rename limit and run \`!style-channels\` again)*`
          : '')
    );
  }

  if (cmd === '!setup-all') {
    const status = await message.reply(
      `🚀 **Starting Full New-Server Setup...**\n1/3 Creating 34 roles...\n*(This takes ~35–45 seconds to respect Discord rate limits)*`
    );
    const roleRes = await runSetupRoles(message.guild);

    await status
      .edit(
        `🚀 **Full Server Setup**\n✅ 1/3 Roles: **${roleRes.created}** created, **${roleRes.skipped}** skipped\n⏳ 2/3 Creating categories & channels (**${ownerLabel.toUpperCase()} PVT**)...`
      )
      .catch(() => {});
    const chRes = await runSetupChannels(message.guild, ownerLabel);

    await status
      .edit(
        `🚀 **Full Server Setup**\n✅ 1/3 Roles: **${roleRes.created}** created, **${roleRes.skipped}** skipped\n✅ 2/3 Channels: **${chRes.categoriesCreated}** categories & **${chRes.channelsCreated}** channels created\n⏳ 3/3 Styling any remaining existing channels...`
      )
      .catch(() => {});
    const styleRes = await runStyleChannels(message.guild);

    return status
      .edit(
        [
          '🎉 **Full Server Setup Complete!**',
          `• **Roles:** ${roleRes.created} created, ${roleRes.skipped} skipped`,
          `• **Categories & Channels:** ${chRes.categoriesCreated} categories, ${chRes.channelsCreated} channels created (${chRes.skipped} skipped)`,
          `• **Existing Channels Styled:** ${styleRes.renamed} renamed, ${styleRes.skipped} skipped`,
          '',
          '👉 Next: Run `!post-role-info` inside your Rules/Info channel if you want the role list posted!',
        ].join('\n')
      )
      .catch(() => {});
  }

  if (cmd === '!post-role-info') {
    for (const block of ROLE_INFO_BLOCKS) {
      await message.channel.send(block);
      await delay(300);
    }
    return;
  }
});

// ============================================================================
// 10. LOGIN
// ============================================================================
client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag} — ready in ${client.guilds.cache.size} server(s).`);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('ERROR: DISCORD_TOKEN environment variable is not set.');
  process.exit(1);
}

client.login(token);
