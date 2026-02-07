"use strict";

/**
 * Puzzle database for storing the puzzles.
 *
 * @type {PuzzleDatabase}
 */
const puzzleDatabase = new PuzzleDatabase();

window.addEventListener("DOMContentLoaded", () => {
    document.getElementById("rowHints").placeholder = "2 1\n2\n1 1\n0\n3";
    document.getElementById("colHints").placeholder = "1 1\n2 1\n2 1\n1 1\n0";
    listPuzzles();
    checkSessionStorage();
    initializeDifficultySlider();
    addFunctionalityListeners();
    addValidityListenersForAddForm();
    addValidityListenersForEditForm();
});

/**
 * Lists the default and custom puzzles on the page.
 */
function listPuzzles() {
    let defaultElements = [document.getElementById("default")];
    let customElements = [document.getElementById("custom"),
                          document.getElementById("delete"),
                          document.getElementById("selectPuzzleEdit")];
    puzzleDatabase.readAndListPuzzles(defaultElements, customElements).then(() => fillEditFields());
}

/**
 * Checks if session storage contains puzzles and if so, sets the restore button visible so that the puzzles can be
 * restored to local storage.
 */
function checkSessionStorage() {
    let puzzles = sessionStorage.getItem("puzzles");
    if (puzzles !== null && puzzles !== undefined && puzzles !== "") {
        let parsedPuzzles = JSON.parse(puzzles);
        if (parsedPuzzles.length > 0) {
            document.getElementById("restore").hidden = false;
        }
    }
}

/**
 * Initializes the difficulty slider with the difficulty values.
 */
function initializeDifficultySlider() {
    let min = 1;
    let max = 5;
    let difficulties = document.getElementById("difficulties");
    for (let i = min; i <= max; i++) {
        let difficulty = document.createElement("option");
        difficulty.value = i.toString();
        difficulties.appendChild(difficulty);
    }
    let range = document.getElementById("difficulty");
    range.min = min;
    range.max = max;
    range.value = Math.ceil((max - min) / 2 + 1);
    range.step = 1;
}

/**
 * Adds functionality listeners to page elements (buttons, checkboxes, form submits etc.).
 */
function addFunctionalityListeners() {
    document.getElementById("jsonForm").addEventListener("submit", e => {
        e.preventDefault();
        addPuzzlesFromJSON().then();
    });
    document.getElementById("formAdd").addEventListener("submit", e => {
        e.preventDefault();
        if (e.target.reportValidity()) {
            if (document.getElementById("random").checked) {
                addPuzzle(generateRandomPuzzle());
            } else {
                addPuzzle(generatePuzzleFromForm());
            }
            if (document.getElementById("clearForm").checked) {
                clearForm();
            }
        }
    });
    document.getElementById("formEdit").addEventListener("submit", e => {
        e.preventDefault();
        if (e.target.reportValidity()) {
            editSelectedPuzzle();
        }
    });
    document.getElementById("formDelete").addEventListener("submit", e => {
        e.preventDefault();
        deleteSelectedPuzzles();
    });
    document.getElementById("random").addEventListener("change", e => {
        document.getElementById("rowHints").disabled = e.target.checked;
        document.getElementById("colHints").disabled = e.target.checked;
        document.getElementById("optionsDifficulty").hidden = !e.target.checked;
    });
    document.getElementById("showPuzzle").addEventListener("click", drawPuzzle);
    document.getElementById("restore").addEventListener("click", restorePuzzles);
    document.getElementById("selectPuzzleEdit").addEventListener("change", fillEditFields);
}

/**
 * Adds validity listeners for inputs and text areas in the edit puzzle form.
 */
function addValidityListenersForAddForm() {
    document.getElementById("name").addEventListener("input", e => {
        checkNameValidity(e.target);
        let id = "nameExistsWarning";
        let span = document.getElementById(id);
        let paragraph = document.getElementById("nameParagraph");
        showPuzzleExistsWarning(e.target.value, span, id, paragraph);
    });
    document.getElementById("rows").addEventListener("input", e => {
        let rows = parseInt(e.target.value);
        checkHintValidity(document.getElementById("rowHints"), rows);
    });
    document.getElementById("columns").addEventListener("input", e => {
        let columns = parseInt(e.target.value);
        checkHintValidity(document.getElementById("colHints"), columns);
    });
    document.getElementById("rowHints").addEventListener("input", e => {
        let rows = parseInt(document.getElementById("rows").value);
        checkHintValidity(e.target, rows);
    });
    document.getElementById("colHints").addEventListener("input", e => {
        let columns = parseInt(document.getElementById("columns").value);
        checkHintValidity(e.target, columns);
    });
}

/**
 * Adds validity listeners for inputs and text ares in the add puzzle form.
 */
function addValidityListenersForEditForm() {
    document.getElementById("nameEdit").addEventListener("input", e => {
        checkNameValidity(e.target);
        let selectedPuzzle;
        try {
            selectedPuzzle = puzzleDatabase.getPuzzle(document.getElementById("selectPuzzleEdit").value);
        } catch (ignored) {
            return;
        }
        if (e.target.value.trim().toLowerCase() !== selectedPuzzle.name.trim().toLowerCase()) {
            let id = "nameExistsWarningEdit";
            let span = document.getElementById(id);
            let paragraph = document.getElementById("nameParagraphEdit");
            showPuzzleExistsWarning(e.target.value, span, id, paragraph);
        }
    });
    document.getElementById("rowsEdit").addEventListener("input", e => {
        let rows = parseInt(e.target.value);
        checkHintValidity(document.getElementById("rowHintsEdit"), rows);
    });
    document.getElementById("columnsEdit").addEventListener("input", e => {
        let columns = parseInt(e.target.value);
        checkHintValidity(document.getElementById("colHintsEdit"), columns);
    });
    document.getElementById("rowHintsEdit").addEventListener("input", e => {
        let rows = parseInt(document.getElementById("rowsEdit").value);
        checkHintValidity(e.target, rows);
    });
    document.getElementById("colHintsEdit").addEventListener("input", e => {
        let columns = parseInt(document.getElementById("columnsEdit").value);
        checkHintValidity(e.target, columns);
    });
}

/**
 * Fills the fields on the edit puzzle form with the information from the puzzle that is selected.
 */
function fillEditFields() {
    let name = document.getElementById("nameEdit");
    let rows = document.getElementById("rowsEdit");
    let columns = document.getElementById("columnsEdit");
    let rowHints = document.getElementById("rowHintsEdit");
    let columnHints = document.getElementById("colHintsEdit");
    let puzzle;
    try {
        puzzle = puzzleDatabase.getPuzzle(document.getElementById("selectPuzzleEdit").value);
    } catch (ignored) {
        name.value = "";
        name.disabled = true;
        rows.value = 1;
        rows.disabled = true;
        columns.value = 1;
        columns.disabled = true;
        rowHints.value = "";
        rowHints.disabled = true;
        columnHints.value = "";
        columnHints.disabled = true;
        return;
    }
    name.value = puzzle.name;
    name.disabled = false;
    rows.value = puzzle.rowHints.length;
    rows.disabled = false;
    columns.value = puzzle.columnHints.length;
    columns.disabled = false;
    rowHints.value = createHintString(puzzle.rowHints);
    rowHints.disabled = false;
    columnHints.value = createHintString(puzzle.columnHints);
    columnHints.disabled = false;
}

/**
 * Displays a warning if a puzzle with the entered name already exists in the puzzle database.
 *
 * @param {string} name Entered name.
 * @param {HTMLSpanElement} span Warning displayed.
 * @param {string} id ID of the span element.
 * @param {HTMLParagraphElement} paragraph Paragraph to which the warning will be appended.
 */
function showPuzzleExistsWarning(name, span, id, paragraph) {
    if (puzzleDatabase.checkIfPuzzleExists(name) >= 0) {
        if (span === null) {
            let warning = document.createElement("span");
            warning.id = id;
            warning.textContent = "A puzzle with the given name already exists " +
                                  "(spaces at the start and end are ignored). " +
                                  "The existing one will be overwritten.";
            warning.classList.add("warning");
            paragraph.appendChild(warning);
        }
    } else {
        if (span !== null) {
            span.remove();
        }
    }
}

/**
 * Creates a hint string from the given hints array.
 *
 * @param {number[][]} hints Array containing the hints.
 * @returns {string} Hints as a string where each hint is separated by a line break.
 */
function createHintString(hints) {
    let hintString = "";
    hints.forEach(hint => {
        let hintText = "";
        for (let number of hint) {
            hintText += `${number} `;
        }
        hintText = hintText.trim();
        if (hintText === "") {
            hintString += `0\n`;
        } else {
            hintString += `${hintText}\n`;
        }
    });
    return hintString;
}

/**
 * Adds the puzzles on the selected puzzle files to the puzzle database.
 */
async function addPuzzlesFromJSON() {
    let count = 0;
    for (let file of document.getElementById("file").files) {
        let puzzle;
        try {
            puzzle = JSON.parse(await file.text());
        } catch (e) {
            console.error(`File ${file.name} is not a proper JSON file, skipping file\n${e}`);
            continue;
        }
        if (!puzzleDatabase.isDefaultPuzzle(puzzle.name)) {
            if (Array.isArray(puzzle.rows) && Array.isArray(puzzle.columns) && puzzle.size) {
                let newPuzzle = {
                    name: puzzle.name,
                    rowHints: puzzle.rows,
                    columnHints: puzzle.columns
                };
                addPuzzle(newPuzzle);
                count++;
            } else {
                addPuzzle(puzzle);
                count++;
            }
        }
    }
    document.getElementById("puzzleCreatedJson").textContent = `${count} puzzle(s) added.`;
    document.getElementById("jsonForm").reset();
}

/**
 * Adds the given puzzle to the puzzle database.
 *
 * @param {{name: string, rowHints: number[][], columnHints: number[][]}} puzzle Puzzle to add.
 */
function addPuzzle(puzzle) {
    let wasPreviousPuzzleReplaced = puzzleDatabase.addPuzzle(puzzle);
    let selectPuzzle = document.getElementById("selectPuzzle");
    if (wasPreviousPuzzleReplaced) {
        updateSelectItem(selectPuzzle, puzzle);
        selectPuzzle.value = puzzle.name;
        updateSelectItem(document.getElementById("delete"), puzzle);
        updateSelectItem(document.getElementById("selectPuzzleEdit"), puzzle);
    } else {
        let text = `${puzzle.name} (${puzzle.columnHints.length}x${puzzle.rowHints.length})`;
        document.getElementById("custom").appendChild(new Option(text, puzzle.name));
        document.getElementById("delete").appendChild(new Option(text, puzzle.name));
        selectPuzzle.selectedIndex = selectPuzzle.length - 1;
        let selectEdit = document.getElementById("selectPuzzleEdit");
        selectEdit.appendChild(new Option(text, puzzle.name));
        selectEdit.selectedIndex = selectEdit.length - 1;
        fillEditFields();
    }
}

/**
 * Edits the selected puzzle by replacing the old data with the new data on the form.
 */
function editSelectedPuzzle() {
    let oldPuzzle;
    try {
        oldPuzzle = puzzleDatabase.getPuzzle(document.getElementById("selectPuzzleEdit").value);
    } catch (ignored) {
        return;
    }
    let newPuzzle = {
        name: document.getElementById("nameEdit").value.trim(),
        rowHints: parseHints(document.getElementById("rowHintsEdit").value),
        columnHints: parseHints(document.getElementById("colHintsEdit").value)
    };
    puzzleDatabase.deletePuzzles([oldPuzzle], false);
    puzzleDatabase.addPuzzle(newPuzzle);
}

/**
 * Draws the selected puzzle on the page.
 */
function drawPuzzle() {
    let puzzle = puzzleDatabase.getPuzzle(document.getElementById("selectPuzzle").value);
    new Grid(150).drawGridByHints(puzzle.rowHints, puzzle.columnHints);
}

/**
 * Deletes the selected puzzles from the database.
 */
function deleteSelectedPuzzles() {
    let deletePuzzles = document.getElementById("delete");
    let puzzles = [];
    for (let i = deletePuzzles.length - 1; i >= 0; i--) {
        let option = deletePuzzles[i];
        if (option.selected) {
            puzzles.push(puzzleDatabase.getPuzzle(option.value));
            option.remove();
        }
    }
    deleteOptions(puzzles, document.getElementById("custom").children);
    deleteOptions(puzzles, document.getElementById("selectPuzzleEdit"));
    fillEditFields();
    if (puzzles.length > 0) {
        puzzleDatabase.deletePuzzles(puzzles, true);
        document.getElementById("restore").hidden = false;
    }
}

/**
 * Restores the saved puzzles to local storage from session storage. The puzzles are deleted from session storage
 * afterwards.
 */
function restorePuzzles() {
    let puzzles = sessionStorage.getItem("puzzles");
    if (puzzles !== null && puzzles !== undefined && puzzles !== "") {
        let sessionPuzzles = JSON.parse(sessionStorage.getItem("puzzles"));
        let localPuzzles = JSON.parse(localStorage.getItem("puzzles"));
        for (let puzzle of sessionPuzzles) {
            puzzleDatabase.addPuzzle(puzzle);
            localPuzzles.push(puzzle);
            let text = `${puzzle.name} (${puzzle.columnHints.length}x${puzzle.rowHints.length})`;
            document.getElementById("delete").appendChild(new Option(text, puzzle.name));
            document.getElementById("custom").appendChild(new Option(text, puzzle.name));
        }
        localStorage.setItem("puzzles", JSON.stringify(localPuzzles));
        sessionStorage.removeItem("puzzles");
    }
    document.getElementById("restore").hidden = true;
}

/**
 * Deletes the options associated with the deleted puzzles from the given element.
 *
 * @param {Object[]} puzzles Deleted puzzles that should be removed from the element's list.
 * @param {string} puzzles.name Puzzle name.
 * @param {number[][]} puzzles.rowHints Puzzle row hints.
 * @param {number[][]} puzzles.columnHints Puzzle column hints.
 * @param {HTMLSelectElement|HTMLCollection} element Element containing the options.
 */
function deleteOptions(puzzles, element) {
    for (let i = element.length - 1; i >= 0; i--) {
        let option = element[i];
        for (let puzzle of puzzles) {
            if (option.value.toLowerCase() === puzzle.name.toLowerCase()) {
                option.remove();
                break;
            }
        }
    }
}

/**
 * Clears the puzzle addition form.
 */
function clearForm() {
    document.getElementById("formAdd").reset();
    if (document.getElementById("nameExistsWarning") !== null) {
        document.getElementById("nameExistsWarning").remove();
    }
    document.getElementById("rowHints").disabled = false;
    document.getElementById("colHints").disabled = false;
    document.getElementById("optionsDifficulty").hidden = true;
}

/**
 * Updates the item in the given HTML select element with the given puzzle's name. Does not add a new option, only
 * updates a previous item's value and text with the new item's values.
 *
 * @param {HTMLSelectElement} select Element to update.
 * @param {Object} puzzle Puzzle that overwrites the old data.
 * @param {string} puzzle.name Puzzle name.
 * @param {number[][]} puzzle.rowHints Puzzle row hints.
 * @param {number[][]} puzzle.columnHints Puzzle column hints.
 */
function updateSelectItem(select, puzzle) {
    for (let item of select) {
        if (item.value.toLowerCase() === puzzle.name.toLowerCase()) {
            item.value = puzzle.name;
            item.text = `${puzzle.name} (${puzzle.columnHints.length}x${puzzle.rowHints.length})`;
        }
    }
}

/**
 * Generates a new random puzzle of the size set on the form.
 *
 * @returns {{name: string, rowHints: number[][], columnHints: number[][]}} A randomly created puzzle.
 */
function generateRandomPuzzle() {
    let name = document.getElementById("name").value.trim();
    let rows = parseInt(document.getElementById("rows").value);
    let columns = parseInt(document.getElementById("columns").value);
    let difficulty = document.getElementById("difficulty").value;
    return new RandomPuzzleGenerator().generateRandomPuzzle(name, rows, columns, difficulty);
}

/**
 * Generates a new puzzle from the form data.
 *
 * @returns {{name: string, rowHints: number[][], columnHints: number[][]}} A new puzzle.
 */
function generatePuzzleFromForm() {
    let name = document.getElementById("name").value.trim();
    let rowHints = parseHints(document.getElementById("rowHints").value);
    let columnHints = parseHints(document.getElementById("colHints").value);
    return {
        name,
        rowHints,
        columnHints
    };
}

/**
 * Parses the hints from the given hint string. A two-dimensional array (of type number) is returned where each
 * subarray contains the hint for one row/column.
 *
 * @param {string} hints Hints as a string.
 *
 * @returns {number[][]} A two-dimensional array containing the hints.
 */
function parseHints(hints) {
    let hintNumbers = removeEmptyElements(hints.split("\n"));
    let parsedHints = [];
    for (let numbers of hintNumbers) {
        let hint = removeEmptyElements(numbers.trim().split(" "));
        let intHints = [];
        for (let hintNumber of hint) {
            intHints.push(parseInt(hintNumber));
        }
        parsedHints.push(intHints);
    }
    return parsedHints;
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
    } else {
        if (puzzleDatabase.isDefaultPuzzle(text)) {
            target.setCustomValidity("Default puzzles cannot be overwritten. Choose a new name.");
        } else {
            target.setCustomValidity("");
        }
    }
}

/**
 * Checks and updates the validity of the hints entered on the given text area element. The length parameter should be
 * the number of rows/columns on the puzzle, depending on which is checked.
 *
 * @param {HTMLTextAreaElement} target Text area whose contents will be checked.
 * @param {number} length Number of rows/columns the puzzle has.
 */
function checkHintValidity(target, length) {
    let lines = removeEmptyElements(target.value.split("\n"));
    for (let line of lines) {
        let numbers = line.trim().split(" ");
        if (!isNumbersOnly(numbers)) {
            target.setCustomValidity("Field must contain whole numbers separated by spaces.");
            return;
        }
    }
    if (lines.length !== length) {
        target.setCustomValidity(`Number of rows must match puzzle width/height (${lines.length} of ${length}).`);
        return;
    }
    target.setCustomValidity("");
}

/**
 * Removes empty elements from the given array. An empty element is defined as an empty string.
 *
 * @param {string[]} array Array to remove empty elements from.
 *
 * @returns {string[]} A filtered array with empty elements removed.
 */
function removeEmptyElements(array) {
    let filteredArray = [];
    for (let element of array) {
        if (element.trim() !== "") {
            filteredArray.push(element);
        }
    }
    return filteredArray;
}

/**
 * Checks whether the given array contains only whole numbers.
 *
 * @param {string[]} numbers Array to check.
 *
 * @returns {boolean} True if the array contains only numbers, otherwise false.
 */
function isNumbersOnly(numbers) {
    for (let numberString of numbers) {
        let number = parseInt(numberString);
        if (numberString.length > 0 && Number.isNaN(number)) {
            return false;
        }
        if (numberString !== "" && numberString.length !== number.toString().length) {
            return false;
        }
    }
    return true;
}
