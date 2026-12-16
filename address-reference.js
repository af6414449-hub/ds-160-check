export function isAddressReference(value) {
  return /^\s*same\s+as\s+(?:(?:the\s+)?(?:home|mailing|residential|present|current|employer|school|u\.?s\.?\s+contact)(?:\s+address)?|above|[^,;]+?\s+address)(?=\s*(?:$|[,;.!]))/iu.test(String(value || ''));
}

export function sourceAddressIsReference(source, index) {
  for (let i = index; i >= Math.max(0, index - 6); i--) {
    const label = String(source[i]?.question || '').trim();
    if (/^(?:(?:Home|Mailing|Street|Employer|School|U\.S\. Contact|Present Employer or School) Address|Address of Institution|Address where you will stay in the U\.S\.)(?:\s*\((?:Line 1|\d+)\))?$/i.test(label))
      return isAddressReference(source[i].answer);
    if (i !== index && !/^(?:City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Country\/Region|(?:Home |Mailing |Street )?Address \(Line 2\))$/i.test(label)) break;
  }
  return false;
}
