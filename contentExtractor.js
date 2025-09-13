/**
 * Content Extractor
 * Extracts text content from web pages for mood analysis
 */

class ContentExtractor {
    constructor() {
        this.extractionScript = `
      (function() {
        // Get text content from various page elements
        const textElements = [
          'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
          'p', 'span', 'div', 'article', 'section',
          'meta[name="description"]',
          'meta[property="og:description"]',
          'meta[name="keywords"]',
          'title'
        ];
        
        let extractedText = '';
        
        textElements.forEach(selector => {
          const elements = document.querySelectorAll(selector);
          elements.forEach(element => {
            if (element.content) {
              // For meta tags
              extractedText += ' ' + element.content;
            } else if (element.textContent) {
              // For regular elements
              extractedText += ' ' + element.textContent;
            }
          });
        });
        
        // Clean up the text
        return extractedText
          .replace(/\\s+/g, ' ')
          .replace(/[^a-zA-Z0-9\\s]/g, ' ')
          .trim()
          .substring(0, 2000); // Limit to 2000 characters
      })();
    `;
    }

    /**
     * Extract content from a tab
     * @param {number} tabId - Tab ID to extract content from
     * @returns {Promise<string>} - Extracted text content
     */
    async extractTabContent(tabId) {
        try {
            // Check if we can inject scripts into this tab
            const tab = await chrome.tabs.get(tabId);

            // Skip special pages that can't be scripted
            if (this.isSpecialPage(tab.url)) {
                return '';
            }

            const results = await chrome.scripting.executeScript({
                target: { tabId: tabId },
                func: () => {
                    // Inline function to avoid CSP issues
                    const textElements = [
                        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
                        'p', 'span', 'div', 'article', 'section',
                        'meta[name="description"]',
                        'meta[property="og:description"]',
                        'meta[name="keywords"]',
                        'title'
                    ];

                    let extractedText = '';

                    textElements.forEach(selector => {
                        const elements = document.querySelectorAll(selector);
                        elements.forEach(element => {
                            if (element.content) {
                                extractedText += ' ' + element.content;
                            } else if (element.textContent) {
                                extractedText += ' ' + element.textContent;
                            }
                        });
                    });

                    return extractedText
                        .replace(/\\s+/g, ' ')
                        .replace(/[^a-zA-Z0-9\\s]/g, ' ')
                        .trim()
                        .substring(0, 2000);
                }
            });

            return results[0]?.result || '';
        } catch (error) {
            console.warn(`Could not extract content from tab ${tabId}:`, error);
            return '';
        }
    }

    /**
     * Check if URL is a special page that can't be scripted
     * @param {string} url - URL to check
     * @returns {boolean} - True if special page
     */
    isSpecialPage(url) {
        const specialPages = [
            'chrome://',
            'chrome-extension://',
            'moz-extension://',
            'edge://',
            'about:',
            'data:',
            'file://'
        ];

        return specialPages.some(prefix => url.startsWith(prefix));
    }

    /**
     * Get basic tab info without content extraction
     * @param {Object} tab - Chrome tab object
     * @returns {Object} - Basic tab data
     */
    getBasicTabData(tab) {
        return {
            id: tab.id,
            title: tab.title || '',
            url: tab.url || '',
            content: '', // Will be filled by extraction if possible
            favIconUrl: tab.favIconUrl || ''
        };
    }

    /**
     * Extract content from multiple tabs with error handling
     * @param {Array} tabs - Array of tab objects
     * @returns {Promise<Array>} - Array of tab data with extracted content
     */
    async extractMultipleTabs(tabs) {
        const tabDataPromises = tabs.map(async (tab) => {
            const basicData = this.getBasicTabData(tab);

            try {
                const content = await this.extractTabContent(tab.id);
                return {
                    ...basicData,
                    content
                };
            } catch (error) {
                console.warn(`Failed to extract content from tab ${tab.id}:`, error);
                return basicData;
            }
        });

        return Promise.all(tabDataPromises);
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ContentExtractor;
} else if (typeof window !== 'undefined') {
    window.ContentExtractor = ContentExtractor;
}
