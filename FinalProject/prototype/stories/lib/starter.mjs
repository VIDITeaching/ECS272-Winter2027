// What the studio writes when a student starts a new story: a story folder with an empty
// skeleton and an empty pieces folder. It writes no piece.

import fs from "node:fs";
import path from "node:path";

export const slug = (s) => String(s ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");

const SKELETON = (id, title) => `# The skeleton of an agentic data story.
#
# You author five things here: the characteristics of your readers, your routes, the link
# between each pair of pieces on a route, the adaptation rules and the fallback policy.
# Your pieces are files you add to this story's pieces folder. The agent never makes a new
# piece. It can change a piece, or change which piece comes next. Both are steered by
# adaptation rules.
#
# Run these in the stories folder:
#   Write it in the studio:  npm run studio
#   Check it with:           npm run check -- ${id}
# What each part means is in INPUTS.md, in the stories folder. The worked examples are
# housing/skeleton.yaml for homework 3 and homework 4, and housing-final/skeleton.yaml for the
# final project.

story:
  id: ${id}
  title: ${JSON.stringify(title)}
  author:
  # The homework you are working on: hw3, hw4 or final. Choose it at the top of the studio.
  stage: hw3

# Your pieces. Each is one full page, with its charts, its words and its claim. You make
# a piece by adding a file to this story's pieces folder: a plain page (.html) or a
# React component (.jsx or .tsx). The studio lists it here, with its id and name. A piece
# that is written about before its file exists is listed with planned: true until that file
# is saved. Under Pieces in the studio you write its audience, question, reasoning,
# analysis, pattern, task, encodings and objective, and for homework 4 its interaction and
# the states you tested. Under Story you write what it emphasizes and what it assumes of
# the reader.
pieces: []


# ---------------------------------------------------------------------------------------
# Audience characteristics                                            (rubric criterion 1)
#
# One way readers of this dataset differ, with why it matters and a spectrum of
# positions, each with what a reader there is like. At least one characteristic has
# kind: prior-knowledge.
# ---------------------------------------------------------------------------------------
characteristics: []


# ---------------------------------------------------------------------------------------
# Routes                                                              (rubric criterion 3)
#
# A route is pieces in the order a reader meets them: its pieces, the positions of the
# readers it is for, and why it exists. Homework 4 starts one for each opening, with a new
# piece after it, and keeps your readability critiques of the two here (critiques).
# ---------------------------------------------------------------------------------------
routes: []


# ---------------------------------------------------------------------------------------
# Links                                                               (rubric criterion 2)
#
# A link sits between two pieces that follow each other on a route: the kind of
# transition, what the reader notices, the question it raises, and why.
# ---------------------------------------------------------------------------------------
links: []


# ---------------------------------------------------------------------------------------
# Adaptation rules                                                    (rubric criterion 5)
#
# A rule is made on a piece, or on none for every piece. Its action is one of two kinds:
# modify changes the piece, and reroute changes which piece comes next. Its rule says
# when it applies and why, in your words. Write at least two.
# ---------------------------------------------------------------------------------------
adaptation:
  rules: []


# ---------------------------------------------------------------------------------------
# Fallback policy                                                     (rubric criterion 4)
#
# What happens when no rule can help: the asks the agent declines, one to a line under
# decline_when, and what it does instead. Under tests, about five asks your routes do
# not cover, each with the piece the reader is on. Once you have tried one, record what
# the agent did (did: modified, rerouted or declined) and whether that answered the ask
# (ok: yes, partly or no).
# ---------------------------------------------------------------------------------------
fallback:
  decline_when: []
  instead:

tests: []


# ---------------------------------------------------------------------------------------
# Reader tests                                                              (homework 4)
#
# Tests of your interactive pieces on a person who has not seen them. Each test says who
# the reader is (reader), what they said and did for each of the three questions (expect,
# after, missed), and what you revised because of it (revised), in your own words.
# ---------------------------------------------------------------------------------------
readers: []
`;

// Starts a story folder. Returns its name. Throws with a message for the student.
export function newStory(root, title) {
  if (!String(title ?? "").trim()) throw new Error("Give the story a name.");
  // A title with no Latin letters or digits still gets a folder, under a plain name.
  let id = slug(title) || "story";
  if (id === "story") for (let k = 2; fs.existsSync(path.join(root, id)); k++) id = `story-${k}`;
  const dir = path.join(root, id);
  if (["lib", "studio"].includes(id) || fs.existsSync(dir)) throw new Error(`There is already a folder called stories/${id}. Choose another name.`);
  fs.mkdirSync(path.join(dir, "pieces"), { recursive: true });
  fs.writeFileSync(path.join(dir, "skeleton.yaml"), SKELETON(id, String(title).replace(/\s+/g, " ").trim()));
  return id;
}
