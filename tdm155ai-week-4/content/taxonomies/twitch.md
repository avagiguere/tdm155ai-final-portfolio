---
title: How Twitch sorts streams
slug: twitch
group: taxonomies
packet: W6
platform: Twitch
medium: live video
metric: hours watched by category, last 30 days (31 Aug – 29 Sep 2026), plus Twitch's own category and tag system
as_of: 2026-09-29
retrieved: 2026-09-30
sources:
  - https://streamscharts.com/games?platform=twitch&time=30-days
  - https://twitchtracker.com/games
  - https://help.twitch.tv/s/article/about-twitch-categories
  - https://help.twitch.tv/s/article/guide-to-tags
  - https://help.twitch.tv/s/article/costreaming
  - https://help.twitch.tv/s/article/stream-together
  - https://blog.twitch.tv/en/2018/09/26/introducing-tags-and-new-categories-new-ways-to-discover-streamers-on-twitch-33744ef7b04f/
  - https://streamscharts.com/news/q4-2025-global-livestreaming-landscape
  - https://streamscharts.com/news/z-event-2026-recap
  - https://en.wikipedia.org/wiki/ZEvent
  - https://streamlabs.com/content-hub/post/what-is-twitch-subathon
  - https://en.wikipedia.org/wiki/Speedrunning
confidence: partial
---

# How Twitch sorts streams

Every Twitch stream sits in exactly one category. Most categories are single games, but the biggest one is not a game at all: Twitch's own help pages say a category can be "a specific game," "a type of content" (Just Chatting, Music, Art), or "a special event or activity" (Special Events, IRL, ASMR). Ranked here by hours watched over the last 30 days, from Streams Charts.

| # | Category | Hours watched (30 days) | What the platform puts in it | Content category or form? | Example |
|---|----------|------------------------:|------------------------------|---------------------------|---------|
| 1 | Just Chatting | 196.6M | Twitch's default for "general content": streamers talking with chat, no game | Form (talk / conversation) | [directory](https://www.twitch.tv/directory/category/just-chatting) |
| 2 | Grand Theft Auto V | 75.2M | One game | Content | — |
| 3 | League of Legends | 60.8M | One game, including pro matches | Content | [directory](https://www.twitch.tv/directory/category/league-of-legends) |
| 4 | World of Warcraft | 53.5M | One game | Content | — |
| 5 | VALORANT | 47.6M | One game, including pro matches | Content | — |
| 6 | Counter-Strike | 46.4M | One game, including pro matches | Content | — |
| 7 | WARDOGS | 40.9M | One game | Content | — |
| 8 | IRL | 38.2M | "Real-life content and activities" (Twitch's description of its IRL directory) | Form / setting (IRL stream) | [directory](https://www.twitch.tv/directory/category/irl) |
| 9 | Dota 2 | 35.7M | One game, including pro matches | Content | — |
| 10 | Fortnite | 33.5M | One game | Content | [directory](https://www.twitch.tv/directory/category/fortnite) |
| 11 | Minecraft | 28.2M | One game | Content | [directory](https://www.twitch.tv/directory/category/minecraft) |
| 12 | ZEVENT | 25.4M | One event: a French charity streaming marathon (Sept 2026), 392 channels taking part, peaking at about 1.09M viewers | Form (charity marathon / special event) | [Streams Charts recap](https://streamscharts.com/news/z-event-2026-recap) |
| 13 | EA Sports FC 27 | 22.4M | One game (new release in the window) | Content | — |
| 14 | Overwatch 2 | 21.4M | One game | Content | — |
| 15 | Apex Legends | 19.8M | One game | Content | — |
| 16 | Slots | 19.5M | Streamers playing online slot machines on camera | Form / setting (gambling stream) | — |

### Twitch's own browse structure

- **One category per stream.** Categories are "managed by Twitch"; streamers can't create them, and Twitch tells anyone without a fit to "use 'Just Chatting' for general content." A streamer can switch category mid-stream.
- **Up to 10 custom tags per stream.** Tags describe language, playstyle, or "stream focus" inside a category (Twitch's example: "English" or "Educational" on a League of Legends stream). Viewers can filter by tag.
- **Browse** shows Categories, and inside each one the live channels, sorted by viewer count or by recommendation. Five content-type directories sit above the categories: Gaming, IRL, Music & DJs, Creative, Esports.
- **History:** in September 2018 Twitch replaced its catch-all IRL and Creative categories with ten new ones (Art, Science & Technology, Talk Shows & Podcasts, Makers & Crafting, and others) and introduced tags, because viewers found those buckets too mixed to browse. IRL is back as a category today (Twitch's help page lists it), so the split was not permanent.
- **Third-party layer:** Streams Charts adds its own genre filter, which mixes game genres (MOBA, Shooter, RPG) with non-game labels (IRL, Music, Creative, Gambling).

## Forms observed inside the categories

Twitch can't be embedded here, so the examples are YouTube uploads of the same forms, each checked today.

| Form | What it is | Where it shows up | Example |
|------|-----------|-------------------|---------|
| Let's play (live playthrough) | One player works through a game with running commentary, often across many sessions | Any game category | [Silent Hill Townfall, Part 1](https://www.youtube.com/watch?v=5RE1GwL_XIQ) (jacksepticeye; the game was #15 on TwitchTracker's 7-day list) |
| Speedrun | Finishing a game as fast as possible, using planned routes and glitches; often run as charity marathons | Game categories; marathon events | [Super Metroid, GDQ Hotfix Speedruns](https://www.youtube.com/watch?v=mU1q3vBZs4I) (Games Done Quick) |
| Esports broadcast | Pro matches with casters, desk analysis, replays | LoL, VALORANT, CS, Dota 2; the Esports directory | [The Fight for the Final Worlds Spots](https://www.youtube.com/watch?v=I0M1P-H0yww) (LoL Esports, a recap of broadcasts) |
| Co-streaming / watch-along | An allowlisted streamer rebroadcasts someone else's event with their own camera and commentary on top (a Twitch feature); fans watch the event through a personality | Esports, big live events | [TheDonato reacting live to the Rocket League final](https://www.youtube.com/watch?v=rruO32Ee6Bg) |
| Just chatting / talk | Hours of conversation with chat: news, stories, reading comments | Just Chatting | — |
| Collab (Stream Together) | Several streamers on one broadcast, sometimes with viewers brought on as guests | Any category | — |
| IRL outing | Streamer carries the camera through a city, event, or job, live and unedited | IRL | [I GOT A JOB AT KFC!](https://www.youtube.com/watch?v=ZmCbmzwQF98) (IShowSpeed; title suggests an IRL stream, not checked in full) |
| Subathon | A stream that keeps running as long as new subscriptions add time to the clock; can last days | Just Chatting, IRL, any game | — |
| Charity marathon | A multi-day event with many streamers raising money together | Its own category (ZEVENT) or Special Events | [ZEVENT 2026 recap](https://streamscharts.com/news/z-event-2026-recap) |
| Gambling stream | Streamer plays slots or casino games on camera while chat watches the balance | Slots | — |
| Live making (art, music, crafts) | Making something from start to finish in real time: drawing, DJ sets, building | Art, Music & DJs, Makers & Crafting | — |

## Watch and listen

![jacksepticeye — SCOTLAND IS SCARY | Silent Hill Townfall - Part 1](https://www.youtube.com/watch?v=5RE1GwL_XIQ)

![Games Done Quick — Super Metroid - Game Masters - GDQ Hotfix Speedruns](https://www.youtube.com/watch?v=mU1q3vBZs4I)

![TheDonato — REACCIONADO A LA GRAN FINAL de ROCKET LEAGUE EN VIVO](https://www.youtube.com/watch?v=rruO32Ee6Bg)

## Notes

- **Source choice.** Ranks and hours are Streams Charts, "last 30 days" (31 Aug – 29 Sep 2026), sorted by hours watched. TwitchTracker's games page ranks by average concurrent viewers over the last 7 days and gives a similar but not identical order (Just Chatting, GTA V, VALORANT, World of Warcraft, League of Legends, Fortnite, Dota 2, IRL, Counter-Strike, EA Sports FC 27); Slots is #16 on both. TwitchTracker's page says scraping is prohibited, so it was read once as a cross-check only.
- **Where the other non-game categories rank.** Music, Art, ASMR, and Special Events were not in the top 20 on either site in this window, so they are not in the table. Twitch's help page names them as its own examples of categories that are "a type of content" or "a special event or activity."
- **Scale.** By Streams Charts' count, gaming was about 76% of Twitch's watch time in Q4 2025, so the content-vs-form split is lopsided by hours but not at the top: the #1 category by a wide margin is a form.
- **ZEVENT** is a one-off: Wikipedia gives 4–7 Sept 2026 and about €32.9M raised; Streams Charts gives 3–6 Sept. Its row is inflated by an event that happened inside the 30-day window.
- **Not verified today:** how much GTA V viewing is roleplay-server streams (often said, not checked), and Twitch's Watch Parties feature (not fetched). Subathon definition is from Streamlabs, a streaming-tools company.
- Other Twitch-adjacent lists in this folder: see `youtube-gaming-forms.md` for the edited-video side of gaming.
- Checked 2026-09-30 (fact-check pass): all 16 rows (Just Chatting 196.6M through Slots 19.5M) against Streams Charts' last-30-days table (31 Aug – 29 Sep 2026); all YouTube examples resolve; fixed the ZEVENT row, which read Streams Charts' "viewers per channel" (3,368, which is peak viewers ÷ peak channels) as an average per channel; it now gives 392 channels and a peak of about 1.09M viewers.
