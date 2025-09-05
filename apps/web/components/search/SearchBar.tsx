'use client'
import { useState } from 'react'
import { X } from 'lucide-react'

export function SearchBar({ value, onChange, onSubmit, placeholder }:{
  value:string, onChange:(v:string)=>void, onSubmit:()=>void, placeholder?:string
}){
  const [chips, setChips] = useState<string[]>([])
  const [input, setInput] = useState('')

  function addChip(){
    const trimmed = input.trim()
    if(!trimmed) return
    const next = [...chips, trimmed]
    setChips(next); setInput(''); onChange(next.join(' '))
    onSubmit()
  }
  function removeChip(i:number){
    const next = chips.filter((_,idx)=>idx!==i)
    setChips(next); onChange(next.join(' '))
  }

  return (
    <div className="rounded-2xl border bg-white p-2">
      <div className="flex flex-wrap gap-2 p-1">
        {chips.map((c,i)=>(
          <span key={i} className="inline-flex items-center gap-1 rounded-xl bg-neutral-100 px-2 py-1 text-sm">
            {c}
            <button aria-label={`Remove ${c}`} onClick={()=>removeChip(i)} className="hover:text-red-600">
              <X size={14} />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addChip() }}}
          placeholder={placeholder}
          className="flex-1 min-w-[200px] p-2 outline-none"
        />
      </div>
    </div>
  )
}
