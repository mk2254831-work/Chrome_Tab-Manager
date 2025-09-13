# 🎭 Tab Mood Sorter

A Chrome extension that automatically analyzes your open tabs and groups them by mood using AI-powered classification.

## Features

- **Smart Tab Analysis**: Analyzes tab titles, URLs, and page content to determine mood
- **Mood Classification**: Categorizes tabs into 7 general moods:
  - 💼 **Work** (Green) - Professional, productivity-focused tabs
  - 🎬 **Entertainment** (Purple) - Movies, music, streaming, fun content
  - 📰 **News** (Red) - News sites, breaking news, current events
  - 🛒 **Shopping** (Orange) - E-commerce, deals, product reviews
  - 👥 **Social** (Blue) - Social media, messaging, community sites
  - 🎓 **Education** (Teal) - Learning, courses, tutorials, academic content
  - 🎮 **Gaming** (Yellow) - Games, gaming platforms, esports
- **Automatic Grouping**: Uses Chrome Tab Groups API to organize tabs with custom colors
- **Real-time Stats**: Shows breakdown of tab counts by mood
- **Tab Statistics**: Tracks tab usage patterns, memory consumption, and age
- **Content Extraction**: Extracts text content from web pages for better analysis
- **Advanced Analytics**: Detailed statistics including stale tabs, memory usage, and priority levels

## Installation

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked" and select the extension folder
5. The Tab Mood Sorter icon will appear in your toolbar

## Usage

1. **Click the extension icon** to open the popup
2. **View current stats** - See how many tabs you have and their mood breakdown
3. **Check tab statistics** - View memory usage, stale tabs, and uptime information
4. **Click "Re-Sort Tabs by Mood"** to analyze and group all your open tabs
5. **Use "Refresh Stats"** to update the mood analysis without regrouping
6. **Use "View Detailed Stats"** to see comprehensive tab analytics
7. **Use "Clear Groups"** to remove all tab groups

## How It Works

### Mood Detection Algorithm

The extension uses a keyword-based classifier with the following logic:

- **Work**: Detects keywords like "email", "docs", "research", "tutorial", "stackoverflow", "github", "slack", etc.
- **Chill**: Identifies "music", "blog", "recipes", "meditation", "netflix", "youtube", etc.
- **Stress**: Recognizes "news", "deadline", "breaking", "urgent", "crisis", "error", etc.
- **Hype**: Finds "gaming", "sports", "trailer", "concert", "tournament", "epic", etc.

### Content Analysis

1. **Tab Information**: Extracts title and URL from all open tabs
2. **Page Content**: Uses Chrome scripting API to extract text from web pages
3. **Keyword Matching**: Analyzes combined text against mood-specific keyword lists
4. **Scoring System**: Assigns scores based on keyword matches and URL patterns
5. **Classification**: Selects the mood with the highest confidence score

### Technical Architecture

- **Manifest V3**: Modern Chrome extension architecture
- **Service Worker**: Background script for tab processing
- **Content Scripting**: Safe content extraction from web pages
- **Tab Groups API**: Native Chrome tab organization
- **Modular Design**: Easy to extend with ML models

## Future Enhancements

The extension is designed to be easily extensible:

### Machine Learning Integration

Replace the keyword classifier with:
- **Hugging Face Models**: Sentiment analysis and text classification
- **OpenAI API**: GPT-based mood detection
- **Local Models**: TensorFlow.js for offline processing

### Additional Features

- **Custom Moods**: User-defined mood categories
- **Learning Mode**: Improve classification based on user feedback
- **Scheduled Analysis**: Automatic tab sorting at intervals
- **Mood History**: Track mood patterns over time
- **Smart Notifications**: Alert when stress tabs accumulate

## Development

### File Structure

```
├── manifest.json          # Extension configuration
├── background.js          # Service worker (main logic)
├── popup.html            # Extension popup UI
├── popup.js              # Popup interactions
├── moodClassifier.js     # Mood detection algorithm
├── contentExtractor.js   # Page content extraction
├── icons/                # Extension icons
└── README.md             # This file
```

### Adding ML Models

To integrate machine learning models, modify the `classifyWithML()` method in `moodClassifier.js`:

```javascript
async classifyWithML(tabData) {
  // Example: Hugging Face API integration
  const response = await fetch('https://api.huggingface.co/models/sentiment-analysis', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer YOUR_API_KEY',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      inputs: tabData.content
    })
  });
  
  const result = await response.json();
  return this.mapMLResultToMood(result);
}
```

### Customizing Moods

Edit the `moods` object in `moodClassifier.js` to add or modify mood categories:

```javascript
const moods = {
  WORK: {
    name: 'Work',
    color: 'green',
    keywords: ['email', 'docs', 'research', ...]
  },
  // Add new moods here
  CREATIVE: {
    name: 'Creative',
    color: 'purple', 
    keywords: ['design', 'art', 'creative', ...]
  }
};
```

## Permissions

The extension requires these permissions:
- `tabs`: Access to tab information
- `tabGroups`: Create and manage tab groups
- `scripting`: Extract content from web pages
- `storage`: Save user preferences
- `<all_urls>`: Analyze content from any website

## Privacy

- **Local Processing**: All analysis happens locally in your browser
- **No Data Collection**: Tab content is not sent to external servers
- **Minimal Storage**: Only stores basic preferences locally

## Troubleshooting

### Extension Not Working
- Check that all required permissions are granted
- Reload the extension in `chrome://extensions/`
- Check browser console for error messages

### Tabs Not Grouping
- Ensure you have tabs open in the current window
- Some special pages (chrome://, extensions://) cannot be grouped
- Try refreshing the extension popup

### Incorrect Mood Detection
- The keyword-based system works best with English content
- Add more keywords to `moodClassifier.js` for better accuracy
- Consider integrating ML models for improved classification

## License

MIT License - feel free to modify and distribute.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and feature requests, please create an issue in the repository.
