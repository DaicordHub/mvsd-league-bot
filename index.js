const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  REST,
  Routes,
  SlashCommandBuilder
} = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const games = new Map();

const commands = [
  new SlashCommandBuilder()
    .setName('hostgame')
    .setDescription('Host a 2v2 war game')
].map(command => command.toJSON());

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );
    console.log('Slash command registered.');
  } catch (error) {
    console.error(error);
  }
});

client.on('interactionCreate', async interaction => {

  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'hostgame') {

      const gameId = Math.random().toString(36).substring(2, 8);

      games.set(gameId, {
        host: interaction.user.id,
        players: [],
        maxPlayers: 4
      });

      const embed = new EmbedBuilder()
        .setTitle('War Game (2v2)')
        .setDescription(`
Host: <@${interaction.user.id}>

Players: 0/4
Slots Available: 4

Game ID: ${gameId}
        `)
        .setColor(0x5865F2);

      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId(`join_${gameId}`)
            .setLabel('Join Game')
            .setStyle(ButtonStyle.Primary)
        );

      await interaction.reply({
        embeds: [embed],
        components: [row]
      });
    }
  }

  if (interaction.isButton()) {

    if (interaction.customId.startsWith('join_')) {

      const gameId = interaction.customId.split('_')[1];
      const game = games.get(gameId);

      if (!game) return;

      if (game.players.includes(interaction.user.id)) {
        return interaction.reply({
          content: "You already joined.",
          ephemeral: true
        });
      }

      if (game.players.length >= game.maxPlayers) {
        return interaction.reply({
          content: "Game is full.",
          ephemeral: true
        });
      }

      game.players.push(interaction.user.id);

      const playersList = game.players.map(id => `<@${id}>`).join("\n");

      const embed = new EmbedBuilder()
        .setTitle('War Game (2v2)')
        .setDescription(`
Host: <@${game.host}>

Players (${game.players.length}/4):
${playersList}

Slots Available: ${4 - game.players.length}

Game ID: ${gameId}
        `)
        .setColor(game.players.length === 4 ? 0xFF0000 : 0x5865F2);

      await interaction.update({
        embeds: [embed]
      });
    }
  }
});

client.login(process.env.TOKEN);
