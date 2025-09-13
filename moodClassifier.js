/**
 * Tab Mood Classifier
 * Analyzes tab content and assigns mood labels
 * Designed to be modular for easy ML model integration
 */

class MoodClassifier {
    constructor() {
        this.moods = {
            WORK: {
                name: 'Work',
                color: 'green',
                keywords: [
                    'email', 'docs', 'research', 'tutorial', 'stackoverflow', 'github',
                    'linkedin', 'meeting', 'calendar', 'slack', 'zoom', 'teams',
                    'documentation', 'code', 'programming', 'development', 'project',
                    'task', 'deadline', 'work', 'business', 'office', 'productivity',
                    'spreadsheet', 'presentation', 'report', 'analysis', 'jira',
                    'confluence', 'notion', 'trello', 'asana', 'figma', 'sketch'
                ],
                weight: 1.0
            },
            ENTERTAINMENT: {
                name: 'Entertainment',
                color: 'purple',
                keywords: [
                    'youtube', 'netflix', 'hulu', 'disney', 'prime', 'streaming',
                    'movie', 'tv', 'show', 'series', 'episode', 'trailer', 'review',
                    'entertainment', 'fun', 'comedy', 'drama', 'action', 'thriller',
                    'horror', 'romance', 'documentary', 'podcast', 'music', 'spotify',
                    'soundcloud', 'bandcamp', 'radio', 'concert', 'festival'
                ],
                weight: 1.0
            },
            NEWS: {
                name: 'News',
                color: 'red',
                keywords: [
                    'news', 'breaking', 'cnn', 'bbc', 'reuters', 'ap', 'guardian',
                    'nytimes', 'washington', 'politics', 'election', 'government',
                    'world', 'local', 'national', 'international', 'headlines',
                    'alert', 'urgent', 'crisis', 'emergency', 'developing'
                ],
                weight: 1.0
            },
            SHOPPING: {
                name: 'Shopping',
                color: 'orange',
                keywords: [
                    'amazon', 'ebay', 'shop', 'store', 'buy', 'purchase', 'cart',
                    'checkout', 'deal', 'sale', 'discount', 'coupon', 'price',
                    'product', 'review', 'rating', 'shipping', 'delivery',
                    'marketplace', 'retail', 'fashion', 'clothing', 'electronics'
                ],
                weight: 1.0
            },
            SOCIAL: {
                name: 'Social',
                color: 'blue',
                keywords: [
                    'facebook', 'twitter', 'instagram', 'tiktok', 'snapchat',
                    'reddit', 'discord', 'telegram', 'whatsapp', 'messenger',
                    'social', 'chat', 'message', 'post', 'share', 'like',
                    'follow', 'friend', 'community', 'group', 'forum'
                ],
                weight: 1.0
            },
            EDUCATION: {
                name: 'Education',
                color: 'teal',
                keywords: [
                    'course', 'learn', 'tutorial', 'education', 'school', 'university',
                    'college', 'student', 'study', 'exam', 'test', 'quiz', 'lesson',
                    'coursera', 'udemy', 'khan', 'academy', 'skill', 'training',
                    'certification', 'degree', 'academic', 'research', 'paper'
                ],
                weight: 1.0
            },
            GAMING: {
                name: 'Gaming',
                color: 'yellow',
                keywords: [
                    'game', 'gaming', 'steam', 'epic', 'origin', 'uplay', 'battle',
                    'twitch', 'stream', 'tournament', 'match', 'league', 'esports',
                    'rpg', 'fps', 'mmo', 'strategy', 'puzzle', 'action', 'adventure',
                    'multiplayer', 'singleplayer', 'console', 'pc', 'mobile'
                ],
                weight: 1.0
            }
        };
    }

    /**
     * Analyze tab content and return mood classification
     * @param {Object} tabData - {title, url, content}
     * @returns {Object} - {mood, confidence, score}
     */
    async classify(tabData) {
        const { title, url, content } = tabData;

        // Combine all text for analysis
        const textToAnalyze = `${title} ${url} ${content || ''}`.toLowerCase();

        // Calculate scores for each mood
        const scores = {};

        for (const [moodKey, moodData] of Object.entries(this.moods)) {
            scores[moodKey] = this.calculateMoodScore(textToAnalyze, moodData.keywords, moodKey);
        }

        // Find the mood with highest score
        const bestMatch = Object.entries(scores).reduce((best, [mood, score]) => {
            return score > best.score ? { mood, score } : best;
        }, { mood: 'WORK', score: 0 });

        const confidence = Math.min(bestMatch.score / 10, 1); // Normalize confidence

        return {
            mood: bestMatch.mood,
            confidence: confidence,
            score: bestMatch.score,
            moodData: this.moods[bestMatch.mood],
            allScores: scores
        };
    }

    /**
     * Calculate mood score based on keyword matches with improved algorithm
     * @param {string} text - Text to analyze
     * @param {Array} keywords - Keywords for this mood
     * @param {string} moodKey - Mood key for context
     * @returns {number} - Score for this mood
     */
    calculateMoodScore(text, keywords, moodKey) {
        let score = 0;

        // Split text into words for better matching
        const words = text.toLowerCase().split(/\s+/);
        const wordSet = new Set(words);

        for (const keyword of keywords) {
            const keywordLower = keyword.toLowerCase();

            // Exact word match (higher weight)
            if (wordSet.has(keywordLower)) {
                score += 3 * (keyword.length > 5 ? 2 : 1);
            }

            // Partial match in words (medium weight)
            const partialMatches = words.filter(word => word.includes(keywordLower));
            score += partialMatches.length * 2;

            // Substring match (lower weight)
            const substringMatches = (text.match(new RegExp(keywordLower, 'gi')) || []).length;
            score += substringMatches;
        }

        // Bonus for URL domain patterns
        const urlBonus = this.getUrlBonus(text, moodKey);
        score += urlBonus;

        // Title bonus (titles are more important)
        const titleBonus = this.getTitleBonus(text, keywords);
        score += titleBonus;

        return score;
    }

    /**
     * Get bonus score based on URL patterns
     * @param {string} text - Text containing URL
     * @param {string} moodKey - Current mood being analyzed
     * @returns {number} - Bonus score
     */
    getUrlBonus(text, moodKey) {
        const domainPatterns = {
            WORK: [
                'github.com', 'stackoverflow.com', 'linkedin.com', 'docs.google.com',
                'slack.com', 'zoom.us', 'teams.microsoft.com', 'jira.', 'confluence.',
                'notion.so', 'trello.com', 'asana.com', 'figma.com'
            ],
            ENTERTAINMENT: [
                'youtube.com', 'netflix.com', 'hulu.com', 'disney.com', 'spotify.com',
                'soundcloud.com', 'bandcamp.com', 'twitch.tv', 'vimeo.com'
            ],
            NEWS: [
                'cnn.com', 'bbc.com', 'reuters.com', 'nytimes.com', 'guardian.com',
                'washingtonpost.com', 'npr.org', 'news.', 'breaking'
            ],
            SHOPPING: [
                'amazon.com', 'ebay.com', 'shopify.', 'etsy.com', 'target.com',
                'walmart.com', 'bestbuy.com', 'shop.', 'store.'
            ],
            SOCIAL: [
                'facebook.com', 'twitter.com', 'instagram.com', 'tiktok.com',
                'snapchat.com', 'reddit.com', 'discord.com', 'telegram.org'
            ],
            EDUCATION: [
                'coursera.org', 'udemy.com', 'khanacademy.org', 'edx.org',
                'coursera.', 'udemy.', 'khan.', 'university.', 'edu.'
            ],
            GAMING: [
                'steam.com', 'epicgames.com', 'origin.com', 'uplay.com',
                'battle.net', 'twitch.tv', 'gog.com', 'itch.io'
            ]
        };

        let bonus = 0;
        const patterns = domainPatterns[moodKey] || [];

        for (const pattern of patterns) {
            if (text.includes(pattern)) {
                bonus += 5; // Higher bonus for domain matches
            }
        }

        return bonus;
    }

    /**
     * Get bonus score based on title content
     * @param {string} text - Text containing title
     * @param {Array} keywords - Keywords for this mood
     * @returns {number} - Bonus score
     */
    getTitleBonus(text, keywords) {
        // Extract title from text (assume it's the first part before URL)
        const titleMatch = text.match(/^([^http]+)/);
        if (!titleMatch) return 0;

        const title = titleMatch[1].toLowerCase();
        let bonus = 0;

        for (const keyword of keywords) {
            if (title.includes(keyword.toLowerCase())) {
                bonus += 2; // Title matches are important
            }
        }

        return bonus;
    }

    /**
     * Get mood configuration
     * @param {string} moodKey - Mood key (WORK, CHILL, etc.)
     * @returns {Object} - Mood configuration
     */
    getMoodConfig(moodKey) {
        return this.moods[moodKey] || this.moods.WORK;
    }

    /**
     * Get all available moods
     * @returns {Array} - Array of mood configurations
     */
    getAllMoods() {
        return Object.entries(this.moods).map(([key, config]) => ({
            key,
            ...config
        }));
    }

    /**
     * Hook for future ML model integration
     * @param {Object} tabData - Tab data for ML analysis
     * @returns {Object} - ML classification result
     */
    async classifyWithML(tabData) {
        // Placeholder for future ML model integration
        // This could integrate with Hugging Face, OpenAI, or local models

        try {
            // Example: Could call external API here
            // const response = await fetch('https://api.huggingface.co/models/...', {
            //   method: 'POST',
            //   headers: { 'Authorization': 'Bearer YOUR_API_KEY' },
            //   body: JSON.stringify({ inputs: tabData.content })
            // });
            // return await response.json();

            console.log('ML classification not implemented yet, falling back to keyword matching');
            return await this.classify(tabData);
        } catch (error) {
            console.error('ML classification failed, using keyword fallback:', error);
            return await this.classify(tabData);
        }
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MoodClassifier;
} else if (typeof window !== 'undefined') {
    window.MoodClassifier = MoodClassifier;
}
