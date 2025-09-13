/**
 * Tab Statistics Manager
 * Tracks and analyzes tab usage statistics including open time, memory usage, etc.
 */

class TabStatsManager {
    constructor() {
        this.stats = new Map(); // tabId -> stats object
        this.startTime = Date.now();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Track tab creation
        chrome.tabs.onCreated.addListener((tab) => {
            this.initializeTabStats(tab);
        });

        // Track tab updates (like when it finishes loading)
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete') {
                this.updateTabStats(tabId, { status: 'loaded', loadedAt: Date.now() });
            }
        });

        // Track tab activation (when user switches to a tab)
        chrome.tabs.onActivated.addListener((activeInfo) => {
            this.updateTabStats(activeInfo.tabId, {
                lastActivated: Date.now(),
                activationCount: (this.getTabStats(activeInfo.tabId).activationCount || 0) + 1
            });
        });

        // Track tab removal
        chrome.tabs.onRemoved.addListener((tabId) => {
            this.removeTabStats(tabId);
        });

        // Track window focus changes
        chrome.windows.onFocusChanged.addListener((windowId) => {
            if (windowId !== chrome.windows.WINDOW_ID_NONE) {
                this.updateWindowFocus(windowId);
            }
        });
    }

    /**
     * Initialize statistics for a new tab
     * @param {Object} tab - Chrome tab object
     */
    initializeTabStats(tab) {
        const stats = {
            tabId: tab.id,
            url: tab.url,
            title: tab.title,
            createdAt: Date.now(),
            loadedAt: null,
            lastActivated: Date.now(),
            activationCount: 1,
            status: 'loading',
            memoryUsage: 0,
            cpuUsage: 0,
            favIconUrl: tab.favIconUrl,
            windowId: tab.windowId,
            active: tab.active
        };

        this.stats.set(tab.id, stats);
        this.saveStats();
    }

    /**
     * Update statistics for an existing tab
     * @param {number} tabId - Tab ID
     * @param {Object} updates - Updates to apply
     */
    updateTabStats(tabId, updates) {
        const currentStats = this.getTabStats(tabId);
        if (currentStats) {
            const updatedStats = { ...currentStats, ...updates };
            this.stats.set(tabId, updatedStats);
            this.saveStats();
        }
    }

    /**
     * Get statistics for a specific tab
     * @param {number} tabId - Tab ID
     * @returns {Object} - Tab statistics
     */
    getTabStats(tabId) {
        return this.stats.get(tabId) || null;
    }

    /**
     * Get statistics for all tabs
     * @returns {Array} - Array of tab statistics
     */
    getAllTabStats() {
        return Array.from(this.stats.values());
    }

    /**
     * Remove statistics for a closed tab
     * @param {number} tabId - Tab ID
     */
    removeTabStats(tabId) {
        this.stats.delete(tabId);
        this.saveStats();
    }

    /**
     * Update window focus information
     * @param {number} windowId - Window ID
     */
    async updateWindowFocus(windowId) {
        try {
            const tabs = await chrome.tabs.query({ windowId: windowId, active: true });
            if (tabs.length > 0) {
                const activeTab = tabs[0];
                this.updateTabStats(activeTab.id, {
                    lastActivated: Date.now(),
                    windowFocused: Date.now()
                });
            }
        } catch (error) {
            console.error('Error updating window focus:', error);
        }
    }

    /**
     * Calculate tab age in minutes
     * @param {Object} tabStats - Tab statistics object
     * @returns {number} - Age in minutes
     */
    calculateTabAge(tabStats) {
        if (!tabStats.createdAt) return 0;
        return Math.floor((Date.now() - tabStats.createdAt) / (1000 * 60));
    }

    /**
     * Calculate time since last activation in minutes
     * @param {Object} tabStats - Tab statistics object
     * @returns {number} - Minutes since last activation
     */
    calculateTimeSinceActivation(tabStats) {
        if (!tabStats.lastActivated) return 0;
        return Math.floor((Date.now() - tabStats.lastActivated) / (1000 * 60));
    }

    /**
     * Get memory usage for tabs (estimated based on tab count and activity)
     * @param {number} tabId - Tab ID
     * @returns {number} - Estimated memory usage in MB
     */
    async getEstimatedMemoryUsage(tabId) {
        try {
            // Chrome doesn't provide direct memory usage, so we estimate
            const tabStats = this.getTabStats(tabId);
            if (!tabStats) return 0;

            let baseMemory = 50; // Base memory per tab (50MB)

            // Add memory based on activation count (more active = more memory)
            baseMemory += (tabStats.activationCount || 0) * 10;

            // Add memory based on tab age (older tabs may use more)
            const age = this.calculateTabAge(tabStats);
            baseMemory += Math.min(age * 2, 100); // Cap at 100MB additional

            // Add memory based on URL type
            if (tabStats.url) {
                if (tabStats.url.includes('youtube.com') || tabStats.url.includes('netflix.com')) {
                    baseMemory += 100; // Video streaming uses more memory
                } else if (tabStats.url.includes('gmail.com') || tabStats.url.includes('outlook.com')) {
                    baseMemory += 30; // Email clients use moderate memory
                } else if (tabStats.url.includes('github.com') || tabStats.url.includes('stackoverflow.com')) {
                    baseMemory += 40; // Development sites use moderate memory
                }
            }

            return Math.round(baseMemory);
        } catch (error) {
            console.error('Error estimating memory usage:', error);
            return 50; // Default estimate
        }
    }

    /**
     * Get comprehensive tab analysis
     * @param {number} tabId - Tab ID
     * @returns {Object} - Comprehensive tab analysis
     */
    async getTabAnalysis(tabId) {
        const stats = this.getTabStats(tabId);
        if (!stats) return null;

        const memoryUsage = await this.getEstimatedMemoryUsage(tabId);
        const age = this.calculateTabAge(stats);
        const timeSinceActivation = this.calculateTimeSinceActivation(stats);

        return {
            ...stats,
            memoryUsage,
            ageMinutes: age,
            timeSinceActivationMinutes: timeSinceActivation,
            isStale: timeSinceActivation > 30, // Stale if not used in 30 minutes
            isOld: age > 120, // Old if created more than 2 hours ago
            isMemoryIntensive: memoryUsage > 150, // Memory intensive if > 150MB
            priority: this.calculateTabPriority(stats, memoryUsage, age, timeSinceActivation)
        };
    }

    /**
     * Calculate tab priority based on usage patterns
     * @param {Object} stats - Tab statistics
     * @param {number} memoryUsage - Memory usage
     * @param {number} age - Tab age
     * @param {number} timeSinceActivation - Time since last activation
     * @returns {string} - Priority level (high, medium, low)
     */
    calculateTabPriority(stats, memoryUsage, age, timeSinceActivation) {
        let score = 0;

        // Recent activation increases priority
        if (timeSinceActivation < 5) score += 3;
        else if (timeSinceActivation < 15) score += 2;
        else if (timeSinceActivation < 30) score += 1;

        // High activation count increases priority
        const activationCount = stats.activationCount || 0;
        if (activationCount > 10) score += 2;
        else if (activationCount > 5) score += 1;

        // Active tab gets priority
        if (stats.active) score += 2;

        // Memory intensive tabs get lower priority
        if (memoryUsage > 200) score -= 2;
        else if (memoryUsage > 150) score -= 1;

        // Very old tabs get lower priority
        if (age > 480) score -= 2; // 8 hours
        else if (age > 240) score -= 1; // 4 hours

        if (score >= 3) return 'high';
        if (score >= 1) return 'medium';
        return 'low';
    }

    /**
     * Get summary statistics for all tabs
     * @returns {Object} - Summary statistics
     */
    async getSummaryStats() {
        const allStats = this.getAllTabStats();
        const totalTabs = allStats.length;

        let totalMemory = 0;
        let staleTabs = 0;
        let oldTabs = 0;
        let memoryIntensiveTabs = 0;
        let highPriorityTabs = 0;

        for (const stats of allStats) {
            const analysis = await this.getTabAnalysis(stats.tabId);
            if (analysis) {
                totalMemory += analysis.memoryUsage;
                if (analysis.isStale) staleTabs++;
                if (analysis.isOld) oldTabs++;
                if (analysis.isMemoryIntensive) memoryIntensiveTabs++;
                if (analysis.priority === 'high') highPriorityTabs++;
            }
        }

        return {
            totalTabs,
            totalMemoryMB: Math.round(totalMemory),
            averageMemoryMB: totalTabs > 0 ? Math.round(totalMemory / totalTabs) : 0,
            staleTabs,
            oldTabs,
            memoryIntensiveTabs,
            highPriorityTabs,
            lowPriorityTabs: totalTabs - highPriorityTabs,
            uptimeMinutes: Math.floor((Date.now() - this.startTime) / (1000 * 60))
        };
    }

    /**
     * Save statistics to storage
     */
    async saveStats() {
        try {
            const statsArray = Array.from(this.stats.entries());
            await chrome.storage.local.set({ tabStats: statsArray });
        } catch (error) {
            console.error('Error saving tab stats:', error);
        }
    }

    /**
     * Load statistics from storage
     */
    async loadStats() {
        try {
            const result = await chrome.storage.local.get(['tabStats']);
            if (result.tabStats) {
                this.stats = new Map(result.tabStats);
            }
        } catch (error) {
            console.error('Error loading tab stats:', error);
        }
    }

    /**
     * Clear all statistics
     */
    async clearStats() {
        this.stats.clear();
        await chrome.storage.local.remove(['tabStats']);
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TabStatsManager;
} else if (typeof window !== 'undefined') {
    window.TabStatsManager = TabStatsManager;
}
