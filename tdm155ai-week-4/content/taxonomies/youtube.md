---
title: How YouTube sorts videos
slug: youtube
group: taxonomies
packet: P4
platform: YouTube
medium: video
metric: platform categories (upload menu, API list, Explore, Charts)
as_of: 2026-04-09
retrieved: 2026-09-30
sources:
  - https://developers.google.com/youtube/v3/docs/videoCategories/list
  - https://mixedanalytics.com/youtube-video-category-id-list/
  - https://support.google.com/youtube/answer/2398242
  - https://9to5google.com/2025/07/10/youtube-trending-page-removal/
  - https://techcrunch.com/2025/07/10/youtube-is-getting-rid-of-its-trending-page-and-trending-now-list
  - https://www.pewresearch.org/internet/2019/07/25/a-week-in-the-life-of-popular-youtube-channels/
confidence: partial
---

# How YouTube sorts videos

YouTube's own sorting: the category a creator picks at upload (the Data API's `videoCategories` list, US region), the Explore menu, and YouTube Charts, which replaced the Trending page in July 2025.

| Category | What the platform puts in it | Content category or form? | Example |
|----------|------------------------------|---------------------------|---------|
| Film & Animation (1) | Films, animation, and anything the uploader files here | Content (mostly) | [Me at the zoo](https://www.youtube.com/watch?v=jNQXAC9IVRw), the first YouTube video, a vlog filed here |
| Autos & Vehicles (2) | Cars, bikes, vehicles | Content | — |
| Music (10) | Songs, music videos, lyric videos, performances | Content | [Daniel Powter — Bad Day (Official Lyric Video)](https://www.youtube.com/watch?v=eN_SVw-yyhA) |
| Pets & Animals (15) | Pets, wildlife | Content | — |
| Sports (17) | Games, athletes, sports talk | Content | [Spurs at Thunder, Game 7 highlights](https://www.youtube.com/watch?v=1bOMYQFgK4I) (NBA) |
| Travel & Events (19) | Places, trips, events | Content | — |
| Gaming (20) | Video games | Content | [Minecraft Let's Play! Ep. 1](https://www.youtube.com/watch?v=uqjfMNEWNIg) (MrBeast) |
| People & Blogs (22) | Personal channels; the default catch-all | Closest to a form (vlog) | [$100 Or Feastables?](https://www.youtube.com/watch?v=nfqebsbIpmE) (MrBeast 2) |
| Comedy (23) | Funny videos, sketches | Mixed (a tone more than a subject) | [Charlie bit my finger - again !](https://www.youtube.com/watch?v=_OBlgSz8sSM) |
| Entertainment (24) | Broad catch-all: shows, reactions, kids' toy videos | Content (catch-all) | [KIDS REACT TO WALKMANS](https://www.youtube.com/watch?v=Uk_vV-JRZ6E) (REACT) |
| News & Politics (25) | News programs, political commentary | Content | [PBS News Hour full episode, Sept. 29, 2026](https://www.youtube.com/watch?v=e2DgJeGXiPE) |
| Howto & Style (26) | Tutorials, beauty, fashion, cooking, DIY | Mixed: "how-to" is a form, "style" is content | [Gordon Ramsay: How to Cook the Perfect Steak](https://www.youtube.com/watch?v=AmC9SmCBUj4) |
| Education (27) | Lessons, explainers, lectures | Mixed (purpose more than subject) | [This Is What a Godlike Civilization Would Look Like](https://www.youtube.com/watch?v=QW_jlUn4gA8) (Kurzgesagt) |
| Science & Technology (28) | Science, gadgets, tech | Content | — |
| Nonprofits & Activism (29) | Causes, charities, campaigns | Content | — |
| Short Movies (18), Videoblogging (21) | Listed as assignable in the API list; rarely seen in practice | Form (short film, vlog) | — |
| Trailers (44), Shorts (42), Shows (43), Movies (30) | Not assignable by creators; YouTube's internal buckets | Form (trailer, short, series, feature film) | — |
| Movie genres (31–41): Anime/Animation, Action/Adventure, Classics, Comedy, Documentary, Drama, Family, Foreign, Horror, Sci-Fi/Fantasy, Thriller | Not assignable; used for YouTube's own movie store | Genre | — |
| **Explore menu** (Android): Shopping, Gaming, Music, Sports, News, Movies & Shows, Live, Podcasts, Courses or Learning, plus YouTube Premium, Studio, Kids, TV, Music apps | Destination pages; vary by country | Mixed: Live, Podcasts, Courses are forms; Sports, News, Music are content | — |
| **YouTube Charts** (since July 2025): Trending Music Videos, Weekly Top Podcast Shows, Trending Movie Trailers, plus the Gaming Explore page | Popularity lists by category, replacing the single Trending page | Mixed: "podcast" and "trailer" are forms | — |

## Forms observed inside the categories

Every example below was checked on its watch page today; the category is the one the uploader chose.

| Form | What it is | Where it shows up | Example |
|------|-----------|-------------------|---------|
| Recap (highlights) | Condensed replay of a game | Sports | [Spurs at Thunder, Game 7 highlights](https://www.youtube.com/watch?v=1bOMYQFgK4I) (NBA) |
| How-to | Step-by-step instruction | Sports, Howto & Style | [Top 5 Driver Golf Tips](https://www.youtube.com/watch?v=r5u52YuNVG8) (Rick Shiels Golf, filed under Sports) |
| Explainer / commentary | Analysis of why something works | Sports, Education | [The advantages of being 5-foot-3 \| Thinking Basketball](https://www.youtube.com/watch?v=QsU23NLCrbo) (NBA, filed under Sports) |
| Conversation (talk show / podcast) | Hosts talking, often live, for hours | Sports, News & Politics, Entertainment | [The Pat McAfee Show Live, Sept. 29, 2026](https://www.youtube.com/watch?v=fa_CN7JKMCY) (filed under Sports) |
| Reaction | People filmed responding to something | Entertainment | [KIDS REACT TO WALKMANS](https://www.youtube.com/watch?v=Uk_vV-JRZ6E) |
| Unboxing | Opening a product on camera | Entertainment, Science & Technology | [GIANT Lightning McQueen Egg Surprise](https://www.youtube.com/watch?v=Tldlt2RhrDw) (Ryan's World, filed under Entertainment) |
| Let's play | Playing a game with running talk | Gaming | [Minecraft Let's Play! Ep. 1](https://www.youtube.com/watch?v=uqjfMNEWNIg) |
| GRWM | Getting ready on camera while talking | People & Blogs, Howto & Style | [Get ready with me: makeup, hair & outfit](https://www.youtube.com/watch?v=6Y14wFeYZWE) (filed under People & Blogs) |
| Vlog | Personal to-camera diary | People & Blogs, Film & Animation | [Me at the zoo](https://www.youtube.com/watch?v=jNQXAC9IVRw) (filed under Film & Animation) |
| Lyric video | Song with on-screen words | Music | [Bad Day (Official Lyric Video)](https://www.youtube.com/watch?v=eN_SVw-yyhA) |
| News | Full broadcast episode | News & Politics | [PBS News Hour full episode](https://www.youtube.com/watch?v=e2DgJeGXiPE) |

## Watch and listen

Four forms, one category: all four of these are filed under Sports.

![NBA — Spurs at Thunder, Game 7 highlights](https://www.youtube.com/watch?v=1bOMYQFgK4I)

![Rick Shiels Golf — Top 5 Driver Golf Tips](https://www.youtube.com/watch?v=r5u52YuNVG8)

![The Pat McAfee Show Live, Sept. 29, 2026](https://www.youtube.com/watch?v=fa_CN7JKMCY)

## Notes

- The category list comes from mixedanalytics' copy of the API response (US region, updated 2026-04-09); Google's API page describes the endpoint but does not print the list. Categories vary by region.
- Mixedanalytics marks Short Movies (18) and Videoblogging (21) as assignable. The upload menu in YouTube Studio is usually described as offering 15 categories without them; not checked here, so treat those two rows as unverified.
- The category is the uploader's choice, which is why the first YouTube video (a vlog) sits in Film & Animation and a toy-unboxing video sits in Entertainment. Categories describe subjects loosely and forms hardly at all.
- Trending: YouTube announced its removal on 2025-07-10; the page and the "Trending Now" list stayed up until 2025-07-21 (per TechCrunch and 9to5Google). YouTube said it would add more categories to Charts over time; the current Charts lineup was not scraped (the site is script-rendered).
- Explore menu list is from YouTube Help for the Android app; the menu differs on desktop and by country.
- A research view of the same question: Pew's 2019 study of channels with 250,000+ subscribers found video games (18%) and current events/politics (16%) the largest topics among English-language videos, with sports and music/dance at 9% each. Those are content categories too.
- Example videos were picked from YouTube search today for being typical of each form; they are not ranked.
- Checked 2026-09-30 (fact-check pass): Film & Animation (1) and Howto & Style (26), plus Short Movies (18) and Videoblogging (21), against mixedanalytics' list (last updated April 9, 2026); all ten linked example videos and the three embeds resolve through oEmbed with matching titles and channels; no changes.
