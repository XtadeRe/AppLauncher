class ServerDiscovery {
  constructor() {
    this.serverUrl = null;
    this.port = 10000;
    this.discoveryTimeout = 5000;
  }

  async discover() {
    const commonIPs = this.getCommonIPs();
    for (const ip of commonIPs) {
      if (await this.checkServer(`http://${ip}:${this.port}`)) {
        return `http://${ip}:${this.port}`;
      }
    }

    if ("serviceWorker" in navigator) {
      const mdnsUrl = await this.discoverMDNS();
      if (mdnsUrl) return mdnsUrl;
    }

    return this.promptUserForIP();
  }

  getCommonIPs() {
    const ips = [];
    return new Promise((resolve) => {
      const pc = new RTCPeerConnection({ iceServers: [] });
      pc.createDataChannel("");
      pc.createOffer()
        .then((offer) => pc.setLocalDescription(offer))
        .catch(() => {});

      pc.onicecandidate = (ice) => {
        if (!ice || !ice.candidate || !ice.candidate.candidate) return;

        const ipRegex = /([0-9]{1,3}\.){3}[0-9]{1,3}/;
        const match = ipRegex.exec(ice.candidate.candidate);
        if (match) {
          const phoneIP = match[0];
          const networkBase = phoneIP.substring(
            0,
            phoneIP.lastIndexOf(".") + 1,
          );

          for (let i = 1; i <= 254; i++) {
            ips.push(`${networkBase}${i}`);
          }
          pc.close();
          resolve(ips);
        }
      };

      setTimeout(() => {
        if (!ips.length) resolve([]);
        pc.close();
      }, 1000);
    });
  }

  async checkServer(url) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 500);
      const response = await fetch(`${url}/check-server`, {
        method: "GET",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (response.ok) return true;
    } catch (e) {
      // Тишина
    }
    return false;
  }

  async discoverMDNS() {
    return null;
  }

  promptUserForIP() {
    const ip = prompt("Введите IP компьютера (например, 192.168.1.100):");
    if (ip) return `http://${ip}:${this.port}`;
    return null;
  }
}

let serverUrl = null;

async function init() {
  const statusDiv = document.getElementById("status");
  statusDiv.textContent = "Поиск ПК в сети...";

  const discovery = new ServerDiscovery();
  serverUrl = await discovery.discover();

  if (serverUrl) {
    statusDiv.textContent = "ПК найден!";
    document.getElementById("dotaBtn").disabled = false;
    document.getElementById("youtubeBtn").disabled = false;
  } else {
    statusDiv.textContent = "ПК не найден. Проверьте подключение к Wi-Fi";
  }
}

async function launch(app) {
  if (!serverUrl) return;

  const button = document.getElementById(`${app}Btn`);
  button.disabled = true;
  button.textContent = "Запуск...";

  try {
    await fetch(`${serverUrl}/open-${app}`, { method: "POST" });
    button.textContent = app === "dota" ? "✅ Dota 2" : "✅ YouTube";
    setTimeout(() => {
      button.textContent = app === "dota" ? "Dota 2" : "YouTube";
      button.disabled = false;
    }, 2000);
  } catch (err) {
    button.textContent = "Ошибка";
    setTimeout(() => {
      button.textContent = app === "dota" ? "Dota 2" : "YouTube";
      button.disabled = false;
    }, 2000);
  }
}

init();
