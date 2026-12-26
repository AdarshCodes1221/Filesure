import { useRef } from 'react'
import { BookOpen, Layers, X } from 'lucide-react'

export function Header() {
  const guide = useRef<HTMLDialogElement>(null)
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="shell flex h-17 items-center justify-between">
        <div className="flex items-center gap-2 text-[23px] font-bold tracking-tight">
          <span className="grid size-9 place-items-center rounded-[10px] bg-violet-700 text-white">
            <Layers aria-hidden size={23} />
          </span>
          <span>File<span className="text-violet-700">Sure</span></span>
        </div>
        <button className="quiet" onClick={() => guide.current?.showModal()}>
          <BookOpen aria-hidden size={17} /> Format guide
        </button>
      </div>
      <dialog ref={guide} aria-labelledby="guide-title" className="m-auto w-[min(92vw,32rem)] rounded-2xl p-5 text-slate-900 shadow-lg backdrop:bg-slate-950/40">
        <div className="flex items-center justify-between">
          <h2 id="guide-title">Format guide</h2>
          <button className="icon-button" aria-label="Close guide" onClick={() => guide.current?.close()}><X size={20} /></button>
        </div>
        <h3 className="mt-4 font-semibold">CIN · Company</h3>
        <code className="my-2 block break-all text-violet-800">L65993PN2007PLC130076</code>
        <p>Listing (L or U), five industry digits, two registry letters, four year digits, three company type letters and six registration digits.</p>
        <h3 className="mt-5 font-semibold">LLPIN · Limited Liability Partnership</h3>
        <code className="my-2 block text-violet-800">AAC-9147</code>
        <p>Three letters, a standard hyphen and four digits. State and year are not encoded. Listing does not apply.</p>
        <p className="mt-5 border-t border-slate-200 pt-4">Use A–Z and 0–9. We ignore blank lines, trim outer spaces and uppercase English letters. Repeated entries stay in the results.</p>
        <p className="mt-3">Press Ctrl or Cmd + Enter in the input to check the list. Copy uses normalized values. Import CSV columns as text to preserve leading zeroes. Formula-like cells have a protective apostrophe.</p>
        <p className="mt-3">Historical codes may be missing from our list. Company types are indicative. Sources disagree on some labels, including FLC. Confirm ownership and status with the MCA.</p>
      </dialog>
    </header>
  )
}
