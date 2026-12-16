// A destination picked on the landing page has to survive the Google sign-in
// redirect, so it waits in session storage like a pending invite.
const destinationStorageKey = 'wayvia-pending-destination'

export function rememberDestination(destination?: string) {
  try {
    if (destination) sessionStorage.setItem(destinationStorageKey, destination)
    else sessionStorage.removeItem(destinationStorageKey)
  } catch { /* Storage can be disabled by browser policy. */ }
}

export function rememberedDestination() {
  try { return sessionStorage.getItem(destinationStorageKey) ?? undefined } catch { return undefined }
}
