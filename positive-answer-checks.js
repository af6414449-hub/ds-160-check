import { recordCheck } from './check-record.js';

// CEAC controls rblCLAN_TRIBE_IND, rblSPECIALIZED_SKILLS_IND,
// rblINSURGENT_ORG_IND and rblIV_PETITION_IND are outside Security.
const additionalQuestions = [
  /^Do you belong to a clan or (?:a )?tribe\b/i,
  /^Do you have any specialized skills or training\b/i,
  /^Have you ever served in (?:or )?being (?:a )?member of or being involved with a paramilitary unit\b/i,
  /^Have you ever served in or been involved with a paramilitary unit\b/i,
  /^Have you ever served\b[^?]{0,100}\bparamilitary unit\b/i,
  /^Has anyone ever filed an immigrant petition on your behalf\b/i,
];

export function isPositiveReviewQuestion(question, section, sourceSection) {
  const q = String(question || '').trim();
  if (additionalQuestions.some(pattern => pattern.test(q))) return true;
  // Explanations and other text fields are not Yes/No questions.
  return (sourceSection === 'Security' || section === 'Security')
    && /^(?:Do|Does|Did|Have|Has|Are|Is|Were|Was)\b/i.test(q);
}

export function isHiddenSecurityAnswer(question, sourceSection, answer) {
  return sourceSection === 'Security'
    && isPositiveReviewQuestion(question, '', sourceSection)
    && /^NO(?:$|[\s;,])/i.test(String(answer || '').trim());
}

export function addPositiveAnswerChecks(entries) {
  for (const entry of entries) {
    if (!isPositiveReviewQuestion(entry.question, entry.section, entry.sourceSection)) continue;
    const answer = String(entry.answer || '').trim();
    if (!/^(?:YES|Y)(?:$|[\s;,])/i.test(answer)) continue;
    recordCheck(entry, 'Проверка утвердительного ответа');
    const message = 'Ответ YES. Внимательно проверьте ответ и связанные сведения или пояснение.';
    if (!String(entry.comment || '').includes(message)) {
      entry.comment = [entry.comment, message].filter(Boolean).join('\n');
    }
  }
}
