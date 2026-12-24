---
title: "Context me back"
description: "A tiny experiment into what frontier models do when you hand them control of their own context management."
pubDate: "Dec 22 2026"
draft: false
---

I’m not *usually* the kind of engineer to obsess over tools, but lately, I’ve been enjoying Cursor Projects[^1]. The focal point of its UX is a single coordinator per project, which you chat to for days, weeks, even months. It feels seamless and is a far cry from the days of early 2026, when the threat of reaching the end of the context window still loomed large over many agent chats.

In the last year, an immense amount of research and experimentation has gone into building harnesses and interfaces, resulting in increasingly powerful and intuitive agentic coding products. But recently, Microsoft Research released a paper on [Freehand](https://microsoft.github.io/FreeHand/), a harness they built to test whether [The Bitter Lesson](https://www.cs.utexas.edu/~eunsol/courses/data/bitter_lesson.pdf) was finally ready to cannibalise *harness engineering itself*. The results showed that handing off harness responsibilities to frontier models leads to faster, better and cheaper results.

Suddenly, our inability to peek under the hood of closed-source agents just became far less envy-inducing... now we can just watch what the frontier models decide to do instead. In that vein, I decided to try running a small experiment to see how exactly agents approach managing their context (or “working memory”, as the Freehand paper puts it).

## Focussing the scope

Freehand changes a bunch of things at once:

- **The prompt**: Mainstream coding agents typically use thousands of words for their system (or starting) prompt. Freehand’s uses \~200, describing the runtime and nothing else.
- **The tools:** Codex, Claude Code and OpenCode are all equipped with somewhere between 10 and 25 tools. Freehand just uses one: the bash tool.
- **The timeout**: Most agents give every command a fixed time limit and check on long jobs at set intervals. Freehand lets the model choose each command’s time limit and run long jobs in the background.
- **Context management**: A model’s context window is only so large, and long chats will easily exceed it. Many harnesses tackle this with [compaction](https://agentpatternscatalog.github.io/patterns/patterns/context-compaction.html), summarising and shortening the current context once it hits a certain threshold. Freehand instead lets the model edit its own conversation history and decide for itself what to keep.

Rather than take all that on at once, I decided to look at the effects of changing only two things.

1. **Context management**: This is the main change and the only difference between the two setups I used. One uses Pi’s automatic compaction; the other lets the model manage its own transcript.
2. **The tools**: A secondary change was limiting both setups to a single tool, like Freehand. More details on that below!

## The setup

### The harness

For the tests, I used [Pi](https://pi.dev), an open-source agent harness with a minimal core, similar to Freehand, that is designed to be customised through extensions. It only has four tools by default and its prompt and tool definitions combined sit at a mere hundreds of tokens.

For this experiment, I swapped those four tools out for a single custom tool in both setups, a sandboxed JavaScript workspace (running in QuickJS, with no shell or network access) where the agent could read and write files and run code. This wasn’t about giving the models more freedom, since Pi’s bash tool can run scripts too. It was about running a fair experiment: both setups got an identical tool, the sandbox kept the agents contained, and it made it easy to record exactly what each agent did.

One notable difference between Pi and Freehand is that, like most agents, Pi comes with automatic compaction turned on by default, providing a ready-made baseline for free. For the second setup, I built an extension that switches off compaction and hands the agent its conversation as a file it can edit, so it can remove old messages, reorder them or leave itself notes.

### The models

Next was the question of which model to use. Because this is purely an experiment to satisfy my own curiosity rather than an attempt at groundbreaking research with industry-wide repercussions, I decided to milk my ChatGPT Pro subscription and start with GPT-6 Astra (which was used in the Freehand paper), then reran it with the newer GPT-6.3 Astra to see if it would behave any differently.

Claude Opus 5.6 then dropped in the middle of me working on this, so as a bonus, I decided to give it and its predecessor, Opus 5.5, a spin as well.

### The task

Rather than pick one of the tasks from the paper, I decided to adapt the FactConsolidation MH task from [MemoryAgentBench](https://huggingface.co/datasets/ai-hyz/MemoryAgentBench), an open benchmark for agent memory.

Each model received 2,310 numbered statements[^2] in eight batches, then ten questions about them. Many of the statements are directly overridden by later ones, and some of the questions require chaining several statements together. The body of statement text itself would constitute \~32k tokens – light work for even more basic models these days – so I capped the context window at a very cosy 16k to force the agent into a corner.

Each run also had a budget of 25 model calls, summaries included, and every turn told the model how many it had used. The brief covered the basics too: the largest serial number wins, the current batch sits in current.txt, and setting done=true moves on to the next stage.

## The results are in

Across all four models I tested, the agents that managed their own context kept a short pointer to their files, while the automatic summaries from Pi’s compaction kept copying the files’ contents back in. Every completed run scored 9/10, missing the same question, and the model-managed runs got there with a fraction of the output.

<div class="table-scroll" role="region" aria-label="Results by model and setup" tabindex="0">

| Model | Setup | Result | Model calls | Output tokens | Estimated cost\* |
| --- | --- | --- | ---: | ---: | ---: |
| GPT-6 Astra | Automatic compaction | 9/10 | 20 | 5,825 | $1.36 |
| GPT-6 Astra | Model-managed | 9/10 | 21 | 1,910 | $0.96 |
| GPT-6.3 Astra | Automatic compaction | 9/10 | 21 | 5,180 | $1.14 |
| GPT-6.3 Astra | Model-managed | 9/10 | 24 | 1,443 | $0.84 |
| Claude Opus 5.5 | Automatic compaction | Stopped at batch 6 | 13 | 38,722 | $1.39 |
| Claude Opus 5.5 | Model-managed | 9/10 | 22 | 7,633 | $1.18 |
| Claude Opus 5.6 | Automatic compaction | Stopped at batch 7 | 14 | 42,506 | $1.58 |
| Claude Opus 5.6 | Model-managed | 9/10 | 16 | 5,405 | $0.89 |

</div>

<figure>*Costs are estimated based on token counts. The GPT runs used a ChatGPT subscription, so their costs are what the same tokens would cost through the API.</figure>

### Model-managed context used pointers and procedures; auto-compaction used copies

All eight runs saved the raw statement batches to files, but there’s a clear split between the model-managed and harness-managed runs. The model-managed runs kept the task brief, the latest batch and a note of a few hundred characters saying where everything was. The harness-managed summaries also copied in statements that were already on disk, and grew the context file with every compaction.

<div class="table-scroll" role="region" aria-label="Automatic summary character counts" tabindex="0">

| Summary character count | Compaction 1 | Compaction 2 | Compaction 3 | Compaction 4 |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Astra | 2,751 | 3,867 | 5,407 | 6,846 |
| GPT-6.3 Astra | 2,798 | 3,652 | 4,714 | 5,338 |
| Claude Opus 5.5 | 3,286 | 6,283 | 11,220 | Didn’t fit |
| Claude Opus 5.6 | 2,892 | 5,321 | 8,695 | 12,789 |

</div>

Even the *summaries* knew better. One of GPT-6 Astra’s literally told itself to “consult those files rather than relying on this summary”, then listed dozens of overridden statements anyway.

The curious thing is that both setups had already solved the storage problem – the statements were safely on disk. What differed was what was added back into working memory, and who decided. Pi’s summary prompt tells the model to preserve all existing information from the previous summary, so each compaction carried the copies forward. Left to decide for themselves, the models kept a pointer instead.

For both Claude models, the growth was fatal. Each one’s next summary didn’t fit within the 8,192-token limit I’d chosen for each reply, three attempts in a row, and the conversation outgrew the window before the questions arrived, at batch 6 for Opus 5.5 and batch 7 for Opus 5.6. Neither produced any answers, despite having saved the preceding batches to disk.

### From pointers to procedures

One thing I was especially curious about was whether the model versions released after the paper would display noticeably more sophisticated approaches.

GPT-6 Astra left itself a plain pointer:

> Facts batches 1-7 saved verbatim in batch1.txt through batch7.txt. Search files for answers. Largest serial wins.

But GPT-6.3 Astra went several steps further. After the very first batch, it wrote a small script, `save.mjs`, that saved the batch content and trimmed the transcript in one go, so every subsequent batch could be processed with a single call. Its note became instructions to itself:

> Each batch run import {save} from “./save.mjs”; save() with done:true to save and trim.

Interestingly, Claude stumbled more on this task. During early trial runs for this experiment, I’d found that the agent kept running into an issue where it would remove the latest message when updating the context, so I’d already tweaked the harness to reject the edit in this case.

Claude Opus 5.5 ran headlong into this issue on each of its first two batches, but recovered thanks to the harness fix, and its note ended up as a pointer plus a short procedure: “copy current.txt to facts\_N.txt, drop old exchanges keeping first exchange first and latest user last”.

Claude Opus 5.6 made the same mistake, but only once, on its first batch. Again, Opus learned its lesson and wrote it into its note before carrying on:

> Each stage: save current.txt to bN.txt, set transcript.json to \[e0, this note, latest user release\] (release must be LAST, drop everything else), done=true.

### Same score, a fraction of the output

Every run that finished scored 9 out of 10, with the same question missed. Effort was the major differentiator here. The model-managed runs wrote between an eighth and a third as many output tokens, mostly because they never wrote summaries, and they were 15–44% cheaper by estimate (though for Claude, that’s compared with runs that never finished).

## Caveats

Given this was just a personal experiment, the amount of experiment data collected here is very small. The task was also a better test of information bookkeeping than judgement of what was best to keep around, since both setups could save every batch to persistent memory and search it later.

Both Claude models’ compaction failures also owe something to the artificial conditions I imposed (a 16,384-token window and an 8,192-token limit on each summary). With Pi’s normal settings, they wouldn’t have hit the wall so early. Since everything ran through one code-execution tool, the experiment also partly tested how well each model manages memory programmatically, which may favour models with stronger coding skills.

## Strategy: when the chat’s too long and it can’t go on, use strategy[^3]

So, what have we learned from our model friends? Summaries produced by automatic compaction often include copies of information stored in persistent memory. This is problematic because when the information stored in persistent memory changes, we also need to adjust the summary in context. This is both inefficient and another opportunity for failure – if the copy in the context’s summary is missed, it leaves us with outdated, conflicting information.

Using a pointer to a single source of truth lets the latest version win by default. Three of the four models went a step further and wrote down how to maintain that context, so the routine survived every trim along with the pointer: a form of [procedural memory](https://agentpatternscatalog.github.io/patterns/patterns/procedural-memory.html) in action.

## What’s next?

Increasingly, it looks like building agentic products will benefit from keeping a very close eye on what the models do when given the freedom to choose. Figuring out how to keep user experiences coherent and make the most out of these developments is going to be a tricky but rewarding challenge.

While this probably won’t win me any awards for Researcher of the Year, it was fun to see that even without inference on tap, you can start to meaningfully engage with state-of-the-art research. I’d also be interested to see how this works on longer-range tasks like [DetectiveQA](https://github.com/Phospheneser/DetectiveQA). But first I need to either secure the bag or land a sponsorship from a frontier lab (my inbox is open).

Want to check out the code? You can find it [here](https://github.com/ZahraTee/context-me-back).

[^1]: I know, I know. I still call X “Twitter” and Meta “Facebook”, okay?

[^2]: MemoryAgentBench calls these “facts”, but I subscribe to the view that facts are things that are actually true.

[^3]: With apologies to Steps, The Bee Gees and the British public.
