export const APP_URL = 'https://stevenmitchelltan.github.io/vinly/';

export function getShareData(wine) {
  const url = new URL(APP_URL);
  if (wine) url.searchParams.set('wine', wine.id);
  return {
    title: wine ? `${wine.name} | Vinly` : 'Vinly',
    text: wine
      ? `Wijntip: ${wine.name}${wine.supermarket ? ` bij ${wine.supermarket}` : ''}. Bekijk deze wijn op Vinly.`
      : 'Ontdek Vinly: vind de beste supermarktwijnen. 🍷',
    url: url.href,
  };
}

// Keep the native call in the click handler so it retains the user gesture.
export async function shareContent(data, browser = globalThis.navigator) {
  try {
    if (!browser?.share || (browser.canShare && !browser.canShare(data))) return 'fallback';
    await browser.share(data);
    return 'shared';
  } catch (error) {
    return error?.name === 'AbortError' ? 'cancelled' : 'fallback';
  }
}
