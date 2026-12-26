import { Search } from 'lucide-react'
import { defaults, type Filters as Criteria } from '../results/filter'

export function Filters({ value, change }: { value: Criteria; change: (next: Criteria) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="relative min-w-0 grow basis-full min-[900px]:basis-56">
        <Search size={17} className="absolute top-3.5 left-3 text-slate-500" aria-hidden />
        <input type="search" aria-label="Search identifiers" placeholder="Search identifiers" autoComplete="off"
          className="control w-full pl-10" value={value.search}
          onChange={e => change({ ...value, search: e.target.value })} />
      </label>
      <select aria-label="Filter by validity" className="control grow sm:grow-0" value={value.validity}
        onChange={e => change({ ...value, validity: e.target.value })}>
        <option value="">All statuses</option><option value="valid">Valid</option><option value="invalid">Invalid</option>
      </select>
      <select aria-label="Filter by entity" className="control grow sm:grow-0" value={value.kind}
        onChange={e => change({ ...value, kind: e.target.value })}>
        <option value="">All entities</option><option value="CIN">Companies</option>
        <option value="LLPIN">LLPs</option><option value="Unknown">Unknown</option>
      </select>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
        <input type="checkbox" checked={value.duplicates} className="size-4 accent-violet-700"
          onChange={e => change({ ...value, duplicates: e.target.checked })} />
        Duplicates only
      </label>
      <button className="quiet text-violet-700" onClick={() => change(defaults)}>Reset filters</button>
    </div>
  )
}
