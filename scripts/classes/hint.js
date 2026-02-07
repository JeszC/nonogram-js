"use strict";

/**
 * Represents a horizontal or vertical hint that contains the hint numbers for a row or column.
 */
class Hint {

    /**
     * Array containing the numbers for the hint.
     *
     * @type {number[]}
     */
    #numbers;

    /**
     * Creates a new hint with the given array of numbers.
     *
     * @param {number[]} numbers Array containing the numbers.
     */
    constructor(numbers) {
        let filteredNumbers = [];
        for (let number of numbers) {
            if (number !== 0) {
                filteredNumbers.push(number);
            }
        }
        this.#numbers = filteredNumbers;
    }

    /**
     * Returns the hint's numbers.
     *
     * @returns {number[]} The hint's number array.
     */
    getNumbers() {
        return this.#numbers;
    }

    /**
     * Returns the number for the given index from the hint.
     *
     * @param {number} index Hint number index.
     *
     * @returns {number} Number for the given index.
     */
    getNumber(index) {
        return this.#numbers[index];
    }

    /**
     * Returns the sum of all the numbers in the hint.
     *
     * @returns {number} Sum of numbers in the hint.
     */
    sum() {
        let sum = 0;
        for (let number of this.#numbers) {
            sum += number;
        }
        return sum;
    }

    /**
     * Returns the sum of hint numbers and crosses between them. On an 8×8 grid with hint numbers of "2 1 2" for
     * instance, this method will return 7, because each number requires at least one crossed square between the
     * next number.
     *
     * @returns {number} Sum of numbers and required crosses.
     */
    sumWithHints() {
        return this.sum() + this.#numbers.length - 1;
    }

    /**
     * Returns the smallest number in the hint.
     *
     * @returns {number} The smallest number in the hint.
     */
    smallest() {
        return Math.min(...this.#numbers);
    }

    /**
     * Returns the largest number in the hint.
     *
     * @returns {number} The largest number in the hint.
     */
    largest() {
        return Math.max(...this.#numbers);
    }

    /**
     * Compares this hint to the given hint and returns true if the hints are equal, otherwise false. Hints are
     * considered equal if they contain the same number of numbers, and the numbers for both hints are the same at
     * every index.
     *
     * @param {Hint} hint Hint to compare with.
     *
     * @returns {boolean} True if the hints are equal, otherwise false.
     */
    equals(hint) {
        if (this.#numbers.length !== hint.getNumbers().length) {
            return false;
        }
        for (let i = 0; i < this.#numbers.length; i++) {
            if (this.#numbers[i] !== hint.getNumber(i)) {
                return false;
            }
        }
        return true;
    }
}
