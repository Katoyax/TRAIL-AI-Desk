// Sends the current Student credential only in the header and preserves HTTP rejection status.
export async function requestChat(apiUrl, question, conversation, fetcher = fetch, token, history) {
  if (typeof token !== 'string' || !token) throw Object.assign(new Error('Sign in to use Student AI Chat.'), { status: 401 });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetcher(`${apiUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ question, ...(history ? history : { conversation: conversation.slice(-8) }) }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(body.error || 'TRAIL API request failed.'), { status: response.status });
    return body;
  } finally {
    clearTimeout(timeout);
  }
}
