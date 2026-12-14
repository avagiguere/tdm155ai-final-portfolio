---
title: How podcasts get sorted
slug: podcasts
group: taxonomies
packet: P5
platform: Apple Podcasts, Spotify, YouTube
medium: audio and video
metric: platform category lists (Apple's official list; Spotify's chart and browse menus)
as_of: 2026-09-30
retrieved: 2026-09-30
sources:
  - https://podcasters.apple.com/support/1691-apple-podcasts-categories
  - https://podcastcharts.byspotify.com/us
  - https://open.spotify.com/genre/0JQ5DArNBzkmxXHCqFLx2J
  - https://support.spotify.com/us/podcasters/article/changing-podcast-categories-on-spotify
  - https://www.thepodcasthost.com/planning/podcast-formats/
  - https://www.adorama.com/alc/popular-podcast-formats/
  - https://blog.youtube/news-and-events/1-billion-monthly-podcast-users/
confidence: verified
---

# How podcasts get sorted

Apple's 19 official podcast categories (which podcasters pick in their RSS feed), with the #1 show in each matching Spotify US category chart on 2026-09-30 as the example. Almost every category is a subject; the forms hide in the subcategories.

| Category | What the platform puts in it | Content category or form? | Example |
|---|---|---|---|
| Arts | Books, Design, Fashion & Beauty, Food, Performing Arts, Visual Arts | content | Booked, Blonde & Busy w/ Olivia Ponton |
| Business | Careers, Entrepreneurship, Investing, Management, Marketing, Non-Profit | content | The Diary Of A CEO with Steven Bartlett |
| Comedy | Comedy Interviews, Improv, Stand-Up | content, with forms as subcategories (interview, improv, stand-up) | The Joe Rogan Experience |
| Education | Courses, How To, Language Learning, Self-Improvement | mixed: "Courses" and "How To" are forms | The Mel Robbins Podcast |
| Fiction | Comedy Fiction, Drama, Science Fiction | form (audio drama), split by genre | Horror Stories |
| Government | no subcategories | content | no Spotify chart |
| History | no subcategories | content | The Rest Is History |
| Health & Fitness | Alternative Health, Fitness, Medicine, Mental Health, Nutrition, Sexuality | content | Huberman Lab |
| Kids & Family | Education for Kids, Parenting, Pets & Animals, Stories for Kids | audience; "Stories for Kids" is a form | no Spotify chart |
| Leisure | Animation & Manga, Automotive, Aviation, Crafts, Games, Hobbies, Home & Garden, Video Games | content | SoundEffectPodcast |
| Music | Music Commentary, Music History, Music Interviews | content, with forms as subcategories (commentary, interview) | MTV VMAs |
| News | Business News, Daily News, Entertainment News, News Commentary, Politics, Sports News, Tech News | mixed: "Daily News" and "News Commentary" are forms | The Daily |
| Religion & Spirituality | Buddhism, Christianity, Hinduism, Islam, Judaism, Religion, Spirituality | content | Live Free with Josh Howerton |
| Science | Astronomy, Chemistry, Earth Sciences, Life Sciences, Mathematics, Natural Sciences, Nature, Physics, Social Sciences | content | Science Vs |
| Society & Culture | Documentary, Personal Journals, Philosophy, Places & Travel, Relationships | mixed: "Documentary" and "Personal Journals" are forms | The Shawn Ryan Show |
| Sports | Baseball, Basketball, Cricket, Fantasy Sports, Football, Golf, Hockey, Rugby, Running, Soccer, Swimming, Tennis, Volleyball, Wilderness, Wrestling | content | Pardon My Take |
| Technology | no subcategories | content | All-In with Chamath, Jason, Sacks & Friedberg |
| True Crime | no subcategories | content (in practice nearly always narrative) | Crime Junkie |
| TV & Film | After Shows, Film History, Film Interviews, Film Reviews, TV Reviews | mixed: after show, review, interview are forms | The Rewatchables |

**Spotify's own browse menu is different.** On open.spotify.com the Podcasts page (2026-09-30) offers these tiles: Podcast Charts, Podcast New Releases, Chronically Online, Binge-Worthy Shows, RADAR Creators, Self-care, Lifestyle, Educational, Comedy, True Crime, History, News & Politics, Arts & Entertainment, Sports, Music. Some are subjects; "Binge-Worthy Shows" is a form (serialized), "Chronically Online" is a vibe, and "RADAR Creators" is an editorial program.

## Forms observed inside the categories

| Form | What it is | Where it shows up | Example |
|---|---|---|---|
| interview | one host, a different guest each episode | Comedy Interviews, Film Interviews, Music Interviews; dominates Business and Society & Culture | The Diary Of A CEO |
| conversation (co-host) | two or more regular hosts talking; the chemistry is the hook | Comedy, Sports, TV & Film | SmartLess; Pardon My Take |
| panel / roundtable | a host steering several guests on one topic | Technology, News, Sports | All-In with Chamath, Jason, Sacks & Friedberg |
| monologue (solo) | one voice, direct address | History, Education, Religion | Dan Carlin's Hardcore History (named by The Podcast Host) |
| narrative/documentary | reported, edited storytelling with music and multiple voices | True Crime, Society & Culture > Documentary, History | This American Life |
| audio drama (fiction) | scripted stories, from readings to full sound design | Fiction > Drama, Comedy Fiction, Science Fiction; Kids > Stories for Kids | Horror Stories |
| news (daily) | a short episode every weekday on one story or the headlines | News > Daily News | The Daily; Up First from NPR |
| commentary | a host reacting to the news or culture | News > News Commentary, Music Commentary | The Tucker Carlson Show |
| review / rewatch | hosts discussing a film or TV episode | TV & Film > Film Reviews, TV Reviews, After Shows | The Rewatchables |
| how-to / course | instruction, sometimes in lessons | Education > How To, Courses, Language Learning | ? |
| reading / reaction | hosts read and react to posts from the internet | Comedy, Society & Culture | Smosh Reads Reddit Stories |
| sleep / meditation audio | guided relaxation or deliberately calm storytelling | Health & Fitness, Education | Boho Beautiful Meditation; Boring History For Sleep |
| repurposed | material first made for radio, video, or print, re-released as a podcast | across categories | ? |
| video podcast | any of the above, filmed; YouTube reported 1 billion monthly podcast users in Feb 2025 | YouTube, Spotify video | The Joe Rogan Experience |
| mixed format | segments that combine solo, interview, and panel | across categories | ? |

## Watch and listen

![The Daily (The New York Times) — daily news](https://open.spotify.com/show/3IM0lmZxpFAY7CwMuv9H4g)

![This American Life — narrative/documentary](https://open.spotify.com/show/41zWZdWCpVQrKj7ykQnXRc)

![SmartLess — co-host conversation](https://open.spotify.com/show/0Yzd0g8NYmn27k2HFNplv7)

## Notes

- Apple's list is the de facto standard: podcasters set it in the `<itunes:category>` RSS tag, and Spotify's support page says that tag is one of three inputs to where a show appears (with the creator's own choice and Spotify editorial curation).
- Spotify's category charts (Top 50 per category) reuse 17 of Apple's top-level names and drop Government and Kids & Family. Category charts exist only in 7 markets (US, AU, BR, DE, MX, SE, GB), per the chart site's own code.
- The examples are #1 on each Spotify US category chart on 2026-09-30, pulled from the chart site's API. Charts update daily. A show can top a category whose name says little about it: Joe Rogan is #1 in Comedy; The Shawn Ryan Show, an interview show, is #1 in Society & Culture.
- The format typologies disagree on names but agree on the core set. The Podcast Host (Colin Gray, 2026-03-30) lists six: solo, co-hosted, interviews, roundtables, documentaries, fiction. Adorama (updated 2022-10-24) lists seven, adding repurposed content and mixed format. A search snippet named This American Life as the standard example of repurposed radio, but the Riverside article it seemed to come from now returns HTTP 410, so the repurposed row has no example.
- YouTube: the 1 billion monthly podcast users figure is YouTube's own, from its blog post of 2025-02-26 ("Drop the mic"). Press coverage says Edison Research found YouTube the most-used podcast service in the US; Edison's report itself was not checked, so treat that as secondhand.
- Not covered: Apple Podcasts' in-app browse shelves (editorial, change often) and YouTube's own podcast chart.
- Checked 2026-09-30 (fact-check pass): Arts (with its subcategories), Government, Leisure, Sports, True Crime and TV & Film rows against Apple's categories page, and the Arts and History examples against the Spotify US chart API; the three Spotify embeds resolve to The Daily, This American Life and SmartLess (the embed card shows the latest episode title, not the show name); no changes.
