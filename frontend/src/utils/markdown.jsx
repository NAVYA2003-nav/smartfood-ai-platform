// Renders simple **bold** markdown spans as <strong> elements. Shared by
// AIInsightsWidget and the Strategic AI Recommendations panel since both
// display short Gemini/rule-based snippets that only ever use **bold**.
export function renderBold(text) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('**') ? <strong key={i} className="font-bold">{part.slice(2, -2)}</strong> : part
  );
}
