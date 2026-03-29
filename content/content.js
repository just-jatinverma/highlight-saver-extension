// Content script for Website Highlight Saver
// Handles text selection detection and floating popup

(function() {
  'use strict';

  let floatingPopup = null;
  let saveTimeout = null;

  // Create the floating popup element
  function createFloatingPopup() {
    if (floatingPopup) return floatingPopup;

    const popup = document.createElement('div');
    popup.id = 'highlight-saver-popup';
    popup.className = 'highlight-saver-popup';
    popup.innerHTML = `
      <button id="highlight-saver-save-btn" class="highlight-saver-btn">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
          <polyline points="17 21 17 13 7 13 7 21"/>
          <polyline points="7 3 7 8 15 8"/>
        </svg>
        Save Highlight
      </button>
    `;

    document.body.appendChild(popup);
    floatingPopup = popup;

    // Add click handler
    const saveBtn = popup.querySelector('#highlight-saver-save-btn');
    saveBtn.addEventListener('click', handleSaveHighlight);

    return popup;
  }

  // Position the popup near the selection
  function positionPopup(selection) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    const popup = createFloatingPopup();
    popup.style.display = 'block';

    // Calculate position above the selection
    let top = rect.top + window.scrollY - 50;
    let left = rect.left + window.scrollX + (rect.width / 2) - 75;

    // Ensure popup stays within viewport
    if (left < 10) left = 10;
    if (left + 150 > window.innerWidth) left = window.innerWidth - 160;
    if (top < 10) top = rect.bottom + window.scrollY + 10;

    popup.style.top = `${top}px`;
    popup.style.left = `${left}px`;
  }

  // Handle save highlight action
  function handleSaveHighlight() {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (!selectedText) {
      hidePopup();
      return;
    }

    const highlight = {
      id: Date.now().toString(),
      text: selectedText,
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString()
    };

    // Send to background script for storage
    chrome.runtime.sendMessage({
      action: 'saveHighlight',
      highlight: highlight
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Error saving highlight:', chrome.runtime.lastError);
      }
      hidePopup();
    });
  }

  // Hide the floating popup
  function hidePopup() {
    if (floatingPopup) {
      floatingPopup.style.display = 'none';
    }
  }

  // Handle text selection
  function handleSelection() {
    // Clear any existing timeout
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }

    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (selectedText.length > 0) {
      // Delay showing popup slightly to avoid flicker
      saveTimeout = setTimeout(() => {
        // Check if selection is still valid
        if (window.getSelection().toString().trim().length > 0) {
          positionPopup(selection);
        }
      }, 200);
    } else {
      hidePopup();
    }
  }

  // Handle mouse up events
  document.addEventListener('mouseup', handleSelection);

  // Handle touch end events for mobile
  document.addEventListener('touchend', handleSelection);

  // Hide popup when clicking elsewhere
  document.addEventListener('mousedown', (e) => {
    if (floatingPopup && !floatingPopup.contains(e.target)) {
      hidePopup();
    }
  });

  // Hide popup on scroll
  document.addEventListener('scroll', () => {
    hidePopup();
  }, true);

  // Hide popup on key press (except Ctrl/Cmd for copy)
  document.addEventListener('keydown', (e) => {
    if (!e.ctrlKey && !e.metaKey) {
      hidePopup();
    }
  });

  // Listen for messages from popup or background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'hidePopup') {
      hidePopup();
      sendResponse({ success: true });
    }
    return true;
  });

  console.log('Website Highlight Saver: Content script loaded');
})();
