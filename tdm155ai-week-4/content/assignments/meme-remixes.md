---
title: "Remix a Meme"
description: "Use AI tools to remix a meme, from a one-shot chat prompt to experiments with the OpenRouter image APIs, and collect your versions on a list-page."
---

# Remix a Meme

Choose a meme, use AI tools to remix it multiple times, and make a list-page that shows all your remixes together. We’ll spend the first part of class making these, then look at your work together.

**Week 4 · Activity 1 · Start in class September 30 and continue outside class this week.**

## Start with a form

Browse the [remixable memes](../memes/remix-gallery.md), 48 blank templates sorted by how they work with examples of remixes, or the whole [meme collection](../memes/README.md), and choose a recognizable meme to work with. Look closely at how it works: the roles, the relationship between image and caption, the setup, and the joke. What has to stay recognizable for a new version to work?

## Start with a one-shot prompt

Start in an AI chat interface that can generate images. Try asking for a remix in a single prompt, without supplying a reference image. Describe the meme and the change you want. How much of the format does the model already know? What does it get right, and what does it miss?

Save that first attempt so you can compare it with what comes next.

## Try the image APIs in OpenRouter

Move on to a more elaborate attempt using the image APIs in OpenRouter. Part of today’s goal is to get you new API keys for this week and make sure you remember how to use them. We’ll work through that setup in class.

The scripts from week 2 are included in this repo’s `utils/` folder. Open `utils/README.md` for the setup and commands. Run them from the repo root, outside `nextjs/`, and add this week’s keys to the root `.env` file. The image script works with both OpenRouter and fal; its `--ref` option lets you supply a saved reference image. Ask your coding assistant to help you run it and find the saved results.

Try supplying a reference image, giving more detailed instructions, or revising the result over several attempts. You can copy an image from the [remixable memes page](../memes/remix-gallery.md) to use as your image reference. Compare the results with your first one-shot prompt. Keep track of which tool or model you used and what you asked it to do.

## Go from literal to inventive

Begin with a fairly literal remix: preserve the composition and recognizable roles while changing the captions, characters, objects, or situation. Then push the transformation further. For example:

- Take a cartoon meme and make it look realistic.
- Take a photographic meme and recreate it with sock puppets.
- Keep the joke and relationships but change the setting or visual style completely.

Make multiple versions and compare them. What has to survive for the meme to remain recognizable? Does changing the medium change the joke? Guide and revise the AI’s results, and keep your attempts, including the ones that don’t quite work.

## Build a list-page

Collect all your remixes on one page so someone can scroll through them. Include the original meme or a link to the template, credit its source, and give each remix a short caption or title. Include the prompts and tool or model names so we can see how you got from one version to the next. A simple HTML page, a Markdown page that renders your images, or another shareable gallery is fine. You can ask an AI coding tool to help assemble the page. Keep your API keys out of the page and anything you share.

Look across the series. Which version works best? What did you change? Did a variation stop being recognizable as the original meme? Add a few observations to the page.

## Continue and share

We’ll spend the first part of class on this activity, then look at your work together. Be ready to show your attempts and talk about what worked, what surprised you, and what you want to try next. Continue making and comparing remixes outside class this week. Share the list-page in Slack, along with your reflection through the usual weekly routine.

This is a small experiment in learning through imitation and variation. Your [Unit 2 project](first-project.md) can pursue a different form. Also start this week’s [media inspiration board](media-board.md) to explore what that form might be.
