// Shared by the article, its archive card and social previews. Keep imported content intact.
const descriptions = new Map([
  ['ai-locale', 'Dal cloud al computer locale. Il futuro dell’AI sarà sempre più locale?'],
  ['dimensioni-modelli', 'Due modelli di dimensioni diverse. Servono modelli sempre più grandi?'],
  ['controllo-dei-dati', 'Documento protetto da uno scudo. Chi controlla i dati che affidiamo all’AI?'],
  ['the-future-of-ai-is-personal', 'Il futuro dell’AI è personale. Un modello sullo smartphone.'],
  ['modello-ai-piu-grande', 'Da Qwen 3.5 9B a Qwen 4 35B, 5 risposte corrette in più su 154 intenti e 12 in più su 40 problemi matematici.'],
  ['inference-efficiency', 'Qwen4 su Mac mini M6. Con Static2 rispetto a llama.cpp il picco di memoria del processo cala del 52-62% e la generazione di codice richiede circa 27 secondi in più.'],
  ['privacy-anonymization', 'Il tasso di esposizione residua del sistema nella prova Ambiguous PII è del 32,9%.'],
  ['model-capability', 'Gemma e Loyal ottengono entrambi 222 risposte corrette su 300 in Advanced v1.'],
]);

export function editorialCover(slug: string) {
  const coverAlt = descriptions.get(slug);
  return coverAlt ? {cover: '/images/editorial/' + slug + '.jpg', coverAlt} : undefined;
}
