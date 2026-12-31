# Story Studio tutorial: HW3

**HW3 tutorial** | [HW4 tutorial](../HW4/STUDIO-TUTORIAL-HW4.md) | Final project tutorial (forthcoming)

The Story Studio is the course's tool for HW3, HW4 and the final project.

It runs on your own computer and your story is a folder inside. Your data and your pieces are files in it and everything you type in the Studio is saved automatically in a file named `skeleton.yaml`.

HW3 uses the tab **HW3 - Piece specification** and **Progress**. The other two tabs are for HW4 and the final project.

## 1. Install and run

You need [Node.js](https://nodejs.org) 20 or newer and [Git](https://git-scm.com). Get the Studio from [the course repo](../story-studio): a folder named `story-studio`. In a terminal (on Windows, use Git Bash):

```bash
git clone https://github.com/VIDITeaching/ECS272-Winter2027.git
cd ECS272-Winter2027/story-studio
npm install
npm run studio
```

Open http://localhost:5180, and keep the terminal open while you work. To start the Studio again later, run the `cd` line above and then `npm run studio`.

## 2. Start your story and add your data (Step 0)

The Studio opens on the example story `housing`, the course's worked example of Steps 1 to 3. Read it, but do not type in it or put files in its folder.

![The top bar, with badges 1 and 2](img/01-top-bar.png)

- ① **Story**: switch stories or start a new one.
- ② **Progress**: what your pieces still need for the HW3 submission.

To start your story:

1. Open the Story menu (Figure 1 ①) and choose **Start a new story…**.
2. Type a short title, such as "Cost of living since 2018", and choose **Create the story**.

The line under the title now shows where your story is saved: `stories/<your-story>/skeleton.yaml`, in the `story-studio` folder. The story opens on the tab **HW3 - Piece specification** (Figure 2).

![A new story on the HW3 tab, with badges 1 and 2](img/02-new-story.png)

- ① **Show the folder**: opens your story's `pieces` folder. Copy your data file into it. The course repository includes all three datasets in its root [data folder](../data); copy your chosen CSV from there.
- ② **Opening A** and **Opening B**: one row for each of your two openings (section 3).

## 3. Plan your two openings (Step 1)

Write about both openings before you make the pieces.

1. Choose **Opening A** (Figure 2 ②) and fill in its boxes: Audience, Opening question, Reasoning, Analysis tasks, Data pattern and Audience action. The content you fill in saves automatically.
2. Choose **Opening B** and fill in its boxes the same way.

![The boxes of Opening A of the example story, filled in](img/03-hw3-opening.png)

## 4. Make each piece (Step 2)

A piece is one web page file and includes a title, its text, a chart drawn with code, labels, a legend and the data source. Work on it yourself or with AI. The Studio only shows it. If you work with AI, give it [REFERENCE.md](../story-studio/REFERENCE.md) too, which says what files, libraries and data a piece can use.

1. Save the piece in your story's `pieces` folder locally under any name. If the Studio asks which opening it is for, choose **Opening A** or **Opening B**.
2. The piece takes the name of its file (Figure 4 ①). Choose it to see its page beside the boxes you wrote.
3. To change the piece, edit the file and save it. The Studio shows the change directly.

![The example piece The pattern with its file, with badges 1 to 3](img/09-piece-and-file.png)

- ① The file of this piece. `the-pattern.html` shows as **The pattern**.
- ② Select **Preview** to open the piece in a new tab. Put your browser in full-screen mode and check that the entire opening is visible without scrolling up, down, or sideways. Then choose your other opening and do the same.
- ③ **…**: moves the file to your other piece, if it is under the wrong one.

## 5. Document the design (Step 3)

For each finished piece, below the boxes you filled in for Step 1:

1. Under **Encodings**, choose **Add an encoding** for each important encoding, and fill in Mark, Channel and What it represents.
2. In **Visualization objective**, briefly explain how your encodings help readers see the pattern they need to answer the opening question. See the [Step 3 example](README.md#step-3-document-the-visual-design).

![Encodings rows and the Visualization objective, filled in](img/04-hw3-encodings-objective.png)

Then open Progress (Figure 1 ②). It lists the pieces with no file yet and the boxes still empty, or reads "Nothing missing".

Hover or click on the "i" button next to every topic for more information or hints.
