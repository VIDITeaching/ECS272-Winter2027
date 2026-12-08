# ECS 272 Winter 2027 preparation TODO

## Overall

- [YH] **Write one short course policy page** covering permitted AI assistance, work students must do independently, disclosure expectations, privacy/secrets, and collaboration boundaries. Link it from every homework?
- [ ] **Add one page that explains how to obtain transcripts for all AI providers**: ChatGPT/Codex is straightforward. But we have to do this for Claude, Gemini, Co-pilot, and Cursor?
- [ ] **An API key shared by students to test their assignments and final project** JEV? Claude?
- [ ] **If HW3 and HW4 ask them to use final project data, do we ask students on the same team to work on different stuff?** Maybe we give them the option to use data from HW1 and HW2

## Study

- [] **Should students start a fresh chart for each HW?**
- [] **AI memory for personal account?**

## Class

- [CF] **Studio and HW walkthrough**
- [] **Visual Encoding Workshop Planning** Keep the cocktail visualization example, remove the Nobel prize part.
- [] **Storytelling Workshop Planning** TODO. Depends on HW3 and HW4 and final project.

## HW1 - Visualization Creation with AI

- [YH] **Clarify the two-candidate requirement.** Both must answer the same brief; define what counts as a meaningful difference in chart type and/or data processing, with one acceptable and one unacceptable example?
- [YH] **Clarify the one-chart-type rule** for facets/small multiples.

## HW2 - Visualization Design Critique

- [YH] **Make the HW1 handoff explicit.** Require named snapshots of the two original HW1 Step 3 candidates, before either revision, so students analyze the intended artifacts.
- [ ] **Make the reasoning chain explicit:** analysis task → data pattern → audience action → encoding → visualization objective. Use the same terms later used in HW3 and the Studio.
- [YH] **Fix the extended-objective wording** so it does not read “by … by using …,” and clarify that the final comparison must name information or patterns the revision makes easier and harder to see.
- [YH] **Add grading rubrics on Canvas for HW2**

## HW3 - Reusable Data Story Pieces

- [ ] **Put implementation and packaging constraints in the assignment.** State that chart code, data, and shared code live in the story folder; define the required archive contents and exclusions.
- [YH] **Resolve the static-piece/parameter ambiguity.** Explain how a meaningful parameter is implemented and demonstrated while the required HW3 reading task remains static; include one example.
- [YH] **Fix assignment inconsistencies:** “a design specifications,” the unfinished Parameters heading, the duplicated objective instruction, and the mismatch between Step 1 fields and the submission checklist.
- [ ] **Clarify the AI selection test.** State what the Studio agent receives, how external AI may be used, how students render chosen parameter values, and where they record their independent judgment.
- [YH] **Add grading rubrics on Canvas for HW3**

## HW4 - Coordinated Interaction and Aesthetics

- [ ] **Add the interaction half of the assignment.** Define the interaction objective, required control or direct manipulation, changed state, initial state, invariants, visible feedback, edge cases, and how titles/annotations/claims stay true across states. Decide whether two coordinated views are required.
- [ ] **Integrate aesthetics and interaction into one workflow.** Style decisions should cover controls and interactive states; revisions should address both visual critiques and interaction reasoning rather than becoming two separate projects.
- [ ] **Extend reader testing to interaction.** Readers should identify what can change, predict what a control does, use it, interpret the resulting state, and reveal at least one issue that is revised and retested with a second reader.
- [ ] **Extend the Studio's HW4 tab.** Add fields for the interaction objective, controls/manipulations, state and consumers, initial state, invariants, feedback, edge cases, and narrative-view consistency.
- [ ] **Add a state-testing workflow and checks.** Require inspection of default, alternative, empty/extreme, and conflicting states as applicable; flag missing definitions, untested controls, and claims checked only at the default.
- [ ] **Clarify the existing aesthetics workflow.** Provide a place for cross-piece critiques, a completed critique-box example, a required method for preserving HW3 before versions, and visible minimum counts for critiques, style decisions, reader questions, and retest.
- [YH] **Add grading rubrics on Canvas for HW4**

## Studio and release check

- [ ] Provide a clean minimal starter, preferably with dummy a data story piece.
- [ ] Rename `HW3 - Interaction` to `HW3 - Piece specification`; put interaction authoring in the HW4 workflow.
- [ ] Run one clean-machine pilot on Windows and macOS: install, add HTML and React pieces, save/reopen, complete HW3 tests and HW4 aesthetics/interaction fields, and run `npm run check -- <story>`.
- [ ] Smoke-test Chrome, Firefox, and Safari/WebKit for keyboard use, focus, labels, contrast, 200% zoom, and a narrow laptop screen.
- [ ] Test recovery from malformed YAML, renamed/deleted pieces, invalid parameters, occupied port, unsaved edits, and AI/API failure without data loss.
- [ ] Have one TA complete and grade all four homeworks from only the released materials; fix every point that required oral clarification.

## Ready to release when

- [ ] HW4 assessably includes both aesthetics and interaction, with truthful behavior across states and reader testing of both reading and use.
- [ ] Assignment text, Studio labels/tooltips/checks, report templates, Canvas fields, and rubrics use the same terms and minimum requirements.
