import { countryCode } from './personal-comments.js';
import { isAddressQuestion } from './extended-address-checks.js';
import { isAddressReference, sourceAddressIsReference } from './address-reference.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const cityLabel = /^(?:City|(?:Spouse's |Former Spouse's )?City of Birth|City where issued|Arrival City|Departure City|(?:Employer|School|Contact) City)(?:\s*\(\d+\))?$/i;
const regionLabel = /^(?:State\/Province|State\/Province of Birth|(?:Spouse's |Former Spouse's )?State\/Province of Birth|State\/Province where issued)(?:\s*\(\d+\))?$/i;
const countryLabel = /^(?:Country\/Region|Country\/Region of Birth|(?:Spouse's |Former Spouse's )?Country\/Region of Birth|Country\/Region where issued)(?:\s*\(\d+\))?$/i;
const addressLabel = /^(?:Home Address|Mailing Address|Street Address|Employer Address|Address of Institution|Present Employer or School Address|School Address|U\.S\. Contact Address|Address where you will stay in the U\.S\.|Friend's Address)(?:\s*\(\d+\))?$/i;

// Match the original PDF fields before the interface combines address components.
export function collectGeographyFields(entries, source = []) {
  const ordered = [...entries].sort((a, b) => a.order - b.order);
  const results = [];
  const targetFor = row => ordered.find(entry => entry.order === row.order)
    || ordered.filter(entry => entry.order <= row.order).at(-1);
  for (let i = 0; i < source.length; i++) {
    const row = source[i];
    const label = clean(row.question), city = clean(row.answer);
    if (!cityLabel.test(label) || absent.test(city)) continue;
    const target = targetFor(row);
    if (isAddressReference(target?.answer) || sourceAddressIsReference(source, i)) continue;
    if (!target || target.section === 'Personal Information' && /(?:Place of Birth|Country\/Region of Birth)/i.test(target.question)) continue;
    let region = '', country = /^(?:Arrival|Departure) City$/i.test(label) ? 'UNITED STATES' : '';
    if (!country) {
      for (let j = i + 1; j < Math.min(source.length, i + 7); j++) {
        const next = source[j], name = clean(next.question);
        if (cityLabel.test(name) || /^(?:Home Address|Mailing Address|Street Address|Employer Address|Address of Institution|Present Employer or School Address)/i.test(name)) break;
        if (regionLabel.test(name)) region = clean(next.answer);
        if (countryLabel.test(name)) { country = clean(next.answer); break; }
        // Do not associate a country from an unrelated field group.
        if (!/^(?:State\/Province|.*State\/Province of Birth|.*State\/Province where issued|Postal Zone\/(?:ZIP|Zip) Code|ZIP Code|Postal Code)(?:\s*\(\d+\))?$/i.test(name)) break;
      }
    }
    if (!country && ['U.S. Contact', 'SEVIS'].includes(target.section)) country = 'UNITED STATES';
    if (absent.test(country)) continue;
    results.push({ target, city, country, region: absent.test(region) ? '' : region });
  }
  // Some PDF versions print location as a single answer.
  for (const target of entries) {
    if (isAddressReference(target.answer)) continue;
    const combinedAddress = / \/ (?:Street Address|Address)(?: \/ |$)/i.test(clean(target.question));
    if ((addressLabel.test(clean(target.question)) || isAddressQuestion(clean(target.question)) || combinedAddress) && !results.some(item => item.target === target)) {
      let value = clean(target.answer);
      if (combinedAddress) {
        const start = source.findIndex(row => row.order === target.order);
        const address = start < 0 ? null : source.slice(start + 1, start + 10)
          .find(row => /^(?:Street Address|Address)$/i.test(clean(row.question)));
        if (!address) continue;
        value = clean(address.answer);
        if (isAddressReference(value)) continue;
      }
      const parts = value.split(',').map(clean).filter(Boolean);
      const country = parts.length > 2 && countryCode(parts.at(-1)) ? parts.pop()
        : target.section === 'U.S. Contact' || target.section === 'SEVIS' || /^Address where you will stay/i.test(target.question) ? 'US' : '';
      if (country && parts.length >= 2) {
        if (/^\d[\d -]{2,9}$/u.test(parts.at(-1))) parts.pop();
        else if (parts.length >= 3) parts[parts.length - 1] = parts.at(-1).replace(/\s+\d{3,5}(?:-\d{4})?$/u, '');
        if (parts.length >= 3 && !/\d/u.test(parts.at(-2))) {
          const region = parts.pop(), city = parts.pop();
          if (city && !absent.test(city)) results.push({ target, city, region, country });
        }
      }
      continue;
    }
    if (!/^(?:Current Location|(?:Spouse's |Former Spouse's )?Place of Birth|Place of Issue)$/i.test(target.question)) continue;
    const parts = clean(target.answer).split(',').map(clean).filter(Boolean);
    if (parts.length < 2) continue;
    const country = parts.at(-1), city = parts[0];
    if (!countryCode(country) || absent.test(city) || results.some(item => item.target === target)) continue;
    results.push({ target, city, country, region: parts.slice(1, -1).join(', ') });
  }
  return results;
}

