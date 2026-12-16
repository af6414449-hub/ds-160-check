// PDF labels can combine several CEAC inputs into one displayed row.
// Only known free-text labels are eligible for the Cyrillic check.
export function isTextField(question) {
  const q = String(question || '').trim();
  if (/^Full Name in Native Alphabet$/i.test(q)) return false;
  if (/^(?:Other Names Used|Telecode Name Used|(?:Father|Mother|Spouse)'s Date of Birth)(?:\b|$)/i.test(q)) return false;
  if (/\b(?:Explain|Briefly describe your duties|Specify Other)\b/i.test(q)) return true;
  if (/^(?:Have|Has|Are|Is|Do|Did|Does|Were|Was|Will|Would|Can)\b/i.test(q)) return false;
  if (/^Passport\/Travel Document Type \/ Passport\/Travel Document Number\b/i.test(q)
    || /^(?:Father|Mother|Spouse|SEVIS ID|School Address|School Name and Major 1)(?:\b|$)/i.test(q)
    || /^(?:Facebook|Instagram|LinkedIn|Twitter|X|VKontakte|VK|YouTube|Reddit|Pinterest|Tumblr|Flickr|Weibo|Myspace)(?: \(\d+\))?$/i.test(q)) return true;
  if (/^(?:Date\b|.*\bDate of Birth\b|.*\bDate of (?:Arrival|Departure|Attendance|Service|Marriage)\b|Issuance Date\b|Expiration Date\b|Employment Date\b|Intended Date of Arrival\b)/i.test(q))
    return false;
  if (/^(?:Name Provided|(?:Other )?Name(?:s| of .*)?(?: \(\d+\))?|Surnames|Given Names|.*'s (?:Full Name|Name|Surname|Given Name|Address|Contacts)|Friend(?:'s)? (?:Name|Address|Contacts)|(?:Person Traveling with You|Charitable Organization)(?: \(\d+\))?|(?:Home|Mailing|Street|Employer|School|U\.S\. Contact) Address|(?:Primary|Secondary|Work|Additional|Other|Telephone|Phone) (?:Phone |Telephone )?Number|(?:Additional |Other )?Email Address|Social Media Identifier|(?:Additional|Other) Social Media Handle|(?:City|State\/Province|Postal Zone\/ZIP Code|ZIP Code)(?: \(\d+\))?$|(?:Arrival|Departure) City|Location(?: \(\d+\))?|National Identification Number|U\.S\. Social Security Number|U\.S\. Taxpayer ID Number|Passport(?:\/Travel Document)? (?:Number|Book Number)|Visa Number|Driver's License Number|(?:Country\/Region|Place) of Birth|Name of Institution|Course of Study|Employer Name|Job Title|Supervisor(?:'s (?:Surname|Given Name))?|Language Name|Clan or Tribe Name|Organization Name|Branch of Service|Rank\/Position|Military Specialty|Primary \/ Secondary \/ Work Phone Number|Contact Person Name in the U\.S\.|Present Employer or School|Preparer)(?:\b|\s*\(|$)/i.test(q))
    return true;
  return false;
}

export function textForCyrillicCheck(answer) {
  return String(answer || '').replace(/^(?:YES|NO)\s*[,;]\s*/i, '')
    .replace(/\b\d{1,2}\s+[А-ЯЁа-яё]+\s+\d{4}\b/gu, '')
    .replace(/\b\d{1,2}\s+[A-Z]+\s+\d{4}\b/gi, '').trim();
}
