# The purple app: Tag Trail

Whose: Ava Giguere

What it is: A riddle hunt inspired by the old "follow the clues to a hidden spot" kids' board games. Two teams each tap their team card to get a riddle. The riddle points to a hiding spot, where tapping the sticker gives the next riddle. Every round reshuffles each team's path, and both paths end at the same randomly chosen final destination. The first team to tap it wins.

Cards (6 tags):

| tag | path | what it does |
| --- | --- | --- |
| card 1 | `/purple/team/a` | This phone joins Team A (a cookie) and shows Team A's current riddle. Tap it again to see the riddle if you lose it. |
| card 2 | `/purple/team/b` | Same, for Team B. |
| sticker 1–4 | `/purple/s/1` … `/purple/s/4` | One sticker per hiding spot. Checks the tap against your team's route. **Right spot:** next riddle (or the trophy if it's the final destination). **Wrong spot:** "Not here!" and a 15-second penalty. **A spot you already found:** a reminder of your current riddle. |

Other pages (not on cards):

- `/purple/host` starts a round, edits each spot's name and riddles (saved to `spots.json`), shows each team's route behind a spoiler button, and lists the URL to write on each tag.
- `/purple/board` is the live scoreboard (progress, time + penalties, who won). Put it on a laptop at the start line.

Mechanics, in `MECHANICS.md` terms:

- **Scale:** one-to-many (each team, many stickers) plus the web (both teams on the same stickers, one scoreboard).
- **Type:** card → our server → phone, dynamic. The stickers never change, but what each one says depends on which team taps it and how far along they are, so a round can be reshuffled without rewriting any tag.
- **Who tapped:** the team card sets a `purple_team` cookie, so any number of phones can play for a team.
- **Transmitted:** a short URL only.

Notes:

- Round state lives in the dev server's memory. Restarting `pnpm dev` ends the round; spots and riddles stay in `spots.json`.
- Riddles are per spot, not per step. Each round picks one of the spot's riddles at random, so write two or three per spot for replays.
- Reloading a sticker page counts as another tap, so a refreshed wrong tap adds another penalty.
- Write a card: `cd ../nfc-tools && ./write_url.py "$(cat ../nfc-app/.tunnel-url)/purple/s/1"`
