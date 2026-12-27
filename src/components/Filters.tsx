import { usePreferences } from '../i18n/Preferences'
import { Search } from 'lucide-react'
import { defaults, type Filters as Criteria } from '../results/filter'

export function Filters({ value, change }: { value: Criteria; change: (next: Criteria) => void }) {
  const { t } = usePreferences()
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="relative min-w-0 grow basis-full min-[900px]:basis-56">
        <Search size={17} className="absolute top-3.5 left-3 muted" aria-hidden />
        <input type="search" aria-label={t.search} placeholder={t.search} autoComplete="off"
          className="control w-full pl-10" value={value.search}
          onChange={e => change({ ...value, search: e.target.value })} />
      </label>
      <select aria-label={t.validity} className="control max-w-full grow sm:grow-0" value={value.validity}
        onChange={e => change({ ...value, validity: e.target.value })}>
        <option value="">{t.allStatuses}</option><option value="valid">{t.valid}</option><option value="invalid">{t.invalid}</option>
        <option value="review">{t.review}</option>
      </select>
      <select aria-label={t.byEntity} className="control max-w-full grow sm:grow-0" value={value.kind}
        onChange={e => change({ ...value, kind: e.target.value })}>
        <option value="">{t.allEntities}</option><option value="CIN">{t.companies}</option>
        <option value="LLPIN">{t.llps}</option><option value="Unknown">{t.unknown}</option>
      </select>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
        <input type="checkbox" checked={value.duplicates} className="size-5"
          onChange={e => change({ ...value, duplicates: e.target.checked })} />
        {t.duplicatesOnly}
      </label>
      <button className="quiet accent" onClick={() => change(defaults)}>{t.reset}</button>
    </div>
  )
}
