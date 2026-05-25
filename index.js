const { Client, GatewayIntentBits, Partials, EmbedBuilder, SlashCommandBuilder, REST, Routes } = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1508418782840881172';
const GUILD_ID = '1492290721691078788';

// أضف هنا أيديهات جميع الأشخاص الذين تريدهم أن يتحكموا بالبوت
const ADMIN_IDS = ['1230194133910425622', '1231237257667678341', '1406737434150043790', '1463378261408223325']; 

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

const reactionRoles = new Map();
let lastEmbedMessageId = null;

const commands = [
  new SlashCommandBuilder().setName('create-reaction').setDescription('إنشاء قائمة رياكشن رول')
    .addStringOption(o => o.setName('title').setDescription('عنوان القائمة').setRequired(true))
    .addStringOption(o => o.setName('description').setDescription('وصف القائمة').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('Commands registered');
  } catch (err) { console.error(err); }
})();

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName === 'create-reaction') {
    const embed = new EmbedBuilder()
      .setTitle(interaction.options.getString('title'))
      .setDescription(interaction.options.getString('description'))
      .setColor('#0b0f1a');

    const msg = await interaction.channel.send({ embeds: [embed] });
    lastEmbedMessageId = msg.id;
    await interaction.reply({ content: '✅ تم إنشاء القائمة! الآن أرسل في الشات: الإيموجي-منشن الرول (مثال: 💙-@الهلال)', ephemeral: true });
  }
});

client.on('messageCreate', async message => {
    if (!ADMIN_IDS.includes(message.author.id) || !lastEmbedMessageId) return;
    
    if (message.content.includes('-')) {
        const [emoji, roleMention] = message.content.split('-');
        const roleId = roleMention.replace(/[^0-9]/g, '');
        const emojiId = emoji.match(/\d+/) ? emoji.match(/\d+/)[0] : emoji.trim();
        
        reactionRoles.set(`${lastEmbedMessageId}-${emojiId}`, roleId);
        
        try {
            const msg = await message.channel.messages.fetch(lastEmbedMessageId);
            await msg.react(emojiId);
            await message.delete();
        } catch (e) { console.error(e); }
    }
});

client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id || reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`);
  if (roleId) {
    const member = await reaction.message.guild.members.fetch(user.id);
    await member.roles.add(roleId).catch(console.error);
  }
});

client.on('messageReactionRemove', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id || reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`);
  if (roleId) {
    const member = await reaction.message.guild.members.fetch(user.id);
    await member.roles.remove(roleId).catch(console.error);
  }
});

client.login(TOKEN);