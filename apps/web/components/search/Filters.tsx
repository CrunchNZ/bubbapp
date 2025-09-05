"use client"

type FiltersProps = {
  gender: string
  setGender: (v:string)=>void
  eyeColor: string
  setEyeColor: (v:string)=>void
  hairColor?: string
  setHairColor?: (v:string)=>void
  minAge: string
  setMinAge: (v:string)=>void
  maxAge: string
  setMaxAge: (v:string)=>void
  minHeight?: string
  setMinHeight?: (v:string)=>void
  maxHeight?: string
  setMaxHeight?: (v:string)=>void
  accents?: string
  setAccents?: (v:string)=>void
  skills?: string
  setSkills?: (v:string)=>void
  onApply: ()=>void
}

export function Filters({ gender, setGender, eyeColor, setEyeColor, hairColor, setHairColor, minAge, setMinAge, maxAge, setMaxAge, minHeight, setMinHeight, maxHeight, setMaxHeight, accents, setAccents, skills, setSkills, onApply }: FiltersProps){
  return (
    <div className="bg-white border rounded-2xl p-4">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
        <select value={gender} onChange={e=>setGender(e.target.value)} className="border rounded-lg px-3 py-2">
          <option value="">Gender</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
          <option value="non_binary">Non-binary</option>
          <option value="prefer_not_to_say">Prefer not to say</option>
        </select>
        <select value={eyeColor} onChange={e=>setEyeColor(e.target.value)} className="border rounded-lg px-3 py-2">
          <option value="">Eye Color</option>
          <option value="blue">Blue</option>
          <option value="green">Green</option>
          <option value="brown">Brown</option>
          <option value="hazel">Hazel</option>
          <option value="grey">Grey</option>
          <option value="amber">Amber</option>
        </select>
        <select value={hairColor || ''} onChange={e=>setHairColor && setHairColor(e.target.value)} className="border rounded-lg px-3 py-2">
          <option value="">Hair Color</option>
          <option value="blonde">Blonde</option>
          <option value="brunette">Brunette</option>
          <option value="black">Black</option>
          <option value="red">Red</option>
          <option value="grey">Grey</option>
          <option value="white">White</option>
        </select>
        <input value={minAge} onChange={e=>setMinAge(e.target.value)} placeholder="Min age" className="border rounded-lg px-3 py-2" />
        <input value={maxAge} onChange={e=>setMaxAge(e.target.value)} placeholder="Max age" className="border rounded-lg px-3 py-2" />
        <input value={minHeight || ''} onChange={e=>setMinHeight && setMinHeight(e.target.value)} placeholder="Min height (cm)" className="border rounded-lg px-3 py-2" />
        <input value={maxHeight || ''} onChange={e=>setMaxHeight && setMaxHeight(e.target.value)} placeholder="Max height (cm)" className="border rounded-lg px-3 py-2" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        <input value={accents || ''} onChange={e=>setAccents && setAccents(e.target.value)} placeholder="Accents (comma-separated)" className="border rounded-lg px-3 py-2" />
        <input value={skills || ''} onChange={e=>setSkills && setSkills(e.target.value)} placeholder="Skills (comma-separated)" className="border rounded-lg px-3 py-2" />
      </div>
      <div className="mt-3 text-right">
        <button onClick={onApply} className="px-3 py-2 border rounded-lg hover:bg-neutral-50 mr-2">Apply</button>
        <button onClick={()=>{ setGender(''); setEyeColor(''); setHairColor && setHairColor(''); setMinAge(''); setMaxAge(''); setMinHeight && setMinHeight(''); setMaxHeight && setMaxHeight(''); setAccents && setAccents(''); setSkills && setSkills('') }} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Clear All</button>
      </div>
    </div>
  )
}
