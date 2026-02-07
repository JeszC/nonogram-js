"use strict";

/**
 * Puzzle database for storing the puzzles.
 *
 * @type {PuzzleDatabase}
 */
const puzzleDatabase = new PuzzleDatabase();

/**
 * Puzzle that is being played.
 *
 * @type {{name: string, rowHints: number[][], columnHints: number[][]}}
 */
let puzzle;

/**
 * Game grid where the game is played.
 *
 * @type {GridPlay}
 */
let grid;

/**
 * Timer that keeps track of the elapsed time.
 *
 * @type {Timer}
 */
let timer;

window.addEventListener("DOMContentLoaded", () => {
    puzzleDatabase.readAndListPuzzles([document.getElementById("default")], [document.getElementById("custom")]).then();
    document.getElementById("playPuzzle").addEventListener("click", startGame);
    document.getElementById("checkPuzzle").addEventListener("click", checkIfPuzzleCorrect);
    document.getElementById("undo").addEventListener("touchstart", undo);
    document.getElementById("undo").addEventListener("click", undo);
});

/**
 * Starts the nonogram game with the selected puzzle.
 */
function startGame() {
    let puzzleName = document.getElementById("selectPuzzle").value;
    try {
        puzzle = puzzleDatabase.getPuzzle(puzzleName);
    } catch (e) {
        console.error(e.message);
        return;
    }
    document.getElementById("solved").hidden = true;
    document.getElementById("noSolution").hidden = true;
    grid = new GridPlay(150);
    grid.drawGridByHints(puzzle.rowHints, puzzle.columnHints);
    grid.addGridEventListeners();
    document.getElementById("timer").textContent = "Elapsed time: 00:00:00";
    if (timer) {
        timer.stop();
    }
    timer = new Timer(document.getElementById("timer"), "Elapsed time: ", 1000, false);
    timer.start();
}

/**
 * Checks if the squares on the grid match the puzzle hints and shows an info text on the page.
 */
function checkIfPuzzleCorrect() {
    if (grid != null) {
        if (new Checker(puzzle, grid.getSquares()).isPuzzleSolved()) {
            timer.stop();
            document.getElementById("solved").textContent = `Solved ${puzzle.name}`;
            updateStatus("solved");
        } else {
            document.getElementById("noSolution").textContent = `${puzzle.name} not solved`;
            updateStatus("noSolution");
        }
    }
}

/**
 * Undoes the last move.
 */
function undo(e) {
    e.preventDefault();
    if (grid) {
        grid.undoMove();
    }
}

/**
 * Updates the status label on the page to indicate whether the puzzle was solved or not.
 *
 * @param {string} statusID Status element ID.
 */
function updateStatus(statusID) {
    let statuses = ["solved", "noSolution"];
    for (let status of statuses) {
        if (status === statusID) {
            document.getElementById(statusID).hidden = false;
        } else {
            document.getElementById(status).hidden = true;
        }
    }
}
