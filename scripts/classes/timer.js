"use strict";

/**
 * Timer for timing and showing the elapsed time on a page. Time is shown either as hh:mm:ss or hh:mm:ss.SSS.
 */
class Timer {

    /**
     * Text that will be inserted before the time string.
     *
     * @type {string}
     */
    #text;

    /**
     * Element to which the elapsed time is updated.
     *
     * @type {HTMLElement}
     */
    #element;

    /**
     * Interval at which the elapsed time is updated to the HTML element (in milliseconds).
     *
     * @type {number}
     */
    #interval;

    /**
     * Whether to show milliseconds on the HTML element.
     *
     * @type {boolean}
     */
    #showMillis;

    /**
     * Timer's start time.
     *
     * @type {number}
     */
    #startTime;

    /**
     * Timer ID, i.e., the object to which the interval is set when the timer is started and cleared when stopped.
     *
     * @type {number}
     */
    #timer;

    /**
     * Creates a new timer with the given data.
     *
     * @param {HTMLElement} element HTML element to which the elapsed time is updated.
     * @param {string} [text = ""] Text to insert before the time on the HTML element.
     * @param {number} [interval = 1000] Interval at which the elapsed time is updated (in milliseconds).
     * @param {boolean} [showMillis = false] Whether to show milliseconds on the HTML element.
     */
    constructor(element, text = "", interval = 1000, showMillis = false) {
        this.#element = element;
        this.#text = text;
        this.#interval = interval;
        this.#showMillis = showMillis;
        this.#startTime = 0;
        this.#timer = 0;
    }

    /**
     * Resets and starts the timer.
     */
    start() {
        clearInterval(this.#timer);
        this.#startTime = Date.now();
        this.#timer = setInterval(this.#updateTime.bind(this), this.#interval);
    }

    /**
     * Stops the timer.
     */
    stop() {
        clearInterval(this.#timer);
    }

    /**
     * Updates the time to the given HTML element at the given interval.
     */
    #updateTime() {
        this.#element.textContent = this.#text + this.#formatTime(Date.now() - this.#startTime, this.#showMillis);
    }

    /**
     * Formats the given time as hours:minutes:seconds or hours:minutes:seconds:milliseconds. The time parameter should
     * be given in milliseconds.
     *
     * @param {number} time Time to format (in milliseconds).
     * @param {boolean} [showMillis = false] Whether to show milliseconds.
     *
     * @returns {string} The formatted time string.
     */
    #formatTime(time, showMillis = false) {
        let hours = Math.floor(time / 1000 / 3600);
        let minutes = Math.floor((time / 1000 - hours * 3600) / 60);
        let seconds = Math.floor(time / 1000 - hours * 3600 - minutes * 60);
        let millis = Math.floor((time / 1000 - hours * 3600 - minutes * 60 - seconds) * 1000);
        let stringHours = String(hours).padStart(2, "0");
        let stringMinutes = String(minutes).padStart(2, "0");
        let stringSeconds = String(seconds).padStart(2, "0");
        let stringMillis = String(millis).padStart(3, "0");
        if (showMillis) {
            return `${stringHours}:${stringMinutes}:${stringSeconds}.${stringMillis}`;
        }
        return `${stringHours}:${stringMinutes}:${stringSeconds}`;
    }
}
