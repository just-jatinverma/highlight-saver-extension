# Website Highlight Saver - Chrome Extension

A Chrome extension (Manifest V3) that lets you save and manage text highlights from any webpage.

## Features

- **Save Highlights**: Select any text on a webpage and click the floating "Save Highlight" button
- **View Highlights**: Click the extension icon to see all saved highlights in a scrollable list
- **Delete Highlights**: Remove individual highlights or clear all at once
- **AI Summarization**: Generate summaries of your saved highlights using OpenAI API
- **Persistent Storage**: All highlights are saved locally using chrome.storage.local

## Folder Structure

```
highlight-saver-extension/
├── manifest.json          # Extension configuration (Manifest V3)
├── icons/
│   ├── icon16.png         # 16x16 icon
│   ├── icon48.png         # 48x48 icon
│   └── icon128.png        # 128x128 icon
├── content/
│   ├── content.js         # Content script for text selection
│   └── content.css        # Styles for floating popup
├── background/
│   └── background.js      # Service worker for storage & API calls
└── popup/
    ├── popup.html         # Popup UI
    ├── popup.css          # Popup styles
    └── popup.js           # Popup logic
```

## Setup Instructions

### 1. Create Extension Icons

Create three PNG icons for the extension (16x16, 48x48, 128x128 pixels). You can:

- Use any image editor to create simple highlighter/bookmark icons
- Download free icons from sites like [Flaticon](https://flaticon.com) or [Icons8](https://icons8.com)
- Use the following base64 placeholder (save as PNG files):

For quick testing, create a simple colored square icon or use an online icon generator.

### 2. Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `highlight-saver-extension` folder
5. The extension icon should appear in your toolbar

### 3. Using the Extension

1. **Save a highlight**:
   - Navigate to any webpage
   - Select some text
   - Click the "Save Highlight" button in the floating popup

2. **View highlights**:
   - Click the extension icon in the Chrome toolbar
   - See all saved highlights with their source URLs

3. **Delete highlights**:
   - Click "Delete" on any highlight item
   - Or click "Clear All" to remove everything

4. **Summarize highlights** (optional):
   - Click the "OpenAI API Key" dropdown in the popup
   - Enter your OpenAI API key and click "Save"
   - Click "Summarize" to generate an AI summary

## Configuration

### OpenAI API Key (Optional)

To use the Summarize feature:

1. Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Click the extension icon
3. Expand "OpenAI API Key (for Summarize)"
4. Paste your key and click "Save"

The API key is stored locally in `chrome.storage.local` and never sent anywhere except OpenAI's API.

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Storage**: `chrome.storage.local` for persistence
- **Content Scripts**: Injected on all URLs to detect text selection
- **Service Worker**: Handles storage operations and OpenAI API calls
- **Permissions**: `activeTab`, `storage`, `scripting`

## Troubleshooting

- **Floating popup not appearing**: Refresh the webpage after loading the extension
- **Highlights not saving**: Check Chrome's extension permissions
- **Summarize not working**: Verify your OpenAI API key is valid and has credits
- **Extension icon missing**: Go to `chrome://extensions/` and ensure the extension is enabled

## License

MIT License - Feel free to modify and distribute.
