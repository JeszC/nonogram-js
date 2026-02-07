"use strict";

/**
 * Puzzle database for storing puzzles.
 */
class PuzzleDatabase {

    /**
     * Path to the folder where the default puzzles are stored.
     *
     * @type {string}
     */
    static #puzzleFolderPath = "../data/puzzles/";

    /**
     * Names of the default puzzles that will be parsed and added to the database.
     *
     * @type {string[]}
     */
    static #puzzleNames = [
        "Basketball",
        "Camel",
        "Cheetah",
        "Crab",
        "Dolphin",
        "Husky",
        "Palm Tree",
        "Santa",
        "Snowman",
        "UFO"
    ];

    /**
     * Array containing the puzzles.
     *
     * @type {{name: string, rowHints: number[][], columnHints: number[][]}[]}
     */
    #puzzles;

    /**
     * Creates a new puzzle database.
     */
    constructor() {
        this.#puzzles = [];
    }

    /**
     * Parses the default JSON and local storage puzzles and adds them to the database. Also lists the parsed puzzles
     * on the given HTML elements (can be same or different elements). If puzzle parsing and adding them to the
     * database is desired but not listing them on any element, call this method without any arguments.
     *
     * @param {HTMLElement[]} [defaultElements] All elements that should contain default puzzles.
     * @param {HTMLElement[]} [customElements] All elements that should contain custom puzzles.
     *
     * @returns {Promise<void>} The promise from the read operation.
     */
    async readAndListPuzzles(defaultElements = [], customElements = []) {
        await this.#listDefaultPuzzles(defaultElements);
        this.#listLocalStoragePuzzles(customElements);
    }

    /**
     * Returns the index of the puzzle with the given name if it exists in the database. Otherwise, returns a negative
     * value.
     *
     * @param {string} name Puzzle name, not case-sensitive.
     *
     * @returns {number} The index of the puzzle if it exists in the database, otherwise a negative value.
     */
    checkIfPuzzleExists(name) {
        for (let i = 0; i < this.#puzzles.length; i++) {
            if (this.#puzzles[i].name.trim().toLowerCase() === name.trim().toLowerCase()) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Returns the puzzle with the given name from the database.
     *
     * @param {string} name Puzzle name.
     *
     * @returns {{name: string, rowHints: number[][], columnHints: number[][]}} The found puzzle.
     *
     * @throws {Error} If a puzzle with the given name does not exist.
     */
    getPuzzle(name) {
        for (let puzzle of this.#puzzles) {
            if (puzzle.name.toLowerCase().trim() === name.toLowerCase().trim()) {
                return puzzle;
            }
        }
        throw new Error(`Puzzle not found for ${name}`);
    }

    /**
     * Returns true if the puzzle is a default puzzle (cannot be overwritten), and false if not.
     *
     * @param {string} name Puzzle name.
     *
     * @returns {boolean} True if the puzzle is a default puzzle, otherwise false.
     */
    isDefaultPuzzle(name) {
        for (let puzzleName of PuzzleDatabase.#puzzleNames) {
            if (name.trim().toLowerCase() === puzzleName.trim().toLowerCase()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Adds the given puzzle to the database and local storage. Returns true if a puzzle was replaced, i.e., a puzzle
     * with the same name already existed and was replaced by a new one. Returns false if the puzzle was added and
     * no puzzle was replaced.
     *
     * @param {Object} puzzle Puzzle to add.
     * @param {string} puzzle.name Puzzle name.
     * @param {number[][]} puzzle.rowHints Puzzle row hints.
     * @param {number[][]} puzzle.columnHints Puzzle column hints.
     *
     * @returns {boolean} True if a puzzle with the same name was replaced, otherwise false.
     */
    addPuzzle(puzzle) {
        let index = this.checkIfPuzzleExists(puzzle.name);
        if (index < 0) {
            this.#puzzles.push(puzzle);
        } else {
            this.#puzzles[index] = puzzle;
        }
        localStorage.setItem("puzzles", JSON.stringify(this.#puzzles));
        return index > 0;
    }

    /**
     * Deletes the given puzzles from the database and local storage. If the second parameter is set to true, then the
     * deleted puzzles are saved in session storage for retrieval.
     *
     * @param {{name: string, rowHints: number[][], columnHints: number[][]}[]} puzzles Puzzles to delete.
     * @param {boolean} saveToSessionStorage If true, the deleted puzzles will be saved to session storage.
     *
     */
    deletePuzzles(puzzles, saveToSessionStorage) {
        let deletedPuzzles = [];
        for (let i = puzzles.length - 1; i >= 0; i--) {
            for (let j = this.#puzzles.length - 1; j >= 0; j--) {
                if (puzzles[i] === this.#puzzles[j] ||
                    puzzles[i].name.trim().toLowerCase() === this.#puzzles[j].name.trim().toLowerCase()) {
                    deletedPuzzles.push(this.#puzzles[j]);
                    this.#puzzles.splice(j, 1);
                }
            }
        }
        localStorage.setItem("puzzles", JSON.stringify(this.#puzzles));
        if (saveToSessionStorage) {
            if (sessionStorage.getItem("puzzles")) {
                let sessionPuzzles = JSON.parse(sessionStorage.getItem("puzzles"));
                for (let puzzle of deletedPuzzles) {
                    sessionPuzzles.push(puzzle);
                }
                sessionStorage.setItem("puzzles", JSON.stringify(sessionPuzzles));
            } else {
                sessionStorage.setItem("puzzles", JSON.stringify(deletedPuzzles));
            }
        }
    }

    /**
     * Parses the puzzles saved in local storage and adds them to the database. Also lists the parsed puzzles on the
     * given HTML elements. If puzzle parsing and adding them to the database is desired, without listing them on
     * any element, call this method without any parameters.
     *
     * @param {HTMLElement[]} [customElements] Elements to append to.
     */
    #listLocalStoragePuzzles(customElements = []) {
        if (localStorage.getItem("puzzles")) {
            let puzzles = JSON.parse(localStorage.getItem("puzzles"));
            puzzles.sort(this.#compareNames);
            for (let puzzle of puzzles) {
                if (!this.isDefaultPuzzle(puzzle.name) && this.checkIfPuzzleExists(puzzle.name) < 0) {
                    this.#puzzles.push(puzzle);
                    for (let customElement of customElements) {
                        let text = `${puzzle.name} (${puzzle.columnHints.length}x${puzzle.rowHints.length})`;
                        customElement.appendChild(new Option(text, puzzle.name));
                    }
                }
            }
        } else {
            localStorage.setItem("puzzles", "");
        }
    }

    /**
     * Parses the default puzzles saved in JSON files and adds them to the database. Also lists the parsed puzzles on
     * the given HTML elements. If puzzle parsing and adding them to the database is desired, without listing them
     * on any element, call this method without any parameters.
     *
     * @param {HTMLElement[]} [defaultElements] Elements to append to.
     */
    async #listDefaultPuzzles(defaultElements = []) {
        for (let name of PuzzleDatabase.#puzzleNames) {
            let puzzle = await this.#readPuzzleJSON(name);
            let index = this.checkIfPuzzleExists(name);
            if (puzzle !== undefined && puzzle !== null && index < 0) {
                this.#puzzles.push(puzzle);
                let text = `${name} (${puzzle.columnHints.length}x${puzzle.rowHints.length})`;
                for (let defaultElement of defaultElements) {
                    defaultElement.appendChild(new Option(text, name));
                }
            }
        }
    }

    /**
     * Reads the given puzzle file from the puzzles folder and adds it to the database. Files that do not exist and
     * files that contain invalid data are skipped. The name parameter can be the actual puzzle name, or the puzzle's
     * file name.
     *
     * @param {string} puzzleName Puzzle name.
     *
     * @returns {Promise<{name: string, rowHints: number[][], columnHints: number[][]}>} Parsed puzzle.
     */
    async #readPuzzleJSON(puzzleName) {
        let name = puzzleName.replace(/\s/g, "").trim().toLowerCase();
        if (!name.includes(".json")) {
            name = name.concat(".json");
        }
        return fetch(PuzzleDatabase.#puzzleFolderPath + name)
            .then(response => response.json())
            .then(data => data)
            .catch(() => console.error(`${name} could not be parsed and will be skipped`));
    }

    /**
     * Compares the two puzzles' names alphabetically and returns a negative value if A is before B, a positive value
     * if A is after B, or 0 if the names are equal. Case and leading/trailing whitespace are ignored.
     *
     * @param {Object} a Puzzle A.
     * @param {string} a.name Puzzle name.
     * @param {number[][]} a.rowHints Puzzle row hints.
     * @param {number[][]} a.columnHints Puzzle column hints.
     * @param {Object} b Puzzle B.
     * @param {string} b.name Puzzle name.
     * @param {number[][]} b.rowHints Puzzle row hints.
     * @param {number[][]} b.columnHints Puzzle column hints.
     *
     * @returns {number} Negative value if A is before B, positive value if A is after B, or 0 if A equals B.
     */
    #compareNames(a, b) {
        let nameA = a.name.trim().toLowerCase();
        let nameB = b.name.trim().toLowerCase();
        if (nameA < nameB) {
            return -1;
        }
        if (nameB < nameA) {
            return 1;
        }
        return 0;
    }
}
