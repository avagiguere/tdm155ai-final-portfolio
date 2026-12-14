---
title: "Research: orchestration, in AI and in human practice"
description: The glossary and research notes for TDM 155AI class 9 (agents, systems, orchestration), with what is in each file and how far it has been checked.
author: claude (RS research pane, TDM 155AI week 9)
date: 2026-11-04
status: "glossary, seven notes, two card libraries, and a documentation set drafted Nov 4; agent research, check before citing"
order: 0
---

# Research: orchestration, in AI and in human practice

This is the research for TDM 155AI class 9, Wednesday, November 4, 2026: *agents, systems, orchestration*, with directing, producing, and choreography in the background. Marlon asked for research and a glossary "related to agents, loops and graphs in AI engineering and agent orchestration and products/labs on the one hand and things like orchestration in music, choreography in dance, directing in film and theatre, producing in reality TV, management in labs and academic environments, leading/founding a startup, etc."

These files are the source. The week 9 app (`tdm155ai/tdm155ai-week-9`) copies them into its own content folder to show them on screen and in print. Edit them here.

## The files

| file | what it is | status |
| --- | --- | --- |
| [glossary.md](glossary.md) | core terms, each with an AI-engineering sense, a human-practice sense, an example from a theater of agents, and sources | 113 terms in 14 sections, from the big words (agentic AI, tool, loop and graph engineering) through the class sequence to the topics of notes 01–07, Nov 4 |
| [reading-path.md](reading-path.md) | what to read for each step of the class, from one loop to observers feeding a dashboard, drawn from everything here | done, Nov 4 |
| [notes/01-agent-products-as-of-nov-4.md](notes/01-agent-products-as-of-nov-4.md) | the agent products and frameworks as of today: dots, Grok Bot, Muse, Claude Duet, ChatGPT Work, OpenClaw, Hermes, LangGraph, CrewAI, Agent Builder, Agents SDK, ADK, Microsoft Agent Framework, MCP | done, about 4,200 words |
| [notes/02-simulations-of-people.md](notes/02-simulations-of-people.md) | Axelrod's tournaments, agent-based models, *Generative Agents*, LLMs in Werewolf and Diplomacy, and the critiques | done, about 4,000 words |
| [notes/03-reality-tv-and-game-masters.md](notes/03-reality-tv-and-game-masters.md) | reality-TV producing (story producers, confessionals, frankenbiting, casting) and game masters and moderators | done, about 4,800 words |
| [notes/04-choreography-scores-and-conducting.md](notes/04-choreography-scores-and-conducting.md) | choreography and dance notation, chance procedures, game pieces, conduction, *In C* | done, about 4,800 words |
| [notes/05-labs-startups-and-coaches.md](notes/05-labs-startups-and-coaches.md) | research labs, startups and founders, sports coaching | done, about 4,800 words |
| [notes/06-drama-managers-and-interactive-narrative.md](notes/06-drama-managers-and-interactive-narrative.md) | the director layer for class step 2: *Façade*'s drama manager, experience management, Left 4 Dead's AI Director, LLM directors 2024–2026, commedia scenarios, *Sleep No More*, Forum Theatre | done, about 2,850 words |
| [notes/07-how-ensembles-fail-and-how-to-watch-them.md](notes/07-how-ensembles-fail-and-how-to-watch-them.md) | failure modes (the MAST taxonomy, conformity, persona drift, loops), judge bias, tracing, coding observations, and a proposed event log and dashboard | done, about 3,100 words |
| [libraries/](libraries/README.md) | card libraries to mix: [ensembles](libraries/ensembles.md) (Friends, Seinfeld, the Olympians, the nine Muses, the Beatles, the Backstreet Boys; 40 character cards) and [formats and mechanics](libraries/formats-and-mechanics.md) (10 podcast and radio cards, 10 reality-show cards) | done, Nov 4 |
| [documentation/](documentation/README.md) | the official documentation behind agent products, harnesses, and APIs: a [catalog](documentation/catalog.md) of 80 cards with direct links to official pages, a [history](documentation/history.md) of agent APIs with the Assistants deprecation case, and 24 [papers and essays](documentation/papers-and-essays.md) | done, Nov 4; every link opened that day |

## What was already covered elsewhere

These files don't repeat the Lab's *Orchestration across industries* essays (seven long drafts written by research agents on November 1, 2026, in the `ll-26-27/mk-agent-studies` repository, `content/orchestration-across-industries/`). Those essays cover data pipelines, intelligence analysis, the firm, production crews (the film set, the stage manager, the orchestra, animation, the newsroom, the writers' room, improv), command and control (mission command, incident command, cockpits, hospitals, the kitchen brigade), scholarship at scale, and the history of software orchestration with the agent platforms of 2026. The glossary cites them as "Nov 1 essay NN." The notes here fill what they left out: reality TV, choreography, labs, startups, coaching, simulations of people, and the products as of today.

## What the notes found, in brief

- **Products (note 01).** The Nov 1 survey mostly holds. Corrections from first-party pages: Muse asks before sensitive actions, Duet launched Oct 21 and includes Ultra plans, and dots' second rule reads "Take action when you say so." Agent Builder still shuts down Nov 30, 2026. OpenClaw's heartbeat is now ordinary automation jobs. OpenAI's own pages refused the agent (403), so the dots detail comes from learn.chatgpt.com.
- **Simulations (note 02).** The scoring rule decides the winner: Tit for Tat won Axelrod's tournaments, but later reruns with other designs or 1% noise crown other strategies. Smallville publishes numbers a student can copy (memory weights, the reflection threshold, planning levels). LLM Werewolf, with hidden roles and a separate moderator, is the closest model for class step 3.
- **Reality TV and game masters (note 03).** Confessionals are prompt design (finish the sentence, present tense, no yes/no questions). Story is found after the fact in a string-out, which is the observer layer. Frankenbiting is trivial and traceless with agents, so the note proposes a rule: observers quote only whole turns, by ID. The Mafia moderator is a ready-made deterministic referee.
- **Choreography and scores (note 04).** Forsythe's *One Flat Thing, reproduced* runs on 200-plus cues the dancers pass among themselves, with no conductor. Zorn's *Cobra* separates "when and with whom" (the prompter) from "what" (the players). Riley's *In C* is a loop with a local stop condition.
- **Labs, startups, and coaches (note 05).** The NFL's coach-to-player radio cuts off at 15 seconds on the play clock, and each team has three timeouts per half: a budget for human intervention. The film session is an observer that runs after the game. Founder mode is a question about skip-level control. Peer review became standard later than people assume (*Nature*, 1973).

These are summaries of agent drafts. Each note lists what its author could not reach.

## How claims are marked

Every claim is marked as one of three kinds: read and checked by the agent that wrote it (with the date), taken from an earlier draft and not re-read, or unverified. Product claims are dated. Everything here was drafted by Claude agents. It is research, not Marlon's plan, and nothing in it reports what happened in class. Check it before citing.

## How it was made

The RS pane of the "TDM 155AI week 9" orchestration (run `20261104T113405532Z-280196ef`), Claude Code thread `05c17964-b058-4a2a-8234-fa1318fdea74`, started in `mk-27/apps/the-notebook` on mk's HUIT laptop. The glossary was written in the pane, and the five notes by research subagents briefed from it. Batch 2 of the glossary gathers the notes' "Glossary candidates" sections (two duplicates merged, four terms already in batch 1 left out) and adds eight terms written in the pane.
