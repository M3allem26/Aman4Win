/*
 * Aman blocklists — domains blocked through the Windows hosts file.
 * Shared by the main process (writes hosts) and the renderer (UI copy/counts).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AMAN_BLOCKLIST = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const adult = [
    // Adult content
    "pornhub.com", "pornhub.org", "pornhub.net", "pornhubpremium.com",
    "xvideos.com", "xvideos2.com", "xvideos.es", "xvideos2.site", "xvideos.red",
    "xnxx.com", "xnxx.tv", "xnxx.media", "xnxx3.com",
    "xhamster.com", "xhamster.desi", "xhamster3.com", "xhamster2.com", "xhamster19.com",
    "redtube.com", "redtube.net", "youporn.com", "youporn.net", "tube8.com",
    "spankbang.com", "beeg.com", "brazzers.com", "bangbros.com", "realitykings.com",
    "naughtyamerica.com", "mofos.com", "twistys.com", "digitalplayground.com", "babes.com",
    "onlyfans.com", "fansly.com", "chaturbate.com", "stripchat.com", "livejasmin.com",
    "cam4.com", "bongacams.com", "myfreecams.com", "camsoda.com", "camwhores.tv",
    "porn.com", "porn300.com", "pornone.com", "porntrex.com", "pornhd.com", "pornhat.com",
    "hqporner.com", "3movs.com", "txxx.com", "hclips.com", "youjizz.com", "eporner.com",
    "porntube.com", "4tube.com", "tubegalore.com", "tnaflix.com", "drtuber.com",
    "pornoxo.com", "porndig.com", "extremetube.com", "sexvid.xxx", "sex.com",
    "motherless.com", "efukt.com", "heavy-r.com", "sexix.net", "ashemaletube.com",
    "rule34.xxx", "rule34.paheal.net", "e621.net", "nhentai.net", "hanime.tv",
    "hentaihaven.xxx", "hentai.tv", "hentaistream.com",
    "javhd.com", "javbus.com", "javmost.com", "javdb.com", "missav.com", "supjav.com",
    "javguru.com", "javlibrary.com", "avgle.com", "123av.com",
    // Dating & hookup sites
    "tinder.com", "bumble.com", "hinge.co", "grindr.com", "blued.com", "okcupid.com",
    "pof.com", "match.com", "eharmony.com", "ashleymadison.com", "adultfriendfinder.com",
    "seeking.com", "chatroulette.com",
  ];

  const gambling = [
    "bet365.com", "1xbet.com", "betway.com", "williamhill.com", "pokerstars.com",
    "pokerstars.net", "pokerstars.eu", "888casino.com", "888poker.com", "888sport.com",
    "betfair.com", "betmgm.com", "draftkings.com", "fanduel.com", "bovada.lv", "bovada.com",
    "betano.com", "betwinner.com", "22bet.com", "parimatch.com", "melbet.com",
    "sportingbet.com", "unibet.com", "bet9ja.com", "betika.com", "1win.com", "mostbet.com",
    "stake.com", "roobet.com", "bc.game", "rollbit.com", "csgoroll.com", "csgoempire.com",
    "csgo500.com", "clash.gg", "rustclash.com", "poker.com", "partypoker.com", "ggpoker.com",
    "natural8.com", "betsson.com", "bwin.com", "ladbrokes.com", "coral.co.uk",
    "paddypower.com", "skybet.com", "betfred.com", "pointsbet.com", "caesars.com",
    "wynnbet.com", "betrivers.com", "ballybet.com", "espnbet.com", "casino.com",
    "mrgreen.com", "leovegas.com", "casumo.com", "playamo.com", "vulkanbet.com",
    "joycasino.com", "pin-up.com", "pin-up.bet", "20bet.com", "vave.com", "bitcasino.io",
    "mbitcasino.com", "duelbits.com", "luckyblock.com", "gamba.com", "wowvegas.com",
    "chumbacasino.com", "jackpot.com",
  ];

  const social = [
    "youtube.com", "youtu.be", "m.youtube.com", "youtube-nocookie.com", "googlevideo.com",
    "facebook.com", "fb.com", "facebook.net", "fbsbx.com", "messenger.com",
    "instagram.com", "cdninstagram.com",
    "tiktok.com", "tiktokv.com", "tiktokcdn.com",
    "x.com", "twitter.com", "twimg.com",
    "reddit.com", "redd.it", "snapchat.com", "threads.net", "threads.com",
    "pinterest.com", "twitch.tv", "discord.com", "discordapp.com", "discord.gg",
    "netflix.com", "primevideo.com", "disneyplus.com", "hulu.com", "max.com",
    "hbomax.com", "paramountplus.com", "peacocktv.com", "kick.com", "rumble.com",
    "vimeo.com", "dailymotion.com", "tumblr.com", "imgur.com", "9gag.com", "ifunny.co",
    "linkedin.com",
  ];

  // Direct hosts entries (IP + hostname) that force SafeSearch on search engines.
  const safesearch = [
    "216.239.38.120 www.google.com",
    "204.79.197.220 www.bing.com",
    "216.239.38.120 www.youtube.com",
    "216.239.38.120 m.youtube.com",
    "216.239.38.120 youtubei.googleapis.com",
    "216.239.38.120 youtube.googleapis.com",
    "216.239.38.120 www.youtube-nocookie.com",
  ];

  const labels = {
    adult: { name: "Adult & dating sites", desc: "Pornography, hookup and dating sites." },
    gambling: { name: "Gambling & betting", desc: "Casinos, sports betting, poker and skin gambling." },
    social: { name: "Social media & streaming", desc: "YouTube, TikTok, Instagram, X, Reddit, Netflix and more." },
    safesearch: { name: "Force SafeSearch", desc: "Locks Google, Bing and YouTube into safe/restricted mode." },
  };

  return { adult, gambling, social, safesearch, labels };
});
