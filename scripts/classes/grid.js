"use strict";

/**
 * Listener for resizing the window. Kept in a variable so that the listener can be removed every time a new grid is
 * created.
 */
let resizeListener;

/**
 * Grid that contains the squares and hints.
 */
class Grid {

    /**
     * Element to which the grid will be drawn.
     *
     * @type {HTMLDivElement}
     */
    #grid;

    /**
     * Array containing the squares on the grid.
     *
     * @type {HTMLDivElement[][]}
     */
    #squares;

    /**
     * Maximum number of hints possible in a row. Used to draw the necessary hint elements (even if empty).
     *
     * @type {number}
     */
    #maxHintsRow;

    /**
     * Maximum number of hints possible in a column. Used to draw the necessary hint elements (even if empty).
     *
     * @type {number}
     */
    #maxHintsColumn;

    /**
     * Font size for the hint numbers.
     *
     * @type {number}
     */
    #fontSize;

    /**
     * Array containing the row hint elements.
     *
     * @type {HTMLSpanElement[][]}
     */
    #rowHintElements;

    /**
     * Array containing the column hint elements.
     *
     * @type {HTMLSpanElement[][]}
     */
    #columnHintElements;

    /**
     * Array containing the row hint numbers.
     *
     * @type {number[][]}
     */
    #rowHints;

    /**
     * Array containing the column hint numbers.
     *
     * @type {number[][]}
     */
    #columnHints;

    /**
     * Height offset (in pixels) to ensure the grid is big or small enough. This is to make sure the whole grid is
     * visible and that the grid resizes if the viewport size changes.
     *
     * @type {number}
     */
    #heightOffset;

    /**
     * The focused square when controlling the grid with WASD/arrow keys. The variable is used to store the previous
     * square so that the hint markers can be removed from the previous square's row and column hints.
     */
    #focusedSquare;

    /**
     * Creates a new grid.
     *
     * @param {number} [heightOffset = 350] Height offset (in pixels) to ensure the grid is big or small enough.
     */
    constructor(heightOffset = 350) {
        this.#grid = document.createElement("div");
        this.#squares = [];
        this.#maxHintsRow = 0;
        this.#maxHintsColumn = 0;
        this.#fontSize = 12;
        this.#rowHintElements = [];
        this.#columnHintElements = [];
        this.#rowHints = [];
        this.#columnHints = [];
        this.#heightOffset = heightOffset;
        this.#focusedSquare = null;
    }

    /**
     * Returns the grid.
     *
     * @returns {HTMLDivElement} The grid.
     */
    getGrid() {
        return this.#grid;
    }

    /**
     * Returns the squares.
     *
     * @returns {HTMLDivElement[][]} The squares.
     */
    getSquares() {
        return this.#squares;
    }

    /**
     * Returns the row hints.
     *
     * @returns {number[][]} The row hints.
     */
    getRowHints() {
        return this.#rowHints;
    }

    /**
     * Returns the column hints.
     *
     * @returns {number[][]} The column hints.
     */
    getColumnHints() {
        return this.#columnHints;
    }

    /**
     * Returns the row hint elements.
     *
     * @returns {HTMLSpanElement[][]} The row hint elements.
     */
    getRowHintElements() {
        return this.#rowHintElements;
    }

    /**
     * Returns the column hint elements.
     *
     * @returns {HTMLSpanElement[][]} The column hint elements.
     */
    getColumnHintElements() {
        return this.#columnHintElements;
    }

    /**
     * Draws the grid on the page. The size is determined from the given row and column hints. The previous grid will
     * be deleted when this method is called. The hint elements will be drawn on the page alongside the grid, and they
     * will be filled with the given hint numbers.
     *
     * @param {number[][]} rowHints Row hint numbers for the puzzle.
     * @param {number[][]} columnHints Column hint numbers for the puzzle.
     */
    drawGridByHints(rowHints, columnHints) {
        this.#removeExistingGrid();
        this.#rowHints = rowHints;
        this.#columnHints = columnHints;
        this.#maxHintsRow = this.#determineMaxHints(rowHints);
        this.#fontSize = 6 / Math.sqrt(Math.max(rowHints.length, columnHints.length));
        this.#setGridProperties(columnHints.length);
        this.#drawSquaresAndHints(rowHints, columnHints);
        this.#addGridEventListeners();
        document.getElementsByTagName("body")[0].appendChild(this.#grid);
    }

    /**
     * Draws the grid on the page. Size is determined by the given number of rows and columns. The previous grid will
     * be deleted when this method is called. The hint elements will be drawn on the page alongside the grid, but they
     * won't contain any numbers.
     *
     * @param {number} rows Number of rows to draw.
     * @param {number} columns Number columns to draw.
     */
    drawGridBySize(rows, columns) {
        this.#removeExistingGrid();
        this.#rowHints = Array(rows).fill(undefined).map(() => Array(0));
        this.#columnHints = Array(columns).fill(undefined).map(() => Array(0));
        this.#maxHintsRow = Math.floor(columns / 2) + columns % 2;
        this.#maxHintsColumn = Math.floor(rows / 2) + rows % 2;
        this.#fontSize = 3.5 / Math.sqrt(Math.max(this.#maxHintsRow, this.#maxHintsColumn));
        this.#setGridProperties(columns);
        this.#drawSquares(rows, columns);
        this.#addGridEventListeners();
        document.getElementsByTagName("body")[0].appendChild(this.#grid);
    }

    /**
     * Colors the squares in the grid according to the data in the given coloring. Note that either of
     * the drawGrid-methods must be called before this method, as the grid needs to be drawn first before a coloring
     * can be set. The given coloring should contain numbers 1, 0, or -1, where 1 means a painted square, 0 means an
     * empty square, and -1 means a crossed square. Other numbers will be ignored.
     *
     * @param {number[][]} coloring Coloring to apply to the grid.
     */
    colorGrid(coloring) {
        if (this.#grid && this.#squares.length > 0) {
            for (let i = 0; i < coloring.length; i++) {
                for (let j = 0; j < coloring[i].length; j++) {
                    let square = this.#squares[i][j];
                    if (coloring[i][j] === 1) {
                        square.classList.replace("light-square-empty", "light-square-painted");
                        square.classList.replace("dark-square-empty", "dark-square-painted");
                        square.classList.replace("light-square-crossed", "light-square-painted");
                        square.classList.replace("dark-square-crossed", "dark-square-painted");
                        square.children[0].classList.remove("cross");
                    } else if (coloring[i][j] === 0) {
                        square.classList.replace("light-square-painted", "light-square-empty");
                        square.classList.replace("dark-square-painted", "dark-square-empty");
                        square.classList.replace("light-square-crossed", "light-square-empty");
                        square.classList.replace("dark-square-crossed", "dark-square-empty");
                        square.children[0].classList.remove("cross");
                    } else if (coloring[i][j] === -1) {
                        square.classList.replace("light-square-painted", "light-square-crossed");
                        square.classList.replace("dark-square-painted", "dark-square-crossed");
                        square.classList.replace("light-square-empty", "light-square-crossed");
                        square.classList.replace("dark-square-empty", "dark-square-crossed");
                        square.children[0].classList.add("cross");
                    }
                }
            }
        }
    }

    /**
     * Returns the number of painted squares on the given row. Each consecutive block of painted
     * squares is added into an array, which is returned. For example, a full row in a 10×10
     * puzzle would return an array containing the number 10, and a row containing 2 painted, one
     * empty, 3 painted, one empty, and 3 painted on a 10×10 puzzle would return an array
     * containing numbers 2, 3, 3.
     *
     * @param {number} row Row index.
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    getPaintedSquareNumbersFromRow(row) {
        let numbers = [];
        let consecutive = 0;
        for (let i = 0; i < this.#squares[row].length; i++) {
            if (this.#squares[row][i].classList.contains("light-square-painted") ||
                this.#squares[row][i].classList.contains("dark-square-painted")) {
                consecutive++;
                if (i === this.#squares[row].length - 1) {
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
     *
     * @returns {number[]} Array containing the hint numbers for the given row.
     */
    getPaintedSquareNumbersFromColumn(column) {
        let numbers = [];
        let consecutive = 0;
        for (let i = 0; i < this.#squares.length; i++) {
            if (this.#squares[i][column].classList.contains("light-square-painted") ||
                this.#squares[i][column].classList.contains("dark-square-painted")) {
                consecutive++;
                if (i === this.#squares.length - 1) {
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
     * Removes the previous grid if it exists.
     */
    #removeExistingGrid() {
        if (document.getElementById("grid") !== null) {
            window.removeEventListener("resize", resizeListener);
            document.getElementsByTagName("body")[0].removeChild(document.getElementById("grid"));
        }
    }

    /**
     * Sets the visual properties for the grid.
     *
     * @param {number} columns Number of columns to draw on the grid.
     */
    #setGridProperties(columns) {
        this.#grid.setAttribute("id", "grid");
        this.#grid.classList.add("grid");
        this.#grid.style.setProperty("grid-template-columns", `repeat(${columns + this.#maxHintsRow}, 1fr)`);
        this.#grid.style.setProperty("max-width", `${window.innerHeight - this.#heightOffset}px`);
    }

    /**
     * Adds event listeners to the grid.
     */
    #addGridEventListeners() {
        resizeListener = this.#resizeGrid.bind(this);
        window.addEventListener("resize", resizeListener);
        this.#grid.addEventListener("mousemove", this.#hideKeyboardHintMarker.bind(this));
        this.#grid.addEventListener("keydown", this.#hideMouseHintMarker.bind(this));
    }

    /**
     * Draws the squares and empty hints on the grid.
     *
     * @param {number} rows Number of rows to draw.
     * @param {number} columns Number of columns to draw.
     */
    #drawSquares(rows, columns) {
        let divisors = [5, 6, 7, 4, 3, 8, 9, rows / 2, columns / 2];
        this.#drawEmptyColumnHints(columns);
        for (let i = 0; i < rows; i++) {
            this.#drawEmptyRowHints();
            let row = [];
            for (let j = 0; j < columns; j++) {
                let square = this.#createSquare(i, j);
                this.#drawRowDivider(square, divisors, i);
                this.#drawColumnDivider(square, divisors, j);
                row.push(square);
                this.#grid.appendChild(square);
            }
            this.#squares.push(row);
        }
    }

    /**
     * Draws the squares and hint numbers on the grid.
     *
     * @param {number[][]} rowHints Row hints for the puzzle.
     * @param {number[][]} columnHints Column hints for the puzzle.
     */
    #drawSquaresAndHints(rowHints, columnHints) {
        let divisors = [5, 6, 7, 4, 3, 8, 9, rowHints.length / 2, columnHints.length / 2];
        this.#drawColumnHints(columnHints);
        for (let i = 0; i < rowHints.length; i++) {
            this.#drawRowHints(rowHints, i);
            let row = [];
            for (let j = 0; j < columnHints.length; j++) {
                let square = this.#createSquare(i, j);
                this.#drawRowDivider(square, divisors, i);
                this.#drawColumnDivider(square, divisors, j);
                row.push(square);
                this.#grid.appendChild(square);
            }
            this.#squares.push(row);
        }
    }

    /**
     * Draws empty column hints for all the columns.
     *
     * @param {number} columns Number of columns for which to draw empty hints.
     */
    #drawEmptyColumnHints(columns) {
        this.#columnHintElements = Array(columns).fill(undefined).map(() => Array(0));
        for (let i = 0; i < this.#maxHintsColumn; i++) {
            for (let j = 0; j < this.#maxHintsRow; j++) {
                this.#grid.appendChild(this.#createHintElement());
            }
            for (let j = 0; j < columns; j++) {
                let hint = this.#createHintElement();
                this.#grid.appendChild(hint);
                this.#columnHintElements[j].push(hint);
            }
        }
    }

    /**
     * Draws empty row hints for a single row.
     */
    #drawEmptyRowHints() {
        let hints = [];
        for (let i = 0; i < this.#maxHintsRow; i++) {
            let hint = this.#createHintElement();
            hints.push(hint);
            this.#grid.appendChild(hint);
        }
        this.#rowHintElements.push(hints);
    }

    /**
     * Draws the column hint numbers for the entire grid.
     *
     * @param {number[][]} columnHints Column hints for the puzzle.
     */
    #drawColumnHints(columnHints) {
        this.#columnHintElements = Array(columnHints.length).fill(undefined).map(() => Array(0));
        let maxHintsColumn = this.#determineMaxHints(columnHints);
        for (let i = maxHintsColumn - 1; i >= 0; i--) {
            for (let j = 0; j < this.#maxHintsRow; j++) {
                this.#grid.appendChild(this.#createHintElement());
            }
            for (let j = 0; j < columnHints.length; j++) {
                let columnHint = columnHints[j];
                if (i >= columnHint.length) {
                    this.#grid.appendChild(this.#createHintElement());
                } else {
                    let number = columnHint[columnHint.length - i - 1];
                    let hint = number === 0 ? this.#createHintElement() : this.#createHintElement(number.toString());
                    hint.dataset.column = j.toString();
                    this.#grid.appendChild(hint);
                    this.#columnHintElements[j].push(hint);
                }
            }
        }
    }

    /**
     * Draws the row hint numbers for the given row.
     *
     * @param {number[][]} rowHints Row hints for the puzzle.
     * @param {number} index Row index.
     */
    #drawRowHints(rowHints, index) {
        let rowHint = rowHints[index];
        let empties = this.#maxHintsRow - rowHint.length;
        let hints = [];
        for (let i = 0; i < empties; i++) {
            this.#grid.appendChild(this.#createHintElement());
        }
        for (let number of rowHint) {
            let hint = number === 0 ? this.#createHintElement() : this.#createHintElement(number.toString());
            hint.dataset.row = index.toString();
            hints.push(hint);
            this.#grid.appendChild(hint);
        }
        this.#rowHintElements.push(hints);
    }

    /**
     * Creates a square with the given row and column index.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     *
     * @returns {HTMLDivElement} Created square.
     */
    #createSquare(row, column) {
        let square = document.createElement("div");
        square.setAttribute("tabindex", "0");
        square.setAttribute("role", "button");
        square.setAttribute("aria-label", `Square on row ${row} and column ${column}`);
        square.setAttribute("data-row", row.toString());
        square.setAttribute("data-column", column.toString());
        square.classList.add("square", "light-square-empty", "dark-square-empty");
        square.appendChild(document.createElement("div"));
        square.addEventListener("mouseenter", e => {
            let row = parseInt(e.target.dataset.row);
            let column = parseInt(e.target.dataset.column);
            e.target.classList.add("mousehover");
            this.#addHintMarkers(row, column);
        });
        square.addEventListener("mouseleave", e => {
            let row = parseInt(e.target.dataset.row);
            let column = parseInt(e.target.dataset.column);
            e.target.classList.remove("mousehover");
            this.#removeHintMarkers(row, column);
        });
        square.addEventListener("keydown", this.#moveFocusWithWASDAndArrows.bind(this));
        return square;
    }

    /**
     * Hides the hint markers that were visible due to keyboard use when the mouse is brought on top of the grid.
     * This is to prevent double hint markers from showing on the grid.
     *
     * @param {MouseEvent} e Mouse event.
     */
    #hideKeyboardHintMarker(e) {
        e.preventDefault();
        let focusedSquare = document.activeElement;
        if (focusedSquare && focusedSquare.classList.contains("square")) {
            let row = parseInt(focusedSquare.dataset.row);
            let column = parseInt(focusedSquare.dataset.column);
            this.#removeHintMarkers(row, column);
            focusedSquare.blur();
        }
    }

    /**
     * Hides the hint markers that were visible due to mouse use when the grid is focused with the keyboard. This is
     * to prevent double hint markers from showing on the grid.
     *
     * @param {KeyboardEvent} e Keyboard event.
     */
    #hideMouseHintMarker(e) {
        e.preventDefault();
        let focusedElement = document.querySelector(":hover");
        let focusedSquare;
        while (focusedElement) {
            focusedSquare = focusedElement;
            focusedElement = focusedSquare.querySelector(":hover");
        }
        if (focusedSquare && focusedSquare.classList.contains("square")) {
            let row = parseInt(focusedSquare.dataset.row);
            let column = parseInt(focusedSquare.dataset.column);
            this.#removeHintMarkers(row, column);
        }
    }

    /**
     * Moves focus on the grid according to the WASD or arrow key presses.
     *
     * @param {KeyboardEvent} e Keyboard event.
     */
    #moveFocusWithWASDAndArrows(e) {
        let row = parseInt(e.target.dataset.row);
        let column = parseInt(e.target.dataset.column);
        switch (e.key) {
            case "w":
            case "W":
            case "ArrowUp":
                e.preventDefault();
                if (row > 0) {
                    this.#highlightSquareAndHints(row - 1, column);
                } else {
                    this.#highlightSquareAndHints(this.#squares.length - 1, column);
                }
                break;
            case "s":
            case "S":
            case "ArrowDown":
                e.preventDefault();
                if (row < this.#squares.length - 1) {
                    this.#highlightSquareAndHints(row + 1, column);
                } else {
                    this.#highlightSquareAndHints(0, column);
                }
                break;
            case "a":
            case "A":
            case "ArrowLeft":
                e.preventDefault();
                if (column > 0) {
                    this.#highlightSquareAndHints(row, column - 1);
                } else {
                    this.#highlightSquareAndHints(row, this.#squares[row].length - 1);
                }
                break;
            case "d":
            case "D":
            case "ArrowRight":
                e.preventDefault();
                if (column < this.#squares[row].length - 1) {
                    this.#highlightSquareAndHints(row, column + 1);
                } else {
                    this.#highlightSquareAndHints(row, 0);
                }
                break;
        }
    }

    /**
     * Focuses the square at the given row and column indices and highlights the hints on the same row and column.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     */
    #highlightSquareAndHints(row, column) {
        this.#squares[row][column].focus();
        this.#markHintForKeyboard(row, column);
    }

    /**
     * Adds borders around hints when controlling the grid with WASD/arrow keys.
     *
     * @param {number} row Row index of the row hint to mark.
     * @param {number} column Column index of the column hint to mark.
     */
    #markHintForKeyboard(row, column) {
        if (this.#focusedSquare) {
            let focusedSquareRow = parseInt(this.#focusedSquare.dataset.row);
            let focusedSquareColumn = parseInt(this.#focusedSquare.dataset.column);
            this.#removeHintMarkers(focusedSquareRow, focusedSquareColumn);
        }
        this.#focusedSquare = this.#squares[row][column];
        this.#addHintMarkers(row, column);
    }

    /**
     * Adds borders around the row and column hints on the given row and column.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     */
    #addHintMarkers(row, column) {
        for (let rowHint of this.#rowHintElements[row]) {
            rowHint.classList.add("rowHintBorder");
        }
        for (let columnHint of this.#columnHintElements[column]) {
            columnHint.classList.add("columnHintBorder");
        }
    }

    /**
     * Removes borders around the row and column hints on the given row and column.
     *
     * @param {number} row Row index.
     * @param {number} column Column index.
     */
    #removeHintMarkers(row, column) {
        for (let rowHint of this.#rowHintElements[row]) {
            rowHint.classList.remove("rowHintBorder");
        }
        for (let columnHint of this.#columnHintElements[column]) {
            columnHint.classList.remove("columnHintBorder");
        }
    }

    /**
     * Draws a row divider line for the given square. The line is drawn on the square's top side. Note that the line
     * will not be drawn if row index is not divisible by the divisor (the lines would not be evenly spaced) or if
     * row index is 0 (top border of the grid would be widened).
     *
     * @param {HTMLDivElement} square Square to which the divider line is drawn.
     * @param {number[]} divisors An array of divisors that determine where dividers can be drawn.
     * @param {number} rowIndex Row index for the square.
     */
    #drawRowDivider(square, divisors, rowIndex) {
        for (let divisor of divisors) {
            if (this.#rowHints.length % divisor === 0 && divisor < this.#rowHints.length) {
                if (rowIndex % divisor === 0 && rowIndex > 0) {
                    square.classList.add("rowDivider");
                }
                break;
            }
        }
    }

    /**
     * Draws a column divider line for the given square. The line is drawn on the square's left side. Note that the
     * line will not be drawn if column index is not divisible by the divisor (the lines would not be evenly spaced)
     * or if column index is 0 (left border of the grid would be widened).
     *
     * @param {HTMLDivElement} square Square to which the divider line is drawn.
     * @param {number[]} divisors An array of divisors that determine where dividers can be drawn.
     * @param {number} columnIndex Column index for the square.
     */
    #drawColumnDivider(square, divisors, columnIndex) {
        for (let divisor of divisors) {
            if (this.#columnHints.length % divisor === 0 && divisor < this.#columnHints.length) {
                if (columnIndex % divisor === 0 && columnIndex > 0) {
                    square.classList.add("columnDivider");
                }
                break;
            }
        }
    }

    /**
     * Determines the biggest number of hint numbers in the given hints array. Used to make sure the grid layout is
     * correct as empty hints need to be drawn as well.
     *
     * @param {number[][]} hints Array containing the hint numbers.
     *
     * @returns {number} The biggest number of hint numbers.
     */
    #determineMaxHints(hints) {
        let max = 0;
        for (let hint of hints) {
            if (hint.length > max) {
                max = hint.length;
            }
        }
        return max;
    }

    /**
     * Creates a hint element with the given text content.
     *
     * @param {string} [textContent = ""] Text for the element.
     *
     * @returns {HTMLSpanElement} The created hint element.
     */
    #createHintElement(textContent = "") {
        let span = document.createElement("span");
        span.classList.add("hint");
        span.textContent = textContent;
        span.style.setProperty("font-size", `${this.#fontSize}vh`);
        return span;
    }

    /**
     * Resizes the grid to make sure no vertical scroll bar is visible.
     */
    #resizeGrid() {
        this.#grid.style.setProperty("max-width", `${window.innerHeight - this.#heightOffset}px`);
    }
}
