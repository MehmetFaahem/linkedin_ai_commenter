chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "generateComment") {
    generateComment(request.postContent)
      .then(comment => sendResponse({ success: true, comment: comment }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Will respond asynchronously
  }
});

async function generateComment(postContent) {
  const apiKeyData = await chrome.storage.local.get(['publicAiApiKey']);
  const apiKey = apiKeyData.publicAiApiKey;

  if (!apiKey) {
    throw new Error("API Key not found. Please set it in the extension popup.");
  }

  const response = await fetch('https://api.publicai.co/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'User-Agent': 'LinkedInAICommenter/1.0'
    },
    body: JSON.stringify({
      model: "swiss-ai/apertus-8b-instruct", // Using a model mentioned in docs
      messages: [
        {
          role: "system",
          content: "You are a professional LinkedIn user. Generate a professional, engaging, and relevant comment for the following LinkedIn post. Keep it concise and positive."
        },
        {
          role: "user",
          content: postContent
        }
      ]
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to generate comment');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
