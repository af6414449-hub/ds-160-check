export function isShortMarriageExplanation(question, answer) {
  if (!/\bHow\b.*\bmarriage\s+end(?:ed)?\b|\bHowMarriageEnded\b/i.test(String(question || ''))) return false;
  const words = String(answer || '').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
  return words.length < 2;
}

export function includeInComments(entry, { hasComment = false, longText = false } = {}) {
  if (entry?.hiddenField) return false;
  if (isShortMarriageExplanation(entry?.question, entry?.answer)) return false;
  if (hasComment || longText) return true;
  const question = String(entry?.question || '').trim();
  const section = entry?.section;
  if (section === 'Address') return Boolean(/^Home Address$/i.test(question) || entry.socialMedia
    || /social media/i.test(question) && !/^(?:Have|Do|Did|Are|Is)\b/i.test(question));
  if (section === 'Education' || section === 'SEVIS' || section === 'Location and Assistance') return true;
  if (section === 'Present Occupation') {
    if (/^Primary Occupation$/i.test(question)) return !/^OTHER$/i.test(String(entry.answer || '').trim());
    return /^(?:Specify Other|Present Employer or School Name|Present Employer or School Address|Start Date|Monthly Salary in Local Currency(?: \(if employed\))?|Briefly Describe your Duties)$/i.test(question);
  }
  if (section === 'Previous Occupation') {
    return /^(?:Employer Name(?: \(\d+\))?|Employer Address|Job Title|Employment Date From(?: \/ Employment Date To)?|Employment Date To|Briefly Describe your Duties)$/i.test(question);
  }
  if (section === 'Additional' || section === 'Security') {
    return /^(?:Language Name|Country\/Region)(?: \(\d+\))?$/i.test(question);
  }
  return false;
}
