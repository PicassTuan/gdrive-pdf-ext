// Click vào icon extension -> chèn jsPDF + content.js vào TẤT CẢ các frame của tab.
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["jspdf.umd.min.js", "content.js"],
    });
  } catch (e) {
    console.error("Không thể chèn script:", e);
  }
});
