/*
 * Distracting apps Aman can pause while protection / focus mode is on.
 * `exe` is the Windows process image name (case-insensitive).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AMAN_APPS = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const presets = [
    { exe: "Steam.exe", name: "Steam", emoji: "🎮" },
    { exe: "Discord.exe", name: "Discord", emoji: "💬" },
    { exe: "EpicGamesLauncher.exe", name: "Epic Games", emoji: "🎮" },
    { exe: "RiotClient.exe", name: "Riot Client", emoji: "🎮" },
    { exe: "LeagueClient.exe", name: "League of Legends", emoji: "⚔️" },
    { exe: "VALORANT-Win64-Shipping.exe", name: "Valorant", emoji: "🎯" },
    { exe: "cs2.exe", name: "Counter-Strike 2", emoji: "🔫" },
    { exe: "FortniteClient-Win64-Shipping.exe", name: "Fortnite", emoji: "🪂" },
    { exe: "GTA5.exe", name: "GTA V", emoji: "🚗" },
    { exe: "r5apex.exe", name: "Apex Legends", emoji: "🎯" },
    { exe: "Overwatch.exe", name: "Overwatch", emoji: "🛡️" },
    { exe: "RobloxPlayerBeta.exe", name: "Roblox", emoji: "🧱" },
    { exe: "GenshinImpact.exe", name: "Genshin Impact", emoji: "🌌" },
    { exe: "MinecraftLauncher.exe", name: "Minecraft", emoji: "⛏️" },
    { exe: "Battle.net.exe", name: "Battle.net", emoji: "🎮" },
    { exe: "UbisoftConnect.exe", name: "Ubisoft Connect", emoji: "🎮" },
    { exe: "EADesktop.exe", name: "EA app", emoji: "🎮" },
    { exe: "TikTok.exe", name: "TikTok", emoji: "📱" },
    { exe: "Netflix.exe", name: "Netflix", emoji: "🎬" },
    { exe: "Spotify.exe", name: "Spotify", emoji: "🎧" },
    { exe: "Twitch.exe", name: "Twitch", emoji: "📺" },
    { exe: "Telegram.exe", name: "Telegram", emoji: "✈️" },
    { exe: "WhatsApp.exe", name: "WhatsApp", emoji: "💚" },
    { exe: "CapCut.exe", name: "CapCut", emoji: "✂️" },
    { exe: "chrome.exe", name: "Google Chrome", emoji: "🌐" },
    { exe: "msedge.exe", name: "Microsoft Edge", emoji: "🌐" },
    { exe: "firefox.exe", name: "Firefox", emoji: "🦊" },
    { exe: "brave.exe", name: "Brave", emoji: "🦁" },
    { exe: "opera.exe", name: "Opera", emoji: "🌐" },
    { exe: "vlc.exe", name: "VLC", emoji: "▶️" },
  ];

  const defaultBlocked = [
    "Steam.exe",
    "Discord.exe",
    "EpicGamesLauncher.exe",
    "RiotClient.exe",
    "LeagueClient.exe",
    "TikTok.exe",
    "Netflix.exe",
  ];

  return { presets, defaultBlocked };
});
