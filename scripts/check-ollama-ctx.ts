async function main() {
  const res = await fetch('http://localhost:11434/api/show', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gemma2:2b' })
  });
  const data: any = await res.json();
  console.log('Parameters:', data.parameters);
  console.log('ModelInfo context_length:', data.model_info?.['gemma2.context_length']);
}

main();
