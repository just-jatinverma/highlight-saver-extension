// Popup script for Website Highlight Saver
// Handles UI rendering, highlight management, and OpenAI summarization

(function() {
  'use strict';

  // DOM Elements
  const highlightsList = document.getElementById('highlights-list');
  const emptyState = document.getElementById('empty-state');
  const highlightCount = document.getElementById('highlight-count');
  const summarizeBtn = document.getElementById('summarize-btn');
  const clearAllBtn = document.getElementById('clear-all-btn');
  const summarySection = document.getElementById('summary-section');
  const summaryContent = document.getElementById('summary-content');
  const closeSummaryBtn = document.getElementById('close-summary-btn');
  const apiKeySection = document.getElementById('api-key-section');
  const apiKeyInput = document.getElementById('api-key-input');
  const saveApiKeyBtn = document.getElementById('save-api-key-btn');

  // Initialize popup
  document.addEventListener('DOMContentLoaded', () => {
    loadHighlights();
    loadApiKey();
    setupEventListeners();
  });

  // Setup event listeners
  function setupEventListeners() {
    summarizeBtn.addEventListener('click', handleSummarize);
    clearAllBtn.addEventListener('click', handleClearAll);
    closeSummaryBtn.addEventListener('click', () => {
      summarySection.style.display = 'none';
    });
    saveApiKeyBtn.addEventListener('click', handleSaveApiKey);
  }

  // Load highlights from storage
  function loadHighlights() {
    chrome.runtime.sendMessage({ action: 'getHighlights' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Error loading highlights:', chrome.runtime.lastError);
        return;
      }

      const highlights = response.highlights || [];
      renderHighlights(highlights);
    });
  }

  // Render highlights list
  function renderHighlights(highlights) {
    // Update count
    highlightCount.textContent = `${highlights.length} saved`;

    // Enable/disable summarize button
    summarizeBtn.disabled = highlights.length === 0;

    if (highlights.length === 0) {
      emptyState.style.display = 'flex';
      // Remove all highlight items
      const items = highlightsList.querySelectorAll('.highlight-item');
      items.forEach(item => item.remove());
      return;
    }

    emptyState.style.display = 'none';

    // Clear existing items (except empty state)
    const items = highlightsList.querySelectorAll('.highlight-item');
    items.forEach(item => item.remove());

    // Render each highlight
    highlights.forEach(highlight => {
      const item = createHighlightItem(highlight);
      highlightsList.appendChild(item);
    });
  }

  // Create a highlight item element
  function createHighlightItem(highlight) {
    const item = document.createElement('div');
    item.className = 'highlight-item';
    item.dataset.id = highlight.id;

    const isTruncated = highlight.text.length > 150;
    const displayText = isTruncated ? highlight.text.substring(0, 150) + '...' : highlight.text;

    const timeAgo = getTimeAgo(new Date(highlight.timestamp));
    const truncatedUrl = truncateUrl(highlight.url, 40);

    item.innerHTML = `
      <div class="highlight-text ${isTruncated ? 'truncated' : ''}" title="${escapeHtml(highlight.text)}">
        ${escapeHtml(displayText)}
      </div>
      <div class="highlight-meta">
        <a href="${escapeHtml(highlight.url)}" target="_blank" class="highlight-url" title="${escapeHtml(highlight.url)}">
          ${escapeHtml(truncatedUrl)}
        </a>
        <span class="highlight-time">${timeAgo}</span>
      </div>
      <div class="highlight-actions">
        <button class="btn-visit" data-url="${escapeHtml(highlight.url)}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          Visit
        </button>
        <button class="btn-delete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          Delete
        </button>
      </div>
    `;

    // Add event listeners
    const deleteBtn = item.querySelector('.btn-delete');
    deleteBtn.addEventListener('click', () => handleDelete(highlight.id, item));

    const visitBtn = item.querySelector('.btn-visit');
    visitBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: highlight.url });
    });

    return item;
  }

  // Handle delete highlight
  function handleDelete(id, itemElement) {
    chrome.runtime.sendMessage({ action: 'deleteHighlight', id }, (response) => {
      if (chrome.runtime.lastError || !response.success) {
        console.error('Error deleting highlight:', chrome.runtime.lastError || response.error);
        return;
      }

      // Animate removal
      itemElement.style.opacity = '0';
      itemElement.style.transform = 'translateX(-20px)';
      itemElement.style.transition = 'all 0.3s ease';

      setTimeout(() => {
        itemElement.remove();
        
        // Check if list is now empty
        const remainingItems = highlightsList.querySelectorAll('.highlight-item');
        if (remainingItems.length === 0) {
          emptyState.style.display = 'flex';
        }
        
        // Update count
        highlightCount.textContent = `${remainingItems.length} saved`;
        summarizeBtn.disabled = remainingItems.length === 0;
      }, 300);
    });
  }

  // Handle clear all highlights
  function handleClearAll() {
    if (!confirm('Are you sure you want to delete all saved highlights?')) {
      return;
    }

    chrome.runtime.sendMessage({ action: 'clearAllHighlights' }, (response) => {
      if (chrome.runtime.lastError || !response.success) {
        console.error('Error clearing highlights:', chrome.runtime.lastError || response.error);
        return;
      }

      renderHighlights([]);
      summarySection.style.display = 'none';
    });
  }

  // Handle summarize action
  function handleSummarize() {
    summarizeBtn.disabled = true;
    summarizeBtn.innerHTML = `
      <div class="spinner"></div>
      Generating...
    `;

    summarySection.style.display = 'block';
    summaryContent.className = 'summary-content loading';
    summaryContent.innerHTML = `
      <div class="spinner"></div>
      <span>Generating summary...</span>
    `;

    chrome.runtime.sendMessage({ action: 'summarizeHighlights' }, (response) => {
      if (chrome.runtime.lastError) {
        showSummaryError(chrome.runtime.lastError.message);
        return;
      }

      if (!response.success) {
        showSummaryError(response.error);
      } else {
        // Format the summary (convert markdown-style paragraphs to HTML)
        const formattedSummary = response.summary
          .split('\n\n')
          .map(p => `<p>${escapeHtml(p)}</p>`)
          .join('');
        
        summaryContent.className = 'summary-content';
        summaryContent.innerHTML = formattedSummary;
      }

      // Reset button
      summarizeBtn.disabled = false;
      summarizeBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10 9 9 9 8 9"/>
        </svg>
        Summarize
      `;
    });
  }

  // Show summary error
  function showSummaryError(message) {
    summaryContent.className = 'summary-content error';
    summaryContent.textContent = message;
  }

  // Handle save API key
  function handleSaveApiKey() {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
      alert('Please enter a valid API key');
      return;
    }

    chrome.storage.local.set({ openaiApiKey: apiKey }, () => {
      if (chrome.runtime.lastError) {
        console.error('Error saving API key:', chrome.runtime.lastError);
        return;
      }

      apiKeyInput.value = '';
      alert('API key saved successfully!');
      apiKeySection.querySelector('details').removeAttribute('open');
    });
  }

  // Load saved API key
  function loadApiKey() {
    chrome.storage.local.get(['openaiApiKey'], (result) => {
      if (result.openaiApiKey) {
        apiKeyInput.value = result.openaiApiKey;
      }
    });
  }

  // Helper: Get time ago string
  function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    
    const weeks = Math.floor(days / 7);
    if (weeks < 4) return `${weeks}w ago`;
    
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  }

  // Helper: Truncate URL
  function truncateUrl(url, maxLength) {
    try {
      const urlObj = new URL(url);
      let display = urlObj.hostname + urlObj.pathname;
      if (display.length > maxLength) {
        return '...' + display.substring(display.length - maxLength);
      }
      return display;
    } catch {
      if (url.length > maxLength) {
        return url.substring(0, maxLength) + '...';
      }
      return url;
    }
  }

  // Helper: Escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
})();
