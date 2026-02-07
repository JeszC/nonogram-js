"use strict";

/**
 * Puzzle database for storing the puzzles.
 *
 * @type {PuzzleDatabase}
 */
const puzzleDatabase = new PuzzleDatabase();

/**
 * Solver grid to which the solutions are drawn.
 *
 * @type {GridSolve}
 */
let grid;

/**
 * Web worker for solving puzzles to prevent freezing the browser.
 *
 * @type {Worker}
 */
let worker;

/**
 * Timer that keeps track of solving time.
 *
 * @type {Timer}
 */
let timer;

/**
 * Timeout ID to clear the timeout if the puzzle is solved before the timeout is triggered.
 *
 * @type {number}
 */
let workerTimeoutID;

window.addEventListener("DOMContentLoaded", () => {
    puzzleDatabase.readAndListPuzzles([document.getElementById("default")], [document.getElementById("custom")]).then();
    document.getElementById("clearTimeout").addEventListener("click", clearTimeoutField);
    document.getElementById("nextSolution").addEventListener("click", () => grid.drawNextSolution());
    document.getElementById("previousSolution").addEventListener("click", () => grid.drawPreviousSolution());
    document.getElementById("solve").addEventListener("click", solvePuzzle);
    document.getElementById("cancelSolve").addEventListener("click", cancelSolving);
});

/**
 * Solves the selected puzzle using the selected solving method.
 */
function solvePuzzle() {
    let option = document.getElementById("solveMethod").selectedOptions[0];
    let method = option.value.trim().toLowerCase();
    if (method === "backtrack solve") {
        backtrackSolveSelectedPuzzle();
    } else if (method === "line solve") {
        lineSolveSelectedPuzzle();
    } else if (method === "combined solve") {
        combinedSolveSelectedPuzzle();
    }
}

/**
 * Solves the selected puzzle by using the backtracking solver.
 */
function backtrackSolveSelectedPuzzle() {
    let puzzle = getSelectedPuzzle();
    if (puzzle) {
        cancelSolving();
        updateUIForSolve(puzzle);
        backtrackSolve(puzzle);
    }
}

/**
 * Solves the selected puzzle by using the line solver.
 */
function lineSolveSelectedPuzzle() {
    let puzzle = getSelectedPuzzle();
    if (puzzle) {
        cancelSolving();
        updateUIForSolve(puzzle);
        lineSolve(puzzle);
    }
}

/**
 * Solves the selected puzzle by using the combined solver.
 */
function combinedSolveSelectedPuzzle() {
    let puzzle = getSelectedPuzzle();
    if (puzzle) {
        cancelSolving();
        updateUIForSolve(puzzle);
        combinedSolve(puzzle);
    }
}

/**
 * Clears the timeout field.
 */
function clearTimeoutField() {
    document.getElementById("solveTimeout").value = "";
}

/**
 * Returns the selected puzzle from the puzzle database or null if a puzzle with the given name does not exist.
 *
 * @returns {{name: string, rowHints: number[][], columnHints: number[][]}|null}
 */
function getSelectedPuzzle() {
    try {
        return puzzleDatabase.getPuzzle(document.getElementById("selectPuzzle").value);
    } catch (e) {
        console.error(e.message);
        return null;
    }
}

/**
 * Cancels the solving and resets the UI.
 */
function cancelSolving() {
    if (worker) {
        worker.terminate();
    }
    if (timer) {
        timer.stop();
    }
    resetButtons();
    document.getElementById("progress").hidden = true;
    document.getElementById("canceled").textContent = "Solving canceled";
    updateStatus("canceled");
}

/**
 * Updates the UI to indicate that the solving is in progress.
 *
 * @param {Object} puzzle Puzzle that is being solved.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function updateUIForSolve(puzzle) {
    document.getElementById("solve").hidden = true;
    document.getElementById("cancelSolve").hidden = false;
    document.getElementById("solutions").textContent = "Solutions:\t0";
    document.getElementById("iterations").textContent = "Iterations:\t0";
    document.getElementById("solutionCounter").hidden = true;
    document.getElementById("previousSolution").hidden = true;
    document.getElementById("nextSolution").hidden = true;
    document.getElementById("progress").hidden = false;
    document.getElementById("solving").textContent = `Solving ${puzzle.name}...`;
    updateStatus("solving");
}

/**
 * Solves the given puzzle using the backtrack solver.
 *
 * @param {Object} puzzle Puzzle to solve.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function backtrackSolve(puzzle) {
    grid = new GridSolve(document.getElementById("solutionCounter"), 150);
    grid.drawGridByHints(puzzle.rowHints, puzzle.columnHints);
    worker = new Worker("../scripts/classes/backtrackSolver.js");
    worker.postMessage({
        puzzle,
        findAll: document.getElementById("findAll").checked,
        updateRealtime: document.getElementById("updateRealtime").checked
    });
    setTerminationTimeout(parseFloat(document.getElementById("solveTimeout").value) * 1000);
    timer = new Timer(document.getElementById("timer"), "Solve time:\t", 1, true);
    timer.start();
    worker.onmessage = e => {
        grid.setSolutions(e.data.solutions);
        updateUIDuringAndAfterSolve(e.data, puzzle);
    };
}

/**
 * Solves the given puzzle using the line solver. Full solution is not guaranteed.
 *
 * @param {Object} puzzle Puzzle to solve.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function lineSolve(puzzle) {
    grid = new GridSolve(document.getElementById("solutionCounter"), 150);
    grid.drawGridByHints(puzzle.rowHints, puzzle.columnHints);
    worker = new Worker("../scripts/classes/lineSolver.js");
    worker.postMessage(puzzle);
    setTerminationTimeout(parseFloat(document.getElementById("solveTimeout").value) * 1000);
    timer = new Timer(document.getElementById("timer"), "Solve time:\t", 1, true);
    timer.start();
    worker.onmessage = e => {
        grid.setSolutions(e.data.solutions);
        updateUIDuringAndAfterSolve(e.data, puzzle);
    };
}

/**
 * Solves the given puzzle using first the line solver and then the backtracking solver.
 *
 * @param {Object} puzzle Puzzle to solve.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function combinedSolve(puzzle) {
    grid = new GridSolve(document.getElementById("solutionCounter"), 150);
    grid.drawGridByHints(puzzle.rowHints, puzzle.columnHints);
    worker = new Worker("../scripts/classes/combinedSolver.js");
    worker.postMessage(puzzle);
    setTerminationTimeout(parseFloat(document.getElementById("solveTimeout").value) * 1000);
    timer = new Timer(document.getElementById("timer"), "Solve time:\t", 1, true);
    timer.start();
    worker.onmessage = e => {
        grid.setSolutions(e.data.solutions);
        updateUIDuringAndAfterSolve(e.data, puzzle);
    };
}

/**
 * Sets a timeout to the solving process. The solving process will be interrupted after the given time has elapsed.
 * The timeout will only be set if the given value is greater than 0. If the value is between 0 and 1000 (both
 * exclusive), then the value 1000 will be used.
 *
 * @param {number} [timeout = 60000] timeout Time to let the solving process run in milliseconds.
 */
function setTerminationTimeout(timeout = 60000) {
    if (worker && timeout) {
        if (timeout < 1000) {
            workerTimeoutID = setTimeout(() => cancelSolving(), 1000);
        } else {
            workerTimeoutID = setTimeout(() => cancelSolving(), timeout);
        }
    }
}

/**
 * Updates the UI after and during solving.
 *
 * @param {Object} data Object containing solving related data.
 * @param {number[][]} data.solutions Array containing the solutions.
 * @param {number} data.iterations Number of iterations the solver has completed.
 * @param {number} data.solutionCount Number of solutions the solver has found.
 * @param {boolean} data.isFinished True if the solver has finished, false if the solver is still running.
 * @param {Object} puzzle Puzzle that was solved.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function updateUIDuringAndAfterSolve(data, puzzle) {
    if (data.isFinished) {
        updateUIAfterFinishedSolving(data, puzzle);
    } else if (data.solutionCount <= 1000) {
        grid.drawNextSolution();
    }
    updateSolutionInfoOnUI(data);
}

/**
 * Updates the UI when the solver has finished completely.
 *
 * @param {Object} data Object containing solving related data.
 * @param {number[][]} data.solutions Array containing the solutions.
 * @param {number} data.iterations Number of iterations the solver has completed.
 * @param {number} data.solutionCount Number of solutions the solver has found.
 * @param {boolean} data.isFinished True if the solver has finished, false if the solver is still running.
 * @param {Object} puzzle Puzzle that was solved.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function updateUIAfterFinishedSolving(data, puzzle) {
    clearTimeout(workerTimeoutID);
    timer.stop();
    grid.drawNextSolution();
    if (data.solutions.length > 0 && new Checker(puzzle, grid.getSquares()).isPuzzleSolved()) {
        document.getElementById("solved").textContent = `Solved ${puzzle.name}`;
        updateStatus("solved");
    } else {
        document.getElementById("noSolution").textContent = `No solution for ${puzzle.name}`;
        updateStatus("noSolution");
    }
    resetButtons();
    document.getElementById("previousSolution").hidden = false;
    document.getElementById("nextSolution").hidden = false;
    document.getElementById("progress").hidden = true;
}

/**
 * Updates the solving information on the UI. The UI is updated during and after the solving process.
 *
 * @param {Object} data Object containing solving related data.
 * @param {number[][]} data.solutions Array containing the solutions.
 * @param {number} data.iterations Number of iterations the solver has completed.
 * @param {number} data.solutionCount Number of solutions the solver has found.
 * @param {boolean} data.isFinished True if the solver has finished, false if the solver is still running.
 */
function updateSolutionInfoOnUI(data) {
    document.getElementById("previousSolution").hidden = false;
    document.getElementById("nextSolution").hidden = false;
    for (let child of document.getElementById("solutionInfo").children) {
        child.hidden = false;
    }
    let solCount = document.getElementById("solutions");
    solCount.textContent = `Solutions:\t${new Intl.NumberFormat().format(data.solutionCount)}`;
    if (data.solutions.length < data.solutionCount) {
        solCount.textContent += " (only the first 1000 are shown)";
    }
    let itCount = document.getElementById("iterations");
    itCount.textContent = `Iterations:\t${new Intl.NumberFormat().format(data.iterations)}`;
}

/**
 * Resets the solve buttons to their original states (hides cancel buttons and shows the solve buttons).
 */
function resetButtons() {
    document.getElementById("solve").hidden = false;
    document.getElementById("cancelSolve").hidden = true;
}

/**
 * Updates the status label on the page to display solving process status.
 *
 * @param {string} statusID Status element ID.
 */
function updateStatus(statusID) {
    let statuses = ["canceled", "solving", "solved", "noSolution"];
    for (let status of statuses) {
        if (status === statusID) {
            document.getElementById(statusID).hidden = false;
        } else {
            document.getElementById(status).hidden = true;
        }
    }
}
