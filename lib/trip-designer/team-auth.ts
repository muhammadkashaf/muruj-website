const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
const pendingKey = "muruj-team-pkce";
export type TeamAuth = {
  authBase: string;
  clientId: string;
  callbackUrl: string;
};
export async function signIn(config: TeamAuth) {
  const state = random();
  const verifier = random();
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
  );
  const challenge = btoa(String.fromCharCode(...digest))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  sessionStorage.setItem(pendingKey, JSON.stringify({ state, verifier }));
  const url = new URL("/oauth2/authorize", config.authBase);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    scope: "openid email",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  window.location.assign(url);
}
export async function completeSignIn(config: TeamAuth) {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("code");
  if (!code) return "";
  window.history.replaceState(null, "", url.pathname);
  const pending = JSON.parse(sessionStorage.getItem(pendingKey) ?? "null");
  sessionStorage.removeItem(pendingKey);
  if (!pending || pending.state !== url.searchParams.get("state"))
    throw new Error("Sign-in expired. Try again.");
  const response = await fetch(new URL("/oauth2/token", config.authBase), {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: config.clientId,
      code,
      redirect_uri: config.callbackUrl,
      code_verifier: pending.verifier,
    }),
  });
  if (!response.ok) throw new Error("Team sign-in could not finish.");
  const result = await response.json();
  return String(result.id_token ?? "");
}
