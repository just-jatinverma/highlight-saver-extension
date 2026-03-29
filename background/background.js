// Background service worker for Website Highlight Saver
// Handles storage operations and OpenAI API calls

// Initialize storage with empty highlights array if not exists
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ highlights: [] });
  console.log('Website Highlight Saver: Storage initialized');
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'saveHighlight':
      handleSaveHighlight(request.highlight, sendResponse);
      return true; // Keep message channel open for async response

    case 'getHighlights':
      handleGetHighlights(sendResponse);
      return true;

    case 'deleteHighlight':
      handleDeleteHighlight(request.id, sendResponse);
      return true;

    case 'clearAllHighlights':
      handleClearAllHighlights(sendResponse);
      return true;

    case 'summarizeHighlights':
      handleSummarizeHighlights(sendResponse);
      return true;

    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Save a highlight to storage
function handleSaveHighlight(highlight, sendResponse) {
  chrome.storage.local.get(['highlights'], (result) => {
    const highlights = result.highlights || [];
    highlights.unshift(highlight); // Add to beginning of array

    chrome.storage.local.set({ highlights }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, highlight });
      }
    });
  });
}

// Get all highlights from storage
function handleGetHighlights(sendResponse) {
  chrome.storage.local.get(['highlights'], (result) => {
    const highlights = result.highlights || [];
    sendResponse({ highlights });
  });
}

// Delete a specific highlight
function handleDeleteHighlight(id, sendResponse) {
  chrome.storage.local.get(['highlights'], (result) => {
    const highlights = result.highlights || [];
    const filtered = highlights.filter(h => h.id !== id);

    chrome.storage.local.set({ highlights: filtered }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true });
      }
    });
  });
}

// Clear all highlights
function handleClearAllHighlights(sendResponse) {
  chrome.storage.local.set({ highlights: [] }, () => {
    if (chrome.runtime.lastError) {
      sendResponse({ success: false, error: chrome.runtime.lastError.message });
    } else {
      sendResponse({ success: true });
    }
  });
}

// Summarize highlights using OpenAI API
async function handleSummarizeHighlights(sendResponse) {
  chrome.storage.local.get(['highlights', 'openaiApiKey'], async (result) => {
    const highlights = result.highlights || [];
    const apiKey = result.openaiApiKey;

    if (highlights.length === 0) {
      sendResponse({ 
        success: false, 
        error: 'No highlights to summarize' 
      });
      return;
    }

    if (!apiKey) {
      sendResponse({ 
        success: false, 
        error: 'OpenAI API key not configured. Please add it in the popup settings.' 
      });
      return;
    }

    // Prepare the text to summarize
    const highlightsText = highlights.map((h, i) => 
      `${i + 1}. [${truncate(h.url, 50)}]: ${h.text}`
    ).join('\n\n');

    const prompt = `Please provide a concise summary (2-3 paragraphs) of the following saved text highlights from various webpages:\n\n${highlightsText}\n\nFocus on the main themes and key insights.`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'OpenAI API request failed');
      }

      const data = await response.json();
      const summary = data.choices[0]?.message?.content || 'No summary generated';

      sendResponse({ success: true, summary });
    } catch (error) {
      sendResponse({ 
        success: false, 
        error: error.message || 'Failed to generate summary' 
      });
    }
  });
}

// Helper function to truncate strings
function truncate(str, maxLength) {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

console.log('Website Highlight Saver: Background service worker loaded');
