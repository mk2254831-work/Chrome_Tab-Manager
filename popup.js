/**
 * Tab Mood Sorter - Popup UI Script
 * Handles user interface interactions and communicates with background script
 */

class PopupUI {
    constructor() {
        this.elements = {
            totalTabs: document.getElementById('totalTabs'),
            workCount: document.getElementById('workCount'),
            entertainmentCount: document.getElementById('entertainmentCount'),
            newsCount: document.getElementById('newsCount'),
            shoppingCount: document.getElementById('shoppingCount'),
            socialCount: document.getElementById('socialCount'),
            educationCount: document.getElementById('educationCount'),
            gamingCount: document.getElementById('gamingCount'),
            moodBreakdown: document.getElementById('moodBreakdown'),
            analyzeBtn: document.getElementById('analyzeBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            clearBtn: document.getElementById('clearBtn'),
            detailedStatsBtn: document.getElementById('detailedStatsBtn'),
            loading: document.getElementById('loading'),
            errorMessage: document.getElementById('errorMessage'),
            successMessage: document.getElementById('successMessage'),
            actions: document.getElementById('actions'),
            // Statistics elements
            totalMemory: document.getElementById('totalMemory'),
            staleTabs: document.getElementById('staleTabs'),
            oldTabs: document.getElementById('oldTabs'),
            uptime: document.getElementById('uptime'),
            // Summary statistics elements
            memoryIntensiveTabs: document.getElementById('memoryIntensiveTabs'),
            highPriorityTabs: document.getElementById('highPriorityTabs'),
            averageMemory: document.getElementById('averageMemory'),
            refreshStatsBtn: document.getElementById('refreshStatsBtn')
        };

        this.setupEventListeners();
        this.loadInitialStats();
    }

    setupEventListeners() {
        this.elements.analyzeBtn.addEventListener('click', () => this.analyzeAndGroupTabs());
        this.elements.refreshBtn.addEventListener('click', () => this.refreshStats());
        this.elements.clearBtn.addEventListener('click', () => this.clearGroups());
        this.elements.detailedStatsBtn.addEventListener('click', () => this.showDetailedStats());
        this.elements.refreshStatsBtn.addEventListener('click', () => this.refreshStatistics());
    }

    /**
     * Load initial tab statistics
     */
    async loadInitialStats() {
        try {
            this.showLoading('Loading tab stats...');

            // Try detailed stats first
            let response = await this.sendMessage({ action: 'getDetailedTabStats' });

            if (response.success && response.data && response.data.summaryStats) {
                this.updateStatsDisplay(response.data);
                this.updateStatisticsDisplay(response.data);
                this.hideLoading();
            } else {
                // Fallback to basic stats if detailed stats fail
                console.log('Detailed stats failed, falling back to basic stats:', response);
                response = await this.sendMessage({ action: 'getTabStats' });

                if (response.success) {
                    this.updateStatsDisplay(response.data);
                    // Set default values for statistics display
                    this.updateStatisticsDisplay({
                        summaryStats: {
                            totalMemoryMB: 0,
                            staleTabs: 0,
                            oldTabs: 0,
                            uptimeMinutes: 0,
                            memoryIntensiveTabs: 0,
                            highPriorityTabs: 0,
                            averageMemoryMB: 0
                        }
                    });
                    this.hideLoading();
                } else {
                    this.showError(response.error || 'Failed to load stats');
                }
            }
        } catch (error) {
            console.error('Error loading initial stats:', error);
            this.showError('Failed to connect to extension');
            this.hideLoading();
        }
    }

    /**
     * Analyze tabs and group them by mood
     */
    async analyzeAndGroupTabs() {
        try {
            this.showLoading('Analyzing tabs and creating groups...');
            this.disableButtons(true);

            const response = await this.sendMessage({ action: 'analyzeAndGroupTabs' });

            if (response.success) {
                this.updateStatsDisplay(response.data);
                this.showSuccess(`Successfully grouped ${response.data.totalTabs} tabs into ${Object.keys(response.data.moodStats).length} mood categories!`);

                // Add some visual feedback
                this.animateStatsUpdate();
            } else {
                this.showError(response.error || 'Failed to analyze tabs');
            }
        } catch (error) {
            console.error('Error analyzing tabs:', error);
            this.showError('Failed to analyze tabs. Please try again.');
        } finally {
            this.hideLoading();
            this.disableButtons(false);
        }
    }

    /**
     * Refresh tab statistics without grouping
     */
    async refreshStats() {
        try {
            this.showLoading('Refreshing stats...');
            this.disableButtons(true);

            const response = await this.sendMessage({ action: 'getTabStats' });

            if (response.success) {
                this.updateStatsDisplay(response.data);
                this.showSuccess('Stats refreshed!');
            } else {
                this.showError(response.error || 'Failed to refresh stats');
            }
        } catch (error) {
            console.error('Error refreshing stats:', error);
            this.showError('Failed to refresh stats');
        } finally {
            this.hideLoading();
            this.disableButtons(false);
        }
    }

    /**
     * Clear all tab groups
     */
    async clearGroups() {
        if (!confirm('Are you sure you want to clear all tab groups?')) {
            return;
        }

        try {
            this.showLoading('Clearing groups...');
            this.disableButtons(true);

            const response = await this.sendMessage({ action: 'clearGroups' });

            if (response.success) {
                this.showSuccess('All tab groups cleared!');
                // Refresh stats after clearing
                await this.refreshStats();
            } else {
                this.showError(response.error || 'Failed to clear groups');
            }
        } catch (error) {
            console.error('Error clearing groups:', error);
            this.showError('Failed to clear groups');
        } finally {
            this.hideLoading();
            this.disableButtons(false);
        }
    }

    /**
     * Update the statistics display
     */
    updateStatsDisplay(data) {
        const { totalTabs, moodStats } = data;

        // Update total tabs
        this.elements.totalTabs.textContent = totalTabs;

        // Update mood counts
        const moodCounts = {
            WORK: 0,
            ENTERTAINMENT: 0,
            NEWS: 0,
            SHOPPING: 0,
            SOCIAL: 0,
            EDUCATION: 0,
            GAMING: 0
        };

        if (moodStats) {
            Object.entries(moodStats).forEach(([mood, stats]) => {
                moodCounts[mood] = stats.count;
            });
        }

        this.elements.workCount.textContent = moodCounts.WORK;
        this.elements.entertainmentCount.textContent = moodCounts.ENTERTAINMENT;
        this.elements.newsCount.textContent = moodCounts.NEWS;
        this.elements.shoppingCount.textContent = moodCounts.SHOPPING;
        this.elements.socialCount.textContent = moodCounts.SOCIAL;
        this.elements.educationCount.textContent = moodCounts.EDUCATION;
        this.elements.gamingCount.textContent = moodCounts.GAMING;

        // Update mood item visibility based on counts
        this.updateMoodItemVisibility(moodCounts);
    }

    /**
     * Update mood item visibility and styling
     */
    updateMoodItemVisibility(moodCounts) {
        const moodItems = this.elements.moodBreakdown.children;

        Array.from(moodItems).forEach((item, index) => {
            const moodKeys = ['WORK', 'ENTERTAINMENT', 'NEWS', 'SHOPPING', 'SOCIAL', 'EDUCATION', 'GAMING'];
            const moodKey = moodKeys[index];
            const count = moodCounts[moodKey];

            if (count === 0) {
                item.style.opacity = '0.4';
            } else {
                item.style.opacity = '1';
            }
        });
    }

    /**
     * Update statistics display
     */
    updateStatisticsDisplay(data) {
        const { summaryStats } = data;

        if (summaryStats) {
            // Main statistics
            this.elements.totalMemory.textContent = `${summaryStats.totalMemoryMB}MB`;
            this.elements.staleTabs.textContent = summaryStats.staleTabs;
            this.elements.oldTabs.textContent = summaryStats.oldTabs;
            this.elements.uptime.textContent = this.formatUptime(summaryStats.uptimeMinutes);

            // Summary statistics
            this.elements.memoryIntensiveTabs.textContent = summaryStats.memoryIntensiveTabs;
            this.elements.highPriorityTabs.textContent = summaryStats.highPriorityTabs;
            this.elements.averageMemory.textContent = `${summaryStats.averageMemoryMB}MB`;

            // Add visual indicators for warnings
            this.updateStatWarnings(summaryStats);
        }
    }

    /**
     * Update visual warnings for problematic statistics
     */
    updateStatWarnings(summaryStats) {
        // Memory warning
        if (summaryStats.totalMemoryMB > 1000) {
            this.elements.totalMemory.style.color = '#ef4444';
            this.elements.totalMemory.title = 'High memory usage detected!';
        } else if (summaryStats.totalMemoryMB > 500) {
            this.elements.totalMemory.style.color = '#f59e0b';
            this.elements.totalMemory.title = 'Moderate memory usage';
        } else {
            this.elements.totalMemory.style.color = '#10b981';
            this.elements.totalMemory.title = 'Normal memory usage';
        }

        // Stale tabs warning
        if (summaryStats.staleTabs > 5) {
            this.elements.staleTabs.style.color = '#ef4444';
            this.elements.staleTabs.title = 'Many stale tabs - consider closing some';
        } else if (summaryStats.staleTabs > 2) {
            this.elements.staleTabs.style.color = '#f59e0b';
            this.elements.staleTabs.title = 'Some stale tabs detected';
        } else {
            this.elements.staleTabs.style.color = '#10b981';
            this.elements.staleTabs.title = 'Few stale tabs';
        }

        // Old tabs warning
        if (summaryStats.oldTabs > 10) {
            this.elements.oldTabs.style.color = '#ef4444';
            this.elements.oldTabs.title = 'Many old tabs - consider cleanup';
        } else if (summaryStats.oldTabs > 5) {
            this.elements.oldTabs.style.color = '#f59e0b';
            this.elements.oldTabs.title = 'Some old tabs detected';
        } else {
            this.elements.oldTabs.style.color = '#10b981';
            this.elements.oldTabs.title = 'Few old tabs';
        }
    }

    /**
     * Format uptime in minutes to human readable format
     */
    formatUptime(minutes) {
        if (minutes < 60) {
            return `${minutes}m`;
        } else if (minutes < 1440) {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
        } else {
            const days = Math.floor(minutes / 1440);
            const remainingHours = Math.floor((minutes % 1440) / 60);
            return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
        }
    }

    /**
     * Refresh statistics specifically
     */
    async refreshStatistics() {
        try {
            this.showLoading('Refreshing statistics...');
            this.disableButtons(true);

            const response = await this.sendMessage({ action: 'getDetailedTabStats' });

            if (response.success && response.data && response.data.summaryStats) {
                this.updateStatisticsDisplay(response.data);
                this.showSuccess('Statistics refreshed!');
            } else {
                // Try basic stats as fallback
                const basicResponse = await this.sendMessage({ action: 'getTabStats' });
                if (basicResponse.success) {
                    this.updateStatisticsDisplay({
                        summaryStats: {
                            totalMemoryMB: 0,
                            staleTabs: 0,
                            oldTabs: 0,
                            uptimeMinutes: 0,
                            memoryIntensiveTabs: 0,
                            highPriorityTabs: 0,
                            averageMemoryMB: 0
                        }
                    });
                    this.showSuccess('Basic statistics loaded');
                } else {
                    this.showError('Failed to load statistics');
                }
            }
        } catch (error) {
            console.error('Error refreshing statistics:', error);
            this.showError('Failed to refresh statistics');
        } finally {
            this.hideLoading();
            this.disableButtons(false);
        }
    }

    /**
     * Show detailed statistics in a modal-like interface
     */
    async showDetailedStats() {
        try {
            this.showLoading('Loading detailed statistics...');

            const response = await this.sendMessage({ action: 'getDetailedTabStats' });

            if (response.success) {
                this.displayDetailedStats(response.data);
                this.hideLoading();
            } else {
                this.showError(response.error || 'Failed to load detailed stats');
            }
        } catch (error) {
            console.error('Error loading detailed stats:', error);
            this.showError('Failed to load detailed statistics');
            this.hideLoading();
        }
    }

    /**
     * Display detailed statistics in a formatted way
     */
    displayDetailedStats(data) {
        const { detailedTabs, summaryStats } = data;

        // Create a detailed stats display
        let statsText = `📊 TAB MOOD SORTER - DETAILED ANALYTICS\n`;
        statsText += `═══════════════════════════════════════\n\n`;

        // Overview Section
        statsText += `🔍 OVERVIEW:\n`;
        statsText += `• Total Tabs: ${summaryStats.totalTabs}\n`;
        statsText += `• Session Time: ${this.formatUptime(summaryStats.uptimeMinutes)}\n`;
        statsText += `• Total Memory Usage: ${summaryStats.totalMemoryMB}MB\n`;
        statsText += `• Average Memory per Tab: ${summaryStats.averageMemoryMB}MB\n\n`;

        // Performance Section
        statsText += `⚡ PERFORMANCE METRICS:\n`;
        statsText += `• Memory Intensive Tabs (>150MB): ${summaryStats.memoryIntensiveTabs}\n`;
        statsText += `• High Priority Tabs: ${summaryStats.highPriorityTabs}\n`;
        statsText += `• Low Priority Tabs: ${summaryStats.lowPriorityTabs}\n\n`;

        // Tab Health Section
        statsText += `🏥 TAB HEALTH:\n`;
        statsText += `• Stale Tabs (>30min inactive): ${summaryStats.staleTabs}\n`;
        statsText += `• Old Tabs (>2hrs open): ${summaryStats.oldTabs}\n`;
        statsText += `• Fresh Tabs (<30min): ${summaryStats.totalTabs - summaryStats.staleTabs}\n\n`;

        // Mood Breakdown Section
        statsText += `🎯 MOOD BREAKDOWN:\n`;
        Object.entries(data.moodStats).forEach(([mood, stats]) => {
            const percentage = ((stats.count / summaryStats.totalTabs) * 100).toFixed(1);
            statsText += `• ${stats.moodData.name}: ${stats.count} tabs (${percentage}%)\n`;
        });

        statsText += `\n💡 RECOMMENDATIONS:\n`;

        // Generate recommendations based on data
        if (summaryStats.totalMemoryMB > 1000) {
            statsText += `• Consider closing memory-intensive tabs (${summaryStats.memoryIntensiveTabs} detected)\n`;
        }
        if (summaryStats.staleTabs > 5) {
            statsText += `• Clean up stale tabs - ${summaryStats.staleTabs} haven't been used recently\n`;
        }
        if (summaryStats.oldTabs > 10) {
            statsText += `• Review old tabs - ${summaryStats.oldTabs} have been open for over 2 hours\n`;
        }
        if (summaryStats.totalTabs > 20) {
            statsText += `• You have many tabs open (${summaryStats.totalTabs}) - consider organizing them\n`;
        }

        if (summaryStats.totalMemoryMB <= 500 && summaryStats.staleTabs <= 2 && summaryStats.oldTabs <= 5) {
            statsText += `• Great job! Your tabs are well-organized and efficient 🎉\n`;
        }

        // Show in console for now (could be expanded to a proper modal)
        console.log(statsText);
        this.showSuccess('📊 Detailed analytics logged to console. Open browser dev tools (F12) to view.');
    }

    /**
     * Animate stats update
     */
    animateStatsUpdate() {
        const counts = [
            this.elements.workCount,
            this.elements.entertainmentCount,
            this.elements.newsCount,
            this.elements.shoppingCount,
            this.elements.socialCount,
            this.elements.educationCount,
            this.elements.gamingCount
        ];

        counts.forEach(count => {
            count.style.transform = 'scale(1.2)';
            count.style.transition = 'transform 0.3s ease';

            setTimeout(() => {
                count.style.transform = 'scale(1)';
            }, 300);
        });
    }

    /**
     * Show loading state
     */
    showLoading(text = 'Processing...') {
        this.elements.loading.querySelector('.loading-text').textContent = text;
        this.elements.loading.classList.add('show');
        this.elements.actions.style.display = 'none';
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        this.elements.loading.classList.remove('show');
        this.elements.actions.style.display = 'flex';
    }

    /**
     * Show error message
     */
    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.classList.add('show');

        // Hide success message if showing
        this.elements.successMessage.classList.remove('show');

        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.elements.errorMessage.classList.remove('show');
        }, 5000);
    }

    /**
     * Show success message
     */
    showSuccess(message) {
        this.elements.successMessage.textContent = message;
        this.elements.successMessage.classList.add('show');

        // Hide error message if showing
        this.elements.errorMessage.classList.remove('show');

        // Auto-hide after 3 seconds
        setTimeout(() => {
            this.elements.successMessage.classList.remove('show');
        }, 3000);
    }

    /**
     * Disable/enable buttons
     */
    disableButtons(disabled) {
        this.elements.analyzeBtn.disabled = disabled;
        this.elements.refreshBtn.disabled = disabled;
        this.elements.clearBtn.disabled = disabled;
    }

    /**
     * Send message to background script
     */
    sendMessage(message) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                } else {
                    resolve(response);
                }
            });
        });
    }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PopupUI();
});
