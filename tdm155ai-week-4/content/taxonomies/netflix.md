---
title: How Netflix sorts things
slug: netflix
group: taxonomies
packet: P3
platform: Netflix
medium: video (film and TV)
metric: category structure (browse genres, micro-genre codes, Top 10 lists)
as_of: 2026-09-27
retrieved: 2026-09-30
sources:
  - https://www.netflix.com/us/browse/genre/34399
  - https://www.netflix.com/us/browse/genre/83
  - https://www.netflix.com/tudum/top10/
  - https://www.netflix.com/tudum/top10/most-popular
  - http://about.netflix.com/en/news/top-10-things-about-netflix-top-10
  - https://www.whats-on-netflix.com/news/the-netflix-id-bible-every-category-on-netflix/
  - https://www.npr.org/sections/alltechconsidered/2014/01/02/259128268/netflix-built-its-microgenres-by-staring-into-the-american-soul
  - https://flowingdata.com/2014/01/03/how-netflix-creates-movie-micro-genres/
confidence: partial
---

# How Netflix sorts things

Netflix sorts its catalog three ways at once: broad browse genres (each a page at netflix.com/browse/genre/<code>), tens of thousands of generated micro-genres behind numeric codes, and a public Top 10 site that splits everything by film/TV and English/non-English.

## 1. Browse genres (Netflix's own genre pages)

Each name below is the page title Netflix served for that code on 2026-09-30 (logged-out US site). Examples are titles that appeared in that genre's row on the Movies or TV Shows page the same day.

| Category | What the platform puts in it | Content category or form? | Example |
|---|---|---|---|
| Movies (34399) | All films | Form (feature film) | [UNABOMBER](https://www.netflix.com/us/browse/genre/34399) |
| TV Shows (83) | All series; the page blurb names "sitcoms to dramas to travel and talk shows" | Form (series) | [Bridgerton](https://www.netflix.com/us/browse/genre/83) |
| Action & Adventure Movies (1365) | Action films | Content | — |
| Anime (7424) | Japanese animation, films and series | Form (animation) + origin | — |
| Comedy Movies (6548) | Comedies | Content (tone) | Happy Gilmore 2 |
| Dramas (5763) | Dramas | Content (tone) | — |
| Essential Horror Flicks (8711) | Horror | Content | — |
| Thrillers (8933) | Thrillers | Content | — |
| Best Sci-Fi Movies (1492) | Science fiction | Content | — |
| Best Romantic Movies (8883) | Romance | Content | — |
| Children & Family Movies (783) | Films for kids and families | Audience | KPop Demon Hunters (in "Family Movies") |
| International Movies (78367) | Non-US films | Origin | — |
| Independent Movies (7077) | Indie films | Production mode | — |
| Best Documentaries (6839) | Documentaries | Form (documentary) | — |
| Stand-Up Comedy (11559) | Comedy specials | Form (stand-up special) | — |
| Reality TV Shows (9833) | Unscripted series | Form (reality) | — |
| TV Sitcoms (3903) | Half-hour comedies | Form (sitcom) | Seinfeld (on the TV Sitcoms page) |
| TV Cartoons (11177) | Animated series | Form (animation) | — |
| Music (1701) | Music films and concerts | Content | — |
| Sports Movies (4370) | Sports films | Content | — |

The Movies and TV pages also show mood and length rows that are not genres at all: "Gritty Movies" (3223), "30-Minute Laughs" (81602050), "Bingeworthy TV Dramas", "Familiar TV Favorites", "Crowd Pleasers", "Award-Winning Movies" (89844), and "Only on Netflix" (839338).

## 2. Micro-genres (the famous codes)

In 2014 Alexis Madrigal and Ian Bogost (The Atlantic) scraped 76,897 of these "altgenres" and found they are built like Mad Libs: adjectives + region + genre + "based on" + "set in" + "about" + age. "Romantic" was the most-used adjective (5,272 categories). Codes and names below are from What's on Netflix's list (updated 2026-04-16); the ones marked live returned a Netflix page with that title on 2026-09-30, the others did not open logged-out.

| Category | What the platform puts in it | Content category or form? | Example |
|---|---|---|---|
| Goofy Cult Late Night Comedies (4772) | Stacked tone words on a genre | Content + tone | [code 4772](https://www.netflix.com/browse/genre/4772) |
| Satanic Stories (6998) | Films about the devil and cults | Content | [code 6998](https://www.netflix.com/browse/genre/6998) |
| Gory Satires (1663) | Violent comedy | Content + tone | [code 1663](https://www.netflix.com/browse/genre/1663) |
| Deep Sea Horror Movies (45028) | Horror set underwater | Content + setting | [code 45028](https://www.netflix.com/browse/genre/45028) |
| Quirky Spy Comedies (3584) | Comic spy films | Content + tone | [code 3584](https://www.netflix.com/browse/genre/3584) |
| Mockumentaries (26), live | Fake documentaries | Form | [code 26](https://www.netflix.com/browse/genre/26) |
| Documentary Series (10105), live | Multi-episode documentaries | Form (docuseries) | [code 10105](https://www.netflix.com/browse/genre/10105) |
| Competition Reality TV (49266), live | Elimination and contest shows | Form | [code 49266](https://www.netflix.com/browse/genre/49266) |
| True Crime (108820), live | Documentaries and dramas about real crimes | Content + form | [code 108820](https://www.netflix.com/browse/genre/108820) |
| Lavish Reality Lifestyles (81418611), live | Rich-people reality series | Content + form | [code 81418611](https://www.netflix.com/browse/genre/81418611) |

## 3. The Top 10 site (Tudum)

Ranked by "views": hours viewed divided by runtime, Monday to Sunday, published Tuesdays. The latest week on 2026-09-30 was 9/21/26–9/27/26 (No. 1 English film: UNABOMBER, 16.4M views).

| Category | What the platform puts in it | Content category or form? | Example |
|---|---|---|---|
| Movies \| English | Weekly top 10 English-language films | Form + language | [UNABOMBER](https://www.netflix.com/tudum/top10/) |
| Movies \| Non-English | Weekly top 10 non-English films | Form + language | [Top 10](https://www.netflix.com/tudum/top10/) |
| Shows \| English | Weekly top 10 English-language series (by season) | Form + language | Monster: The Lizzie Borden Story (No. 1 two weeks, per Tudum) |
| Shows \| Non-English | Weekly top 10 non-English series | Form + language | [Top 10](https://www.netflix.com/tudum/top10/) |
| All Time ("Most Popular") | Each of the four lists ranked by views in a title's first 91 days | Form + language | [Most Popular](https://www.netflix.com/tudum/top10/most-popular) |
| Global vs. 93 countries | The same four lists for the world or for one country | Geography | [Top 10](https://www.netflix.com/tudum/top10/) |

## Forms observed inside the categories

| Form | What it is | Where it shows up | Example |
|---|---|---|---|
| feature film | One-off movie | Movies, every film genre | Top Gun: Maverick (No. 10, 9/21–9/27) |
| docuseries | Multi-episode documentary | Documentary Series (10105), True Crime | — |
| true crime | Real-crime story, as documentary or drama | True Crime (108820); What's on Netflix's review calls UNABOMBER a "true crime origin story" | UNABOMBER |
| stand-up special | One comedian, one hour, one stage | Stand-Up Comedy (11559) | — |
| reality competition | Contestants eliminated over a season | Competition Reality TV (49266), Crowd Pleasers | The Great British Baking Show |
| sitcom | Half-hour comedy series | TV Sitcoms (3903), 30-Minute Laughs | Seinfeld |
| anime | Japanese animated series or film | Anime (7424), Crowd Pleasers | Demon Slayer: Kimetsu no Yaiba |
| kids animation | Animated series for children | TV Cartoons (11177), Crowd Pleasers | PAW Patrol |
| mockumentary | Fiction shot as documentary | Mockumentaries (26) | — |
| music video | Song set to images | Tudum clips for a Top 10 film | KPop Demon Hunters, "Golden" |
| trailer | Promotional cut of a title | Tudum and Netflix YouTube | UNABOMBER trailer (below) |
| explainer ("ending explained") | Article or video unpacking a plot | Tudum, next to the Top 10 | "UNABOMBER Ending Explained" |

## Watch and listen

![Netflix — UNABOMBER | Official Trailer](https://www.youtube.com/watch?v=B3tR6qQjbgI)

## Notes

- The browse-genre table uses Netflix's own page titles for each code, fetched logged-out from the US site. The genre menu a signed-in member sees in the app was not captured, so the set of top-level genres may differ slightly.
- Micro-genre codes 4772, 6998, 1663, 45028, and 3584 come from What's on Netflix's list and did not open for a logged-out visitor on 2026-09-30 (the page came back untitled); they may be member-only or retired. The 76,897 figure and the Mad Libs grammar are Madrigal's 2014 findings, reported by NPR and FlowingData (The Atlantic itself could not be fetched).
- Top 10 method (views = hours viewed ÷ runtime; weekly lists Monday–Sunday; Most Popular = first 91 days) is from Netflix's "Top 10 Things to Know About Our Weekly Top 10."
- Dating shows and limited series were requested as forms but no Netflix code for them was checked, so they are left out rather than guessed.
- The point for class: Netflix's own labels mix content (horror, sports), tone (gritty, goofy), audience (kids), origin (British, anime), length (30-minute), and form (docuseries, stand-up, mockumentary, competition reality) in one menu.
- Checked 2026-09-30 (fact-check pass): Movies (34399) and TV Sitcoms (3903) rows against the live Netflix genre pages, 30-Minute Laughs (81602050) as a row on the sitcom page, and the Top 10 (UNABOMBER No. 1 at 16.4M views, Top Gun: Maverick No. 10, Monster: The Lizzie Borden Story No. 1 for a second week) against Tudum; trailer embed confirmed. Changed the sitcom example to "on the TV Sitcoms page" because there Seinfeld sits in a "30-Minute Hits" row, not "30-Minute Laughs".
