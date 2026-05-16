const express = require("express");
const { exec } = require("child_process");
const bonjour = require("bonjour")();
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = 10000;

const COMMANDS_FILE = path.join(__dirname, "commands.json");

let userCommands = [];
if (fs.existsSync(COMMANDS_FILE)) {
  userCommands = JSON.parse(fs.readFileSync(COMMANDS_FILE, "utf8"));
}

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, PUT");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.use(express.static("www"));

app.get("/check-server", (req, res) => {
  res.sendStatus(200);
});

app.get("/commands", (req, res) => {
  res.json(userCommands);
});

app.post("/commands", (req, res) => {
  const { name, command, type } = req.body;
  if (!name || !command) {
    return res.status(400).json({ error: "Укажите имя и команду" });
  }

  const newCommand = {
    id: Date.now().toString(),
    name: name,
    command: command,
    type: type || "cmd",
  };

  userCommands.push(newCommand);
  fs.writeFileSync(COMMANDS_FILE, JSON.stringify(userCommands, null, 2));
  res.json(newCommand);
});

app.delete("/commands/:id", (req, res) => {
  const id = req.params.id;
  userCommands = userCommands.filter((cmd) => cmd.id !== id);
  fs.writeFileSync(COMMANDS_FILE, JSON.stringify(userCommands, null, 2));
  res.sendStatus(200);
});

app.post("/run/:id", (req, res) => {
  const id = req.params.id;
  const command = userCommands.find((cmd) => cmd.id === id);

  if (!command) {
    return res.status(404).json({ error: "Команда не найдена" });
  }

  exec(command.command, (error, stdout, stderr) => {
    if (error) {
      console.error(`Ошибка: ${error}`);
      return res.status(500).json({ error: error.message });
    }
    res.json({ success: true, output: stdout });
  });
});

function getLocalIP() {
  const os = require("os");
  const interfaces = os.networkInterfaces();
  const ignoreInterfaces = [
    "utun",
    "tun",
    "warp",
    "wg",
    "tailscale",
    "zerotier",
    "vpn",
    "ipsec",
    "ppp",
  ];

  for (let name of Object.keys(interfaces)) {
    const shouldIgnore = ignoreInterfaces.some((ignore) =>
      name.toLowerCase().includes(ignore),
    );
    if (shouldIgnore) continue;

    for (let iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        const ipParts = iface.address.split(".");
        const firstOctet = parseInt(ipParts[0]);
        const secondOctet = parseInt(ipParts[1]);

        if (firstOctet === 100 && secondOctet >= 64) continue;
        if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31)
          continue;
        if (firstOctet === 192 && secondOctet === 168) return iface.address;
        if (firstOctet === 10) return iface.address;
      }
    }
  }
  return "localhost";
}

bonjour.publish({
  name: "App Remote PC",
  type: "http",
  port: PORT,
});

app.listen(PORT, "0.0.0.0", () => {
  const localIP = getLocalIP();
  console.log(`\nСервер запущен!`);
  console.log(`IP для подключения: ${localIP}`);
  console.log(`Команды хранятся в: ${COMMANDS_FILE}\n`);
});
