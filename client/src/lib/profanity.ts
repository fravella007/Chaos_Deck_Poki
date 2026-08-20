const blockedNicknameTerms = ["fuck", "shit", "bitch", "asshole", "cunt", "nigger", "faggot"];

export function hasBlockedNicknameTerm(value: string) {
  const normalized = value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ");
  const compact = normalized.replace(/\s+/g, "");
  return blockedNicknameTerms.some(term => normalized.split(/\s+/).includes(term) || compact.includes(term));
}
