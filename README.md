# Aman — Muslim Digital Protector for Windows

A calm, offline-first Windows desktop app inspired by **Aman: Muslim Digital Protector** on the Play Store — built with Electron, vanilla JavaScript and hand-written CSS. No web frameworks, no build step, no account and no cloud sync: everything is saved locally on your PC.

<img src="assets/icon.png" width="96" alt="Aman icon">

## Screenshots

| Home | Quran reader |
| --- | --- |
| ![Home](assets/screenshots/home.png) | ![Quran reader — Ayat al-Kursi](assets/screenshots/quran.png) |
| **Protect** | **Habits** |
| ![Protect](assets/screenshots/protect.png) | ![Habits](assets/screenshots/habits.png) |
| **Settings (light theme)** | **Pause overlay** |
| ![Settings](assets/screenshots/settings.png) | ![Pause overlay](assets/screenshots/block-overlay.png) |

![Full-screen prayer reminder](assets/screenshots/prayer-reminder.png)

*Home, Quran, Protect, Habits and the pause overlay in dark theme; Settings in light theme; the full-screen prayer reminder in preview mode (real reminders add "I prayed" and "Remind me in 10 min").*

## Download & install

Prebuilt Windows 10/11 (x64) builds are on the [Releases page](https://github.com/M3allem26/Aman4Win/releases/latest):

| File | Size | What it is |
| --- | --- | --- |
| `Aman4Win-Setup-1.0.0.exe` | 116.5 MB | **Installer (recommended).** One click, installs for your user (no admin), creates Desktop + Start Menu shortcuts and opens Aman. Uninstall from Windows Settings → Apps. |
| `Aman4Win-1.0.0-portable.exe` | 106 MB | **Portable app.** One file, no installation; it extracts to a temp folder on launch (about 10–15 s). Settings still live in `%APPDATA%\Aman`. |
| `Aman4Win-1.0.0-win-x64.zip` | 147 MB | **Unpacked build.** Extract anywhere and run `Aman.exe`. |

> **Unsigned build:** there is no code-signing certificate yet, so Windows SmartScreen may warn *"Windows protected your PC"* on first run. Choose **More info → Run anyway**. The installer is per-user and does not require administrator rights; administrator permission is only requested (via UAC) when you actually turn on website blocking.
>
> **Portable caveat:** the "Start Aman when I sign in to Windows" toggle works reliably with the installed version, not the portable exe (its temp path changes each launch).

## Run from source

1. Install [Node.js](https://nodejs.org) (v18 or newer; tested on Node 26 / Electron 45).
2. Double-click **`Start Aman.bat`**.
   - The first time, it runs `npm install` and downloads the Electron runtime.
   - After that it launches the app immediately.
3. Or from a terminal in this folder:

   ```powershell
   npm install
   npm start
   ```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run smoke` | Boots the window invisibly, waits for the renderer to report ready, prints `SMOKE_READY {...}` and exits — a quick health check after edits. |
| `npm run pack` | Quick unpacked build in `dist/win-unpacked/` (run `dist\win-unpacked\Aman.exe`). |
| `npm run dist` | Builds the release files into `dist/` with electron-builder: NSIS installer, portable exe and zip. |

Requires Windows 10/11 (x64 for the prebuilt releases). An internet connection is only needed for the **ayah-by-ayah recitation** (streamed from everyayah.com) — everything else works offline.

## What's inside

### Home
- **Prayer hero** with live countdown to the next prayer, Hijri + Gregorian dates, time-of-day sky theme (dawn / day / sunset / night).
- **Today's prayer strip** with all five prayers + sunrise and a check button to mark each prayer as prayed.
- **Verse or hadith of the day**, rotating deterministically by date.
- **Dhikr counter** with a progress ring, 7 presets (SubhanAllah 33, Alhamdulillah 33, Allahu Akbar 34, La ilaha illallah 100, Astaghfirullah 100, La hawla wa la quwwata illa billah 100, Sallallahu alayhi wa sallam 100), auto-reset when the target is reached, and a daily total.
- **Today's habits**, **continue reading**, and a **protection status** card.

### Quran
- All **114 surahs / 6,236 ayahs** bundled offline: Uthmani Arabic text with Saheeh International English translation.
- Surah list with search (name, meaning, number, type), filters (All / Bookmarked / Meccan / Medinan), surah bookmarks and ayah bookmark chips.
- Reader with font size controls (24–56 px), translation toggle, **Memorization mode** (Arabic & translation blurred, tap an ayah to reveal), last-read marker, and per-ayah bookmark / mark-read buttons.
- **Recitation by Mishary Rashid Alafasy** streamed per ayah, with play/pause and **auto-continue** to the next ayah.
- Reading log: ayahs and surahs read per day. Marking an ayah as last-read (or completing an ayah while listening) also completes any habit marked **Quran-linked**.

### Protection
- **Website blocking through the Windows hosts file** — real, system-wide blocking for all browsers on the PC. Choose categories:
  - Adult & dating sites (101 domains)
  - Gambling & betting (72 domains)
  - Social media & streaming (45 domains)
  - Force SafeSearch (Google, Bing, YouTube, etc. — 7 rules)
  - Custom websites (one domain per line; each domain and `www.` is blocked)
- **Commitment lock** — turning protection off waits 5–60 minutes (cancellable during the countdown); adding protection is always allowed immediately.
- **Focus sessions** (15–90 min, also startable from the tray): selected distracting apps are minimized when they open and replaced with a full-screen verse reminder; optionally also blocks social/streaming sites temporarily via the hosts file, restoring your previous setup when the session ends.
- **Distracting apps** — 30 presets (games, social, video) plus custom `.exe` process names, watched every ~2.5 s. The overlay's **"Close it for me"** force-quits the app.
- Safe apply/restore: Aman writes its rules between `# >>> AMAN PROTECTION >>>` / `# <<< AMAN PROTECTION <<<` markers and never removes anything else from the hosts file. It keeps a backup copy (`hosts.aman-backup`) the first time it edits the file.

### Habits
- Daily / weekday-scheduled habits with emoji, optional reminder time (Windows notification) and optional **Quran-linked** automation.
- Streaks, last-7-days completion bars, per-habit week dots, suggested habits, and add/delete forms.
- Habit reminders use your PC's local clock and days.

### Settings
- Profile name (used on Home), **588 cities in 114 countries** with offline prayer-time calculation (no GPS), 5 calculation methods (MWL, ISNA, Egypt, Makkah, Karachi), Standard / Hanafi Asr, and a live prayer-time preview.
- Notifications, per-prayer toggles, **full-screen prayer reminder** window (with "I prayed" / "Remind me in 10 min" / "Later"), soft synthesized chime, and test buttons.
- Appearance: Auto / Dark / Light theme, Quran font size slider with live preview, translation and auto-continue toggles.
- System: start with Windows, keep running in the tray on close, quit button.
- About & data: version info, storage paths, credits, and **Reset all data** (also restores the hosts file).

## How protection really works (and its limits)

- **UAC every time.** Changing the hosts file requires administrator rights. Aman shows a Windows UAC prompt when you turn protection on, apply changes, turn it off, or when a focus session with "block social sites" starts/ends. If you cancel the prompt, nothing is changed.
- **Secure DNS (DoH) can bypass hosts blocking.** If a browser uses its own encrypted DNS (e.g. Chrome/Edge/Firefox "Use secure DNS"), turn that off, and disable VPN/DoH apps for the rules to take effect.
- **The hosts file is a strong speed bump, not a tamper-proof firewall.** Anyone with administrator rights can undo it. Aman is designed to help you pause and choose deliberately — the commitment lock is a self-commitment aid, not a security boundary.
- **App pausing requires Aman to be running** (it can stay in the tray). The watcher only compares process names from `tasklist` — it never reads browsing history, keystrokes or personal files, and nothing is uploaded.
- **Notifications on Windows:** native toasts appear while Aman is running; the full-screen prayer reminder and chime work independently (see Settings → Notifications).
- **Recitation audio** streams from `everyayah.com`; without internet the reader still works, only playback is unavailable.
- **Start with Windows** is wired through Electron's `setLoginItemSettings`. In unpackaged/dev mode Windows usually accepts it, but it is most reliable once the app is packaged as an installed executable.

## Data & where it lives

- Everything is stored in `%APPDATA%\Aman\` (not inside this project folder):
  - `aman-store.json` — settings, prayer log, reading progress, bookmarks, dhikr, habits, protection choices.
  - `system\` — generated PowerShell helpers (`apply-hosts.ps1`, `minimize-app.ps1`), `aman-block.txt` (the block written into the hosts), and `hosts.aman-backup` (original hosts file).
- **Reset all data** in Settings erases the store and restores the hosts file. The **"Turn off protection"** button in Protect (or Reset all data) removes Aman's block from the hosts file; quitting the app does *not*.

## Project structure

```
aman-windows/
├─ Start Aman.bat          Launcher (installs deps on first run, then starts Electron)
├─ LICENSE                 MIT License
├─ main.js                 Electron main: windows, tray, store, hosts/UAC, watchers, schedulers, IPC
├─ preload.js              contextBridge API for the main window (window.aman)
├─ overlay-preload.js      contextBridge API for overlay / reminder dialogs (window.amanDialog)
├─ shared/
│  ├─ prayer.js            Offline prayer-time engine (UMD)
│  ├─ blocklist.js         Categorised domain lists + SafeSearch rules (UMD)
│  └─ apps.js              30 distracting-app presets + default selection (UMD)
├─ renderer/
│  ├─ index.html           App shell + strict CSP
│  ├─ styles.css           Design system (dark/light, emerald & gold)
│  ├─ overlay.html / reminder.html + dialog.css   Fullscreen dialogs
│  ├─ js/                  core.js, home.js, quran.js, protect.js, habits.js, settings.js, boot.js
│  │                       overlay.js, reminder.js
│  └─ data/
│     ├─ quran-data.js     Bundled Quran (AMAN_QURAN) — generated from quran.json
│     ├─ cities-data.js    Bundled cities (AMAN_CITIES) — generated from cities.json
│     ├─ verses.js         Daily verses/hadith pool, overlay verses, dhikr presets
│     └─ quran.json, cities.json   Raw JSON sources
├─ assets/
│  ├─ icon.png, icon.ico, tray.png, tray-16.png
│  └─ screenshots/         README screenshots (home, quran, protect, habits, settings, overlay, reminder)
├─ scripts/                merge_quran.py, gen_cities.py, gen_icon.py (data/icon generation)
├─ package.json            App manifest + electron-builder config (installer, portable, zip)
└─ package-lock.json
```

`npm run dist` writes to `dist/` (git-ignored) and embeds only the runtime files above in `app.asar` — the raw `quran.json`, screenshots and scripts stay out of the package.

The renderer loads data as `<script>` globals because `fetch()` of local files is unreliable under `file://`. The CSP forbids inline scripts and remote scripts; everything runs from local files except ayah audio streams (`media-src https://everyayah.com`).

## Credits

- **Quran Arabic text:** Tanzil Uthmani edition, merged with **Saheeh International** translation via [alquran.cloud](https://alquran.cloud).
- **Recitation:** Mishary Rashid Alafasy, streamed from [everyayah.com](https://everyayah.com).
- **Prayer time formulas:** standard solar calculations (Muslim World League, ISNA, Egyptian General Authority, Umm al-Qura, University of Islamic Sciences Karachi).
- **Inspiration:** *Aman: Muslim Digital Protector* (Android). This is an independent Windows interpretation, not affiliated with the original app.

Built as a desktop companion to help you pray on time, read a little Quran every day, keep good habits, and guard your time and attention.
