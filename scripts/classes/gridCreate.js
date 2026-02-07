"use strict";

/**
 * Left mouse button.
 *
 * @type {number}
 */
const leftMouseButton = 1;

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
 * Listener for keyboard undo functionality. Kept in a variable so that the listener can be removed every time a new
 * grid is created.
 */
let undoListener;

/**
 * Grid used to create puzzles. Can be interacted with.
 */
class GridCreate extends Grid {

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
     * Creates a new creation grid.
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
    addSquaresEventListeners() {
        let grid = super.getGrid();
        grid.addEventListener("touchstart", this.#paintSquareTouch.bind(this));
        grid.addEventListener("touchmove", this.#paintSquareMove.bind(this));
        grid.addEventListener("touchend", this.#pushMove.bind(this));
        grid.addEventListener("mouseleave", this.#pushMove.bind(this));
        let hints = document.getElementsByClassName("hint");
        Array.from(hints).forEach(hint => hint.addEventListener("mouseenter", this.#pushMoveMouseOutside.bind(this)));
        super.getSquares().forEach(squareArray =>
            squareArray.forEach(square => {
                square.addEventListener("mousedown", this.#paintSquareMouse.bind(this));
                square.addEventListener("mouseenter", this.#paintSquareMouse.bind(this));
                square.addEventListener("mouseup", this.#pushMove.bind(this));
                square.addEventListener("keydown", this.#paintSquareKeyboard.bind(this));
            }));
        if (undoListener) {
            document.removeEventListener("keydown", undoListener);
        }
        undoListener = this.#undoKeyboard.bind(this);
        document.addEventListener("keydown", undoListener);
    }

    /**
     * Updates the hint numbers for all the squares on the grid.
     */
    updateHints() {
        for (let square of super.getSquares()[0]) {
            this.#updateHint(square.dataset.row, square.dataset.column);
        }
        for (let i = 0; i < super.getSquares().length; i++) {
            let square = super.getSquares()[i][0];
            this.#updateHint(square.dataset.row, square.dataset.column);
        }
    }

    /**
     * Undoes the last move and updates the hint numbers.
     */
    undoMove() {
        let move = this.#moves.pop();
        if (move !== undefined) {
            for (let previous of move) {
                let square = super.getSquares()[previous.row][previous.column];
                square.classList.remove(...square.classList);
                square.classList.add(...previous.classList);
                this.#updateHint(previous.row, previous.column);
            }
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
     * Marks the target square of the touch event as painted (or removes the painted status). Also adds the changed
     * square to the current move and updates the row and column hints.
     *
     * @param {TouchEvent} e Touch event.
     */
    #paintSquareTouch(e) {
        if (e.cancelable) {
            e.preventDefault();
        }
        let location = e.changedTouches[0];
        let square = document.elementFromPoint(location.clientX, location.clientY);
        if (square && square.classList.contains("square")) {
            this.#targetSquare = square;
            this.#addSquareToMove(square);
            this.#markPainted(square);
            this.#updateHint(square.dataset.row, square.dataset.column);
        }
    }

    /**
     * Marks the target square of the touch event as painted (or removes the painted status). Also adds the changed
     * square to the current move and updates the row and column hints.
     *
     * @param {TouchEvent} e Touch event.
     */
    #paintSquareMove(e) {
        if (e.cancelable) {
            e.preventDefault();
        }
        let location = e.changedTouches[0];
        let square = document.elementFromPoint(location.clientX, location.clientY);
        if (square && square.classList.contains("square")) {
            if (this.#targetSquare !== square && !this.#wasPainted(square)) {
                this.#targetSquare = square;
                this.#addSquareToMove(square);
                this.#markPainted(square);
                this.#updateHint(square.dataset.row, square.dataset.column);
            }
        }
    }

    /**
     * Pushes the current move to the top of the move stack when the mouse is dragged over the hints.
     *
     * @param {MouseEvent} e Mouse event.
     */
    #pushMoveMouseOutside(e) {
        e.preventDefault();
        if (e.buttons === leftMouseButton) {
            this.#pushMove();
        }
    }

    /**
     * Marks the target square of the mouse event as painted (or removes the painted status). Also adds the changed
     * square to the current move and updates the row and column hints.
     *
     * @param {MouseEvent} e Mouse event.
     */
    #paintSquareMouse(e) {
        e.preventDefault();
        let square = e.target;
        if (e.buttons === leftMouseButton && !this.#wasPainted(square)) {
            this.#addSquareToMove(square);
            this.#markPainted(square);
            this.#updateHint(square.dataset.row, square.dataset.column);
        }
    }

    /**
     * Marks the target square of the key event as painted (or removes the painted status). Also adds the changed
     * square to the current move and updates the row and column hint styles.
     *
     * @param {KeyboardEvent} e Keyboard event.
     */
    #paintSquareKeyboard(e) {
        let square = e.target;
        if (e.key === " ") {
            this.#addSquareToMove(square);
            this.#markPainted(square);
            this.#pushMove(square);
            this.#updateHint(square.dataset.row, square.dataset.column);
        }
    }

    /**
     * Returns true if the given square was already painted during the current move, false if it was not. This is to
     * ensure dragging back on the same squares that were painted during touchmove or mousedown don't become unpainted.
     *
     * @param {HTMLDivElement} square Square to check.
     *
     * @returns {boolean} True if the square was painted during the current move, otherwise false.
     */
    #wasPainted(square) {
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
        }
    }

    /**
     * Updates the row and column hint numbers on the given row and column.
     *
     * @param {string} rowString Row index as string.
     * @param {string} columnString Column index as string.
     */
    #updateHint(rowString, columnString) {
        let row = parseInt(rowString);
        let column = parseInt(columnString);
        let boardHintRow = super.getPaintedSquareNumbersFromRow(row);
        let rowHint = super.getRowHintElements()[row];
        this.#updateHintElements(boardHintRow, rowHint);
        let boardHintColumn = super.getPaintedSquareNumbersFromColumn(column);
        let columnHint = super.getColumnHintElements()[column];
        this.#updateHintElements(boardHintColumn, columnHint);
    }

    /**
     * Updates the given hint elements with the numbers from the given hint numbers.
     *
     * @param {number[]} hintNumbers Hint numbers to set to the hint elements.
     * @param {HTMLSpanElement[]} hintElements Hint elements to which the numbers are updated.
     */
    #updateHintElements(hintNumbers, hintElements) {
        let diff = hintElements.length - hintNumbers.length;
        if (hintNumbers.length === 0) {
            for (let span of hintElements) {
                span.textContent = "";
            }
        }
        for (let i = 0; i < hintNumbers.length; i++) {
            for (let j = 0; j < diff; j++) {
                hintElements[j].textContent = "";
            }
            hintElements[diff + i].textContent = hintNumbers[i].toString();
        }
    }
}
