// Physical Slash key works with Korean and English layouts; never intercept typed messages.
export function isGameChatShortcut(e) {
  return !e.defaultPrevented && !e.isComposing && !e.repeat &&
    !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey &&
    (e.code === "Slash" || e.key === "/") &&
    !e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
}
