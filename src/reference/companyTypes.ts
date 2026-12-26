// Encoded categories only. See docs/research.md for the ASI and CAG sources.
export const companyTypes = {
  PLC: 'Public limited company',
  PTC: 'Private limited company',
  OPC: 'One Person Company',
  GOI: 'Union government company',
  SGC: 'State government company',
  NPL: 'Not-for-profit company',
  FTC: 'Foreign-associated private company',
  FLC: 'Foreign-associated public company',
  GAP: 'Public guarantee and association category',
  GAT: 'Private guarantee and association category',
  ULL: 'Public unlimited liability company',
  ULT: 'Private unlimited liability company',
} as const

export type CompanyTypeCode = keyof typeof companyTypes
