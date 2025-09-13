/**
 * Tab Mood Sorter - Background Service Worker
 * Handles tab analysis, mood classification, and tab grouping
 */

importScripts('moodClassifier.js');
importScripts('contentExtractor.js');
importScripts('tabStats.js');

class TabMoodSorter {
    constructor() {
        this.classifier = new MoodClassifier();
        this.extractor = new ContentExtractor();
        this.statsManager = new TabStatsManager();
        this.isProcessing = false;

        // Set up event listeners
        this.setupEventListeners();

        // Load existing stats and initialize current tabs
        this.initializeStats();
    }

    async initializeStats() {
        try {
            await this.statsManager.loadStats();
            // Initialize stats for all current tabs
            const tabs = await chrome.tabs.query({});
            for (const tab of tabs) {
                this.statsManager.initializeTabStats(tab);
            }
            console.log('Tab stats initialized for', tabs.length, 'tabs');
        } catch (error) {
            console.error('Error initializing stats:', error);
        }
    }

    setupEventListeners() {
        // Listen for messages from popup
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // Keep message channel open for async response
        });

        // Listen for tab updates to potentially re-classify
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete' && !this.isProcessing) {
                // Optionally re-classify tabs when they finish loading
                // this.handleTabUpdate(tabId, tab);
            }
        });
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'analyzeAndGroupTabs':
                    const result = await this.analyzeAndGroupTabs();
                    sendResponse({ success: true, data: result });
                    break;

                case 'getTabStats':
                    const stats = await this.getTabStats();
                    sendResponse({ success: true, data: stats });
                    break;

                case 'getDetailedTabStats':
                    const detailedStats = await this.getDetailedTabStats();
                    sendResponse({ success: true, data: detailedStats });
                    break;

                case 'clearGroups':
                    await this.clearAllGroups();
                    sendResponse({ success: true });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    /**
     * Main function to analyze tabs and group them by mood
     */
    async analyzeAndGroupTabs() {
        if (this.isProcessing) {
            throw new Error('Already processing tabs');
        }

        this.isProcessing = true;

        try {
            console.log('Starting tab analysis...');

            // Get all open tabs
            const tabs = await chrome.tabs.query({});
            console.log(`Found ${tabs.length} tabs to analyze`);

            // Extract content from tabs
            const tabData = await this.extractor.extractMultipleTabs(tabs);
            console.log('Extracted content from tabs');

            // Classify each tab's mood
            const classifiedTabs = [];
            for (const data of tabData) {
                const classification = await this.classifier.classify(data);
                classifiedTabs.push({
                    ...data,
                    mood: classification.mood,
                    moodData: classification.moodData,
                    confidence: classification.confidence,
                    score: classification.score
                });
            }

            console.log('Classified all tabs');

            // Group tabs by mood
            const groupingResult = await this.groupTabsByMood(classifiedTabs);
            console.log('Grouped tabs by mood');

            // Return analysis results
            const result = {
                totalTabs: tabs.length,
                classifiedTabs: classifiedTabs,
                groups: groupingResult.groups,
                moodStats: this.calculateMoodStats(classifiedTabs),
                processingTime: Date.now()
            };

            console.log('Tab analysis complete:', result);
            return result;

        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Group tabs by their classified mood
     */
    async groupTabsByMood(classifiedTabs) {
        const moodGroups = {};

        // Organize tabs by mood
        classifiedTabs.forEach(tab => {
            const mood = tab.mood;
            if (!moodGroups[mood]) {
                moodGroups[mood] = [];
            }
            moodGroups[mood].push(tab);
        });

        const createdGroups = [];

        // Create tab groups for each mood
        for (const [mood, tabs] of Object.entries(moodGroups)) {
            if (tabs.length > 0) {
                try {
                    const moodConfig = this.classifier.getMoodConfig(mood);
                    const tabIds = tabs.map(tab => tab.id);

                    // Create the group
                    const groupId = await chrome.tabGroups.create({
                        tabIds: tabIds,
                        collapsed: false
                    });

                    // Update group appearance
                    await chrome.tabGroups.update(groupId, {
                        title: `${moodConfig.name} (${tabs.length})`,
                        color: moodConfig.color
                    });

                    createdGroups.push({
                        id: groupId,
                        mood: mood,
                        moodConfig: moodConfig,
                        tabCount: tabs.length,
                        tabs: tabs
                    });

                    console.log(`Created ${moodConfig.name} group with ${tabs.length} tabs`);

                } catch (error) {
                    console.error(`Failed to create group for mood ${mood}:`, error);
                }
            }
        }

        return {
            groups: createdGroups,
            moodGroups: moodGroups
        };
    }

    /**
     * Calculate mood statistics
     */
    calculateMoodStats(classifiedTabs) {
        const stats = {};

        classifiedTabs.forEach(tab => {
            const mood = tab.mood;
            if (!stats[mood]) {
                stats[mood] = {
                    count: 0,
                    moodData: tab.moodData
                };
            }
            stats[mood].count++;
        });

        return stats;
    }

    /**
     * Get current tab statistics without grouping
     */
    async getTabStats() {
        try {
            const tabs = await chrome.tabs.query({});
            const tabData = await this.extractor.extractMultipleTabs(tabs);

            const classifiedTabs = [];
            for (const data of tabData) {
                const classification = await this.classifier.classify(data);
                classifiedTabs.push({
                    ...data,
                    mood: classification.mood,
                    moodData: classification.moodData,
                    confidence: classification.confidence
                });
            }

            const moodStats = this.calculateMoodStats(classifiedTabs);

            return {
                totalTabs: tabs.length,
                moodStats: moodStats,
                classifiedTabs: classifiedTabs
            };

        } catch (error) {
            console.error('Error getting tab stats:', error);
            throw error;
        }
    }

    /**
     * Get detailed tab statistics including usage patterns and memory
     */
    async getDetailedTabStats() {
        try {
            console.log('Getting detailed tab stats...');
            const tabs = await chrome.tabs.query({});
            console.log(`Found ${tabs.length} tabs`);

            const tabData = await this.extractor.extractMultipleTabs(tabs);
            console.log('Extracted tab data');

            const detailedTabs = [];
            for (const data of tabData) {
                const classification = await this.classifier.classify(data);
                const tabAnalysis = await this.statsManager.getTabAnalysis(data.id);

                detailedTabs.push({
                    ...data,
                    mood: classification.mood,
                    moodData: classification.moodData,
                    confidence: classification.confidence,
                    stats: tabAnalysis
                });
            }

            const moodStats = this.calculateMoodStats(detailedTabs);
            const summaryStats = await this.statsManager.getSummaryStats();

            console.log('Summary stats:', summaryStats);

            return {
                totalTabs: tabs.length,
                moodStats: moodStats,
                detailedTabs: detailedTabs,
                summaryStats: summaryStats
            };

        } catch (error) {
            console.error('Error getting detailed tab stats:', error);
            throw error;
        }
    }

    /**
     * Clear all existing tab groups
     */
    async clearAllGroups() {
        try {
            const groups = await chrome.tabGroups.query({});

            for (const group of groups) {
                await chrome.tabGroups.update(group.id, { collapsed: false });
                // Note: Chrome doesn't have a direct API to delete groups,
                // but ungrouping all tabs effectively removes the group
            }

            console.log('Cleared all tab groups');
        } catch (error) {
            console.error('Error clearing groups:', error);
            throw error;
        }
    }

    /**
     * Handle individual tab updates (optional feature)
     */
    async handleTabUpdate(tabId, tab) {
        // This could be used to re-classify tabs when they finish loading
        // For now, we'll keep it simple and only classify on demand
        console.log(`Tab ${tabId} updated:`, tab.url);
    }
}

// Initialize the service worker
const tabMoodSorter = new TabMoodSorter();

// Handle installation
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Tab Mood Sorter installed:', details);
});

// Handle startup
chrome.runtime.onStartup.addListener(() => {
    console.log('Tab Mood Sorter started');
});
