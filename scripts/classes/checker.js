"use strict";

/**
 * Checker for checking if a puzzle is solved. The checker does not solve a puzzle, only checks whether the given
 * solution is a correct solution.
 */
class Checker {

    /**
     * Puzzle to which the painted squares on the grid will be compared.
     *
     * @type {{name: string, rowHints: number[][], columnHints: [][]}}
     */
    #puzzle;

    /**
     * Squares that contain the grid data (the solved squares).
     *
     * @type {HTMLDivElement[][]}
     */
    #squares;

    /**
     * Creates a new checker with the given puzzle and board data.
     *
     * @param {Object} puzzle Puzzle to check against.
     * @param {string} puzzle.name Puzzle name.
     * @param {number[][]} puzzle.rowHints Puzzle row hints.
     * @param {number[][]} puzzle.columnHints Puzzle column hints.
     * @param {HTMLDivElement[][]} squares Board that will be checked.
     */
    constructor(puzzle, squares) {
        this.#puzzle = puzzle;
        this.#squares = squares;
    }

    /**
     * Returns true if the solution is correct (the board satisfies row and column hints).
     *
     * @returns {boolean} True if the solution is correct, otherwise false.
     */
    isPuzzleSolved() {
        return this.#areRowsCorrect() && this.#areColumnsCorrect();
    }

    /**
     * Returns true if the rows are correct, i.e., the squares on the board match the row hints.
     *
     * @returns {boolean} True if rows are correct, otherwise false.
     */
    #areRowsCorrect() {
        for (let i = 0; i < this.#puzzle.rowHints.length; i++) {
            let rowHint = new Hint(this.#puzzle.rowHints[i]);
            let boardNumbers = new Hint(this.#getPaintedSquareNumbersFromRow(i, this.#squares));
            if (!rowHint.equals(boardNumbers)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Returns true if the columns are correct, i.e., the squares on the board match the column hints.
     *
     * @returns {boolean} True if columns are correct, otherwise false.
     */
    #areColumnsCorrect() {
        for (let i = 0; i < this.#puzzle.columnHints.length; i++) {
            let columnHint = new Hint(this.#puzzle.columnHints[i]);
            let boardNumbers = new Hint(this.#getPaintedSquareNumbersFromColumn(i, this.#squares));
            if (!columnHint.equals(boardNumbers)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Returns the number of painted squares on the given row. Each consecutive block of painted
     * squares is added into an array, which is returned. For example, a full row in a 10×10
     * puzzle would return an array containing the number 10, and a row containing 2 painted, one
     * empty, 3 painted, one empty, and 3 painted on a 10×10 puzzle would return an array
     * containing numbers 2, 3, 3.
     *
     * @param {number} row Row index.
     * @param {HTMLDivElement[][]} squares Array containing the square data (painted and empty squares).
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedSquareNumbersFromRow(row, squares) {
        let numbers = [];
        let consecutive = 0;
        let light = "light-square-painted";
        let dark = "dark-square-painted";
        for (let i = 0; i < squares[row].length; i++) {
            if (squares[row][i].classList.contains(light) || squares[row][i].classList.contains(dark)) {
                consecutive++;
                if (i === squares[row].length - 1) {
                    numbers.push(consecutive);
                }
            } else {
                if (consecutive > 0) {
                    numbers.push(consecutive);
                    consecutive = 0;
                }
            }
        }
        return numbers;
    }

    /**
     * Returns the number of painted squares on the given column. Each consecutive block of
     * painted squares is added into an array, which is returned. For example, a full column
     * in a 10×10 puzzle would return an array containing the number 10, and a column containing
     * 2 painted, one empty, 3 painted, one empty, and 3 painted on a 10×10 puzzle would return
     * an array containing numbers 2, 3, 3.
     *
     * @param {number} column Column index.
     * @param {HTMLDivElement[][]} squares Array containing the square data (painted and empty squares).
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedSquareNumbersFromColumn(column, squares) {
        let numbers = [];
        let consecutive = 0;
        let light = "light-square-painted";
        let dark = "dark-square-painted";
        for (let i = 0; i < squares.length; i++) {
            if (squares[i][column].classList.contains(light) || squares[i][column].classList.contains(dark)) {
                consecutive++;
                if (i === squares.length - 1) {
                    numbers.push(consecutive);
                }
            } else {
                if (consecutive > 0) {
                    numbers.push(consecutive);
                    consecutive = 0;
                }
            }
        }
        return numbers;
    }
}
