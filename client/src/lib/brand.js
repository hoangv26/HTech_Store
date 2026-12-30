// Display the current brand without changing stored values or chat history.
export function brandText(text) {
  return text?.replace(/\bTechPulse(?: AI)?\b/g, 'HTech').replace(/\bPulse AI\b/g, 'HTech AI');
}

export function accountLabel(name) {
  return name === 'Quản trị viên TechPulse' ? 'Quản trị viên HTech' : name;
}
