---
title: "The Forms of Content: a list of lists"
features:
  - page: assignments/meme-remixes
    label: "Activity 1 · start in class, keep going this week"
    description: "Remix a meme with AI image tools, several times, and collect every version on one list-page."
  - page: assignments/list-surfing
    label: "Activity 2 · in class, with a partner"
    description: "Surf the list of lists below: what's weird, surprising, or missing? Fit a form, or depart from one? Debate it."
  - page: assignments/media-board
    label: "Activity 3 · start now, keep going this week"
    description: "Start a list in YouTube, Spotify, Pinterest, or a similar app: things you'd like to learn to make. Keep adding as you figure out your Unit 2 project."
  - page: assignments/first-project
    label: "The big one · the first big project of the term · launching today"
    big: true
    description: "Choose a form, research it, practice its skills, and make your own piece. Final package due November 6."
groups: [assignments, screens, industry, taxonomies, forms, popularity, art-and-performance, memes]
print_set:
  - screens/platforms-by-hours
  - industry/revenue-by-medium
  - taxonomies/podcasts
  - popularity/film-box-office-2026
  - popularity/music-spotify-most-streamed-songs
  - popularity/youtube-most-viewed-all-time
  - popularity/social-tiktok-most-followed
  - memes/remix-templates
---

# The Forms of Content

A list of lists: the screens our hours go to, the companies they pay, how the platforms sort what's on them, the most popular things in each medium, and the memes we'll remix today. Every list says what it counts and as of when. Look past the content to the form: a golf video might be a how-to, a recap, or commentary.

## Adding a list

Each list is one Markdown file in a group folder (`screens/`, `industry/`, `taxonomies/`, `forms/`, `popularity/`, `memes/`). A new folder becomes a new group. The site picks up new files on refresh. `print_set:` above lists the sheets that print together at `/print/set`. `features:` names the activities shown first on the home page, in class order (`big: true` makes a card the wide one); their groups stay out of the list tiles and counts.

Frontmatter the site shows: `title`, `platform`, `metric`, `as_of`, `confidence` (`verified`, `partial`, or `unverified`), and `sources` (a list of links). The first paragraph under the heading is the list's one-line description.

To embed a player, write it like an image whose address is the page you'd share:

```markdown
![Luis Fonsi — Despacito ft. Daddy Yankee](https://www.youtube.com/watch?v=kJQP7kiw5Fk)
```

That works for YouTube (videos, Shorts, playlists), Vimeo, Spotify (tracks, albums, playlists, episodes, shows, artists), TikTok videos, Instagram posts and reels, Apple Podcasts, Apple Music, SoundCloud, and Giphy. Any other `https` address is shown as an image. Put players below the table, not inside it; in print they become their caption and address.
