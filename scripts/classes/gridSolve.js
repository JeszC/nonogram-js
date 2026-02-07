"use strict";

/**
 * Grid used to display solved puzzles. Cannot be interacted with. The grid stores up to 1000 solutions that can be
 * drawn.
 */
class GridSolve extends Grid {

    /**
     * Array containing the found solutions, which can be drawn on the page.
     *
     * @type {number[][][]}
     */
    #solutions;

    /**
     * The index of the current solution (so the next and previous can be drawn).
     *
     * @type {number}
     */
    #index;

    /**
     * Element to which the current solution index, and the total number of solutions is updated.
     *
     * @type {HTMLElement}
     */
    #element;

    /**
     * Creates a new solver grid.
     *
     * @param {HTMLElement} element Element to which the solution information is added.
     * @param {number} [heightOffset] Height offset (in pixels) to ensure the grid is big or small enough.
     */
    constructor(element, heightOffset) {
        super(heightOffset);
        this.#element = element;
        this.#solutions = [];
        this.#index = -1;
    }

    /**
     * Sets the puzzle solutions, so they can be drawn on the grid.
     *
     * @param {number[][][]} solutions Array containing the solutions.
     */
    setSolutions(solutions) {
        this.#solutions = solutions;
    }

    /**
     * Draws the next solution on the grid. After the last solution is drawn, the cycle will begin from the start. If
     * there's only one solution, then the same one will be drawn. If there are no solutions, then no solution will be
     * drawn.
     */
    drawNextSolution() {
        if (this.#solutions.length > 0) {
            this.#index = (this.#index + 1) % this.#solutions.length;
            super.colorGrid(this.#solutions[this.#index]);
        }
        this.#element.textContent = `${this.#index + 1}/${this.#solutions.length}`;
        this.#element.hidden = false;
    }

    /**
     * Draws the previous solution on the grid. After the first solution is drawn, the cycle will begin from the end.
     * If there's only one solution, then the same one will be drawn. If there are no solutions, then no solution will
     * be drawn.
     */
    drawPreviousSolution() {
        if (this.#solutions.length > 0) {
            this.#index--;
            if (this.#index < 0) {
                this.#index = this.#solutions.length - 1;
            }
            super.colorGrid(this.#solutions[this.#index]);
        }
        this.#element.textContent = `${this.#index + 1}/${this.#solutions.length}`;
        this.#element.hidden = false;
    }
}
