// A simple Asynchronous Mutex lock to manage critical paths (like inventory updates)
export class Mutex {
    constructor() {
        this.queue = [];
        this.locked = false;
    }

    async acquire() {
        return new Promise((resolve) => {
            if (!this.locked) {
                this.locked = true;
                resolve();
            } else {
                this.queue.push(resolve);
            }
        });
    }

    release() {
        if (this.queue.length > 0) {
            const nextResolve = this.queue.shift();
            nextResolve(); // Pass the lock to the next waiting operation
        } else {
            this.locked = false;
        }
    }
}