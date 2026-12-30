export class Clock {
  #currentTimeout: ReturnType<typeof setTimeout> | null;
  #interval: number;
  #onTick: () => void;

  constructor({ interval = 50, onTick = () => {} }: { interval?: number; onTick?: () => void }) {
    this.#interval = interval;
    this.#onTick = onTick;
    this.#currentTimeout = null;
  }

  start(tickImmediately = false) {
    if (tickImmediately) {
      this.#onTick();
    }

    if (!this.#currentTimeout) {
      this.#currentTimeout = setTimeout(() => this.#handleTick(), this.#interval);
    }
  }

  stop(tickImmediately = false) {
    if (!this.#currentTimeout) {
      return;
    }

    if (tickImmediately) {
      this.#onTick();
    }

    if (this.#currentTimeout) {
      clearTimeout(this.#currentTimeout);
      this.#currentTimeout = null;
    }
  }

  #handleTick() {
    this.#onTick();
    this.#currentTimeout = setTimeout(() => this.#handleTick(), this.#interval);
  }

  dispose() {
    this.stop();
  }
}
