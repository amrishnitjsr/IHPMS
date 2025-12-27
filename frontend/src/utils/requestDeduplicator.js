// Request deduplication utility to prevent multiple identical API calls
class RequestDeduplicator {
  constructor() {
    this.pendingRequests = new Map();
  }

  /**
   * Execute a request with deduplication
   * @param {string} key - Unique key for the request
   * @param {Function} requestFn - Function that returns a Promise
   * @returns {Promise} - The request promise
   */
  async dedupe(key, requestFn) {
    // Check if request is already pending
    if (this.pendingRequests.has(key)) {
      // Return the existing promise
      return this.pendingRequests.get(key);
    }

    // Create new request
    const promise = requestFn()
      .finally(() => {
        // Remove from pending requests when done
        this.pendingRequests.delete(key);
      });

    // Store the promise
    this.pendingRequests.set(key, promise);

    return promise;
  }

  /**
   * Clear a specific request or all requests
   * @param {string} key - Optional key to clear
   */
  clear(key = null) {
    if (key) {
      this.pendingRequests.delete(key);
    } else {
      this.pendingRequests.clear();
    }
  }

  /**
   * Check if a request is pending
   * @param {string} key - Request key
   * @returns {boolean}
   */
  isPending(key) {
    return this.pendingRequests.has(key);
  }
}

// Create singleton instance
const requestDeduplicator = new RequestDeduplicator();

export default requestDeduplicator;
