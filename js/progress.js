// Saves/resumes in-progress quiz attempts in the browser's localStorage, so a user
// who closes the tab mid-quiz can pick up where they left off on the same device.
const PREFIX = "quizProgress::";

export function saveProgress(topic, state) {
  try {
    localStorage.setItem(PREFIX + topic, JSON.stringify(state));
  } catch (err) {
    console.warn("Could not save quiz progress:", err);
  }
}

export function loadProgress(topic) {
  try {
    const raw = localStorage.getItem(PREFIX + topic);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("Could not read saved quiz progress:", err);
    return null;
  }
}

export function clearProgress(topic) {
  try {
    localStorage.removeItem(PREFIX + topic);
  } catch (err) {
    console.warn("Could not clear saved quiz progress:", err);
  }
}

export function hasProgress(topic) {
  return loadProgress(topic) !== null;
}
