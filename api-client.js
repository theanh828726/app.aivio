export async function callAI(task, payload) {
  const r = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, payload })
  });
  const data = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(data?.error || 'API error');
  return data.text;
}
