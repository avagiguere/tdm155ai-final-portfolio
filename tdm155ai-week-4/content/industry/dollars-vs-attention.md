---
title: Dollars vs. attention
slug: dollars-vs-attention
group: industry
packet: P2
platform: various
medium: mixed
metric: US revenue in 2025 (USD, nominal) divided by total US hours spent in 2025; dollars per hour of attention
as_of: 2025 full year (a few inputs are 2025 forecasts or single quarters of 2025; see Notes)
retrieved: 2026-09-30
geography: United States
sources:
  - https://www.bls.gov/news.release/atus.t11a.htm
  - https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/national/asrh/nc-est2025-agesex-res.csv
  - https://csimagazine.com/csi/parks-reports-2030-growth.php
  - https://www.theesa.com/2025-u-s-consumer-spending-on-video-games-nears-pandemic-level-peak-at-60-7-billion-second-highest-on-record/
  - https://www.iab.com/news/digital-ad-revenue-climbs-to-nearly-300b-as-iab-celebrates-30-year-anniversary/
  - https://www.iab.com/?p=182529
  - https://www.insideradio.com/free/social-media-forecast-users-will-grow-1-7/article_8b26a88b-2fd0-4b43-a685-a29286961132.html
  - https://www.musicweek.com/labels/read/riaa-us-revenue-hits-record-high-as-vinyl-sales-pass-1-billion/093770
  - https://www.edisonresearch.com/how-do-americans-spend-their-day-with-audio/
  - https://greaterpublic.org/blog/queen-of-the-road-edisons-latest-share-of-ear-data-confirms-radios-dominance-for-public-media-sponsors/
  - https://radioink.com/?p=89842
  - https://publishers.org/news/aap-statshot-annual-report-publishing-revenues-totaled-33-4-billion-for-calendar-year-2025/
  - https://www.boxofficemojo.com/year/
  - https://www.smartbrief.com/original/streamers-see-revenue-boost-in-2025
confidence: partial
chart:
  type: scatter
  x: hours_bn   # total US hours per year, billions
  y: revenue_bn # US revenue, 2025, billions of USD
  label: medium
  data:
    - { medium: "TV (pay TV + streaming subscriptions)", revenue_bn: 186.5, hours_bn: 269.5, dollars_per_hour: 0.69 }
    - { medium: "Social media", revenue_bn: 117.7, hours_bn: 147.6, dollars_per_hour: 0.80 }
    - { medium: "Video games", revenue_bn: 60.8, hours_bn: 64.0, dollars_per_hour: 0.95 }
    - { medium: "Books (all publishing)", revenue_bn: 33.4, hours_bn: 27.9, dollars_per_hour: 1.20 }
    - { medium: "AM/FM radio", revenue_bn: 12.3, hours_bn: 169.0, dollars_per_hour: 0.07 }
    - { medium: "Music streaming", revenue_bn: 9.5, hours_bn: 152.7, dollars_per_hour: 0.06 }
    - { medium: "Podcasts", revenue_bn: 2.9, hours_bn: 52.8, dollars_per_hour: 0.05 }
---

# Dollars vs. attention

How much money each medium took in the United States in 2025, set against how many hours Americans spent with it, giving a rough price of an hour of attention. Revenue comes from industry bodies and analysts (Circana/ESA, IAB, RIAA, AAP, BIA, Parks Associates); time comes from the government's American Time Use Survey, Edison Research, and eMarketer.

**Geography and year: United States, 2025.** Both sides of every row are US figures for 2025. The global figures in [revenue by medium](revenue-by-medium.md) (PwC's ~$3.5 trillion total) are not used here, because no matching global time figures exist for most media.

| Medium | Revenue ($bn) | Time (hours per person per day) | Total hours per year (bn) | $ per hour of attention | Sources |
|--------|---------------|---------------------------------|---------------------------|-------------------------|---------|
| Books (all publishing, incl. course materials) | 33.4 | 0.27 (reading for personal interest, people 15+) | 27.9 | $1.20 | [AAP](https://publishers.org/news/aap-statshot-annual-report-publishing-revenues-totaled-33-4-billion-for-calendar-year-2025/); [BLS ATUS](https://www.bls.gov/news.release/atus.t11a.htm) |
| Video games | 60.8 | 0.62 (games and leisure computer use, people 15+) | 64.0 | $0.95 | [ESA / Circana](https://www.theesa.com/2025-u-s-consumer-spending-on-video-games-nears-pandemic-level-peak-at-60-7-billion-second-highest-on-record/); [BLS ATUS](https://www.bls.gov/news.release/atus.t11a.htm) |
| Social media (ad revenue) | 117.7 | 1.90 (1 h 54 min per adult user) | 147.6 | $0.80 | [IAB](https://www.iab.com/news/digital-ad-revenue-climbs-to-nearly-300b-as-iab-celebrates-30-year-anniversary/); [eMarketer via Inside Radio](https://www.insideradio.com/free/social-media-forecast-users-will-grow-1-7/article_8b26a88b-2fd0-4b43-a685-a29286961132.html) |
| TV (pay TV + streaming subscriptions; ads not included) | 186.5 | 2.61 (watching TV, people 15+) | 269.5 | $0.69 | [Parks Associates via CSI](https://csimagazine.com/csi/parks-reports-2030-growth.php); [BLS ATUS](https://www.bls.gov/news.release/atus.t11a.htm) |
| AM/FM radio (local ad revenue) | 12.3 | 1.59 (people 13+) | 169.0 | $0.07 | [BIA via Radio Ink](https://radioink.com/?p=89842); [Edison via Greater Public](https://greaterpublic.org/blog/queen-of-the-road-edisons-latest-share-of-ear-data-confirms-radios-dominance-for-public-media-sponsors/) |
| Music streaming (recorded music's streaming revenue) | 9.5 | 1.44 (streaming music + YouTube for music, people 13+) | 152.7 | $0.06 | [RIAA via Music Week](https://www.musicweek.com/labels/read/riaa-us-revenue-hits-record-high-as-vinyl-sales-pass-1-billion/093770); [Edison](https://www.edisonresearch.com/how-do-americans-spend-their-day-with-audio/) |
| Podcasts (ad revenue) | 2.9 | 0.50 (people 13+) | 52.8 | $0.05 | [IAB](https://www.iab.com/?p=182529); [Edison via Greater Public](https://greaterpublic.org/blog/queen-of-the-road-edisons-latest-share-of-ear-data-confirms-radios-dominance-for-public-media-sponsors/) |
| Cinema (box office, US + Canada) | 8.66 | not sourced | – | not computed | [Box Office Mojo](https://www.boxofficemojo.com/year/) |

## What the numbers say

- Books, video games, social media, and TV each bring in somewhere between about 70 cents and $1.20 per hour of attention.
- The audio media (radio, music streaming, podcasts) bring in 5 to 7 cents an hour, roughly a tenth of what the screen media earn.
- AM/FM radio and music streaming each take about as many total hours as social media (150–170 billion), but social media earns about ten times as much from that time.
- TV takes the most hours and the most money of any row; books take the fewest hours and earn the most per hour.

## Notes

- **The arithmetic.** Total hours = hours per person per day × population × 365. Dollars per hour = revenue ÷ total hours. Rounded to one decimal (hours) and to the cent.
- **Populations** (Census Vintage 2025, July 1, 2025, from the single-year-of-age file): people 15+ = 282,885,164 (the ATUS universe is the civilian population 15+, so this slightly overstates it); people 13+ = 291,176,463 (Edison's universe). Social media uses eMarketer's 212.8 million US adult social network users, since its 1 h 54 min is per adult user; teen users are left out of the time side but their ads are in the revenue side.
- **ATUS counts only the main activity.** TV watched while doing something else is not counted, so TV hours are low compared with Nielsen or eMarketer. ATUS 2025, Table 11A: watching TV 2.61 h, reading 0.27 h, playing games and computer use for leisure 0.62 h per day.
- **Video games time is too high, so its rate is too low.** ATUS's games category also includes social media and other leisure computer use (BLS release text). No US average play time was found: the ESA's 2026 Essential Facts booklet gives only the share who play 1+ hours a week (67%; 212.3 million weekly players). Revenue is Circana's restated 2025 total ($60.8B; ESA's February release said $60.7B).
- **TV revenue is consumer subscriptions only.** Parks Associates' total US subscription TV and video revenue ($186.5B) is a forecast figure for 2025 published December 2025. TV advertising (broadcast, cable, streaming ads) is not included, so TV's true rate is higher. For comparison, Convergence Research (via SmartBrief) puts cable, satellite, and telco TV subscriptions alone at $64B in 2025.
- **Audio time.** Edison Share of Ear, Q3 2025: Americans 13+ spent 3 h 53 min a day with audio; 64% of it was ad-supported; AM/FM radio had 64% of ad-supported time (the same page also says 62%) and podcasts 20%. Radio = 233 min × 0.64 × 0.64 = 95.4 min; podcasts = 233 × 0.64 × 0.20 = 29.8 min. Music streaming uses Edison's Q2 2025 shares of all audio time (streaming music 23%, YouTube for music and music videos 14%) applied to the Q3 total: 233 × 0.37 = 86.2 min. Mixing quarters is a shortcut. The Q2 shares for YouTube (14%) and podcasts (10%) come from a search summary of the Edison graphic, not the fetched text, which confirms only the 23% and "just over one-third" for AM/FM.
- **Radio revenue** is BIA's April 2025 forecast of local radio advertising (over-the-air plus digital) for 2025, not an actual. Network radio and SiriusXM are not included. A later BIA update lowered its radio outlook; that figure was not fetched.
- **Music revenue** is the $9.5B streaming share of the RIAA's $11.5B US wholesale total (reported for the first time at wholesale rather than retail value). Physical sales, downloads, and sync ($2B) are left out because Edison's time for owned music was not used. Music heard on the radio is counted in the radio row, not here.
- **Podcasts** are US ad revenue only ($2.862B, IAB). Subscriptions and listener support are not included.
- **Books** compare all publishing revenue (trade, education, course materials, professional) with all reading for personal interest (books, magazines, newspapers, online). Both sides are broader than "books"; treat the row as rough.
- **Cinema left out of the ratio.** Box Office Mojo gives $8.66B domestic box office for 2025. A search summary of The Numbers gave 768 million tickets at $11.31 average; The Numbers pages could not be fetched, so the time side is not sourced. For scale only: 768 million tickets × about 2 hours would be about 1.5 billion hours, or roughly $5–6 per hour, far above every other row.
- **Not covered:** linear TV and streaming as separate rows (no free US revenue split matched to ATUS time), live music, and newspapers/magazines.
- **Weakest inputs:** video games time (includes social media and other computer use), and TV revenue (subscriptions only, a forecast figure).
- Checked 2026-09-30 (fact-check pass): revenue inputs Books $33.4B (AAP) and Video games $60.8B (ESA's March 2026 restatement note) and Social $117.7B / Podcasts $2.9B (IAB); time inputs TV 2.61 h, reading 0.27 h, games 0.62 h (BLS ATUS Table 11A, 2025) and Edison's 3 h 53 min, 64% ad-supported, 64% AM/FM, 20% podcasts (Greater Public); recomputed total hours for all seven rows and $/hour for TV (186.5 ÷ 269.5 = $0.69) and Books (33.4 ÷ 27.9 = $1.20); the `chart:` block matches the table row for row; no changes.
