document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const status = document.getElementById('status');

  // Load saved key
  chrome.storage.local.get(['publicAiApiKey'], (result) => {
    if (result.publicAiApiKey) {
      apiKeyInput.value = result.publicAiApiKey;
    }
  });

  // Save key
  saveBtn.addEventListener('click', () => {
    const apiKey = apiKeyInput.value.trim();
    if (apiKey) {
      chrome.storage.local.set({ publicAiApiKey: apiKey }, () => {
        status.textContent = 'API Key saved!';
        status.style.color = 'green';
        setTimeout(() => {
          status.textContent = '';
        }, 2000);
      });
    } else {
      status.textContent = 'Please enter an API Key.';
      status.style.color = 'red';
    }
  });
});
