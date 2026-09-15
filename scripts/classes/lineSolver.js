"use strict";

onmessage = e => {
    importScripts("./hint.js");
    let lineSolver = new LineSolver(e.data);
    let solutions = lineSolver.solve();
    postMessage({
        solutions,
        iterations: lineSolver.getIterations(),
        solutionCount: 1,
        isFinished: true
    });
    close();
};

/**
 * Solver for solving puzzles. The solver uses the row and column hints to solve the puzzle as far as possible. The
 * solver can solve puzzles efficiently, but might not be able to find a complete solution on its own. It also can't
 * find more than one solution to a puzzle.
 */
class LineSolver {

    #squares;
    #rowHints;
    #columnHints;
    #emptySquares;
    #iterations;

    /**
     * Creates a new line solver with the given puzzle.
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
        this.#emptySquares = puzzle.rowHints.length * puzzle.columnHints.length;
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
     * Solves the puzzle as far as it can.
     *
     * @returns {number[][][]} Array containing a full solution or a partial solution.
     */
    solve() {
        do {
            this.#iterations++;
            this.#solveEdges();
            this.#solveCertainRows();
            this.#solveCertainColumns();
            this.#crossSquares();
            this.#markFull();
            this.#markCertainAfterCrosses();
            this.#enumerateLines();
        } while (this.#wasProgressMadeOnLastIteration());
        return [this.#squares];
    }

    #wasProgressMadeOnLastIteration() {
        let empties = this.#getNumberOfSquaresOfType(0);
        if (empties === this.#emptySquares) {
            return false;
        } else {
            this.#emptySquares = empties;
            return true;
        }
    }

    #solveEdges() {
        for (let row = 0; row < this.#rowHints.length; row++) {
            let rowHint = this.#rowHints[row];
            this.#solveLeftEdge(row, rowHint);
            this.#solveRightEdge(row, rowHint);
            this.#markCertainFromLeftEdge(row, rowHint);
            this.#markCertainFromRightEdge(row, rowHint);
        }
        for (let column = 0; column < this.#columnHints.length; column++) {
            let columnHint = this.#columnHints[column];
            this.#solveUpperEdge(column, columnHint);
            this.#solveLowerEdge(column, columnHint);
            this.#markCertainFromTopEdge(column, columnHint);
            this.#markCertainFromBottomEdge(column, columnHint);
        }
    }

    #markFull() {
        for (let row = 0; row < this.#rowHints.length; row++) {
            let rowHint = this.#rowHints[row];
            this.#fillFullRow(row, rowHint);
            this.#fillOneHintRow(row, rowHint);
            this.#markFullFromCrossesFromLeft(row, rowHint);
            this.#markFullFromCrossesFromRight(row, rowHint);
        }
        for (let column = 0; column < this.#columnHints.length; column++) {
            let columnHint = this.#columnHints[column];
            this.#fillFullColumn(column, columnHint);
            this.#fillOneHintColumn(column, columnHint);
            this.#markFullFromCrossesFromTop(column, columnHint);
            this.#markFullFromCrossesFromBottom(column, columnHint);
        }
    }

    #crossSquares() {
        for (let row = 0; row < this.#rowHints.length; row++) {
            let rowHint = this.#rowHints[row];
            this.#crossFullRows(row, rowHint);
            this.#crossCertainEdgesForRow(row, rowHint);
            this.#fillTooSmallGapsForRow(row, rowHint);
            this.#crossLargestForRow(row, rowHint);
            this.#crossOneNumberRow(row, rowHint);
            this.#crossFromLeft(row, rowHint);
            this.#crossFromRight(row, rowHint);
            this.#crossEdgesForPaintedSquaresFromLeft(row, rowHint);
            this.#crossEdgesForPaintedSquaresFromRight(row, rowHint);
            this.#crossFullRowWithCrossesOnEdges(row, rowHint);
            this.#fillTooSmallGapsForRow(row, this.#filterUsedRowHints(row, rowHint));
        }
        for (let column = 0; column < this.#columnHints.length; column++) {
            let columnHint = this.#columnHints[column];
            this.#crossFullColumns(column, columnHint);
            this.#crossCertainEdgesForColumn(column, columnHint);
            this.#fillTooSmallGapsForColumn(column, columnHint);
            this.#crossLargestForColumn(column, columnHint);
            this.#crossOneNumberColumn(column, columnHint);
            this.#crossFromTop(column, columnHint);
            this.#crossFromBottom(column, columnHint);
            this.#crossEdgesForPaintedSquaresFromTop(column, columnHint);
            this.#crossEdgesForPaintedSquaresFromBottom(column, columnHint);
            this.#crossFullColumnWithCrossesOnEdges(column, columnHint);
            this.#fillTooSmallGapsForColumn(column, this.#filterUsedColumnHints(column, columnHint));
        }
    }

    #solveCertainRows() {
        for (let row = 0; row < this.#rowHints.length; row++) {
            let rowHint = this.#rowHints[row];
            let leftEmpties = 0;
            for (let square of this.#squares[row]) {
                if (square === -1) {
                    leftEmpties++;
                } else {
                    break;
                }
            }
            let rightEmpties = 0;
            for (let column = this.#squares[row].length - 1; column >= 0; column--) {
                if (this.#squares[row][column] === -1) {
                    rightEmpties++;
                } else {
                    break;
                }
            }
            if (rowHint.sum() > Math.floor(this.#columnHints.length / 2)) {
                let fromLeft = this.#fillFromLeft(this.#columnHints.length, rowHint);
                let fromRight = this.#fillFromRight(this.#columnHints.length, rowHint);
                let blocksLeft = this.#formBlocksForRow(row, fromLeft, rowHint);
                let blocksRight = this.#formBlocksForRow(row, fromRight, rowHint);
                this.#colorSharedSquaresForRow(row, fromLeft, fromRight, blocksLeft, blocksRight);
            }
        }
    }

    #solveCertainColumns() {
        for (let column = 0; column < this.#columnHints.length; column++) {
            let columnHint = this.#columnHints[column];
            let leftEmpties = 0;
            for (let row of this.#squares) {
                let square = row[column];
                if (square === -1) {
                    leftEmpties++;
                } else {
                    break;
                }
            }
            let rightEmpties = 0;
            for (let row = this.#squares.length - 1; row >= 0; row--) {
                let square = this.#squares[row][column];
                if (square === -1) {
                    rightEmpties++;
                } else {
                    break;
                }
            }
            if (columnHint.sum() > Math.floor(this.#rowHints.length / 2)) {
                let fromLeft = this.#fillFromLeft(this.#rowHints.length, columnHint);
                let fromRight = this.#fillFromRight(this.#rowHints.length, columnHint);
                let blocksLeft = this.#formBlocksForColumn(column, fromLeft, columnHint);
                let blocksRight = this.#formBlocksForColumn(column, fromRight, columnHint);
                this.#colorSharedSquaresForColumn(column, fromLeft, fromRight, blocksLeft, blocksRight);
            }
        }
    }

    #markCertainAfterCrosses() {
        for (let row = 0; row < this.#rowHints.length; row++) {
            let rowHint = this.#rowHints[row];
            this.#markCertainForRow(row, rowHint);
            this.#fillAfterOrBeforeCrossForRow(row, rowHint);
            this.#fillLargestBlockFromLeft(row, rowHint);
            this.#fillLargestBlockFromRight(row, rowHint);
            this.#fillFirstBlockFromLeft(row, rowHint);
            this.#fillFirstBlockFromRight(row, rowHint);
            this.#fillSmallestAfterOrBeforeCrossForRow(row, rowHint);
        }
        for (let column = 0; column < this.#columnHints.length; column++) {
            let columnHint = this.#columnHints[column];
            this.#markCertainForColumn(column, columnHint);
            this.#fillAfterOrBeforeCrossForColumn(column, columnHint);
            this.#fillLargestBlockFromTop(column, columnHint);
            this.#fillLargestBlockFromBottom(column, columnHint);
            this.#fillFirstBlockFromTop(column, columnHint);
            this.#fillFirstBlockFromBottom(column, columnHint);
            this.#fillSmallestAfterOrBeforeCrossForColumn(column, columnHint);
        }
    }

    #fillSmallestAfterOrBeforeCrossForRow(row, rowHint) {
        let smallest = rowHint.smallest();
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === -1 && i < this.#squares[row].length - 1) {
                if (this.#squares[row][i + 1] === 1) {
                    for (let j = 0; j < smallest; j++) {
                        this.#squares[row][i + 1 + j] = 1;
                    }
                    if (i + 1 + smallest < this.#squares[row].length && this.#squares[row][i + 1 + smallest] === 0) {
                        this.#squares[row][i + 1 + smallest] = 1;
                        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
                        if (boardHint.largest() > rowHint.largest()) {
                            this.#squares[row][i + 1 + smallest] = -1;
                        } else {
                            this.#squares[row][i + 1 + smallest] = 0;
                        }
                    }
                }
            }
        }
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] === -1 && i > 0) {
                if (this.#squares[row][i - 1] === 1) {
                    for (let j = 0; j < smallest; j++) {
                        this.#squares[row][i - 1 - j] = 1;
                    }
                    if (i - 1 - smallest >= 0 && this.#squares[row][i - 1 - smallest] === 0) {
                        this.#squares[row][i - 1 - smallest] = 1;
                        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
                        if (boardHint.largest() > rowHint.largest()) {
                            this.#squares[row][i - 1 - smallest] = -1;
                        } else {
                            this.#squares[row][i - 1 - smallest] = 0;
                        }
                    }
                }
            }
        }
    }

    #fillSmallestAfterOrBeforeCrossForColumn(column, columnHint) {
        let smallest = columnHint.smallest();
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === -1 && i < this.#squares.length - 1) {
                if (this.#squares[i + 1][column] === 1) {
                    for (let j = 0; j < smallest; j++) {
                        this.#squares[i + 1 + j][column] = 1;
                    }
                    if (i + 1 + smallest < this.#squares.length && this.#squares[i + 1 + smallest][column] === 0) {
                        this.#squares[i + 1 + smallest][column] = 1;
                        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
                        if (boardHint.largest() > columnHint.largest()) {
                            this.#squares[i + 1 + smallest][column] = -1;
                        } else {
                            this.#squares[i + 1 + smallest][column] = 0;
                        }
                    }
                }
            }
        }
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] === -1 && i > 0) {
                if (this.#squares[i - 1][column] === 1) {
                    for (let j = 0; j < smallest; j++) {
                        this.#squares[i - 1 - j][column] = 1;
                    }
                    if (i - 1 - smallest >= 0 && this.#squares[i - 1 - smallest][column] === 0) {
                        this.#squares[i - 1 - smallest][column] = 1;
                        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
                        if (boardHint.largest() > columnHint.largest()) {
                            this.#squares[i - 1 - smallest][column] = -1;
                        } else {
                            this.#squares[i - 1 - smallest][column] = 0;
                        }
                    }
                }
            }
        }
    }

    #fillFirstBlockFromLeft(row, rowHint) {
        let firstNonCrossed = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] !== -1) {
                firstNonCrossed = i;
                break;
            }
        }
        let firstCross = firstNonCrossed - 1;
        let startIndexPainted = -1;
        for (let i = firstNonCrossed; i < this.#squares[row].length; i++) {
            if (i === this.#squares[row].length - 1) {
                return;
            }
            if (this.#squares[row][i] === -1) {
                firstCross = i;
                break;
            } else if (this.#squares[row][i] === 1 && startIndexPainted < 0) {
                startIndexPainted = i;
            }
        }
        if (startIndexPainted >= 0 && firstCross >= 0) {
            let fromLeft = this.#fillFromLeftToHintNumber(firstCross - firstNonCrossed, rowHint, 1, true);
            let fromRight = this.#fillFromRightToHintNumber(firstCross - firstNonCrossed, rowHint, 1, true);
            let blocksLeft = this.#formBlocksForRow(row, fromLeft, rowHint);
            let blocksRight = this.#formBlocksForRow(row, fromRight, rowHint);
            this.#colorSharedSquaresForRow(row, fromLeft, fromRight, blocksLeft, blocksRight, firstNonCrossed);
        }
    }

    #fillFirstBlockFromRight(row, rowHint) {
        let firstNonCrossed = this.#squares[row].length - 1;
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] !== -1) {
                firstNonCrossed = i;
                break;
            }
        }
        let firstCross = firstNonCrossed + 1;
        let startIndexPainted = this.#squares[row].length;
        for (let i = firstNonCrossed; i >= 0; i--) {
            if (i === 0) {
                return;
            }
            if (this.#squares[row][i] === -1) {
                firstCross = i;
                break;
            } else if (this.#squares[row][i] === 1 && startIndexPainted >= this.#squares[row].length) {
                startIndexPainted = i;
            }
        }
        if (startIndexPainted < this.#squares[row].length && firstCross < this.#squares[row].length) {
            let fromLeft = this.#fillFromLeftToHintNumber(firstNonCrossed - firstCross, rowHint, 1, false);
            let fromRight = this.#fillFromRightToHintNumber(firstNonCrossed - firstCross, rowHint, 1, false);
            let blocksLeft = this.#formBlocksForRow(row, fromLeft, rowHint);
            let blocksRight = this.#formBlocksForRow(row, fromRight, rowHint);
            this.#colorSharedSquaresForRow(row, fromLeft, fromRight, blocksLeft, blocksRight, firstCross + 1);
        }
    }

    #fillFirstBlockFromTop(column, columnHint) {
        let firstNonCrossed = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] !== -1) {
                firstNonCrossed = i;
                break;
            }
        }
        let firstCross = firstNonCrossed - 1 > 0 ? firstNonCrossed - 1 : 0;
        let startIndexPainted = -1;
        for (let i = firstNonCrossed; i < this.#squares.length; i++) {
            if (i === this.#squares.length - 1) {
                return;
            }
            if (this.#squares[i][column] === -1) {
                firstCross = i;
                break;
            } else if (this.#squares[i][column] === 1 && startIndexPainted < 0) {
                startIndexPainted = i;
            }
        }
        if (startIndexPainted >= 0 && firstCross >= 0) {
            let fromLeft = this.#fillFromLeftToHintNumber(firstCross - firstNonCrossed, columnHint, 1, true);
            let fromRight = this.#fillFromRightToHintNumber(firstCross - firstNonCrossed, columnHint, 1, true);
            let blocksLeft = this.#formBlocksForColumn(column, fromLeft, columnHint);
            let blocksRight = this.#formBlocksForColumn(column, fromRight, columnHint);
            this.#colorSharedSquaresForColumn(column, fromLeft, fromRight, blocksLeft, blocksRight, firstNonCrossed);
        }
    }

    #fillFirstBlockFromBottom(column, columnHint) {
        let firstNonCrossed = this.#squares.length - 1;
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] !== -1) {
                firstNonCrossed = i;
                break;
            }
        }
        let firstCross = firstNonCrossed + 1;
        let startIndexPainted = this.#squares.length;
        for (let i = firstNonCrossed; i >= 0; i--) {
            if (i === 0) {
                return;
            }
            if (this.#squares[i][column] === -1) {
                firstCross = i;
                break;
            } else if (this.#squares[i][column] === 1 && startIndexPainted >= this.#squares.length) {
                startIndexPainted = i;
            }
        }
        if (startIndexPainted < this.#squares.length && firstCross < this.#squares.length) {
            let fromLeft = this.#fillFromLeftToHintNumber(firstNonCrossed - firstCross, columnHint, 1, false);
            let fromRight = this.#fillFromRightToHintNumber(firstNonCrossed - firstCross, columnHint, 1, false);
            let blocksLeft = this.#formBlocksForColumn(column, fromLeft, columnHint);
            let blocksRight = this.#formBlocksForColumn(column, fromRight, columnHint);
            this.#colorSharedSquaresForColumn(column, fromLeft, fromRight, blocksLeft, blocksRight, firstCross + 1);
        }
    }

    #fillLargestBlockFromLeft(row, rowHint) {
        let startIndex = 0;
        let consecutive = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === 1) {
                if (consecutive === 0) {
                    startIndex = i;
                }
                consecutive++;
            } else if (this.#squares[row][i] === -1) {
                consecutive = 0;
            } else {
                if (consecutive > 0) {
                    if (startIndex === 0 || this.#squares[row][startIndex - 1] === -1) {
                        let hints = Array.from(rowHint.getNumbers());
                        if (hints.length >= 2) {
                            hints.sort((a, b) => a - b);
                            let largest = hints[hints.length - 1];
                            let secondLargest = hints[hints.length - 2];
                            if (consecutive > secondLargest) {
                                for (let j = 0; j < largest; j++) {
                                    this.#squares[row][startIndex + j] = 1;
                                }
                            }
                            consecutive = 0;
                        } else {
                            consecutive = 0;
                        }
                    } else {
                        consecutive = 0;
                    }
                }
            }
        }
    }

    #fillLargestBlockFromRight(row, rowHint) {
        let startIndex = 0;
        let consecutive = 0;
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] === 1) {
                if (consecutive === 0) {
                    startIndex = i;
                }
                consecutive++;
            } else if (this.#squares[row][i] === -1) {
                consecutive = 0;
            } else {
                if (consecutive > 0) {
                    if (startIndex === this.#squares[row].length - 1 || this.#squares[row][startIndex + 1] === -1) {
                        let hints = Array.from(rowHint.getNumbers());
                        if (hints.length >= 2) {
                            hints.sort((a, b) => a - b);
                            let largest = hints[hints.length - 1];
                            let secondLargest = hints[hints.length - 2];
                            if (consecutive > secondLargest) {
                                for (let j = 0; j < largest; j++) {
                                    this.#squares[row][startIndex - j] = 1;
                                }
                            }
                            consecutive = 0;
                        } else {
                            consecutive = 0;
                        }
                    } else {
                        consecutive = 0;
                    }
                }
            }
        }
    }

    #fillLargestBlockFromTop(column, columnHint) {
        let startIndex = 0;
        let consecutive = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === 1) {
                if (consecutive === 0) {
                    startIndex = i;
                }
                consecutive++;
            } else if (this.#squares[i][column] === -1) {
                consecutive = 0;
            } else {
                if (consecutive > 0) {
                    if (startIndex === 0 || this.#squares[startIndex - 1][column] === -1) {
                        let hints = Array.from(columnHint.getNumbers());
                        if (hints.length >= 2) {
                            hints.sort((a, b) => a - b);
                            let largest = hints[hints.length - 1];
                            let secondLargest = hints[hints.length - 2];
                            if (consecutive > secondLargest) {
                                for (let j = 0; j < largest; j++) {
                                    this.#squares[startIndex + j][column] = 1;
                                }
                            }
                            consecutive = 0;
                        } else {
                            consecutive = 0;
                        }
                    } else {
                        consecutive = 0;
                    }
                }
            }
        }
    }

    #fillLargestBlockFromBottom(column, columnHint) {
        let startIndex = 0;
        let consecutive = 0;
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] === 1) {
                if (consecutive === 0) {
                    startIndex = i;
                }
                consecutive++;
            } else if (this.#squares[i][column] === -1) {
                consecutive = 0;
            } else {
                if (consecutive > 0) {
                    if (startIndex === this.#squares.length - 1 || this.#squares[startIndex + 1][column] === -1) {
                        let hints = Array.from(columnHint.getNumbers());
                        if (hints.length >= 2) {
                            hints.sort((a, b) => a - b);
                            let largest = hints[hints.length - 1];
                            let secondLargest = hints[hints.length - 2];
                            if (consecutive > secondLargest) {
                                for (let j = 0; j < largest; j++) {
                                    this.#squares[startIndex - j][column] = 1;
                                }
                            }
                            consecutive = 0;
                        } else {
                            consecutive = 0;
                        }
                    } else {
                        consecutive = 0;
                    }
                }
            }
        }
    }

    #filterUsedRowHints(row, rowHint) {
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === 1) {
                gap.push(i);
                if (i === this.#squares[row].length - 1) {
                    gaps.push(gap);
                }
            } else if (this.#squares[row][i] === -1) {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            } else {
                gap = [];
            }
        }
        let filteredHint = new Hint(rowHint.getNumbers());
        for (let foundGap of gaps) {
            if (foundGap[0] > 0 && this.#squares[row][foundGap[0] - 1] !== -1) {
                continue;
            }
            let index = -1;
            for (let i = 0; i < filteredHint.getNumbers().length; i++) {
                if (filteredHint.getNumbers()[i] === foundGap.length) {
                    index = i;
                }
            }
            if (index >= 0) {
                filteredHint.getNumbers().splice(index, 1);
            }
        }
        return filteredHint;
    }

    #filterUsedColumnHints(column, columnHint) {
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === 1) {
                gap.push(i);
                if (i === this.#squares.length - 1) {
                    gaps.push(gap);
                }
            } else if (this.#squares[i][column] === -1) {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            } else {
                gap = [];
            }
        }
        let filteredHint = new Hint(columnHint.getNumbers());
        for (let foundGap of gaps) {
            if (foundGap[0] > 0 && this.#squares[foundGap[0] - 1][column] !== -1) {
                continue;
            }
            let index = -1;
            for (let i = 0; i < filteredHint.getNumbers().length; i++) {
                if (filteredHint.getNumbers()[i] === foundGap.length) {
                    index = i;
                }
            }
            if (index >= 0) {
                filteredHint.getNumbers().splice(index, 1);
            }
        }
        return filteredHint;
    }

    #fillAfterOrBeforeCrossForRow(row, rowHint) {
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === 1 || this.#squares[row][i] === 0) {
                gap.push(i);
                if (i === this.#squares[row].length - 1) {
                    gaps.push(gap);
                }
            } else {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            }
        }
        for (let foundGap of gaps) {
            if (this.#squares[row][foundGap[0]] === 1) {
                this.#fillAfterCrossRowFromLeft(row, rowHint, foundGap);
            } else if (this.#squares[row][foundGap[foundGap.length - 1]] === 1) {
                this.#fillAfterCrossRowFromRight(row, rowHint, foundGap);
            }
        }
    }

    #fillAfterOrBeforeCrossForColumn(column, columnHint) {
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === 1 || this.#squares[i][column] === 0) {
                gap.push(i);
                if (i === this.#squares.length - 1) {
                    gaps.push(gap);
                }
            } else {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            }
        }
        for (let foundGap of gaps) {
            if (this.#squares[foundGap[0]][column] === 1) {
                this.#fillAfterCrossColumnFromTop(column, columnHint, foundGap);
            } else if (this.#squares[foundGap[foundGap.length - 1]][column] === 1) {
                this.#fillAfterCrossColumnFromBottom(column, columnHint, foundGap);
            }
        }
    }

    #fillAfterCrossRowFromLeft(row, rowHint, foundGap) {
        let consecutivePainted = 0;
        let empties = 0;
        let abandonGap = false;
        for (let i = 0; i < foundGap.length; i++) {
            if (this.#squares[row][foundGap[i]] === 1 && empties === 0) {
                consecutivePainted++;
            } else if (this.#squares[row][foundGap[i]] === 1) {
                abandonGap = true;
                break;
            } else {
                empties++;
            }
        }
        if (abandonGap || empties === 0) {
            return;
        }
        let validNumbers = [];
        for (let i = 0; i <= empties; i++) {
            if (rowHint.getNumbers().includes(consecutivePainted + i)) {
                validNumbers.push(consecutivePainted + i);
            }
        }
        if (validNumbers.length === 1) {
            let dif = validNumbers[0] - consecutivePainted;
            for (let i = 0; i < dif; i++) {
                this.#squares[row][foundGap[i] + consecutivePainted] = 1;
            }
        }
    }

    #fillAfterCrossRowFromRight(row, rowHint, foundGap) {
        let consecutivePainted = 0;
        let empties = 0;
        let abandonGap = false;
        for (let i = foundGap.length - 1; i >= 0; i--) {
            if (this.#squares[row][foundGap[i]] === 1 && empties === 0) {
                consecutivePainted++;
            } else if (this.#squares[row][foundGap[i]] === 1) {
                abandonGap = true;
                break;
            } else {
                empties++;
            }
        }
        if (abandonGap || empties === 0) {
            return;
        }
        let validNumbers = [];
        for (let i = 0; i <= empties; i++) {
            if (rowHint.getNumbers().includes(consecutivePainted + i)) {
                validNumbers.push(consecutivePainted + i);
            }
        }
        if (validNumbers.length === 1) {
            let dif = validNumbers[0] - consecutivePainted;
            let counter = foundGap.length - 1;
            for (let i = 0; i < dif; i++) {
                this.#squares[row][foundGap[counter] - consecutivePainted] = 1;
                counter--;
            }
        }
    }

    #fillAfterCrossColumnFromTop(column, columnHint, foundGap) {
        let consecutivePainted = 0;
        let empties = 0;
        let abandonGap = false;
        for (let i = 0; i < foundGap.length; i++) {
            if (this.#squares[foundGap[i]][column] === 1 && empties === 0) {
                consecutivePainted++;
            } else if (this.#squares[foundGap[i]][column] === 1) {
                abandonGap = true;
                break;
            } else {
                empties++;
            }
        }
        if (abandonGap || empties === 0) {
            return;
        }
        let validNumbers = [];
        for (let i = 0; i <= empties; i++) {
            if (columnHint.getNumbers().includes(consecutivePainted + i)) {
                validNumbers.push(consecutivePainted + i);
            }
        }
        if (validNumbers.length === 1) {
            let dif = validNumbers[0] - consecutivePainted;
            for (let i = 0; i < dif; i++) {
                this.#squares[foundGap[i] + consecutivePainted][column] = 1;
            }
        }
    }

    #fillAfterCrossColumnFromBottom(column, columnHint, foundGap) {
        let consecutivePainted = 0;
        let empties = 0;
        let abandonGap = false;
        for (let i = foundGap.length - 1; i >= 0; i--) {
            if (this.#squares[foundGap[i]][column] === 1 && empties === 0) {
                consecutivePainted++;
            } else if (this.#squares[foundGap[i]][column] === 1) {
                abandonGap = true;
                break;
            } else {
                empties++;
            }
        }
        if (abandonGap || empties === 0) {
            return;
        }
        let validNumbers = [];
        for (let i = 0; i <= empties; i++) {
            if (columnHint.getNumbers().includes(consecutivePainted + i)) {
                validNumbers.push(consecutivePainted + i);
            }
        }
        if (validNumbers.length === 1) {
            let dif = validNumbers[0] - consecutivePainted;
            let counter = foundGap.length - 1;
            for (let i = 0; i < dif; i++) {
                this.#squares[foundGap[counter] - consecutivePainted][column] = 1;
                counter--;
            }
        }
    }

    #markCertainForRow(row, rowHint) {
        let leftCrosses = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === -1) {
                leftCrosses++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                return;
            }
        }
        let rightCrosses = 0;
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] === -1) {
                rightCrosses++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                return;
            }
        }
        let empties = this.#squares[row].length - leftCrosses - rightCrosses;
        if (empties > 0 && empties < this.#squares[row].length) {
            let fromLeft = this.#fillFromLeft(empties, rowHint);
            let fromRight = this.#fillFromRight(empties, rowHint);
            let blocksLeft = this.#formBlocksForRow(row, fromLeft, rowHint);
            let blocksRight = this.#formBlocksForRow(row, fromRight, rowHint);
            this.#colorSharedSquaresForRow(row, fromLeft, fromRight, blocksLeft, blocksRight, leftCrosses);
        }
    }

    #markCertainForColumn(column, columnHint) {
        let leftCrosses = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === -1) {
                leftCrosses++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                return;
            }
        }
        let rightCrosses = 0;
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] === -1) {
                rightCrosses++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                return;
            }
        }
        let empties = this.#squares.length - leftCrosses - rightCrosses;
        if (empties > 0 && empties < this.#squares.length) {
            let fromLeft = this.#fillFromLeft(empties, columnHint);
            let fromRight = this.#fillFromRight(empties, columnHint);
            let blocksLeft = this.#formBlocksForColumn(column, fromLeft, columnHint);
            let blocksRight = this.#formBlocksForColumn(column, fromRight, columnHint);
            this.#colorSharedSquaresForColumn(column, fromLeft, fromRight, blocksLeft, blocksRight, leftCrosses);
        }
    }

    #crossFullRowWithCrossesOnEdges(row, rowHint) {
        let leftCrosses = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === -1) {
                leftCrosses++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                return;
            }
        }
        let rightCrosses = 0;
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] === -1) {
                rightCrosses++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                return;
            }
        }
        let empties = this.#squares[row].length - leftCrosses - rightCrosses;
        if (empties === rowHint.sumWithHints()) {
            let hintIndex = 0;
            let hintNumber = rowHint.getNumber(hintIndex);
            let counter = 0;
            for (let i = leftCrosses; i < this.#squares[row].length - rightCrosses; i++) {
                if (counter < hintNumber) {
                    this.#squares[row][i] = 1;
                    counter++;
                } else {
                    this.#squares[row][i] = -1;
                    hintIndex++;
                    hintNumber = rowHint.getNumber(hintIndex);
                    counter = 0;
                }
            }
        }
    }

    #crossFullColumnWithCrossesOnEdges(column, columnHint) {
        let topCrosses = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === -1) {
                topCrosses++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                return;
            }
        }
        let bottomCrosses = 0;
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] === -1) {
                bottomCrosses++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                return;
            }
        }
        let empties = this.#squares.length - topCrosses - bottomCrosses;
        if (empties === columnHint.sumWithHints()) {
            let hintIndex = 0;
            let hintNumber = columnHint.getNumber(hintIndex);
            let counter = 0;
            for (let i = topCrosses; i < this.#squares.length - bottomCrosses; i++) {
                if (counter < hintNumber) {
                    this.#squares[i][column] = 1;
                    counter++;
                } else {
                    this.#squares[i][column] = -1;
                    hintIndex++;
                    hintNumber = columnHint.getNumber(hintIndex);
                    counter = 0;
                }
            }
        }
    }

    #crossEdgesForPaintedSquaresFromLeft(row, rowHint) {
        let firstEmpty = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === -1) {
                firstEmpty++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                firstEmpty = 0;
                break;
            }
        }
        let hintFirst = rowHint.getNumber(0);
        let previousValues = [];
        for (let i = 0; i < hintFirst; i++) {
            previousValues.push(this.#squares[row][firstEmpty + i]);
            this.#squares[row][firstEmpty + i] = 1;
        }
        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
        let boardFirst = boardHint.getNumber(0);
        let dif = boardFirst - hintFirst;
        if (dif > 0) {
            previousValues.reverse();
            for (let i = 0; i < dif; i++) {
                this.#squares[row][firstEmpty + i] = -1;
                previousValues.splice(previousValues.length - 1, 1);
            }
            previousValues.reverse();
            for (let i = 0; i < previousValues.length; i++) {
                this.#squares[row][firstEmpty + dif + i] = previousValues[i];
            }
        } else {
            for (let i = 0; i < previousValues.length; i++) {
                this.#squares[row][firstEmpty + i] = previousValues[i];
            }
        }
    }

    #crossEdgesForPaintedSquaresFromRight(row, rowHint) {
        let firstEmpty = 0;
        for (let i = this.#squares[row].length - 1; i >= 0; i--) {
            if (this.#squares[row][i] === -1) {
                firstEmpty++;
            } else if (this.#squares[row][i] === 0) {
                break;
            } else {
                firstEmpty = 0;
                break;
            }
        }
        let hintLast = rowHint.getNumber(rowHint.getNumbers().length - 1);
        let previousValues = [];
        for (let i = 0; i < hintLast; i++) {
            previousValues.push(this.#squares[row][this.#squares[row].length - firstEmpty - hintLast + i]);
            this.#squares[row][this.#squares[row].length - firstEmpty - hintLast + i] = 1;
        }
        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
        let boardLast = boardHint.getNumber(boardHint.getNumbers().length - 1);
        let dif = boardLast - hintLast;
        if (dif > 0) {
            let oldLength = previousValues.length;
            for (let i = 0; i < dif; i++) {
                this.#squares[row][this.#squares[row].length - 1 - firstEmpty - i] = -1;
                previousValues.splice(previousValues.length - 1, 1);
            }
            let counter = oldLength - previousValues.length;
            for (let i = previousValues.length - 1; i >= 0; i--) {
                this.#squares[row][this.#squares[row].length - 1 - firstEmpty - counter] = previousValues[i];
                counter++;
            }
        } else {
            let counter = 0;
            for (let i = previousValues.length - 1; i >= 0; i--) {
                this.#squares[row][this.#squares[row].length - 1 - firstEmpty - counter] = previousValues[i];
                counter++;
            }
        }
    }

    #crossEdgesForPaintedSquaresFromTop(column, columnHint) {
        let firstEmpty = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === -1) {
                firstEmpty++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                firstEmpty = 0;
                break;
            }
        }
        let hintFirst = columnHint.getNumber(0);
        let previousValues = [];
        for (let i = 0; i < hintFirst; i++) {
            previousValues.push(this.#squares[firstEmpty + i][column]);
            this.#squares[firstEmpty + i][column] = 1;
        }
        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
        let boardFirst = boardHint.getNumber(0);
        let dif = boardFirst - hintFirst;
        if (dif > 0) {
            previousValues.reverse();
            for (let i = 0; i < dif; i++) {
                this.#squares[firstEmpty + i][column] = -1;
                previousValues.splice(previousValues.length - 1, 1);
            }
            previousValues.reverse();
            for (let i = 0; i < previousValues.length; i++) {
                this.#squares[firstEmpty + dif + i][column] = previousValues[i];
            }
        } else {
            for (let i = 0; i < previousValues.length; i++) {
                this.#squares[firstEmpty + i][column] = previousValues[i];
            }
        }
    }

    #crossEdgesForPaintedSquaresFromBottom(column, columnHint) {
        let firstEmpty = 0;
        for (let i = this.#squares.length - 1; i >= 0; i--) {
            if (this.#squares[i][column] === -1) {
                firstEmpty++;
            } else if (this.#squares[i][column] === 0) {
                break;
            } else {
                firstEmpty = 0;
                break;
            }
        }
        let hintLast = columnHint.getNumber(columnHint.getNumbers().length - 1);
        let previousValues = [];
        for (let i = 0; i < hintLast; i++) {
            previousValues.push(this.#squares[this.#squares.length - firstEmpty - hintLast + i][column]);
            this.#squares[this.#squares.length - firstEmpty - hintLast + i][column] = 1;
        }
        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
        let boardLast = boardHint.getNumber(boardHint.getNumbers().length - 1);
        let dif = boardLast - hintLast;
        if (dif > 0) {
            let oldLength = previousValues.length;
            for (let i = 0; i < dif; i++) {
                this.#squares[this.#squares.length - 1 - firstEmpty - i][column] = -1;
                previousValues.splice(previousValues.length - 1, 1);
            }
            let counter = oldLength - previousValues.length;
            for (let i = previousValues.length - 1; i >= 0; i--) {
                this.#squares[this.#squares.length - 1 - firstEmpty - counter][column] = previousValues[i];
                counter++;
            }
        } else {
            let counter = 0;
            for (let i = previousValues.length - 1; i >= 0; i--) {
                this.#squares[this.#squares.length - 1 - firstEmpty - counter][column] = previousValues[i];
                counter++;
            }
        }
    }

    #fillFullRow(row, rowHint) {
        let painted = 0;
        let crossed = 0;
        for (let column = 0; column < this.#squares[row].length; column++) {
            if (this.#squares[row][column] === 1) {
                painted++;
            } else if (this.#squares[row][column] === -1) {
                crossed++;
            }
        }
        let empties = this.#squares[row].length - painted - crossed;
        if (empties === rowHint.sum() - painted) {
            for (let column = 0; column < this.#squares[row].length; column++) {
                if (this.#squares[row][column] === 0) {
                    this.#squares[row][column] = 1;
                }
            }
        }
    }

    #fillFullColumn(column, columnHint) {
        let painted = 0;
        let crossed = 0;
        for (let row of this.#squares) {
            if (row[column] === 1) {
                painted++;
            } else if (row[column] === -1) {
                crossed++;
            }
        }
        let empties = this.#squares.length - painted - crossed;
        if (empties === columnHint.sum() - painted) {
            for (let row of this.#squares) {
                if (row[column] === 0) {
                    row[column] = 1;
                }
            }
        }
    }

    #markFullFromCrossesFromLeft(row, rowHint) {
        let filteredHint = new Hint(rowHint.getNumbers());
        let consecutive = 0;
        for (let column = 0; column < this.#squares[row].length; column++) {
            if (this.#squares[row][column] === -1) {
                if (consecutive === filteredHint.getNumber(0)) {
                    let numbers = [];
                    for (let i = 1; i < filteredHint.getNumbers().length; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                }
                consecutive = 0;
            } else if (this.#squares[row][column] === 1) {
                consecutive++;
            } else {
                if (consecutive > 0) {
                    let first = filteredHint.getNumber(0);
                    let dif = first - consecutive;
                    for (let i = 0; i < dif; i++) {
                        this.#squares[row][column + i] = 1;
                        if (i === dif - 1 && column + i < this.#squares[row].length - 1) {
                            this.#squares[row][column + i + 1] = -1;
                        }
                    }
                    if (dif === 0 && consecutive === 1) {
                        this.#squares[row][column] = -1;
                    }
                    consecutive = 0;
                    column += dif;
                    let numbers = [];
                    for (let i = 1; i < filteredHint.getNumbers().length; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                } else {
                    break;
                }
            }
        }
    }

    #markFullFromCrossesFromRight(row, rowHint) {
        let filteredHint = new Hint(rowHint.getNumbers());
        let consecutive = 0;
        for (let column = this.#squares[row].length - 1; column >= 0; column--) {
            if (this.#squares[row][column] === -1) {
                if (consecutive === filteredHint.getNumber(filteredHint.getNumbers().length - 1)) {
                    let numbers = [];
                    for (let i = 0; i < filteredHint.getNumbers().length - 1; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                }
                consecutive = 0;
            } else if (this.#squares[row][column] === 1) {
                consecutive++;
            } else {
                if (consecutive > 0) {
                    let last = filteredHint.getNumber(filteredHint.getNumbers().length - 1);
                    let dif = last - consecutive;
                    for (let i = 0; i < dif; i++) {
                        this.#squares[row][column - i] = 1;
                        if (i === dif - 1 && column - i > 0) {
                            this.#squares[row][column - i - 1] = -1;
                        }
                    }
                    if (dif === 0 && consecutive === 1) {
                        this.#squares[row][column] = -1;
                    }
                    consecutive = 0;
                    column = column - dif + 1;
                    let numbers = [];
                    for (let i = 0; i < filteredHint.getNumbers().length - 1; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                } else {
                    break;
                }
            }
        }
    }

    #markFullFromCrossesFromTop(column, columnHint) {
        let filteredHint = new Hint(columnHint.getNumbers());
        let consecutive = 0;
        for (let row = 0; row < this.#squares.length; row++) {
            if (this.#squares[row][column] === -1) {
                if (consecutive === filteredHint.getNumber(0)) {
                    let numbers = [];
                    for (let i = 1; i < filteredHint.getNumbers().length; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                }
                consecutive = 0;
            } else if (this.#squares[row][column] === 1) {
                consecutive++;
            } else {
                if (consecutive > 0) {
                    let first = filteredHint.getNumber(0);
                    let dif = first - consecutive;
                    for (let i = 0; i < dif; i++) {
                        this.#squares[row + i][column] = 1;
                        if (i === dif - 1 && row + i < this.#squares.length - 1) {
                            this.#squares[row + i + 1][column] = -1;
                        }
                    }
                    if (dif === 0 && consecutive === 1) {
                        this.#squares[row][column] = -1;
                    }
                    consecutive = 0;
                    row += dif;
                    let numbers = [];
                    for (let i = 1; i < filteredHint.getNumbers().length; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                } else {
                    break;
                }
            }
        }
    }

    #markFullFromCrossesFromBottom(column, columnHint) {
        let filteredHint = new Hint(columnHint.getNumbers());
        let consecutive = 0;
        for (let row = this.#squares.length - 1; row >= 0; row--) {
            if (this.#squares[row][column] === -1) {
                if (consecutive === filteredHint.getNumber(filteredHint.getNumbers().length - 1)) {
                    let numbers = [];
                    for (let i = 0; i < filteredHint.getNumbers().length - 1; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                }
                consecutive = 0;
            } else if (this.#squares[row][column] === 1) {
                consecutive++;
            } else {
                if (consecutive > 0) {
                    let last = filteredHint.getNumber(filteredHint.getNumbers().length - 1);
                    let dif = last - consecutive;
                    for (let i = 0; i < dif; i++) {
                        this.#squares[row - i][column] = 1;
                        if (i === dif - 1 && row - i > 0) {
                            this.#squares[row - i - 1][column] = -1;
                        }
                    }
                    if (dif === 0 && consecutive === 1) {
                        this.#squares[row][column] = -1;
                    }
                    consecutive = 0;
                    row = row - dif + 1;
                    let numbers = [];
                    for (let i = 0; i < filteredHint.getNumbers().length - 1; i++) {
                        numbers.push(filteredHint.getNumber(i));
                    }
                    filteredHint = new Hint(numbers);
                } else {
                    break;
                }
            }
        }
    }

    #markCertainFromLeftEdge(row, rowHint) {
        let firstNumber = rowHint.getNumber(0);
        for (let column = 0; column < firstNumber; column++) {
            if (this.#squares[row][column] === 1) {
                for (let i = column; i < firstNumber; i++) {
                    this.#squares[row][i] = 1;
                }
                break;
            }
        }
    }

    #markCertainFromRightEdge(row, rowHint) {
        let lastNumber = rowHint.getNumber(rowHint.getNumbers().length - 1);
        for (let column = this.#squares[row].length - 1; column >= this.#squares[row].length - lastNumber; column--) {
            if (this.#squares[row][column] === 1) {
                for (let i = column; i >= this.#squares[row].length - lastNumber; i--) {
                    this.#squares[row][i] = 1;
                }
                break;
            }
        }
    }

    #markCertainFromTopEdge(column, columnHint) {
        let firstNumber = columnHint.getNumber(0);
        for (let row = 0; row < firstNumber; row++) {
            if (this.#squares[row][column] === 1) {
                for (let i = row; i < firstNumber; i++) {
                    this.#squares[i][column] = 1;
                }
                break;
            }
        }
    }

    #markCertainFromBottomEdge(column, columnHint) {
        let lastNumber = columnHint.getNumber(columnHint.getNumbers().length - 1);
        for (let row = this.#squares.length - 1; row >= this.#squares.length - lastNumber; row--) {
            if (this.#squares[row][column] === 1) {
                for (let i = row; i >= this.#squares.length - lastNumber; i--) {
                    this.#squares[i][column] = 1;
                }
                break;
            }
        }
    }

    #crossFromLeft(row, rowHint) {
        let firstNumber = rowHint.getNumber(0);
        let startIndex = 0;
        let consecutive = 0;
        let reachedEndOrPainted = false;
        for (let column = 0; column < this.#squares[row].length; column++) {
            if (this.#squares[row][column] === 0) {
                if (consecutive === 0) {
                    startIndex = column;
                }
                consecutive++;
                if (column === this.#squares[row].length - 1) {
                    reachedEndOrPainted = true;
                }
            } else if (this.#squares[row][column] === -1) {
                if (consecutive > 0) {
                    break;
                }
            } else {
                reachedEndOrPainted = true;
                break;
            }
        }
        if (consecutive < firstNumber && !reachedEndOrPainted) {
            for (let i = 0; i < consecutive; i++) {
                this.#squares[row][startIndex + i] = -1;
            }
        }
    }

    #crossFromRight(row, rowHint) {
        let lastNumber = rowHint.getNumber(rowHint.getNumbers().length - 1);
        let startIndex = this.#squares[row].length - 1;
        let consecutive = 0;
        let reachedEndOrPainted = false;
        for (let column = this.#squares[row].length - 1; column >= 0; column--) {
            if (this.#squares[row][column] === 0) {
                if (consecutive === 0) {
                    startIndex = column;
                }
                consecutive++;
                if (column === 0) {
                    reachedEndOrPainted = true;
                }
            } else if (this.#squares[row][column] === -1) {
                if (consecutive > 0) {
                    break;
                }
            } else {
                reachedEndOrPainted = true;
                break;
            }
        }
        if (consecutive < lastNumber && !reachedEndOrPainted) {
            for (let i = 0; i < consecutive; i++) {
                this.#squares[row][startIndex - i] = -1;
            }
        }
    }

    #crossFromTop(column, columnHint) {
        let firstNumber = columnHint.getNumber(0);
        let startIndex = 0;
        let consecutive = 0;
        let reachedEndOrPainted = false;
        for (let row = 0; row < this.#squares.length; row++) {
            if (this.#squares[row][column] === 0) {
                if (consecutive === 0) {
                    startIndex = row;
                }
                consecutive++;
                if (row === this.#squares.length - 1) {
                    reachedEndOrPainted = true;
                }
            } else if (this.#squares[row][column] === -1) {
                if (consecutive > 0) {
                    break;
                }
            } else {
                reachedEndOrPainted = true;
                break;
            }
        }
        if (consecutive < firstNumber && !reachedEndOrPainted) {
            for (let i = 0; i < consecutive; i++) {
                this.#squares[startIndex + i][column] = -1;
            }
        }
    }

    #crossFromBottom(column, columnHint) {
        let lastNumber = columnHint.getNumber(columnHint.getNumbers().length - 1);
        let startIndex = this.#squares.length - 1;
        let consecutive = 0;
        let reachedEndOrPainted = false;
        for (let row = this.#squares.length - 1; row >= 0; row--) {
            if (this.#squares[row][column] === 0) {
                if (consecutive === 0) {
                    startIndex = row;
                }
                consecutive++;
                if (row === 0) {
                    reachedEndOrPainted = true;
                }
            } else if (this.#squares[row][column] === -1) {
                if (consecutive > 0) {
                    break;
                }
            } else {
                reachedEndOrPainted = true;
                break;
            }
        }
        if (consecutive < lastNumber && !reachedEndOrPainted) {
            for (let i = 0; i < consecutive; i++) {
                this.#squares[startIndex - i][column] = -1;
            }
        }
    }

    #crossOneNumberRow(row, rowHint) {
        if (rowHint.getNumbers().length === 1) {
            let boardHint = new Hint(this.#getPaintedRowNumbers(row));
            if (boardHint.getNumbers().length > 0) {
                let diff = rowHint.sum() - boardHint.sum();
                let firstPaintedLeft = 0;
                for (let column = 0; column < this.#squares[row].length; column++) {
                    if (this.#squares[row][column] === 1) {
                        firstPaintedLeft = column;
                        break;
                    }
                }
                let leftEnd = firstPaintedLeft - diff;
                for (let i = 0; i < leftEnd; i++) {
                    this.#squares[row][i] = -1;
                }

                let firstPaintedRight = 0;
                for (let column = this.#squares[row].length - 1; column >= 0; column--) {
                    if (this.#squares[row][column] === 1) {
                        firstPaintedRight = column;
                        break;
                    }
                }
                let rightEnd = firstPaintedRight + diff;
                for (let i = rightEnd + 1; i < this.#squares[row].length; i++) {
                    this.#squares[row][i] = -1;
                }
            }
        }
    }

    #crossOneNumberColumn(column, columnHint) {
        if (columnHint.getNumbers().length === 1) {
            let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
            if (boardHint.getNumbers().length > 0) {
                let diff = columnHint.sum() - boardHint.sum();
                let firstPaintedLeft = 0;
                for (let row = 0; row < this.#squares.length; row++) {
                    if (this.#squares[row][column] === 1) {
                        firstPaintedLeft = row;
                        break;
                    }
                }
                let leftEnd = firstPaintedLeft - diff;
                for (let i = 0; i < leftEnd; i++) {
                    this.#squares[i][column] = -1;
                }

                let firstPaintedRight = 0;
                for (let row = this.#squares.length - 1; row >= 0; row--) {
                    if (this.#squares[row][column] === 1) {
                        firstPaintedRight = row;
                        break;
                    }
                }
                let rightEnd = firstPaintedRight + diff;
                for (let i = rightEnd + 1; i < this.#squares.length; i++) {
                    this.#squares[i][column] = -1;
                }
            }
        }
    }

    #crossLargestForRow(row, rowHint) {
        let largest = rowHint.largest();
        let startIndex = 0;
        let consecutive = 0;
        for (let column = 0; column < this.#squares[row].length; column++) {
            if (this.#squares[row][column] === 1) {
                if (consecutive === 0) {
                    startIndex = column;
                }
                consecutive++;
            } else {
                if (consecutive === largest) {
                    if (startIndex > 0) {
                        this.#squares[row][startIndex - 1] = -1;
                    }
                    if (column < this.#squares[row].length) {
                        this.#squares[row][column] = -1;
                    }
                }
                consecutive = 0;
            }
        }
    }

    #crossLargestForColumn(column, columnHint) {
        let largest = columnHint.largest();
        let startIndex = 0;
        let consecutive = 0;
        for (let row = 0; row < this.#squares.length; row++) {
            if (this.#squares[row][column] === 1) {
                if (consecutive === 0) {
                    startIndex = row;
                }
                consecutive++;
            } else {
                if (consecutive === largest) {
                    if (startIndex > 0) {
                        this.#squares[startIndex - 1][column] = -1;
                    }
                    if (row < this.#squares.length) {
                        this.#squares[row][column] = -1;
                    }
                }
                consecutive = 0;
            }
        }
    }

    #solveLeftEdge(row, rowHint) {
        let first = rowHint.getNumber(0);
        if (this.#squares[row][0] === 1) {
            for (let column = 1; column < first; column++) {
                this.#squares[row][column] = 1;
            }
            if (first < this.#squares[row].length) {
                this.#squares[row][first] = -1;
            }
        } else {
            let firstEmpty = 0;
            for (let column = 0; column < this.#squares[row].length; column++) {
                if (this.#squares[row][column] === -1) {
                    firstEmpty++;
                } else {
                    break;
                }
            }
            if (firstEmpty > 0 && firstEmpty < this.#squares[row].length && this.#squares[row][firstEmpty] === 1) {
                for (let column = firstEmpty; column < first + firstEmpty; column++) {
                    this.#squares[row][column] = 1;
                }
                if (first + firstEmpty < this.#squares[row].length) {
                    this.#squares[row][first + firstEmpty] = -1;
                }
            }
        }
    }

    #solveRightEdge(row, rowHint) {
        let last = rowHint.getNumber(rowHint.getNumbers().length - 1);
        if (this.#squares[row][this.#squares[row].length - 1] === 1) {
            for (let column = this.#squares[row].length - 2; column >= this.#squares[row].length - last; column--) {
                this.#squares[row][column] = 1;
            }
            if (last < this.#squares[row].length) {
                this.#squares[row][this.#squares[row].length - 1 - last] = -1;
            }
        } else {
            let lastEmpty = this.#squares[row].length - 1;
            for (let column = this.#squares[row].length - 1; column >= 0; column--) {
                if (this.#squares[row][column] === -1) {
                    lastEmpty--;
                } else {
                    break;
                }
            }
            if (lastEmpty < this.#squares[row].length - 1 && lastEmpty >= 0 && this.#squares[row][lastEmpty] === 1) {
                for (let column = lastEmpty; column > lastEmpty - last; column--) {
                    this.#squares[row][column] = 1;
                }
                if (lastEmpty - last >= 0) {
                    this.#squares[row][lastEmpty - last] = -1;
                }
            }
        }
    }

    #solveUpperEdge(column, columnHint) {
        let first = columnHint.getNumber(0);
        if (this.#squares[0][column] === 1) {
            for (let row = 1; row < first; row++) {
                this.#squares[row][column] = 1;
            }
            if (first < this.#squares.length) {
                this.#squares[first][column] = -1;
            }
        } else {
            let firstEmpty = 0;
            for (let row of this.#squares) {
                if (row[column] === -1) {
                    firstEmpty++;
                } else {
                    break;
                }
            }
            if (firstEmpty > 0 && firstEmpty < this.#squares.length && this.#squares[firstEmpty][column] === 1) {
                for (let row = firstEmpty; row < first + firstEmpty; row++) {
                    this.#squares[row][column] = 1;
                }
                if (first + firstEmpty < this.#squares.length) {
                    this.#squares[first + firstEmpty][column] = -1;
                }
            }
        }
    }

    #solveLowerEdge(column, columnHint) {
        let last = columnHint.getNumber(columnHint.getNumbers().length - 1);
        if (this.#squares[this.#squares.length - 1][column] === 1) {
            for (let row = this.#squares.length - 2; row >= this.#squares.length - last; row--) {
                this.#squares[row][column] = 1;
            }
            if (last < this.#squares.length) {
                this.#squares[this.#squares.length - 1 - last][column] = -1;
            }
        } else {
            let lastEmpty = this.#squares.length - 1;
            for (let row = this.#squares.length - 1; row >= 0; row--) {
                if (this.#squares[row][column] === -1) {
                    lastEmpty--;
                } else {
                    break;
                }
            }
            if (lastEmpty < this.#squares.length - 1 && lastEmpty >= 0 && this.#squares[lastEmpty][column] === 1) {
                for (let row = lastEmpty; row > lastEmpty - last; row--) {
                    this.#squares[row][column] = 1;
                }
                if (lastEmpty - last >= 0) {
                    this.#squares[lastEmpty - last][column] = -1;
                }
            }
        }
    }

    #fillOneHintRow(row, rowHint) {
        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
        if (rowHint.getNumbers().length === 1 && boardHint.getNumbers().length > 1) {
            let firstPainted = 0;
            let lastPainted = this.#squares[row].length - 1;
            for (let i = 0; i < this.#squares[row].length; i++) {
                if (this.#squares[row][i] === 1) {
                    firstPainted = i;
                    break;
                }
            }
            for (let i = this.#squares[row].length - 1; i >= 0; i--) {
                if (this.#squares[row][i] === 1) {
                    lastPainted = i;
                    break;
                }
            }
            for (let i = firstPainted; i <= lastPainted; i++) {
                this.#squares[row][i] = 1;
            }
        }
    }

    #fillOneHintColumn(column, columnHint) {
        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
        if (columnHint.getNumbers().length === 1 && boardHint.getNumbers().length > 1) {
            let firstPainted = 0;
            let lastPainted = this.#squares.length - 1;
            for (let i = 0; i < this.#squares.length; i++) {
                if (this.#squares[i][column] === 1) {
                    firstPainted = i;
                    break;
                }
            }
            for (let i = this.#squares.length - 1; i >= 0; i--) {
                if (this.#squares[i][column] === 1) {
                    lastPainted = i;
                    break;
                }
            }
            for (let i = firstPainted; i <= lastPainted; i++) {
                this.#squares[i][column] = 1;
            }
        }
    }

    #fillTooSmallGapsForRow(row, rowHint) {
        let minNumber = rowHint.smallest();
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i] === 0) {
                gap.push(i);
                if (i === this.#squares[row].length - 1) {
                    gaps.push(gap);
                }
            } else if (this.#squares[row][i] === -1) {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            } else {
                gap = [];
            }
        }
        for (let possibleGap of gaps) {
            let start;
            let end;
            if (possibleGap.length >= 2) {
                start = possibleGap[0];
                end = possibleGap[possibleGap.length - 1];
            } else {
                start = possibleGap[0];
                end = possibleGap[0];
            }
            if (start === 0 || this.#squares[row][start - 1] === -1) {
                if (end === this.#squares[row].length - 1 || this.#squares[row][end + 1] === -1) {
                    if (possibleGap.length < minNumber) {
                        for (let index of possibleGap) {
                            this.#squares[row][index] = -1;
                        }
                    }
                }
            }
        }
    }

    #fillTooSmallGapsForColumn(column, columnHint) {
        let minNumber = columnHint.smallest();
        let gaps = [];
        let gap = [];
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column] === 0) {
                gap.push(i);
                if (i === this.#squares.length - 1) {
                    gaps.push(gap);
                }
            } else if (this.#squares[i][column] === -1) {
                if (gap.length > 0) {
                    gaps.push(gap);
                    gap = [];
                }
            } else {
                gap = [];
            }
        }
        for (let possibleGap of gaps) {
            let start;
            let end;
            if (possibleGap.length >= 2) {
                start = possibleGap[0];
                end = possibleGap[possibleGap.length - 1];
            } else {
                start = possibleGap[0];
                end = possibleGap[0];
            }
            if (start === 0 || this.#squares[start - 1][column] === -1) {
                if (end === this.#squares.length - 1 || this.#squares[end + 1][column] === -1) {
                    if (possibleGap.length < minNumber) {
                        for (let index of possibleGap) {
                            this.#squares[index][column] = -1;
                        }
                    }
                }
            }
        }
    }

    #enumerateLines() {
        // Rows: find all valid placements and mark cells that are same in all
        for (let row = 0; row < this.#rowHints.length; row++) {
            let current = Array.from(this.#squares[row]);
            let placements = this.#possibleLinePlacements(current.length, this.#rowHints[row], current);
            if (placements.length === 0) {
                continue;
            }
            for (let col = 0; col < current.length; col++) {
                if (this.#squares[row][col] !== 0) {
                    continue;
                }
                let value = placements[0][col];
                let allSame = true;
                for (let p = 1; p < placements.length; p++) {
                    if (placements[p][col] !== value) {
                        allSame = false;
                        break;
                    }
                }
                if (allSame) {
                    this.#squares[row][col] = value;
                }
            }
        }

        // Columns: find all valid placements and mark cells that are same in all
        for (let col = 0; col < this.#columnHints.length; col++) {
            let current = [];
            for (let r = 0; r < this.#squares.length; r++) {
                current.push(this.#squares[r][col]);
            }
            let placements = this.#possibleLinePlacements(current.length, this.#columnHints[col], current);
            if (placements.length === 0) {
                continue;
            }
            for (let row = 0; row < current.length; row++) {
                if (this.#squares[row][col] !== 0) {
                    continue;
                }
                let value = placements[0][row];
                let allSame = true;
                for (let p = 1; p < placements.length; p++) {
                    if (placements[p][row] !== value) {
                        allSame = false;
                        break;
                    }
                }
                if (allSame) {
                    this.#squares[row][col] = value;
                }
            }
        }
    }

    #possibleLinePlacements(length, hint, current) {
        let numbers = Array.from(hint.getNumbers());
        let results = [];

        const sumRemaining = (arr, start) => {
            let sum = 0;
            for (let i = start; i < arr.length; i++) sum += arr[i];
            return sum;
        };

        const isCompatible = (placement) => {
            for (let i = 0; i < length; i++) {
                if (current[i] === 1 && placement[i] !== 1) {
                    return false;
                }
                if (current[i] === -1 && placement[i] !== -1) {
                    return false;
                }
            }
            return true;
        };

        const backtrack = (pos, hintIdx, placement) => {
            if (hintIdx === numbers.length) {
                // Fill remaining with -1 (crosses)
                for (let i = pos; i < length; i++) {
                    placement[i] = -1;
                }
                if (isCompatible(placement)) {
                    results.push(placement.slice());
                }
                return;
            }

            let blockLen = numbers[hintIdx];
            let minNeeded = sumRemaining(numbers, hintIdx) + (numbers.length - hintIdx - 1);
            let maxStart = length - minNeeded;

            for (let start = pos; start <= maxStart; start++) {
                let valid = true;
                // Fill gap before this block
                for (let i = pos; i < start; i++) {
                    if (current[i] === 1) {
                        valid = false;
                        break;
                    }
                    placement[i] = -1;
                }
                if (!valid) {
                    break;
                }

                // Place the block
                for (let i = start; i < start + blockLen; i++) {
                    if (current[i] === -1) {
                        valid = false;
                        break;
                    }
                    placement[i] = 1;
                }
                if (!valid) {
                    for (let i = pos; i < start + blockLen; i++) {
                        placement[i] = 0;
                    }
                    continue;
                }

                // Place separator after block if not last
                if (start + blockLen < length) {
                    if (current[start + blockLen] === 1) {
                        for (let i = pos; i < start + blockLen; i++) {
                            placement[i] = 0;
                        }
                        continue;
                    }
                    placement[start + blockLen] = -1;
                }

                backtrack(start + blockLen + 1, hintIdx + 1, placement);

                // Reset for next iteration
                for (let i = pos; i < start + blockLen && i < length; i++) {
                    placement[i] = 0;
                }
                if (start + blockLen < length) {
                    placement[start + blockLen] = 0;
                }
            }
        };

        // Special case: no hint numbers
        if (numbers.length === 0) {
            let placement = Array(length).fill(-1);
            if (isCompatible(placement)) {
                results.push(placement);
            }
            return results;
        }

        let startPlacement = Array(length).fill(0);
        backtrack(0, 0, startPlacement);
        return results;
    }

    #colorSharedSquaresForRow(row, fromLeft, fromRight, blocksLeft, blocksRight, startIndex = 0) {
        for (let column = 0; column < fromLeft.length; column++) {
            if (fromLeft[column] === 1 && fromRight[column] === 1) {
                for (let i = 0; i < blocksLeft.length; i++) {
                    for (let leftSquare of blocksLeft[i]) {
                        if (leftSquare.row === row && leftSquare.column === column) {
                            for (let j = 0; j < blocksRight.length; j++) {
                                for (let rightSquare of blocksRight[j]) {
                                    if (rightSquare.row === row && rightSquare.column === column && i === j) {
                                        this.#squares[row][column + startIndex] = 1;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    #colorSharedSquaresForColumn(column, fromLeft, fromRight, blocksLeft, blocksRight, startIndex = 0) {
        for (let row = 0; row < fromLeft.length; row++) {
            if (fromLeft[row] === 1 && fromRight[row] === 1) {
                for (let i = 0; i < blocksLeft.length; i++) {
                    for (let leftSquare of blocksLeft[i]) {
                        if (leftSquare.row === row && leftSquare.column === column) {
                            for (let j = 0; j < blocksRight.length; j++) {
                                for (let rightSquare of blocksRight[j]) {
                                    if (rightSquare.row === row && rightSquare.column === column && i === j) {
                                        this.#squares[row + startIndex][column] = 1;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    #formBlocksForRow(row, array, rowHint) {
        let blocks = [];
        let block = [];
        for (let column = 0; column < array.length; column++) {
            if (array[column] === 1) {
                block.push({
                    row,
                    column
                });
            }
            if (array[column] === 0 || column === array.length - 1) {
                if (blocks.length < rowHint.getNumbers().length && block.length > 0) {
                    blocks.push(block);
                    block = [];
                }
            }
        }
        return blocks;
    }

    #formBlocksForColumn(column, array, columnHint) {
        let blocks = [];
        let block = [];
        for (let row = 0; row < array.length; row++) {
            if (array[row] === 1) {
                block.push({
                    row,
                    column
                });
            }
            if (array[row] === 0 || row === array.length - 1) {
                if (blocks.length < columnHint.getNumbers().length && block.length > 0) {
                    blocks.push(block);
                    block = [];
                }
            }
        }
        return blocks;
    }

    #crossFullRows(row, rowHint) {
        let boardHint = new Hint(this.#getPaintedRowNumbers(row));
        if (rowHint.equals(boardHint)) {
            for (let column = 0; column < this.#squares[row].length; column++) {
                if (this.#squares[row][column] === 0) {
                    this.#squares[row][column] = -1;
                }
            }
        }
    }

    #crossFullColumns(column, columnHint) {
        let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
        if (columnHint.equals(boardHint)) {
            for (let row of this.#squares) {
                if (row[column] === 0) {
                    row[column] = -1;
                }
            }
        }
    }

    #crossCertainEdgesForRow(row, rowHint) {
        let emptiesLeft = 0;
        for (let column = 0; column < this.#squares[row].length; column++) {
            if (this.#squares[row][column] === 0) {
                emptiesLeft++;
            } else {
                break;
            }
        }
        if (emptiesLeft === rowHint.getNumber(0) && this.#squares[row][emptiesLeft] === 1) {
            let boardHint = new Hint(this.#getPaintedRowNumbers(row));
            if (boardHint.getNumbers().length > 0) {
                let firstNumber = boardHint.getNumber(0);
                for (let i = 0; i < firstNumber; i++) {
                    this.#squares[row][i] = -1;
                }
            }
        }
        let emptiesRight = 0;
        for (let column = this.#squares[row].length - 1; column >= 0; column--) {
            if (this.#squares[row][column] === 0) {
                emptiesRight++;
            } else {
                break;
            }
        }
        if (emptiesRight === rowHint.getNumber(rowHint.getNumbers().length - 1) &&
            this.#squares[row][this.#squares[row].length - emptiesRight] === 1) {
            let boardHint = new Hint(this.#getPaintedRowNumbers(row));
            if (boardHint.getNumbers().length > 0) {
                let lastNumber = boardHint.getNumber(boardHint.getNumbers().length - 1);
                for (let i = this.#squares[row].length - lastNumber; i < this.#squares[row].length; i++) {
                    this.#squares[row][i] = -1;
                }
            }
        }
    }

    #crossCertainEdgesForColumn(column, columnHint) {
        let emptiesLeft = 0;
        for (let row of this.#squares) {
            if (row[column] === 0) {
                emptiesLeft++;
            } else {
                break;
            }
        }
        if (emptiesLeft === columnHint.getNumber(0) && this.#squares[emptiesLeft][column] === 1) {
            let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
            if (boardHint.getNumbers().length > 0) {
                let firstNumber = boardHint.getNumber(0);
                for (let i = 0; i < firstNumber; i++) {
                    this.#squares[i][column] = -1;
                }
            }
        }
        let emptiesRight = 0;
        for (let row = this.#squares.length - 1; row >= 0; row--) {
            if (this.#squares[row][column] === 0) {
                emptiesRight++;
            } else {
                break;
            }
        }
        if (emptiesRight === columnHint.getNumber(columnHint.getNumbers().length - 1) &&
            this.#squares[this.#squares.length - emptiesRight][column] === 1) {
            let boardHint = new Hint(this.#getPaintedColumnNumbers(column));
            if (boardHint.getNumbers().length > 0) {
                let lastNumber = boardHint.getNumber(boardHint.getNumbers().length - 1);
                for (let i = this.#squares.length - lastNumber; i < this.#squares.length; i++) {
                    this.#squares[i][column] = -1;
                }
            }
        }
    }

    #fillFromLeft(length, hint) {
        let line = Array(length).fill(0);
        let index = 0;
        for (let number of hint.getNumbers()) {
            for (let i = 0; i < number; i++) {
                line[index] = 1;
                index++;
            }
            if (index < line.length) {
                line[index] = 0;
                index++;
            }
        }
        return line;
    }

    #fillFromRight(length, hint) {
        let line = Array(length).fill(0);
        let index = length - 1;
        for (let i = hint.getNumbers().length - 1; i >= 0; i--) {
            let number = hint.getNumber(i);
            for (let j = 0; j < number; j++) {
                line[index] = 1;
                index--;
            }
            if (index >= 0) {
                line[index] = 0;
                index--;
            }
        }
        return line;
    }

    #fillFromLeftToHintNumber(length, hint, numberOfHintNumbers, useFirst) {
        let line = Array(length).fill(0);
        let index = 0;
        for (let i = 0; i < numberOfHintNumbers; i++) {
            let number;
            if (useFirst) {
                number = hint.getNumber(i);
            } else {
                number = hint.getNumber(hint.getNumbers().length - 1 - i);
            }
            for (let j = 0; j < number; j++) {
                line[index] = 1;
                index++;
            }
            if (index < line.length) {
                line[index] = 0;
                index++;
            }
        }
        return line;
    }

    #fillFromRightToHintNumber(length, hint, numberOfHintNumbers, useFirst) {
        let line = Array(length).fill(0);
        let index = length - 1;
        for (let i = 0; i < numberOfHintNumbers; i++) {
            let number;
            if (useFirst) {
                number = hint.getNumber(i);
            } else {
                number = hint.getNumber(hint.getNumbers().length - 1 - i);
            }
            for (let j = 0; j < number; j++) {
                line[index] = 1;
                index--;
            }
            if (index >= 0) {
                line[index] = 0;
                index--;
            }
        }
        return line;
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
     * @returns {number[]} Array containing the hint numbers for the given row.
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

    #getNumberOfSquaresOfType(type) {
        let types = 0;
        this.#squares.forEach(row =>
            row.forEach(square => {
                if (square === type) {
                    types++;
                }
            }));
        return types;
    }

}
