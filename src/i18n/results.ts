import type { RegistryCode } from '../reference/registries'
import type { CompanyTypeCode } from '../reference/companyTypes'
import type { Row } from '../batch/process'
import type { ValidationError } from '../validation/shared'
import { FIRST_CIN_YEAR } from '../validation/cin'
import { fields } from '../results/fields'

export const states: Record<RegistryCode, string> = {
  AN: 'अंडमान और निकोबार द्वीपसमूह', AP: 'आंध्र प्रदेश', AR: 'अरुणाचल प्रदेश', AS: 'असम',
  BR: 'बिहार', CH: 'चंडीगढ़', CT: 'छत्तीसगढ़', DD: 'दमन और दीव', DL: 'दिल्ली',
  DN: 'दादरा और नगर हवेली', GA: 'गोवा', GJ: 'गुजरात', HP: 'हिमाचल प्रदेश',
  HR: 'हरियाणा', JH: 'झारखंड', JK: 'जम्मू और कश्मीर', KA: 'कर्नाटक', KL: 'केरल',
  LD: 'लक्षद्वीप', LH: 'लद्दाख', MH: 'महाराष्ट्र', ML: 'मेघालय', MN: 'मणिपुर',
  MP: 'मध्य प्रदेश', MZ: 'मिज़ोरम', NL: 'नागालैंड', OD: 'ओडिशा', OR: 'ओडिशा',
  PB: 'पंजाब', PN: 'पुणे, महाराष्ट्र', PY: 'पुदुचेरी', RJ: 'राजस्थान', SK: 'सिक्किम',
  TG: 'तेलंगाना', TN: 'तमिलनाडु', TR: 'त्रिपुरा', TS: 'तेलंगाना', TZ: 'कोयंबटूर, तमिलनाडु',
  UP: 'उत्तर प्रदेश', UR: 'उत्तराखंड', UT: 'उत्तराखंड', WB: 'पश्चिम बंगाल',
}

export const types: Record<CompanyTypeCode, string> = {
  PLC: 'पब्लिक लिमिटेड कंपनी', PTC: 'प्राइवेट लिमिटेड कंपनी', OPC: 'एक व्यक्ति कंपनी',
  GOI: 'केंद्र सरकार की कंपनी', SGC: 'राज्य सरकार की कंपनी', NPL: 'गैर-लाभकारी कंपनी',
  FTC: 'विदेशी संबद्धता वाली निजी कंपनी', FLC: 'विदेशी संबद्धता वाली पब्लिक कंपनी',
  GAP: 'गारंटी और संघ की पब्लिक श्रेणी', GAT: 'गारंटी और संघ की निजी श्रेणी',
  ULL: 'असीमित देयता वाली पब्लिक कंपनी', ULT: 'असीमित देयता वाली निजी कंपनी',
}

export function displayFields(row: Row, lang: 'hi' | 'en') {
  const data = fields(row)
  if (lang === 'en') return data
  const entity = { CIN: 'कंपनी', LLPIN: 'LLP', Unknown: 'अज्ञात' }[row.kind]
  if (row.valid === false) return { ...data, entity }
  if (row.kind === 'LLPIN') {
    return { ...data, entity, type: 'सीमित देयता भागीदारी', listing: 'लागू नहीं',
      state: 'नंबर में नहीं है', year: 'नंबर में नहीं है' }
  }
  return {
    ...data, entity, listing: row.details.listingCode === 'L' ? 'सूचीबद्ध' : 'गैर-सूचीबद्ध',
    state: row.valid === null ? row.details.registryCode : states[row.details.registryCode], type: types[row.details.companyTypeCode],
  }
}

const corrections: Record<ValidationError['field'], string> = {
  identifier: 'फ़ॉर्मैट पहचान में नहीं आया। एक लाइन में 21 चिह्नों वाला CIN या ABC-1234 जैसा LLPIN डालें।',
  listing: 'पहले स्थान पर L (सूचीबद्ध) या U (गैर-सूचीबद्ध) लिखें।',
  registry: 'राज्य या रजिस्ट्री के लिए स्थान 7–8 पर दो अंग्रेज़ी अक्षर (A–Z) लिखें।',
  industry: 'उद्योग कोड के लिए स्थान 2–6 पर पाँच अंक (0–9) लिखें।',
  year: 'गठन के साल के लिए स्थान 9–12 पर चार अंक (0–9) लिखें।',
  companyType: 'कंपनी के प्रकार के लिए स्थान 13–15 पर तीन अंग्रेज़ी अक्षर (A–Z) लिखें।',
  registration: 'पंजीकरण नंबर के लिए स्थान 16–21 पर छह अंक (0–9) लिखें।',
  prefix: 'LLPIN की शुरुआत तीन अंग्रेज़ी अक्षरों (A–Z) से करें।',
  hyphen: 'चौथे स्थान पर हाइफ़न (-) लगाएँ, जैसे AAA-1234 में।',
  suffix: 'हाइफ़न के बाद चार अंक (0–9) लिखें।',
}

export function explain(row: Row, error: ValidationError, lang: 'en' | 'hi') {
  if (lang === 'en') return error.message
  if (error.code === 'invisible') return `स्थान ${error.position} पर अदृश्य चिह्न ${error.character} है। छिपे हुए चिह्न हटाकर फिर जाँचें।`
  if (error.field === 'year' && error.code === 'length') return 'गठन के साल में ठीक चार अंक होने चाहिए (स्थान 9–12)।'
  if (error.code === 'length') {
    return `${row.kind} में ${row.kind === 'CIN' ? 21 : 8} चिह्न होने चाहिए। अभी ${Array.from(row.normalized).length} हैं। बीच की खाली जगह भी जाँचें।`
  }
  if (error.code === 'early') return `गठन का साल ${row.normalized.slice(8,12)} बहुत पुराना है। ${FIRST_CIN_YEAR} से मौजूदा साल तक का साल लिखें।`
  if (error.code === 'future') return 'गठन का साल मौजूदा साल के बाद का नहीं हो सकता।'
  if (error.code === 'zero') return 'गठन का साल 0000 नहीं हो सकता।'
  if (error.code === 'unsupported' && row.kind === 'CIN') {
    const chars = Array.from(row.normalized)
    const code = error.field === 'registry' ? chars.slice(6, 8) : chars.slice(12, 15)
    const label = error.field === 'registry' ? 'राज्य या रजिस्ट्री' : 'कंपनी के प्रकार'
    return `${label} का कोड ${code.join('')} हमारी सूची में नहीं है। मूल दस्तावेज़ से मिलाएँ।`
  }
  return corrections[error.field]
}
