"use strict";

/**
 * Whether to update the solutions in real time, meaning every time a solution is found a message is posted to
 * update the page with the found solution.
 *
 * @type {boolean}
 */
let updateRealtime = false;

onmessage = e => {
    importScripts("./hint.js");
    updateRealtime = e.data.updateRealtime;
    let backtrackSolver = new BacktrackSolver(e.data.puzzle);
    let solutions;
    if (e.data.findAll) {
        solutions = backtrackSolver.findAllSolutions();
    } else {
        solutions = backtrackSolver.findFirstSolution();
    }
    postMessage({
        solutions,
        iterations: backtrackSolver.getIterations(),
        solutionCount: backtrackSolver.getSolutionCount(),
        isFinished: true
    });
    close();
};

/**
 * Solver for solving puzzles. The solver uses backtracking to solve the puzzle, which means it is slow but can find
 * all possible solutions for any puzzle.
 */
class BacktrackSolver {

    /**
     * Maximum number of solutions to store to ensure not running out of memory. Note that solutionCount still tracks
     * the full number of solutions.
     *
     * @type {number}
     */
    static #solutionLimit = 1000;

    /**
     * Array containing the board data, i.e., the board to which the solver solves the puzzle.
     *
     * @type {number[][]}
     */
    #squares;

    /**
     * Array containing the puzzle's row hints.
     *
     * @type {Hint[]}
     */
    #rowHints;

    /**
     * Array containing the puzzle's column hints.
     *
     * @type {Hint[]}
     */
    #columnHints;

    /**
     * Array containing the solutions for the puzzle. If solving for the first solution only, the array will contain
     * only one solution. The number of solutions that can be stored is determined by the solutionLimit variable.
     *
     * @type {number[][][]}
     */
    #solutions;

    /**
     * Number of iterations that is updated every time a square is painted black or empty.
     *
     * @type {number}
     */
    #iterations;

    /**
     * Number of solutions found.
     *
     * @type {number}
     */
    #solutionCount;

    /**
     * Creates a new solver with the given puzzle.
     *
     * @param {Object} puzzle Puzzle to solve.
     * @param {string} puzzle.name Puzzle name.
     * @param {number[][]} puzzle.rowHints Puzzle row hints.
     * @param {number[][]} puzzle.columnHints Puzzle column hints.
     */
    constructor(puzzle) {
        this.#squares = Array(puzzle.rowHints.length).fill(null).map(() => Array(puzzle.columnHints.length).fill(0));
        this.#rowHints = this.#createHints(puzzle.rowHints);
        this.#columnHints = this.#createHints(puzzle.columnHints);
        this.#solutions = [];
        this.#iterations = 0;
        this.#solutionCount = 0;
    }

    /**
     * Returns the number of iterations.
     *
     * @returns {number} The number of iterations.
     */
    getIterations() {
        return this.#iterations;
    }

    /**
     * Returns the solution count.
     *
     * @returns {number} The solution count.
     */
    getSolutionCount() {
        return this.#solutionCount;
    }

    /**
     * Solves the puzzle by finding the first solution (or none if the puzzle has no solution).
     *
     * @returns {number[][][]} Array containing the solution or an empty array, if no solution exists.
     */
    findFirstSolution() {
        if (this.#isSolvable(0, 0)) {
            this.#solutions.push(this.#deepCopy(this.#squares));
            this.#solutionCount = 1;
        }
        return this.#solutions;
    }

    /**
     * Solves the puzzle by finding all possible solutions (or none if the puzzle has no solutions). If only one
     * solution is needed, it is recommended to use findFirstSolution method instead, as finding all solutions may be
     * slow with larger puzzles. The returned array is an array containing the solutions, meaning it is an array
     * containing two-dimensional number arrays.
     *
     * @returns {number[][][]} Array containing all possible solutions or an empty array, if no solutions exist.
     */
    findAllSolutions() {
        this.#isSolvableMultisolution(0, 0);
        return this.#solutions;
    }

    /**
     * A recursive method that paints squares black and reverts them to white, if the painted square is deemed
     * illegal. If the white square is deemed illegal as well, the method will revert to earlier squares.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     *
     * @returns {boolean} True if the puzzle is solved, false if no solution exists.
     */
    #isSolvable(row, column) {
        if (row >= this.#rowHints.length) {
            return true;
        }
        let next = this.#determineNextRowAndColumn(row, column);
        this.#iterations++;
        this.#squares[row][column] = 1;
        if (this.#isLegal(row, column) && this.#isSolvable(next.row, next.column)) {
            return true;
        }
        this.#iterations++;
        this.#squares[row][column] = 0;
        return this.#isLegal(row, column) && this.#isSolvable(next.row, next.column);
    }

    /**
     * A recursive method that paints squares black and reverts them to white, if the painted square is deemed
     * illegal. If the white square is deemed illegal as well, the method will revert to earlier squares. In case
     * a solution is found, the solving process will be continued by reverting the black squares to white.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     *
     * @returns {boolean} Always false, true only to stop recursion internally.
     */
    #isSolvableMultisolution(row, column) {
        if (row >= this.#rowHints.length) {
            return true;
        }
        let next = this.#determineNextRowAndColumn(row, column);
        this.#iterations++;
        this.#squares[row][column] = 1;
        if (this.#isLegal(row, column) && this.#isSolvableMultisolution(next.row, next.column)) {
            this.#addSolution();
            this.#updateRealtimeSolutions();
        }
        this.#iterations++;
        this.#squares[row][column] = 0;
        if (this.#isLegal(row, column) && this.#isSolvableMultisolution(next.row, next.column)) {
            this.#addSolution();
            this.#updateRealtimeSolutions();
        }
        return false;
    }

    /**
     * Determines the next row and column indices for the solver to paint.
     *
     * @param {number} row Current row index.
     * @param {number} column Current column index.
     *
     * @returns {{row: number, column: number}} Next row and column indices.
     */
    #determineNextRowAndColumn(row, column) {
        if (column + 1 >= this.#columnHints.length) {
            return {
                row: row + 1,
                column: 0
            };
        }
        return {
            row,
            column: column + 1
        };
    }

    /**
     * Adds a solution to the list of solutions.
     */
    #addSolution() {
        if (this.#solutions.length < BacktrackSolver.#solutionLimit) {
            this.#solutions.push(this.#deepCopy(this.#squares));
        }
        this.#solutionCount++;
    }

    /**
     * Posts a message to update the page with the found solutions.
     */
    #updateRealtimeSolutions() {
        if (updateRealtime) {
            postMessage({
                solutions: this.#solutions,
                iterations: this.#iterations,
                solutionCount: this.#solutionCount,
                isFinished: false
            });
        }
    }

    /**
     * Checks if the operation made (square to black or white) is legal by comparing it to the puzzle hints.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     *
     * @returns {boolean} True if the operation is legal, otherwise false.
     */
    #isLegal(row, column) {
        let rowHint = this.#rowHints[row];
        let columnHint = this.#columnHints[column];
        let currentRow = new Hint(this.#getPaintedRowNumbers(row));
        let currentColumn = new Hint(this.#getPaintedColumnNumbers(column));

        if (currentRow.sum() > rowHint.sum() || currentColumn.sum() > columnHint.sum()) {
            return false;
        }
        if (this.#isAnyNumberTooLarge(rowHint, columnHint, currentRow, currentColumn)) {
            return false;
        }
        if (this.#areEarlierHintsRuinedByEmptySquare(row, column, rowHint, currentRow) ||
            this.#areEarlierHintsRuinedByEmptySquare(row, column, columnHint, currentColumn)) {
            return false;
        }
        if (this.#hasTooFewSquaresLeftAfterEmptySquare(row, column, rowHint, columnHint, currentRow, currentColumn)) {
            return false;
        }
        if (column >= this.#columnHints.length - 1) {
            if (!currentRow.equals(rowHint)) {
                return false;
            }
        }
        if (row >= this.#rowHints.length - 1) {
            if (!currentColumn.equals(columnHint)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Checks if any number in the row/column on the board is larger than the one in the hint.
     *
     * @param {Hint} rowHint Row hint.
     * @param {Hint} currentRow Row hint made from the squares on the board.
     * @param {Hint} columnHint Column hint.
     * @param {Hint} currentColumn Column hint made from the squares on the board.
     *
     * @return {boolean} True if any number is larger, otherwise false.
     */
    #isAnyNumberTooLarge(rowHint, columnHint, currentRow, currentColumn) {
        for (let i = 0; i < currentRow.getNumbers().length; i++) {
            if (currentRow.getNumber(i) > rowHint.getNumber(i)) {
                return true;
            }
        }
        for (let i = 0; i < currentColumn.getNumbers().length; i++) {
            if (currentColumn.getNumber(i) > columnHint.getNumber(i)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Checks if the square on the given row and column is painted white, and if so, checks whether this invalidates
     * any of the earlier hints (meaning a hint requires a larger number, which the white square prevents). Works
     * for both row and column hints.
     *
     * @param {number} row Row index for the square.
     * @param {number} column Column index for the square.
     * @param {Hint} hint Puzzle hint.
     * @param {Hint} boardHint Hint generated from the board.
     *
     * @return {boolean} True if hint becomes impossible, otherwise false.
     */
    #areEarlierHintsRuinedByEmptySquare(row, column, hint, boardHint) {
        if (this.#squares[row][column] === 0) {
            for (let i = 0; i < boardHint.getNumbers().length; i++) {
                if (boardHint.getNumber(i) < hint.getNumber(i)) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Checks if the square on the given row and column is painted white, and if so, checks whether the rest of the
     * row/column is possible to complete (meaning if the board has fewer squares left than what the hints need, the
     * white square in question is invalid).
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     * @param {Hint} rowHint Row hint.
     * @param {Hint} columnHint Column hint.
     * @param {Hint} currentRow Row hint made from the squares on the board.
     * @param {Hint} currentColumn Column hint made from the squares on the board.
     *
     * @return {boolean} True if the hint becomes impossible, otherwise false.
     */
    #hasTooFewSquaresLeftAfterEmptySquare(row, column, rowHint, columnHint, currentRow, currentColumn) {
        if (this.#squares[row][column] === 0) {
            let rowDif = this.#columnHints.length - column - 1;
            let hintDifRow = rowHint.getNumbers().length - currentRow.getNumbers().length;
            let remainingSquaresRow = 0;
            for (let i = 0; i < hintDifRow; i++) {
                remainingSquaresRow += rowHint.getNumber(rowHint.getNumbers().length - 1 - i);
            }
            if (hintDifRow + remainingSquaresRow - 1 > rowDif) {
                return true;
            }

            let colDif = this.#rowHints.length - row - 1;
            let hintDifCol = columnHint.getNumbers().length - currentColumn.getNumbers().length;
            let remainingSquaresCol = 0;
            for (let i = 0; i < hintDifCol; i++) {
                remainingSquaresCol += columnHint.getNumber(columnHint.getNumbers().length - 1 - i);
            }
            if (hintDifCol + remainingSquaresCol - 1 > colDif) {
                return true;
            }
        }
        return false;
    }

    /**
     * Converts the given number array to an array consisting of Hint-objects.
     *
     * @param {number[][]} hintNumbers Array containing the numbers.
     *
     * @returns {Hint[]} A Hint array.
     */
    #createHints(hintNumbers) {
        let hints = [];
        for (let numbers of hintNumbers) {
            hints.push(new Hint(numbers));
        }
        return hints;
    }

    /**
     * Returns the number of painted squares on the given row. Each consecutive block of painted squares is added into
     * an array, which is returned. For example, a full row in a 10×10 puzzle would return an array containing the
     * number 10, and a row containing 2 painted, one empty, 3 painted, one empty, and 3 painted on a 10×10 puzzle
     * would return an array containing numbers 2, 3, 3.
     *
     * @param {number} row Row index.
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedRowNumbers(row) {
        let rowNumbers = [];
        let consecutive = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === 1) {
                consecutive++;
                if (i === this.#squares[row].length - 1) {
                    rowNumbers.push(consecutive);
                }
            } else {
                if (consecutive > 0) {
                    rowNumbers.push(consecutive);
                    consecutive = 0;
                }
            }
        }
        return rowNumbers;
    }

    /**
     * Returns the number of painted squares on the given column. Each consecutive block of painted squares is added
     * into an array, which is returned. For example, a full column in a 10×10 puzzle would return an array containing
     * the number 10, and a column containing 2 painted, one empty, 3 painted, one empty, and 3 painted on a 10×10
     * puzzle would return an array containing numbers 2, 3, 3.
     *
     * @param {number} column Column index.
     *
     * @returns {number[]} Array containing the hint numbers for the given column.
     */
    #getPaintedColumnNumbers(column) {
        let columnNumbers = [];
        let consecutive = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === 1) {
                consecutive++;
                if (i === this.#squares.length - 1) {
                    columnNumbers.push(consecutive);
                }
            } else {
                if (consecutive > 0) {
                    columnNumbers.push(consecutive);
                    consecutive = 0;
                }
            }
        }
        return columnNumbers;
    }

    /**
     * Returns a deep copy of the given array.
     *
     * @param {number[][]} array Array to copy.
     *
     * @returns {number[][]} A deep copy of the given array.
     */
    #deepCopy(array) {
        let newArray = [];
        array.forEach(subarray => {
            let row = [];
            subarray.forEach(number => row.push(number));
            newArray.push(row);
        });
        return newArray;
    }
}
