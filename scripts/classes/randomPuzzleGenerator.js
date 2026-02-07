"use strict";

/**
 * A random puzzle generator for creating random puzzles.
 */
class RandomPuzzleGenerator {

    /**
     * Maximum puzzle difficulty. Set to 10, as much higher values will likely generate easier puzzles.
     *
     * @type {number}
     */
    static #maxDifficulty = 10;

    /**
     * Creates a new random puzzle generator.
     */
    constructor() {
    }

    /**
     * Generates a random columns × rows puzzle with the given name. The difficulty value can be set to increase the
     * chance of generating a more difficult puzzle. Only numbers greater than or equal to 1 are accepted, otherwise
     * default value is used. The maximum value for difficulty is 10; values greater than the maximum are ignored,
     * and the maximum value is used instead.
     *
     * @param {string} [name = ""] Puzzle name.
     * @param {number} [rows = 5] Row count.
     * @param {number} [columns = 5] Column count.
     * @param {number} [difficulty = 1] Puzzle difficulty (higher value means more difficult). Maximum value is 10.
     *
     * @returns {{name: string, rowHints: number[][], columnHints: number[][]}} A puzzle with randomized hints.
     */
    generateRandomPuzzle(name = "", rows = 5, columns = 5, difficulty = 1) {
        let rowHints = [];
        let columnHints = [];
        let squares = this.#generateRandomSquares(rows, columns, difficulty);
        for (let i = 0; i < rows; i++) {
            rowHints.push(this.#getPaintedSquareNumbersFromRow(i, squares));
        }
        for (let i = 0; i < columns; i++) {
            columnHints.push(this.#getPaintedSquareNumbersFromColumn(i, squares));
        }
        return {
            name,
            rowHints,
            columnHints
        };
    }

    /**
     * Generates a random columns × rows coloring with the given difficulty. The difficulty value can be set to
     * increase the chance of generating a more difficult puzzle. Only numbers greater than or equal to 1 are
     * accepted, otherwise default value is used. The maximum value for difficulty is 10; values greater than this are
     * ignored, and the maximum value is used instead.
     *
     * @param {number} [rows = 5] Row count.
     * @param {number} [columns = 5] Column count.
     * @param {number} [difficulty = 1] Difficulty (higher value means more difficult). Maximum value is 10.
     *
     * @returns {number[][]} A random coloring.
     */
    generateRandomColoring(rows = 5, columns = 5, difficulty = 1) {
        return this.#generateRandomSquares(rows, columns, difficulty);
    }

    /**
     * Creates randomized square data from which the hints are generated. The result will be a two-dimensional array
     * where each subarray represents squares for each row. The numbers in the inner arrays represent whether the
     * square is painted or empty (1 and 0 respectively). The given difficulty is a number that determines the chance
     * the squares have of being painted, and should be greater than or equal to 1. The maximum value for difficulty is
     * 10; values greater than this are ignored, and the maximum value is used instead.
     *
     * @param {number} rows Row count.
     * @param {number} columns Column count.
     * @param {number} difficulty Puzzle difficulty (higher value means more difficult). Maximum value is 10.
     *
     * @returns {number[][]} A two-dimensional array containing square painted status.
     */
    #generateRandomSquares(rows, columns, difficulty) {
        let filteredDifficulty = difficulty;
        if (filteredDifficulty > RandomPuzzleGenerator.#maxDifficulty) {
            filteredDifficulty = RandomPuzzleGenerator.#maxDifficulty;
        }
        let squares = [];
        for (let i = 0; i < rows; i++) {
            let row = [];
            for (let j = 0; j < columns; j++) {
                let value = this.#getRandomIntInclusive(0, filteredDifficulty);
                if (value === 0) {
                    row.push(1);
                } else {
                    row.push(0);
                }
            }
            squares.push(row);
        }
        return squares;
    }

    /**
     * Returns a random integer between the min (inclusive) and max (inclusive).
     *
     * @param {number} [min = 0] The smallest included integer.
     * @param {number} [max = 1] The largest included integer.
     *
     * @returns {number} Random integer between min and max.
     */
    #getRandomIntInclusive(min = 0, max = 1) {
        let minInt = Math.ceil(min);
        let maxInt = Math.floor(max);
        return Math.floor(Math.random() * (maxInt - minInt + 1) + minInt);
    }

    /**
     * Returns the number of painted squares on the given row. Each consecutive block of painted squares is added into
     * an array, which is returned. For example, a full row in a 10×10 puzzle would return an array containing the
     * number 10, and a row containing 2 painted, one empty, 3 painted, one empty, and 3 painted on a 10×10 puzzle
     * would return an array containing numbers 2, 3, 3.
     *
     * @param {number} row Row index.
     * @param {number[][]} squares Array containing the square data (painted and empty squares).
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedSquareNumbersFromRow(row, squares) {
        let numbers = [];
        let consecutive = 0;
        for (let i = 0; i < squares[row].length; i++) {
            if (squares[row][i] === 1) {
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
     * Returns the number of painted squares on the given column. Each consecutive block of painted squares is added
     * into an array, which is returned. For example, a full column in a 10×10 puzzle would return an array containing
     * the number 10, and a column containing 2 painted, one empty, 3 painted, one empty, and 3 painted on a 10×10
     * puzzle would return an array containing numbers 2, 3, 3.
     *
     * @param {number} column Column index.
     * @param {number[][]} squares Array containing the square data (painted and empty squares).
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    #getPaintedSquareNumbersFromColumn(column, squares) {
        let numbers = [];
        let consecutive = 0;
        for (let i = 0; i < squares.length; i++) {
            if (squares[i][column] === 1) {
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
