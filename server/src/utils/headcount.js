// the expected number of guests for a function, from the invitations
export function computeHeadcount(invites, occasion) {
  let coming = 0
  let awaiting = 0 // no reply yet, or "not sure yet"
  let notComing = 0
  let familiesReplied = 0
  let sent = 0
  let opened = 0

  for (const i of invites) {
    if (i.reply === 'COMING') coming += i.members
    else if (i.reply === 'NOT_COMING') notComing += i.members
    else awaiting += i.members
    if (i.reply !== 'PENDING') familiesReplied += 1
    if (i.sentAt) sent += 1
    if (i.openedAt) opened += 1
  }

  const attendancePercent = occasion.attendancePercent
  const expectedFromAwaiting = Math.round((awaiting * attendancePercent) / 100)
  const estimate = coming + expectedFromAwaiting
  const override = occasion.headcountOverride ?? null

  return {
    families: invites.length,
    familiesReplied,
    sent,
    opened,
    invited: coming + awaiting + notComing,
    coming,
    awaiting,
    notComing,
    attendancePercent,
    expectedFromAwaiting,
    estimate,
    override,
    final: override ?? estimate,
  }
}