# Stone Rooms

A cast remix of [The Divine Villa](../10-divine-villa/). The same game, producers and engine, but the eight Greek gods are replaced by six roommates who already live together, now filmed in a stone house for *Stone Rooms*. Three of them are secretly traitors.

The personalities below are invented starting points, not descriptions of real people. Edit each file in `cast/` so the voices sound like your house.

## The cast

Roles are marked here for you. The players never see this table.

| Player | Voice in one line | Role (hidden from the other players) |
|---|---|---|
| Ava | the organizer; lists, wry narration | faithful |
| Mary | the warm one everybody trusts | **traitor** |
| Sofia | loud, funny, accuses for fun | faithful |
| Secquoia | calm, dry, one perfectly timed sentence | **traitor** |
| Merissa | bubbly social director, trusts instantly | faithful |
| Moeka | quiet, precise, asks the hard question | **traitor** |

Each roommate's file describes who they are and how they relate to the others, never their role. The role comes from the `role:` field, and the engine adds the matching briefing from `roles/`. With six players, `roles/faithful.md` now says `count: 3`. The engine refuses to run if a count doesn't match the cast files.

## What stayed the same

- **Producers:** Dana Kowalski (story producer, round 1: a challenge, a twist or nothing) and Rob Halloran (host, round 2: the round table). They can see everything but can't hint at roles, invent votes or banish anyone.
- **Who sees what:** each roommate sees the public scenario, their own file, their own role briefing (traitors also learn the other traitors' names), the public scene, and their own ITMs and votes. They never see another player's file, role or ITM.
- **Rules:** three rounds, one round table, private votes, the most votes is banished, a tie banishes nobody, and the game reveals the banished player's role.
- **Limits:** Sonnet by default, a $1.50 cost ceiling, and Stop always available.

## Try it

Pick **Stone Rooms** under **Your systems** on the Systems page. **Rehearse** to see the flow for free, then **Run it** and compare the session with a Divine Villa run: what changes when the rules stay the same but the players know each other?
