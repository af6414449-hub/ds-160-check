import { countryCode } from './personal-comments.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const cityLabel = /^(?:City|(?:Spouse's |Former Spouse's )?City of Birth|City where issued|Arrival City|Departure City|(?:Employer|School|Contact) City)(?:\s*\(\d+\))?$/i;
const regionLabel = /^(?:State\/Province|State\/Province of Birth|(?:Spouse's |Former Spouse's )?State\/Province of Birth|State\/Province where issued)(?:\s*\(\d+\))?$/i;
const countryLabel = /^(?:Country\/Region|Country\/Region of Birth|(?:Spouse's |Former Spouse's )?Country\/Region of Birth|Country\/Region where issued)(?:\s*\(\d+\))?$/i;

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
    if (!/^(?:Current Location|(?:Spouse's |Former Spouse's )?Place of Birth|Place of Issue)$/i.test(target.question)) continue;
    const parts = clean(target.answer).split(',').map(clean).filter(Boolean);
    if (parts.length < 2) continue;
    const country = parts.at(-1), city = parts[0];
    if (!countryCode(country) || absent.test(city) || results.some(item => item.target === target)) continue;
    results.push({ target, city, country, region: parts.slice(1, -1).join(', ') });
  }
  return results;
}

