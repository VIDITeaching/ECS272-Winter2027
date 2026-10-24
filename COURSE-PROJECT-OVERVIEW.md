## Purpose of this document

The educational arc connecting Homework 1 through Homework 4 and the final project. It is also a product brief for improving the final-project prototype.

The course has historically emphasized data storytelling and design intent. The 2027 revision keeps that foundation while asking a new question:

> How can a visualization designer create the pieces, constraints, and interaction logic that allow AI to assemble effective, audience-appropriate data stories?

The course is not primarily about using AI to generate attractive charts. Students are expected to exercise judgment: define communicative intent, reason about visual encodings, critique AI output, design reusable visualization components, specify interaction behavior, and evaluate whether an AI-generated story remains coherent and truthful.

## Design principle

The central pedagogical idea is:

> Students are not handing visualization design over to AI. They are learning to design the representational choices, interaction behavior, and narrative constraints that make responsible AI-supported storytelling possible.

## Big-picture learning goal

By the end of the course, students should be able to design a small visualization storytelling system in which:

- every visualization has an explicit objective;
- visual encodings are justified in relation to data, task, and audience;
- visualization pieces are reusable and parameterized;
- interactions have a clear purpose and state model;
- coordinated views support a meaningful reasoning process;
- an AI planner can select and sequence pre-designed pieces for different audiences;
- narrative claims are grounded in computed data;
- the designer can identify and repair failures in AI selection, sequencing, parameterization, and narration.

The progression is:

`communicative intent -> encoding rationale -> reusable story piece -> coordinated interaction -> personalized story system`

## Course structure at a glance

| Assignment    | Central question                                                              | Primary student responsibility                                                                   | Relationship to final project                                   |
| ------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| HW1           | Did the visualization communicate my intent (question)?                       | Define audience and intent (question), co-create alternatives with AI, critique them, and revise | Establishes audience- and intent-driven design                  |
| HW2           | Why is this visual encoding appropriate for the objective?                    | Compare encodings, diagnose their tradeoffs, and revise a design using explicit reasoning        | Supplies the reasoning used to author and describe story pieces |
| HW3           | Can I author a reusable visualization piece that an AI can use correctly?     | Build a parameterized static visualization and its machine-readable design contract              | Produces candidate pieces for the final system                  |
| HW4           | Can coordinated views and interactions support a specific reasoning process?  | Build an interactive story step, define shared state, and test narrative-view consistency        | Produces coordinated interactive pieces and interaction logic   |
| Final project | Can AI reliably assemble coherent personalized stories from my design system? | Design the piece catalog, audiences, rules, sequence logic, and evaluation                       | Integrates and extends work from HW3 and HW4                    |

## Proposed grading breakdown

Adding HW4 requires redistributing the original homework weights. The following keeps the final project at 35% and preserves the importance of readings, workshops, and participation:

| Component                                            |   Weight |
| ---------------------------------------------------- | -------: |
| HW1: Communicative intent and audience critique      |       5% |
| HW2: Visualization objectives and encoding reasoning |      10% |
| HW3: Static visualization story pieces               |      10% |
| HW4: Coordinated views and interaction               |      15% |
| Reading reports                                      |      14% |
| Final project                                        |      35% |
| Two workshops                                        |       6% |
| Attendance and participation                         |       5% |
| **Total**                                            | **100%** |

### Assignment cadence

| Work                                     |      Assigned |     Due |                  Typical duration |
| ---------------------------------------- | ------------: | ------: | --------------------------------: |
| HW1                                      |        Week 1 |  Week 2 |                            1 week |
| HW2                                      |        Week 2 |  Week 3 |                           1 weeks |
| HW3                                      |        Week 3 |  Week 5 |                           2 weeks |
| HW4                                      |        Week 5 |  Week 7 |                           2 weeks |
| Final-project teams                      |           N/A |  Week 4 |                               N/A |
| Final-project concept brief and proposal |        Week 4 |  Week 6 |      2 weeks, week 6 presentation |
| Final-project proposal                   |        Week 4 |  Week 7 |               week 7 proposal due |
| Final project                            | Week 4 launch | Week 10 | 6 weeks, with HW3/HW4 integration |

HW3 and HW4 are milestones for the final project rather than unrelated exercises. Students may revise and reuse those submissions. Teams begin the final project in Week 4, so the period after HW4 is for integration, comparative testing, and repair—not for starting the project from scratch.

### TODO: Reading assignments update.

## Assignment goals

### HW1: Communicative Intent, AI Co-Creation, and Audience Critique

HW1 introduces the division of responsibility between student and AI. The student defines an audience and concrete visualization question (intent). AI may help explore data, generate two candidate static visualizations, and implement a revision. The student must independently interpret and critique the candidates before directing the revision.

Three things HW1 is doing: (1) Have students experience as both designer and audience; (2) Have students practice goal-oriented visualization design (question-driven, in this case); (3) Understand what AI can and can't do for them.

What AI can do: EDA, suggest design alternatives, and implementation. <br/>
**What AI can't do: design.**

Grading should prioritize the quality of the communication brief, critique, judgment, and revision over programming complexity or visual novelty.

### HW2: Visualization Objectives and Encoding Reasoning

HW2 moves from “does this communicate?” to “why should this encoding support the intended reasoning?” Students translate a visualization objective into concrete data analysis tasks, compare substantially different encoding strategies, and explain the perceptual and semantic tradeoffs of each.

AI is used as a design collaborator and critic. Students must inspect its reasoning, test its recommendations against the data and objective, and reject or correct at least one suggestion when appropriate. Interaction may be introduced only when it addresses a documented limitation of the static design.

HW2 should remain outside the final-project authoring system. Its purpose is to develop the reasoning students will need when building reusable pieces in HW3.

### HW3: Static Visualization Story Pieces

HW3 introduces the final-project system. Students build parameterized static visualization pieces around explicit visualization objectives. A story piece is more than a rendered chart: it also needs a design contract that helps the AI decide when and how to use it.

Each story piece should include:

- a working visualization renderer;
- a concise statement of what it shows;
- the questions or tasks it supports;
- parameter definitions and valid values;
- audience suitability;
- known limitations and inappropriate uses;
- example configurations, including at least one poor or misleading configuration.

Students should test whether the AI selects and parameterizes each piece appropriately for several requests. This makes the catalog description itself part of the visualization design.

The likely scope is two oor three related pieces, depending on implementation difficulty. At least one should be strong enough to carry into the final project (?TBD).

### HW4: Coordinated Views and Interaction

HW4 extends a static piece into a purposeful interactive story step containing coordinated views. Students must begin with a reasoning objective rather than a list of interface features.

The submission should define:

- what question the interaction helps a reader answer;
- the state changed by each control or direct manipulation;
- which views consume that state;
- what remains invariant;
- the initial state;
- visible feedback about the active state;
- behavior for empty, extreme, or conflicting states;
- how narrative text stays consistent with the displayed state.

The interaction should coordinate at least two views through a shared filter or selection. Students should test several states and explain why coordination supports the objective better than independent charts.

This assignment should produce an interactive story step that can be incorporated into the final system.

### Final project: Personalized AI-Compiled Data Story

For the final project, students design a collection of possible story pieces and possible story sequences. The system uses an AI planner to select, order, and parameterize those pieces for a particular audience and reader request.

Students are not expected to let the model invent the entire experience. They pre-design the expressive space within which the model operates:

1. **Story pieces:** Static or interactive visualization components with clear objectives, parameters, and limitations.
2. **Compilation rules:** Guidance and hard constraints governing selection, ordering, narrative structure, evidence, and honesty.
3. **Audience profiles:** Background, goals, vocabulary, interests, and content to avoid.
4. **Story sequences:** Plausible paths through the pieces, including opening, development, comparison, and exploration roles.
5. **Evaluation cases:** Audience/request combinations used to determine whether the system behaves reliably.

Some controls currently visible in the feasibility prototype may be hidden or fixed in the student-facing version. The final interface should foreground authoring, testing, and reflection rather than expose every internal development control.

## Final-project prototype: conceptual model

The existing prototype separates three authored modules:

- **Pieces** define what can be shown and how each piece can be parameterized.
- **Rules** define how a story should be assembled and which constraints must hold.
- **Audiences** define who the story is for and what that reader needs or should avoid.

The AI planner receives these modules, uses data tools to compute supporting facts, and submits a structured story plan. A validator checks the plan before the client renders it as a slideshow. The accepted plan and planning trace are inspectable so that the process—not only the rendered result—can be evaluated.

The preferred default freedom level is **parameterization**: AI may select, order, narrate, and configure pre-designed pieces, but it does not ordinarily invent arbitrary new charts. Fully generated charts may be offered as an optional comparison or stretch condition because they are harder to validate for perceptual quality, consistency, and truthful narration.

## Scope for improving the prototype

The prototype should support the educational workflow above. Improvements should prioritize transparency, controlled authorship, testability, and a manageable student experience.

### In scope

- A clear authoring workflow for adding and editing visualization pieces.
- A schema or form for piece descriptions, parameters, objectives, audiences, and limitations.
- Support for static pieces and coordinated multi-view interactive pieces.
- Explicit shared state, including reliable initial view state.
- Authoring and editing of audience profiles and compilation rules.
- Previewing individual pieces independently of a complete story.
- Running the planner for a selected audience and optional reader request.
- Inspecting the accepted story plan, omitted pieces and reasons, rationale, validation results, and data-tool trace.
- Saving and comparing generated stories.
- Testing a small matrix of audiences and reader requests.
- Clear validation errors that help students repair their authored modules.
- A simplified student-facing interface with advanced or administrative controls hidden where appropriate.

### Lower priority or optional

- Arbitrary AI generation of new charts.
- A large marketplace or retrieval system for many pieces.
- Production-scale authentication, deployment, or collaboration.
- Automatic grading.
- Highly polished slideshow authoring features unrelated to the learning objectives.

### Out of scope

- A general-purpose replacement for visualization programming tools.
- Fully autonomous data-story creation without student-authored constraints.
- Evaluating success solely from one attractive generated output.
- Treating personalization as tone or pronoun changes alone.

## Product requirements derived from the curriculum

### 1. Preserve student authorship

The interface should make clear which decisions belong to the student and which decisions can be delegated to AI.

### 2. Make design intent inspectable

Every piece needs metadata describing its purpose and limits. Every generated step should make it possible to inspect why the planner selected the piece, which parameters it used, and what evidence supports its narrative.

### 3. Treat state as part of the story specification

If a narrative describes a filtered subset, the initial state must express that subset. Story text, visible controls, and rendered data must agree. The plan schema and validator should prevent or clearly flag mismatches.

### 4. Support meaningful personalization

Personalization should be capable of changing evidence, detail, sequence, framing, vocabulary, or opportunities for exploration. A result that changes only surface wording should not count as substantively personalized.

### 5. Enable comparative testing

Students need to run the same system for multiple audience profiles and requests, preserve the results, and compare them. Repeated runs should help reveal brittle rules and inconsistent planning.

### 6. Keep numerical claims grounded

The planner should compute any quantitative claim using provided data tools. The trace should expose those computations, and rules or validation should discourage unsupported numbers and causal claims.

### 7. Make failures teachable

Errors should be visible rather than silently repaired or hidden. Useful failure categories include unsuitable piece selection, invalid parameterization, unsupported narrative claims, narrative-view mismatch, incoherent sequence, inaccessible interaction, and superficial personalization.

## Expected final-project evaluation

The primary object of evaluation is the authored storytelling system, not a single lucky generation. Students should test at least:

- two or three meaningfully different audience profiles;
- two reader requests for each audience;
- one adversarial, ambiguous, or out-of-scope request;
- one repeated condition to assess consistency.

The final report should discuss:

- whether selected pieces matched the audience and objective;
- whether the sequence maintained a coherent through-line;
- whether quantitative claims were grounded;
- whether narrative and interaction state agreed;
- whether personalization changed the substance of the story;
- what the system could not express with the available pieces;
- which rules, descriptions, parameters, or pieces were revised after testing.
