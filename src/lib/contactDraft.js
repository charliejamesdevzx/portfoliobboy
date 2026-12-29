// Unsent form text survives internal navigation only in this page's memory.
// It is never persisted to browser storage or included in navigation URLs.
const limits = { name: 120, email: 254, subject: 200, message: 5000 }
const snapshot = value => ({
  ...Object.fromEntries(Object.entries(limits).map(([field, limit]) => {
    const text = value && Object.getOwnPropertyDescriptor(value, field)?.value
    return [field, typeof text === 'string' ? text.slice(0, limit) : '']
  })),
  company: '',
})

let draft = snapshot(null)
let version = 0
let failure = null
const failureListeners = new Set()

export function readContactDraft() {
  return { ...draft }
}

export function saveContactDraft(value) {
  const next = snapshot(value)
  // Keep the mail fallback after edits, but drop the previous request's ID
  // and error message as soon as its payload changes.
  if (failure && !failure.edited && Object.keys(limits).some(key => next[key] !== draft[key])) {
    failure = Object.freeze({ edited: true })
  }
  draft = next
  version += 1
}

export function beginContactDraftSubmission() {
  draft = snapshot(null)
  failure = null
  version += 1
  return version
}

// A request can fail before the visitor comes back, or while the remounted
// form is already on screen. Replay only a failure for the current draft.
export function onContactDraftFailure(listener) {
  failureListeners.add(listener)
  if (failure) listener(failure)
  return () => { failureListeners.delete(listener) }
}

export function restoreFailedContactDraft(value, submissionVersion, { submissionId, verificationFailed } = {}) {
  if (submissionVersion !== version) return false
  saveContactDraft(value)
  failure = Object.freeze({ submissionId, verificationFailed })
  for (const listener of failureListeners) listener(failure)
  return true
}
