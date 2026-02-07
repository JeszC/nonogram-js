"use strict";

onmessage = e => {
    if (typeof importScripts === "function") {
        importScripts("./hint.js", "./lineSolver.js");
        let lineSolver = new LineSolver(e.data);
        let partialSolution = lineSolver.solve()[0];
        let combinedSolver = new CombinedSolver(partialSolution, e.data);
        let solutions = combinedSolver.solve();
        postMessage({
            solutions,
            iterations: combinedSolver.getIterations() + lineSolver.getIterations(),
            solutionCount: 1,
            isFinished: true
        });
        close();
    }
};

/**
 * Solver for solving puzzles. The solves uses a combination of line solver and backtracking solver, which means it
 * combines the speed of line solver with the backtracking solver's ability to find a solution for any puzzle. Like
 * the line solver however, it cannot find more than one solution to a puzzle.
 */
class CombinedSolver {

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
     * Array containing the solutions for the puzzle.
     *
     * @type {number[][][]}
     */
    #solutions;

    /**
     * Number of iterations that is updated every time a square is painted black or empty (excluding squares that
     * were already solved by line solver).
     *
     * @type {number}
     */
    #iterations;

    /**
     * Creates a new combined solver with the given partial solution and puzzle. The partial solution can be a fully
     * solved solution, in which case the combined solver only checks the validity of the solution.
     *
     * @param {number[][]} partialSolution Partial solution.
     * @param {Object} puzzle Puzzle to solve.
     * @param {string} puzzle.name Puzzle name.
     * @param {number[][]} puzzle.rowHints Puzzle row hints.
     * @param {number[][]} puzzle.columnHints Puzzle column hints.
     */
    constructor(partialSolution, puzzle) {
        this.#squares = partialSolution;
        this.#rowHints = this.#createHints(puzzle.rowHints);
        this.#columnHints = this.#createHints(puzzle.columnHints);
        this.#solutions = [];
        this.#iterations = 0;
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
     * Solves the puzzle.
     *
     * @returns {number[][][]} Array containing the solution or an empty array, if no solution exists.
     */
    solve() {
        if (this.#isSolvable(0, 0)) {
            this.#solutions.push(this.#squares);
        }
        return this.#solutions;
    }

    /**
     * A recursive method that paints squares black and reverts them to white, if the painted square is deemed
     * illegal. If the white square is deemed illegal as well, the method will revert to earlier squares. Squares
     * solved by line solver will be skipped.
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
        if (this.#squares[row][column] === 1 || this.#squares[row][column] === -1) {
            return this.#isLegal(row, column) && this.#isSolvable(next.row, next.column);
        } else {
            this.#iterations++;
            this.#squares[row][column] = 1;
            if (this.#isLegal(row, column) && this.#isSolvable(next.row, next.column)) {
                return true;
            }
            this.#iterations++;
            this.#squares[row][column] = 0;
            return this.#isLegal(row, column) && this.#isSolvable(next.row, next.column);
        }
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
        if (this.#hasTooFewSquaresLeftAfterEmptySquare(row, column, rowHint, columnHint, currentRow, currentColumn)) {
            return false;
        }

        let filteredCurrentRow = new Hint(this.#getPaintedRowNumbers(row, column));
        let filteredCurrentColumn = new Hint(this.#getPaintedColumnNumbers(column, row));
        if (this.#isAnyNumberTooLarge(rowHint, columnHint, filteredCurrentRow, filteredCurrentColumn)) {
            return false;
        }
        if (this.#areEarlierHintsRuinedByEmptySquare(row, column, rowHint, filteredCurrentRow) ||
            this.#areEarlierHintsRuinedByEmptySquare(row, column, columnHint, filteredCurrentColumn)) {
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
     * would return an array containing numbers 2, 3, 3. The endIndex-parameter is the last column that will be
     * included in the calculated numbers. If not given, then the numbers will be calculated for the whole row.
     *
     * @param {number} row Row index.
     * @param {number} [endIndex] End index (inclusive) to which to stop.
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedRowNumbers(row, endIndex = this.#squares[row].length - 1) {
        let rowNumbers = [];
        let consecutive = 0;
        for (let i = 0; i <= endIndex; i++) {
            if (this.#squares[row][i] === 1) {
                consecutive++;
                if (i === endIndex) {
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
     * puzzle would return an array containing numbers 2, 3, 3. The endIndex-parameter is the last row that will be
     * included in the calculated numbers. If not given, then the numbers will be calculated for the whole column.
     *
     * @param {number} column Column index.
     * @param {number} [endIndex] End index (inclusive) to which to stop.
     *
     * @returns {number[]} Array containing the hint numbers for the given column.
     */
    #getPaintedColumnNumbers(column, endIndex = this.#squares.length - 1) {
        let columnNumbers = [];
        let consecutive = 0;
        for (let i = 0; i <= endIndex; i++) {
            if (this.#squares[i][column] === 1) {
                consecutive++;
                if (i === endIndex) {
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
}
