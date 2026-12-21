export function isShortMarriageExplanation(question, answer) {
  if (!/\bHow\b.*\bmarriage\s+end(?:ed)?\b|\bHowMarriageEnded\b/i.test(String(question || ''))) return false;
  const words = String(answer || '').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
  return words.length < 2;
}

export function includeInComments(entry, { hasComment = false, longText = false } = {}) {
  if (entry?.hiddenField) return false;
  if (hasComment) return true;
  if (isShortMarriageExplanation(entry?.question, entry?.answer)) return false;
  if (hasComment || longText) return true;
  const question = String(entry?.question || '').trim();
  const section = entry?.section;
  if (section === 'Personal Information' && /^(?:Country\/Region of Origin \(Nationality\)|Other Country\/Region of Origin \(Nationality\)(?:\s*\(\d+\))?|Do you hold or have you held any nationality other than the one indicated above on nationality\??|Are you a permanent resident of a country\/region other than your country\/region of origin \(nationality\) (?:indicated )?above\??|Other Permanent Resident Country\/Region(?:\s*\(\d+\))?|Do you hold a passport for the other country\/region of origin \(nationality\) above\??|Sex \/ Marital Status|Marital Status)$/i.test(question)) return true;
  if (section === 'Travel' && /^(?:Trip Paid By|Person\/Entity Paying for Your Trip|Name of Person Paying for Your Trip|Other Persons Traveling with You|Person Traveling with You(?:\s*\(\d+\))?)$/i.test(question)) return true;
  if (section === 'Previous Travel' && /^(?:Have you ever been in the U\.S\.\??|Have you ever been issued a U\.S\. Visa\??|Have you ever been refused a U\.S\. visa\b.*|Date of Arrival in U\.S\..*|Date of Departure from U\.S\..*|Date Arrived(?:\s*\(\d+\))?|Length of Stay(?:\s*\(\d+\))?|Date Last Visa was Issued|Visa Number)$/i.test(question)) return true;
  if (section === 'Previous Travel' && /^Has anyone ever filed an immigrant petition on your behalf\b/i.test(question)) return true;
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
