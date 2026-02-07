"use strict";

/**
 * Left mouse button.
 *
 * @type {number}
 */
const leftMouseButton = 1;

/**
 * Right mouse button.
 *
 * @type {number}
 */
const rightMouseButton = 2;

/**
 * Class for empty squares when using light theme.
 *
 * @type {string}
 */
const lightEmpty = "light-square-empty";

/**
 * Class for empty squares when using dark theme.
 *
 * @type {string}
 */
const darkEmpty = "dark-square-empty";

/**
 * Class for painted squares when using light theme.
 *
 * @type {string}
 */
const lightPainted = "light-square-painted";

/**
 * Class for painted squares when using dark theme.
 *
 * @type {string}
 */
const darkPainted = "dark-square-painted";

/**
 * Class for crossed squares when using light theme.
 *
 * @type {string}
 */
const lightCrossed = "light-square-crossed";

/**
 * Class for crossed squares when using dark theme.
 *
 * @type {string}
 */
const darkCrossed = "dark-square-crossed";

/**
 * Listener for keyboard undo functionality. Kept in a variable so that the listener can be removed every time a new
 * grid is created.
 */
let undoListener;

/**
 * Grid used to play the game. Can be interacted with.
 *
 * @param {number} heightOffset Height offset (in pixels) to ensure the grid is big or small enough.
 */
class GridPlay extends Grid {

    /**
     * Square, which was the target of the latest touch or move operation. Used to prevent changing already changed
     * squares during the same operation.
     *
     * @type {HTMLDivElement}
     */
    #targetSquare;

    /**
     * Move made (a click/touch, or a drag/touchmove until released) that contains the information for all the squares
     * that were changed.
     *
     * @type {{row: string, column: string, classList: string[]}[]}
     */
    #move;

    /**
     * A stack containing the moves made.
     *
     * @type {{row: string, column: string, classList: string[]}[][]}
     */
    #moves;

    /**
     * Creates a new game grid.
     *
     * @param {number} [heightOffset] Height offset (in pixels) to ensure the grid is big or small enough.
     */
    constructor(heightOffset) {
        super(heightOffset);
        this.#targetSquare = null;
        this.#move = [];
        this.#moves = [];
    }

    /**
     * Adds touch, mouse and keyboard listeners to the grid and the elements within. Must be called after the grid
     * is drawn.
     */
    addGridEventListeners() {
        let grid = super.getGrid();
        grid.addEventListener("contextmenu", e => e.preventDefault());
        grid.addEventListener("touchstart", this.#markSquareTouch.bind(this));
        grid.addEventListener("touchmove", this.#markSquareMove.bind(this));
        grid.addEventListener("touchend", this.#pushMove.bind(this));
        grid.addEventListener("mouseleave", this.#pushMove.bind(this));
        let hints = document.getElementsByClassName("hint");
        Array.from(hints).forEach(hint => hint.addEventListener("mouseenter", this.#pushMoveMouseOutside.bind(this)));
        super.getSquares().forEach(squareArray =>
            squareArray.forEach(square => {
                square.addEventListener("mousedown", this.#markSquareMouse.bind(this));
                square.addEventListener("mouseenter", this.#markSquareMouse.bind(this));
                square.addEventListener("mouseup", this.#pushMove.bind(this));
                square.addEventListener("keydown", this.#markSquareKeyboard.bind(this));
            }));
        if (undoListener) {
            document.removeEventListener("keydown", undoListener);
        }
        undoListener = this.#undoKeyboard.bind(this);
        document.addEventListener("keydown", undoListener);
    }

    /**
     * Undoes the last move and updates the hint styles.
     */
    undoMove() {
        let move = this.#moves.pop();
        if (move !== undefined) {
            for (let previous of move) {
                let square = super.getSquares()[previous.row][previous.column];
                square.classList.remove(...square.classList);
                square.classList.add(...previous.classList);
                if (previous.classList.includes(lightCrossed) || previous.classList.includes(darkCrossed)) {
                    this.#drawCross(square);
                } else {
                    this.#removeCross(square);
                }
                this.#updateHint(previous.row, previous.column, false);
            }
        }
    }

    /**
     * Undoes the last move if CtrlZ was pressed (or CmdZ on Mac).
     *
     * @param {KeyboardEvent} e Keyboard event.
     */
    #undoKeyboard(e) {
        if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
            this.undoMove();
        }
    }

    /**
     * Pushes the current move to the top of the moves stack. Empty moves will not be pushed.
     */
    #pushMove() {
        if (this.#move.length > 0) {
            this.#moves.push(this.#move);
            this.#move = [];
        }
    }

    /**
     * Pushes the current move to the top of the move stack when the mouse is dragged over the hints.
     *
     * @param {MouseEvent} e Mouse event.
     */
    #pushMoveMouseOutside(e) {
        e.preventDefault();
        if (e.buttons === leftMouseButton || e.buttons === rightMouseButton) {
            this.#pushMove();
        }
    }

    /**
     * Marks the target square of the touch event as either painted or crossed (or removes either of them).
     *
     * @param {TouchEvent} e Touch event.
     */
    #markSquareTouch(e) {
        if (e.cancelable) {
            e.preventDefault();
        }
        let location = e.changedTouches[0];
        let square = document.elementFromPoint(location.clientX, location.clientY);
        if (square) {
            if (!square.classList.contains("square") && square.parentElement.classList.contains("square")) {
                square = square.parentElement;
            }
            if (square.classList.contains("square")) {
                this.#targetSquare = square;
                this.#markSquare(square);
            }
        }
    }

    /**
     * Marks the target square of the touch event as either painted or crossed (or removes either of them).
     *
     * @param {TouchEvent} e Touch event.
     */
    #markSquareMove(e) {
        if (e.cancelable) {
            e.preventDefault();
        }
        let location = e.changedTouches[0];
        let square = document.elementFromPoint(location.clientX, location.clientY);
        if (square) {
            if (!square.classList.contains("square") && square.parentElement.classList.contains("square")) {
                square = square.parentElement;
            }
            if (square.classList.contains("square")) {
                if (this.#targetSquare !== square && !this.#wasChangedDuringMove(square)) {
                    this.#targetSquare = square;
                    this.#markSquare(square);
                }
            }
        }
    }

    /**
     * Marks the target square of the mouse event as either painted or crossed (or removes either of them).
     * Also adds the changed square to the current move and updates the row and column hint styles.
     *
     * @param {MouseEvent} e Mouse event.
     */
    #markSquareMouse(e) {
        e.preventDefault();
        let square = e.target;
        if (!square.classList.contains("square") && square.parentElement.classList.contains("square")) {
            square = square.parentElement;
        }
        if (square.classList.contains("square")) {
            if (document.getElementById("useSwitch").checked) {
                if (e.buttons === leftMouseButton && !this.#wasChangedDuringMove(square)) {
                    this.#markSquare(square);
                }
            } else {
                if (e.buttons === leftMouseButton && !this.#wasChangedDuringMove(square)) {
                    this.#handlePainted(square);
                } else if (e.buttons === rightMouseButton && !this.#wasChangedDuringMove(square)) {
                    this.#handleCrossed(square);
                }
            }
        }
    }

    /**
     * Marks the target square of the key event as either painted or crossed (or removes either of them).
     * Also adds the changed square to the current move and updates the row and column hint styles.
     *
     * @param {KeyboardEvent} e Keyboard event.
     */
    #markSquareKeyboard(e) {
        let square = e.target;
        if (!square.classList.contains("square") && square.parentElement.classList.contains("square")) {
            square = square.parentElement;
        }
        if (square.classList.contains("square")) {
            if (e.shiftKey && e.key === " ") {
                this.#addSquareToMove(square);
                this.#markCrossed(square);
                this.#pushMove(square);
                let markCrosses = document.getElementById("markCrosses").checked;
                this.#updateHint(square.dataset.row, square.dataset.column, markCrosses);
            } else if (e.key === " ") {
                this.#addSquareToMove(square);
                this.#markPainted(square);
                this.#pushMove(square);
                let markCrosses = document.getElementById("markCrosses").checked;
                this.#updateHint(square.dataset.row, square.dataset.column, markCrosses);
            }
        }
    }

    /**
     * Marks the given square as either painted or crossed (or removes either of them). Also adds the changed square
     * to the current move and updates the row and column hint styles.
     *
     * @param {HTMLDivElement} square Square to mark.
     */
    #markSquare(square) {
        if (document.getElementById("switchPaintType").checked) {
            this.#handlePainted(square);
        } else {
            this.#handleCrossed(square);
        }
    }

    /**
     * Paints the given square and updates the move list and the hints.
     *
     * @param {HTMLDivElement} square Square to paint.
     */
    #handlePainted(square) {
        if (document.getElementById("allowDifferentType").checked) {
            if (square.classList.contains(lightCrossed) || square.classList.contains(darkCrossed)) {
                return;
            }
        }
        this.#addSquareToMove(square);
        this.#markPainted(square);
        this.#updateHint(square.dataset.row, square.dataset.column, document.getElementById("markCrosses").checked);
    }

    /**
     * Crosses the given square and updates the move list and the hints.
     *
     * @param {HTMLDivElement} square Square to cross.
     */
    #handleCrossed(square) {
        if (document.getElementById("allowDifferentType").checked) {
            if (square.classList.contains(lightPainted) || square.classList.contains(darkPainted)) {
                return;
            }
        }
        this.#addSquareToMove(square);
        this.#markCrossed(square);
        this.#updateHint(square.dataset.row, square.dataset.column, false);
    }

    /**
     * Returns true if the given square was already changed during the current move, false if it was not. This is to
     * ensure dragging back on the same squares that were changed during touchmove or mousedown don't become unpainted.
     *
     * @param {HTMLDivElement} square Square to check.
     *
     * @returns {boolean} True if the square was changed during the current move, otherwise false.
     */
    #wasChangedDuringMove(square) {
        for (let changedSquare of this.#move) {
            if (changedSquare.row === square.dataset.row && changedSquare.column === square.dataset.column) {
                return true;
            }
        }
        return false;
    }

    /**
     * Adds the given square to the move array.
     *
     * @param {HTMLDivElement} square Square to add.
     */
    #addSquareToMove(square) {
        let classList = [];
        for (let className of square.classList) {
            classList.push(className);
        }
        this.#move.push({
            row: square.dataset.row,
            column: square.dataset.column,
            classList
        });
    }

    /**
     * Marks the given square as painted or removes the paint, if the square was already painted.
     *
     * @param {HTMLDivElement} square Square to mark.
     */
    #markPainted(square) {
        if (square.classList.contains(lightEmpty) || square.classList.contains(darkEmpty)) {
            square.classList.replace(lightEmpty, lightPainted);
            square.classList.replace(darkEmpty, darkPainted);
        } else if (square.classList.contains(lightPainted) || square.classList.contains(darkPainted)) {
            square.classList.replace(lightPainted, lightEmpty);
            square.classList.replace(darkPainted, darkEmpty);
        } else if (square.classList.contains(lightCrossed) || square.classList.contains(darkCrossed)) {
            square.classList.replace(lightCrossed, lightPainted);
            square.classList.replace(darkCrossed, darkPainted);
            this.#removeCross(square);
        }
    }

    /**
     * Marks the given square as crossed or removes the cross, if the square was already crossed.
     *
     * @param {HTMLDivElement} square Square to mark.
     */
    #markCrossed(square) {
        if (square.classList.contains(lightCrossed) || square.classList.contains(darkCrossed)) {
            square.classList.replace(lightCrossed, lightEmpty);
            square.classList.replace(darkCrossed, darkEmpty);
            this.#removeCross(square);
        } else if (square.classList.contains(lightEmpty) || square.classList.contains(darkEmpty)) {
            square.classList.replace(lightEmpty, lightCrossed);
            square.classList.replace(darkEmpty, darkCrossed);
            this.#drawCross(square);
        } else if (square.classList.contains(lightPainted) || square.classList.contains(darkPainted)) {
            square.classList.replace(lightPainted, lightCrossed);
            square.classList.replace(darkPainted, darkCrossed);
            this.#drawCross(square);
        }
    }

    /**
     * Updates the row and column hint styles on the given row and column.
     *
     * @param {string} rowString Row index as string.
     * @param {string} columnString Column index as string.
     * @param {boolean} markCrossesForFullRowsAndColumns Whether to cross off full rows or columns.
     */
    #updateHint(rowString, columnString, markCrossesForFullRowsAndColumns) {
        let row = parseInt(rowString);
        let column = parseInt(columnString);

        let boardHintRow = new Hint(super.getPaintedSquareNumbersFromRow(row));
        let puzzleHintRow = new Hint(super.getRowHints()[row]);
        let rowStyle = this.#getHintStyle(boardHintRow, puzzleHintRow);
        this.#applyHintStyle(super.getRowHintElements()[row], rowStyle);

        let boardHintColumn = new Hint(super.getPaintedSquareNumbersFromColumn(column));
        let puzzleHintColumn = new Hint(super.getColumnHints()[column]);
        let columnStyle = this.#getHintStyle(boardHintColumn, puzzleHintColumn);
        this.#applyHintStyle(super.getColumnHintElements()[column], columnStyle);

        if (markCrossesForFullRowsAndColumns) {
            this.#markCrossesForFullRowsAndColumns(row, column, rowStyle, columnStyle);
        }
    }

    /**
     * Marks the empty squares on the given row and column crossed if they're full, i.e., the board numbers match the
     * hint numbers.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     * @param {string} rowStyle Row style that determines whether the row is full.
     * @param {string} columnStyle Column style that determines whether the column is full.
     */
    #markCrossesForFullRowsAndColumns(row, column, rowStyle, columnStyle) {
        let isRowFull = rowStyle === "correct";
        let isColumnFull = columnStyle === "correct";
        if (isRowFull) {
            this.#markEmptyRowSquaresCrossed(row);
        }
        if (isColumnFull) {
            this.#markEmptyColumnSquaresCrossed(column);
        }
        if (isRowFull || isColumnFull) {
            this.#pushMove();
        }
    }

    /**
     * Marks the empty squares in the given row crossed.
     *
     * @param {number} row Row index.
     */
    #markEmptyRowSquaresCrossed(row) {
        for (let square of super.getSquares()[row]) {
            if (!square.classList.contains(lightPainted) && !square.classList.contains(darkPainted)) {
                this.#markSquareCrossed(square);
            }
        }
    }

    /**
     * Marks the empty squares in the given column crossed.
     *
     * @param {number} column Column index.
     */
    #markEmptyColumnSquaresCrossed(column) {
        for (let row of super.getSquares()) {
            let square = row[column];
            if (!square.classList.contains(lightPainted) && !square.classList.contains(darkPainted)) {
                this.#markSquareCrossed(square);
            }
        }
    }

    /**
     * Marks the given square as crossed. Note that unlike markCrossed-method, this method does not remove a cross if
     * called again on the same square. This method should only be called when filling full rows or columns with
     * crosses.
     *
     * @param {HTMLDivElement} square Square to mark.
     */
    #markSquareCrossed(square) {
        this.#addSquareToMove(square);
        square.classList.remove(lightEmpty, darkEmpty);
        square.classList.remove(lightPainted, darkPainted);
        square.classList.add(lightCrossed, darkCrossed);
        this.#drawCross(square);
    }

    /**
     * Returns the hint style that should be applied to a hint based on the squares on the board. Returns null if no
     * hint style should be applied.
     *
     * @param {Hint} boardHint Board hint.
     * @param {Hint} puzzleHint Puzzle hint.
     *
     * @returns {string|null} A hint style or null indicating the hint status on the board.
     */
    #getHintStyle(boardHint, puzzleHint) {
        let boardSum = boardHint.sum();
        let puzzleSum = puzzleHint.sum();
        if (boardSum === puzzleSum) {
            for (let i = 0; i < boardHint.getNumbers().length; i++) {
                if (boardHint.getNumber(i) !== puzzleHint.getNumber(i)) {
                    return "wrong";
                }
            }
            return "correct";
        }
        return boardSum > puzzleSum ? "wrong" : null;
    }

    /**
     * Applies the given hint style to the given hint elements.
     *
     * @param {HTMLSpanElement[]} hintElements Hint elements to which the style is applied.
     * @param {string} hintStyle Hint style to apply (class name).
     */
    #applyHintStyle(hintElements, hintStyle) {
        for (let hintElement of hintElements) {
            hintElement.classList.remove("correct", "wrong");
            if (hintStyle !== null) {
                hintElement.classList.add(hintStyle);
            }
        }
    }

    /**
     * Draws a cross on the given square.
     *
     * @param {HTMLDivElement} square Square to which the cross will be drawn.
     */
    #drawCross(square) {
        let cross = square.children[0];
        cross.classList.add("cross");
    }

    /**
     * Removes the cross from the given square.
     *
     * @param {HTMLDivElement} square Square from which the cross will be removed.
     */
    #removeCross(square) {
        let cross = square.children[0];
        cross.classList.remove("cross");
    }
}
