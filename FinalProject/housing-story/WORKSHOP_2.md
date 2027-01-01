# Workshop 2 · What would you design differently?

**Instructor plan · 50 minutes · ECS 272**

Students experience the News Reader story, critique it independently, compare experiences, and redesign one shared scene. The final discussion connects conflicting design preferences to adaptive storytelling and human authorship.

## Before class · Instructor only

- Keep a copy of the current human revision through Round 16 for the workshop. Use the ordinary News Reader entry point, `news.html`. Hide the comparison toggle, revision log, author notes, and proposed adaptation rules during the exercise.
- Prepare the same N6 scene for everyone at `news.html#n6`. Withhold this assignment until after peer discussion. Students may choose N6 independently.
- Test the two ending paths, skipping the investigations and completing one. Have a blank worksheet and paper for sketching. A reader who doesn't reach the ending in ten minutes can still participate.
- Queue the original `ai-made/news.html` and current version in separate tabs for the reveal. Check the titles as well as the scene IDs. The original N7 is “Look up.” The revised N7 is “What Else Could Explain the Gap?” Keep `REVISION_LOG.md` ready, especially rounds 12–16.
- A 50-minute session is a suggested format. If time runs short, ask for one detailed critique and protect the final discussion.

## 0–10 min · Read as a reader

> Read the story as you normally would. Follow your curiosity. You can explore a question, return to a previous scene, or move on. At the end, write down one finding you remember and one question you still have.

Let students choose their own paths. Avoid pointing out design problems or telling students how many branches to visit. Ask them to note which questions they actually opened.

## 10–18 min · Make an independent critique

> If you were the author, what would you have designed differently? Choose two moments. Describe what you expected, what happened, and how you would change the experience.

A choice worth preserving can also be critiqued. Explain what an alternative would improve and what it would sacrifice.

| Write before discussing | Moment 1 | Moment 2 |
| --- | --- | --- |
| Scene title or quick sketch | | |
| What did the author want me to notice? | | |
| What did I actually notice or try? | | |
| Why did that affect my understanding? | | |
| What would I change and what might I lose? | | |

### If someone feels stuck

Wait for independent observations first. Offer one prompt at a time.

- **Visual design.** Point to the first thing your eye landed on. Was it the finding you were supposed to remember?
- **Narrative.** Find a transition where you had to work out why the next question mattered.
- **Interaction.** What did you want to click, change, or compare? What feedback did you get?
- **Adaptation.** Which previous choice would you expect the story to remember on the next page?

If everything seemed clear, ask the student to sketch a version for a reader with less time or less chart experience. What would they preserve? What would they explain differently?

## 18–28 min · Compare experiences in pairs

1. Reconstruct each path before sharing critiques. Which questions did you skip or revisit?
2. Share one observation each. Find a point of agreement or a moment that helped one reader and distracted the other.
3. Propose one fixed redesign and one adaptive alternative. What earlier information would justify adapting? What should everyone see regardless?
4. Save one disagreement or design trade-off for the class. Do not manufacture a disagreement if both readers agree.

## 28–43 min · Shared redesign challenge

### N6 · The Bigger the Home, the Bigger the Gap

> Help a reader compare the price gap between New York and San Francisco across home sizes. Sketch a different design. Show what a reader would see immediately after choosing 1,500–1,999 sq ft in N5, then show how they would discover the broader pattern.

Use the same underlying comparisons. Students may keep, qualify, or rewrite the headline. Each group produces two annotated frames, one transition, and a one-sentence rationale.

- **3 minutes** — Decide whether “gap” means dollars or a ratio. Identify the visual cue that carries that meaning.
- **8 minutes** — Draw both frames. Label axes, units, and the reader's previous selection. Explain how to handle a window that overlaps two displayed bands.
- **4 minutes** — Exchange sketches. Ask a peer to explain the finding without the author narrating. Record one revision.

**Instructor note.** A log price scale gives equal visual distance to equal ratios. A difference of $500,000 between $500,000 and $1 million spans the same distance as $2 million between $2 million and $4 million. Ask which comparison the chosen encoding supports. Hold back suggested chart types until students have sketched.

## 43–50 min · Discussion and surprise reveal

**43–46 minutes.** Invite two groups to defend different solutions. Ask what they optimized for and which reader might struggle. Compare sketches before showing the author's choices.

**46–49 minutes.** Reveal the authorship history.

> “Actually, that was my design decision.”

Use this line only if a student critiques a change the instructor actually requested. Otherwise begin with the next line.

> “AI generated the first version. The revision log now contains 16 rounds of human feedback and AI-assisted changes. Let's look at what changed.”

Show the original and revised treatment of one moment students mentioned. If nobody mentions a matching example, use N7. The original pauses on “Look up” before elevation. The revision offers age, rooms, or geography and a path straight to the synthesis. Show the corresponding feedback in the log. For a second example, discuss the redesign of the decade chart in rounds 13–14 as an intermediate revision.

- Which problem did the change solve?
- What new burden did it put on the reader?
- Would anyone restore part of the earlier design? Why?

Treat the instructor version as another design proposal. Give students room to disagree with it.

**49–50 minutes.** Close with a question.

> “What if we didn't have to choose just one design for everyone?”

Exit ticket — “When a reader ___, I would change ___ in a later scene because ___. If I lack that information, I would ___.”

Connect the answer to the final project's emphasis on author responsibility, meaningful adaptation beyond initial route selection, and evidence for design decisions.



## Choosing the classroom version

The Round 16 snapshot is in `../housing-workshop-2/`. From the repository root run `node FinalProject/housing-workshop-2/serve.mjs 5274` and use [News Reader](http://127.0.0.1:5274/news.html) for the first pass. Keep the AI-made copy and the revision history for the instructor reveal.

After the adaptive prototype is ready, consider a second pass through N5–N6 with the same window. Ask what the prototype remembered, what it changed, and whether that helped. Alternatively run the entire workshop on the newer version with Author Mode hidden. Keep the original snapshot available for comparison. The AI-made versus human revision reveal addresses authorship. The baseline versus adaptive comparison addresses reader experience.
