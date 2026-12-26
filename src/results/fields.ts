import type { Row } from '../batch/process'

export function fields(row: Row) {
  const cin = row.kind === 'CIN' ? row.details : null
  return {
    entity: row.kind === 'CIN' ? 'Company' : row.kind === 'LLPIN' ? 'LLP' : 'Unknown',
    listing: row.details?.listing ?? '',
    state: row.details?.state ?? '',
    year: row.details?.year ?? '',
    type: row.details?.companyType ?? '',
    industry: cin?.industryCode ?? '',
    registration: cin?.registrationNumber ?? '',
  }
}
