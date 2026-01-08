// Icon SVG
const AI_ICON = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
  <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
  <path d="M11 6h2v3h3v2h-3v3h-2v-3H8V9h3z"/>
</svg>
`;

function createButton() {
  const btn = document.createElement('button');
  btn.className = 'ai-comment-btn artdeco-button artdeco-button--muted artdeco-button--4 artdeco-button--tertiary ember-view social-actions-button';
  btn.innerHTML = `${AI_ICON} <span>Generate</span>`;
  return btn;
}

function findPostContent(postContainer) {
  // Try to find the main text content of the post
  // This is tricky as LinkedIn's DOM changes. We'll look for common containers.
  const textContainer = postContainer.querySelector('.feed-shared-update-v2__description-wrapper') || 
                        postContainer.querySelector('.feed-shared-text') ||
                        postContainer.querySelector('.update-components-text');
  
  return textContainer ? textContainer.innerText.trim() : '';
}

function findCommentInput(postContainer) {
  // We need to click the "Comment" button first to reveal the input sometimes
  // Or find the existing input
  return postContainer.querySelector('.comments-comment-box__editor [contenteditable="true"]') ||
         postContainer.querySelector('.ql-editor');
}

function handleGenerateClick(event) {
  const btn = event.currentTarget;
  const postContainer = btn.closest('.feed-shared-update-v2');

  if (!postContainer) {
    console.error('Could not find post container');
    return;
  }

  const postText = findPostContent(postContainer);
  if (!postText) {
    alert('Could not find post content to analyze.');
    return;
  }

  // Visual feedback
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span>Generating...</span>';
  btn.classList.add('loading');

  chrome.runtime.sendMessage({
    action: 'generateComment',
    postContent: postText
  }, (response) => {
    btn.innerHTML = originalText;
    btn.classList.remove('loading');

    if (response && response.success) {
      insertComment(postContainer, response.comment);
    } else {
      alert('Error generating comment: ' + (response ? response.error : 'Unknown error'));
    }
  });
}

function insertComment(postContainer, comment) {
  // First, find the comment button to open the comment box if it's not open
  const commentButton = postContainer.querySelector('.comment-button') || 
                        Array.from(postContainer.querySelectorAll('button')).find(b => b.innerText.includes('Comment'));
  
  if (commentButton) {
    commentButton.click();
  }

  // Wait a bit for the comment box to appear
  setTimeout(() => {
    const editor = findCommentInput(postContainer);
    if (editor) {
      editor.focus();
      // LinkedIn uses a contenteditable div. We might need to simulate typing or just set innerHTML
      // Setting innerHTML directly might not trigger their internal state (React/Ember), 
      // so execCommand is safer for contenteditable, though deprecated.
      // Alternatively, just setting textContent and dispatching input event.
      
      // Try execCommand first as it's often most reliable for rich text editors
      document.execCommand('insertText', false, comment);
      
      // Fallback if execCommand didn't work (e.g. if focus was lost)
      if (editor.innerText.trim() === '') {
        editor.innerText = comment;
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } else {
      console.error('Could not find comment editor');
    }
  }, 500);
}

function injectButtons() {
  // Find all action bars (Like, Comment, etc.)
  const actionBars = document.querySelectorAll('.feed-shared-social-action-bar');

  actionBars.forEach(bar => {
    if (bar.querySelector('.ai-comment-btn')) return; // Already injected

    const btn = createButton();
    btn.addEventListener('click', handleGenerateClick);
    
    // Append to the end of the action bar
    bar.appendChild(btn);
  });
}

// Observer to handle infinite scroll
const observer = new MutationObserver((mutations) => {
  injectButtons();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Initial injection
injectButtons();
