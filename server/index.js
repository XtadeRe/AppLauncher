const express = require("express");
const { exec } = require("child_process");
const bonjour = require("bonjour")();
const app = express();
const PORT = 10000;

function getLocalIP() {
  const os = require("os");
  const interfaces = os.networkInterfaces();
  for (let name of Object.keys(interfaces)) {
    for (let iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST");
  next();
});

app.use(express.static("www"));

app.get("/check-server", (req, res) => {
  res.sendStatus(200);
});

app.post("/open-dota", (req, res) => {
  exec("start steam://rungameid/570", (error) => {
    if (error) console.error("Ошибка Dota:", error);
  });
  res.sendStatus(200);
});

app.post("/open-youtube", (req, res) => {
  exec("start https://www.youtube.com/", (error) => {
    if (error) console.error("Ошибка YouTube:", error);
  });
  res.sendStatus(200);
});

bonjour.publish({
  name: "App Remote PC",
  type: "http",
  port: PORT,
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`\nСервер запущен!`);
  console.log(`IP для подключения: http://${getLocalIP()}:${PORT}`);
  console.log(`Готов к работе!\n`);
});
