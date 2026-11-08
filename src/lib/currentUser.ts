/**
 * Id of the signed-in user, read from the access token's `userId` claim (the token is not verified here; the backend
 * checks every request). Used only to decide which buttons to show, e.g. edit/delete on items the user added.
 */
export function currentUserId(): number | null {
  const token = localStorage.getItem('english-app.accessToken')
  const payload = token?.split('.')[1]
  if (!payload) return null
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    const id = Number(json.userId)
    return Number.isFinite(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

/** Admins change anything; a teacher changes only what they added (null owner = added by an admin). */
export function canChangeItem(role: 'ADMIN' | 'TEACHER', ownerId?: number | null) {
  if (role === 'ADMIN') return true
  const me = currentUserId()
  return me !== null && ownerId != null && ownerId === me
}
