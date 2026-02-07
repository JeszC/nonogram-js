"use strict";

/**
 * Puzzle database for storing the puzzles.
 *
 * @type {PuzzleDatabase}
 */
const puzzleDatabase = new PuzzleDatabase();

/**
 * Grid for drawing the puzzle.
 *
 * @type {GridCreate}
 */
let grid;

window.addEventListener("DOMContentLoaded", () => {
    puzzleDatabase.readAndListPuzzles().then();
    document.getElementById("form").addEventListener("submit", createPuzzle);
    document.getElementById("drawEmptyPuzzle").addEventListener("click", () => {
        if (document.getElementById("rows").reportValidity() && document.getElementById("columns").reportValidity()) {
            drawGrid();
            validateData(document.getElementById("puzzleName"));
        }
    });
    document.getElementById("undo").addEventListener("click", undo);
    document.getElementById("drawRandomPuzzle").addEventListener("click", () => {
        if (document.getElementById("rows").reportValidity() && document.getElementById("columns").reportValidity()) {
            generateRandomPuzzle();
            validateData(document.getElementById("puzzleName"));
        }
    });
    document.getElementById("puzzleName").addEventListener("input", e => {
        validateData(e.target);
        checkIfNameTaken(e.target);
    });
});

/**
 * Draws a grid on the page. The size is determined by the input fields on the page.
 */
function drawGrid() {
    let rows = parseInt(document.getElementById("rows").value);
    let columns = parseInt(document.getElementById("columns").value);
    grid = new GridCreate(150);
    grid.drawGridBySize(rows, columns);
    grid.addSquaresEventListeners();
}

/**
 * Undoes the last move.
 */
function undo() {
    if (grid) {
        grid.undoMove();
    }
}

/**
 * Generates a random puzzle and draws it on a new grid.
 */
function generateRandomPuzzle() {
    drawGrid();
    let rows = parseInt(document.getElementById("rows").value);
    let columns = parseInt(document.getElementById("columns").value);
    let difficulty = Math.random() * 4 + 1;
    let randomColoring = new RandomPuzzleGenerator().generateRandomColoring(rows, columns, difficulty);
    grid.colorGrid(randomColoring);
    grid.updateHints();
}

/**
 * Creates a new puzzle from the input fields on the page and adds it to the puzzle database.
 *
 * @param {SubmitEvent} e Submit event.
 */
function createPuzzle(e) {
    e.preventDefault();
    if (e.target.reportValidity()) {
        let name = document.getElementById("puzzleName").value.trim();
        let rowHints = [];
        let columnHints = [];
        for (let i = 0; i < grid.getRowHintElements().length; i++) {
            let rowHint = grid.getPaintedSquareNumbersFromRow(i);
            rowHints.push(rowHint);
        }
        for (let i = 0; i < grid.getColumnHintElements().length; i++) {
            let columnHint = grid.getPaintedSquareNumbersFromColumn(i);
            columnHints.push(columnHint);
        }
        let puzzle = {
            name,
            rowHints,
            columnHints
        };
        puzzleDatabase.addPuzzle(puzzle);
        e.target.reset();
        let span = document.getElementById("nameExistsWarning");
        if (span !== null) {
            span.remove();
        }
    }
}

/**
 * Validates the data on the input fields and grid, and sets the validity to the target element accordingly.
 *
 * @param {HTMLInputElement} target Target to which the validity will be updated.
 */
function validateData(target) {
    if (checkNameValidity(target) && checkIfPuzzleDrawn(target)) {
        target.setCustomValidity("");
    }
}

/**
 * Checks if the name entered on the given input element is already taken and updates a warning
 * label to indicate that the existing puzzle will be overwritten.
 *
 * @param {HTMLInputElement} target Field whose contents will be checked.
 */
function checkIfNameTaken(target) {
    let isNameTaken = puzzleDatabase.checkIfPuzzleExists(target.value.trim().toLowerCase()) > 0;
    let span = document.getElementById("nameExistsWarning");
    if (span === null) {
        if (isNameTaken) {
            let warning = document.createElement("span");
            warning.id = "nameExistsWarning";
            warning.textContent = "A puzzle with the given name already exists " +
                                  "(spaces at the start and end are ignored). " +
                                  "The existing one will be overwritten.";
            warning.classList.add("warning");
            document.getElementById("warningParagraph").appendChild(warning);
        }
    } else {
        if (!isNameTaken) {
            document.getElementById("warningParagraph").removeChild(span);
        }
    }
}

/**
 * Checks and updates the validity of the puzzle name entered on the given input element.
 *
 * @param {HTMLInputElement} target Field whose contents will be checked.
 */
function checkNameValidity(target) {
    let text = target.value.trim().toLowerCase();
    if (text.length === 0) {
        target.setCustomValidity("Name must contain at least one character.");
        return false;
    }
    if (puzzleDatabase.isDefaultPuzzle(text)) {
        target.setCustomValidity("Default puzzles cannot be overwritten. Choose a new name.");
        return false;
    }
    return true;
}

/**
 * Checks if the grid is drawn on the page and if not, a validity message will be displayed on the name input field.
 *
 * @param {HTMLInputElement} target The target field whose validity fill be updated.
 */
function checkIfPuzzleDrawn(target) {
    if (grid) {
        return true;
    }
    target.setCustomValidity("Draw the actual puzzle first (can be empty).");
    return false;
}
