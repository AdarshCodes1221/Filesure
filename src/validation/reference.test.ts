import { describe, expect, it } from 'vitest'
import { companyTypes } from '../reference/companyTypes'
import { registries } from '../reference/registries'
import { validateCin } from './cin'

// Published examples, one per spelling. See docs/registry-evidence.md.
const examples = [
  ['U51909AN2015PTC000250', 'Andaman and Nicobar Islands'],
  ['U24232AP2007PTC055543', 'Andhra Pradesh'],
  ['U70101AR2003PTC007265', 'Arunachal Pradesh'],
  ['U60231AS2006PTC008106', 'Assam'],
  ['U15520BR2002PTC009795', 'Bihar'],
  ['U00060CH2006PTC029581', 'Chandigarh'],
  ['U51395CT2015FTC001738', 'Chhattisgarh'],
  ['U65923DD1992SGC001221', 'Daman and Diu'],
  ['U74999DL2006PTC156205', 'Delhi'],
  ['U93090DN2018PLC005538', 'Dadra and Nagar Haveli'],
  ['U28999GA2019FTC013910', 'Goa'],
  ['U45201GJ2008PTC054561', 'Gujarat'],
  ['U45203HP1999SGC022670', 'Himachal Pradesh'],
  ['U80903HR2008PTC037743', 'Haryana'],
  ['U40108JH2013SGC001702', 'Jharkhand'],
  ['U40101JK1996SGC001418', 'Jammu and Kashmir'],
  ['U51909KA2006PTC038703', 'Karnataka'],
  ['U51909KL1998PTC012688', 'Kerala'],
  ['U05004LD1987GOI004937', 'Lakshadweep'],
  ['U74999LH2021GOI011282', 'Ladakh'],
  ['U67190MH2008PTC183088', 'Maharashtra'],
  ['U45209ML1979SGC001767', 'Meghalaya'],
  ['U51909MN2020OPC014206', 'Manipur'],
  ['U51397MP2008PTC020393', 'Madhya Pradesh'],
  ['U64200MZ2016PTC013294', 'Mizoram'],
  ['U75112NL1970SGC001312', 'Nagaland'],
  ['U24100OD2025PTC047677', 'Odisha'],
  ['U45201OR2020PLC032475', 'Odisha'],
  ['U45202PB2006PTC030135', 'Punjab'],
  ['U29299PN2008PTC131749', 'Pune, Maharashtra'],
  ['U40109PY1993SGC000876', 'Puducherry'],
  ['U14101RJ1994PTC008249', 'Rajasthan'],
  ['U74140SK1999PTC013301', 'Sikkim'],
  ['U70102TG2007FTC052930', 'Telangana'],
  ['U45200TN2008PTC067948', 'Tamil Nadu'],
  ['U66190TR2023PTC014272', 'Tripura'],
  ['U72100TS2024OPC191181', 'Telangana'],
  ['U72200TZ2012FTC017954', 'Coimbatore, Tamil Nadu'],
  ['U93090UP2008PTC036015', 'Uttar Pradesh'],
  ['U40109UR2001SGC025867', 'Uttarakhand'],
  ['U21002UT2025PLC019151', 'Uttarakhand'],
  ['U67120WB1996PLC080794', 'West Bengal'],
] as const

describe('CIN registry coverage', () => {
  it('keeps examples in sync with the supported codes', () => {
    expect(examples.map(([cin]) => cin.slice(6, 8)).sort()).toEqual(Object.keys(registries).sort())
  })

  it.each(examples)('decodes %s as %s without replacing the registry', (cin, state) => {
    expect(validateCin(cin, 2026)).toMatchObject({
      valid: true,
      normalized: cin,
      details: { registryCode: cin.slice(6, 8), state },
    })
  })
})

// Synthetic combinations check decoding only. They make no claim about issuance.
const types = [
  ['PLC', 'Public limited company'],
  ['PTC', 'Private limited company'],
  ['OPC', 'One Person Company'],
  ['GOI', 'Union government company'],
  ['SGC', 'State government company'],
  ['NPL', 'Not-for-profit company'],
  ['FTC', 'Foreign-associated private company'],
  ['FLC', 'Foreign-associated public company'],
  ['GAP', 'Public guarantee and association category'],
  ['GAT', 'Private guarantee and association category'],
  ['ULL', 'Public unlimited liability company'],
  ['ULT', 'Private unlimited liability company'],
] as const

describe('company type coverage', () => {
  it('keeps expectations in sync with the supported types', () => {
    expect(types.map(([code]) => code).sort()).toEqual(Object.keys(companyTypes).sort())
  })

  it.each(types)('decodes %s as %s', (companyTypeCode, companyType) => {
    expect(validateCin(`U12345DL2020${companyTypeCode}000001`, 2026)).toMatchObject({
      valid: true,
      details: { companyTypeCode, companyType },
    })
  })
})
