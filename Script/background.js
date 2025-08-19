// Listen for messages from content scripts (e.g., getData.js)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Check if the message contains the data we expect
  if (request.dataResult) {
    // Use chrome.storage.local to store the data.
    // This is asynchronous and works in service workers.
    chrome.storage.local.set({ 'DATA_RESULT': request.dataResult }, () => {
      if (chrome.runtime.lastError) {
        console.error('Error setting data in chrome.storage:', chrome.runtime.lastError);
      } else {
        console.log('Data successfully saved to chrome.storage.local.');
      }
    });
  }

  // Return true to indicate that the response will be sent asynchronously.
  // This is good practice, even if we don't send a response in this case.
  return true;
});
