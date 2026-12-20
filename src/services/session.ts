// An anonymous id for this browser tab. It is kept in sessionStorage, which is
// cleared when the tab is closed, so a new tab starts with an empty workspace.
const KEY = "sessionId";

export function getSessionId(): string {
  let id = sessionStorage.getItem(KEY);

  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(KEY, id);
  }

  return id;
}