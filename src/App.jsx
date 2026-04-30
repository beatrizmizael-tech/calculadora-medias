import { useState } from "react"

const CATEGORIES = {
  tecnica:    { label: "Técnicas",    color: "#F59E0B", shadow: "rgba(245,158,11,0.18)"  },
  exatas:     { label: "Exatas",      color: "#8B5CF6", shadow: "rgba(139,92,246,0.18)"  },
  humanas:    { label: "Humanas",     color: "#10B981", shadow: "rgba(16,185,129,0.18)"  },
  linguagens: { label: "Linguagens",  color: "#F472B6", shadow: "rgba(244,114,182,0.18)" },
  especiais:  { label: "Especiais",   color: "#94A3B8", shadow: "rgba(148,163,184,0.18)" },
}

const CAT_ORDER = ["tecnica", "exatas", "humanas", "linguagens", "especiais"]
const BIM_TYPE  = { 1: "normal", 2: "feira", 3: "normal", 4: "feira" }

const SUBJECTS = [
  { id:1,  name:"Org. Empresarial",     category:"tecnica",    part1:["teste","trabalho"] },
  { id:2,  name:"TCC",                  category:"tecnica",    part1:["trabalho"]          },
  { id:3,  name:"Estágio",              category:"tecnica",    part1:["trabalho"]          },
  { id:4,  name:"Tópicos Avançados",    category:"tecnica",    part1:["teste","trabalho"] },
  { id:5,  name:"Banco de Dados",       category:"tecnica",    part1:["teste","trabalho"] },
  { id:6,  name:"Metodologia",          category:"tecnica",    part1:["teste","trabalho"] },
  { id:7,  name:"Análise Estática",     category:"tecnica",    part1:["teste","trabalho"] },
  { id:8,  name:"Geometria Espacial",   category:"exatas",     part1:["teste","trabalho"] },
  { id:9,  name:"Estatística",          category:"exatas",     part1:["teste","trabalho"] },
  { id:10, name:"Álgebra",              category:"exatas",     part1:["teste","trabalho"] },
  { id:11, name:"Física",               category:"exatas",     part1:["teste","trabalho"] },
  { id:12, name:"Química",              category:"exatas",     part1:["teste","trabalho"] },
  { id:13, name:"Biologia",             category:"humanas",    part1:["teste","trabalho"] },
  { id:14, name:"Geografia",            category:"humanas",    part1:["teste","trabalho"] },
  { id:15, name:"Filosofia/Sociologia", category:"humanas",    part1:["trabalho"]          },
  { id:16, name:"História",             category:"humanas",    part1:["teste","trabalho"] },
  { id:17, name:"Português",            category:"linguagens", part1:["teste","trabalho"] },
  { id:18, name:"Literatura",           category:"linguagens", part1:["teste","trabalho"] },
  { id:19, name:"Redação",              category:"linguagens", part1:["trabalho"]          },
  { id:20, name:"Inglês",               category:"linguagens", part1:["teste","trabalho"] },
  { id:21, name:"Espanhol",             category:"linguagens", part1:["teste","trabalho"] },
  { id:22, name:"Educação Física",      category:"especiais",  part1:[], special:true     },
  { id:23, name:"Projeto de Vida",      category:"especiais",  part1:[], special:true     },
]

const EVAL_LABEL = { teste:"Teste", trabalho:"Trabalho", prova:"Prova", feira:"Feira", nota:"Nota" }
const EVAL_MAX   = { teste:7, trabalho:3, prova:10, feira:10, nota:10 }

function round(v) {
  if (v === "" || v === null || v === undefined) return null
  const n = Number(v)
  if (isNaN(n)) return null
  return Math.ceil(n * 2) / 2
}

function getEvals(subject, bim, part1) {
  if (subject.special) return ["nota"]
  if (BIM_TYPE[bim] === "feira") return ["feira", "prova"]
  return [...part1, "prova"]
}

// Retorna { avg, partial }
// Fórmula: (Parte1 + Prova) / 2  ou  (Feira + Prova) / 2
function calcBimAvg(subject, bim, grades, part1) {
  const g = grades[bim]?.[subject.id] || {}

  if (subject.special) {
    return { avg: round(g.nota), partial: false }
  }

  if (BIM_TYPE[bim] === "feira") {
    const f = round(g.feira)
    const p = round(g.prova)
    const vals = [f, p].filter(v => v !== null)
    if (!vals.length) return { avg: null, partial: false }
    const rawAvg = vals.reduce((a, b) => a + b, 0) / 2
    return { avg: round(rawAvg), partial: vals.length < 2 }
  }

  // Normal: (Teste + Trabalho + Prova) / 2
  const p1vals  = part1.map(e => round(g[e])).filter(v => v !== null)
  const prova   = round(g.prova)
  if (!p1vals.length && prova === null) return { avg: null, partial: false }
  const p1sum   = p1vals.reduce((a, b) => a + b, 0)
  const total   = p1sum + (prova ?? 0)
  const partial = p1vals.length < part1.length || prova === null
  return { avg: round(total / 2), partial }
}

function finalAvg(subject, bim, grades, part1) {
  const { avg, partial } = calcBimAvg(subject, bim, grades, part1)
  return partial ? null : avg
}

function hasMissing(subject, bim, grades, part1) {
  const g = grades[bim]?.[subject.id] || {}
  return getEvals(subject, bim, part1).some(e => {
    const v = g[e]; return v === null || v === undefined || v === ""
  })
}

function avgColor(v) {
  if (v === null) return "#475569"
  if (v >= 6) return "#10B981"
  if (v >= 4) return "#F59E0B"
  return "#EF4444"
}

const INIT_STATE = { grades: { 1:{}, 2:{}, 3:{}, 4:{} }, part1Config: {}, finalLabels: {}, subjectNames: {} }

function loadLS() {
  try { const s = localStorage.getItem("boletim_v2"); return s ? JSON.parse(s) : INIT_STATE }
  catch { return INIT_STATE }
}
function saveLS(s) {
  try { localStorage.setItem("boletim_v2", JSON.stringify(s)) } catch {}
}

export default function App() {
  const [app, setApp]             = useState(loadLS)
  const [bim, setBim]             = useState(1)
  const [modal, setModal]         = useState(null)
  const [editG, setEditG]         = useState({})
  const [editP1, setEditP1]       = useState([])
  const [editFinalLbl, setEditFinalLbl] = useState("Prova")
  const [editName, setEditName]   = useState("")

  const { grades, part1Config, finalLabels, subjectNames } = app
  const getPart1      = s => part1Config[s.id] ?? s.part1
  const getFinalLabel = (sid, b) => finalLabels?.[sid]?.[b] ?? "Prova"
  const getName       = s => subjectNames?.[s.id] ?? s.name

  const openModal = s => {
    setModal(s.id)
    setEditG({ ...(grades[bim]?.[s.id] || {}) })
    setEditP1([...(part1Config[s.id] ?? s.part1)])
    setEditFinalLbl(getFinalLabel(s.id, bim))
    setEditName(getName(s))
  }
  const closeModal = () => setModal(null)

  const saveModal = () => {
    const next = {
      grades:       { ...grades, [bim]: { ...grades[bim], [modal]: { ...editG } } },
      part1Config:  { ...part1Config, [modal]: editP1 },
      finalLabels:  { ...finalLabels, [modal]: { ...(finalLabels?.[modal] || {}), [bim]: editFinalLbl } },
      subjectNames: { ...subjectNames, [modal]: editName.trim() || (SUBJECTS.find(s => s.id === modal)?.name) },
    }
    setApp(next); saveLS(next); closeModal()
  }

  const toggleP1 = k => setEditP1(p =>
    p.includes(k)
      ? p.filter(e => e !== k)
      : [...p, k].sort((a, b) => ["teste","trabalho"].indexOf(a) - ["teste","trabalho"].indexOf(b))
  )

  const currentSub = SUBJECTS.find(s => s.id === modal)
  const isNormal   = BIM_TYPE[bim] === "normal"

  const semSum = s => {
    const a1 = finalAvg(s, 1, grades, getPart1(s))
    const a2 = finalAvg(s, 2, grades, getPart1(s))
    if (a1 === null || a2 === null) return null
    return a1 + a2
  }
  const annSum = s => {
    const avgs = [1,2,3,4].map(b => finalAvg(s, b, grades, getPart1(s)))
    if (avgs.some(v => v === null)) return null
    return avgs.reduce((a, b) => a + b, 0)
  }

  const totalComplete = SUBJECTS.filter(s => {
    const { avg, partial } = calcBimAvg(s, bim, grades, getPart1(s))
    return avg !== null && !partial
  }).length

  return (
    <div style={{ minHeight:"100vh", background:"#0D0F17", color:"#E2E8F0", fontFamily:"'DM Sans',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=DM+Sans:wght@300;400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        .card{transition:transform .15s,box-shadow .15s;cursor:pointer}
        .card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.35)}
        .bim-tab,.tog-btn{transition:all .15s;cursor:pointer;border:none;font-family:'DM Sans',sans-serif}
        .bim-tab:hover,.tog-btn:hover{opacity:.8}
        .pulse{animation:pulse 2s infinite}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
        .fade-in{animation:fadeIn .18s ease}
        @keyframes fadeIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
        input[type=number]{-moz-appearance:textfield}
        input[type=number]::-webkit-inner-spin-button{display:none}
        .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:10px}
        @media(max-width:480px){.grid{grid-template-columns:1fr}}
        ::-webkit-scrollbar{width:5px;height:5px}
        ::-webkit-scrollbar-track{background:#141720}
        ::-webkit-scrollbar-thumb{background:#2A2D3A;border-radius:3px}
      `}</style>

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"clamp(14px,4vw,28px)" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:20, gap:12, flexWrap:"wrap" }}>
          <div>
            <h1 style={{ fontFamily:"'Bricolage Grotesque'", fontSize:"clamp(20px,5vw,28px)", fontWeight:700, letterSpacing:"-0.5px" }}>
              Boletim <span style={{ color:"#6366F1" }}>2026</span>
            </h1>
            <p style={{ color:"#475569", fontSize:13, marginTop:4 }}>Clique em qualquer matéria para lançar notas</p>
          </div>
          {totalComplete > 0 && (
            <div style={{ background:"#141720", border:"1px solid #1E2130", borderRadius:10, padding:"8px 14px", textAlign:"right" }}>
              <div style={{ fontSize:9, color:"#475569", textTransform:"uppercase", letterSpacing:"1px" }}>Concluídas</div>
              <div style={{ fontFamily:"'Bricolage Grotesque'", fontSize:20, fontWeight:700, color:"#6366F1", lineHeight:1.1 }}>
                {totalComplete}<span style={{ fontSize:11, color:"#334155" }}>/{SUBJECTS.length}</span>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:8, marginBottom:20, overflowX:"auto", paddingBottom:2 }}>
          {[1,2,3,4].map(b => {
            const active = b === bim
            return (
              <button key={b} className="bim-tab" onClick={() => setBim(b)} style={{
                padding:"9px 16px", borderRadius:10, fontSize:13, fontWeight:600, whiteSpace:"nowrap", flexShrink:0,
                background: active ? "#6366F1" : "#141720",
                color:      active ? "#fff"    : "#475569",
                outline:    active ? "none"    : "1px solid #1E2130",
              }}>
                {b}° Bimestre
                <span style={{ fontSize:10, fontWeight:400, opacity:.65, marginLeft:5 }}>
                  · {BIM_TYPE[b] === "feira" ? "Feira" : "Teste"}
                </span>
              </button>
            )
          })}
        </div>

        {/* Info do bimestre */}
        <div style={{ background:"#141720", border:"1px solid #1E2130", borderRadius:10, padding:"9px 13px", marginBottom:20, fontSize:12, color:"#64748B", display:"flex", gap:14, flexWrap:"wrap" }}>
          {BIM_TYPE[bim] === "normal" ? (
            <>
              <span><b style={{ color:"#94A3B8" }}>Teste</b> até 7</span>
              <span><b style={{ color:"#94A3B8" }}>Trabalho</b> até 3</span>
              <span><b style={{ color:"#94A3B8" }}>Prova</b> até 10</span>
              <span style={{ color:"#334155" }}>Média = (Teste+Trabalho + Prova) ÷ 2</span>
            </>
          ) : (
            <>
              <span><b style={{ color:"#94A3B8" }}>Feira</b> até 10</span>
              <span><b style={{ color:"#94A3B8" }}>Prova</b> até 10</span>
              <span style={{ color:"#334155" }}>Média = (Feira + Prova) ÷ 2</span>
            </>
          )}
        </div>

        {/* Legenda */}
        <div style={{ display:"flex", flexWrap:"wrap", gap:"5px 14px", marginBottom:22 }}>
          {Object.entries(CATEGORIES).map(([k,c]) => (
            <div key={k} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11 }}>
              <div style={{ width:7, height:7, borderRadius:"50%", background:c.color }} />
              <span style={{ color:"#475569" }}>{c.label}</span>
            </div>
          ))}
          <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:11 }}>
            <div className="pulse" style={{ width:7, height:7, borderRadius:"50%", background:"#F59E0B" }} />
            <span style={{ color:"#475569" }}>Pendente</span>
          </div>
        </div>

        {/* Categorias */}
        {CAT_ORDER.map(catKey => {
          const cat     = CATEGORIES[catKey]
          const catSubs = SUBJECTS.filter(s => s.category === catKey)
          return (
            <div key={catKey} style={{ marginBottom:26 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                <div style={{ width:3, height:15, borderRadius:2, background:cat.color }} />
                <h2 style={{ fontFamily:"'Bricolage Grotesque'", fontSize:11, fontWeight:700, color:cat.color, textTransform:"uppercase", letterSpacing:"1.5px" }}>
                  {cat.label}
                </h2>
                <div style={{ flex:1, height:1, background:"#1A1D27" }} />
              </div>

              <div className="grid">
                {catSubs.map(subject => {
                  const part1           = getPart1(subject)
                  const { avg, partial} = calcBimAvg(subject, bim, grades, part1)
                  const missing         = hasMissing(subject, bim, grades, part1)
                  const g               = grades[bim]?.[subject.id] || {}
                  const evals           = getEvals(subject, bim, part1)
                  const c               = CATEGORIES[subject.category]
                  const ss              = semSum(subject)
                  const as              = annSum(subject)

                  return (
                    <div key={subject.id} className="card" onClick={() => openModal(subject)} style={{
                      background:"#141720",
                      border:`1px solid ${missing ? "rgba(245,158,11,0.2)" : "#1C2030"}`,
                      borderLeft:`3px solid ${c.color}`,
                      borderRadius:10, padding:"12px 13px", position:"relative",
                    }}>
                      {missing && (
                        <div className="pulse" style={{ position:"absolute", top:10, right:10, width:7, height:7, borderRadius:"50%", background:"#F59E0B", boxShadow:"0 0 8px rgba(245,158,11,.7)" }} />
                      )}

                      <div style={{ fontFamily:"'Bricolage Grotesque'", fontWeight:600, fontSize:13, marginBottom:8, paddingRight:14, lineHeight:1.3 }}>
                        {getName(subject)}
                      </div>

                      <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginBottom:10 }}>
                        {evals.map(e => {
                          const raw    = g[e]
                          const filled = raw !== null && raw !== undefined && raw !== ""
                          const val    = filled ? round(raw) : null
                          const lbl    = e === "prova" && subject.category === "tecnica"
                            ? getFinalLabel(subject.id, bim)
                            : EVAL_LABEL[e]
                          return (
                            <div key={e} style={{
                              display:"flex", alignItems:"center", gap:3, padding:"2px 7px", borderRadius:5, fontSize:11,
                              background: filled ? `${c.color}18` : "transparent",
                              border:     filled ? `1px solid ${c.color}40` : "1px dashed rgba(245,158,11,.3)",
                              color:      filled ? c.color : "#F59E0B",
                            }}>
                              <span style={{ opacity:.55, fontSize:9 }}>{lbl}</span>
                              <span style={{ fontWeight:700 }}>{filled ? val.toFixed(1) : "—"}</span>
                            </div>
                          )
                        })}
                      </div>

                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
                        <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                          <span style={{ fontSize:10, color:"#334155" }}>
                            {avg !== null ? (partial ? "parcial" : "média bim.") : "sem notas"}
                          </span>
                          {ss !== null && (
                            <span style={{ fontSize:10, fontWeight:600, color: ss >= 12 ? "#10B981" : "#EF4444" }}>
                              S1: {ss.toFixed(1)}/12 {ss >= 12 ? "✓" : "✗"}
                            </span>
                          )}
                          {as !== null && (
                            <span style={{ fontSize:10, fontWeight:600, color: as >= 24 ? "#10B981" : "#EF4444" }}>
                              Ano: {as.toFixed(1)}/24 {as >= 24 ? "✓" : "✗"}
                            </span>
                          )}
                        </div>
                        {avg !== null && (
                          <div style={{ display:"flex", alignItems:"baseline", gap:1 }}>
                            <span style={{ fontFamily:"'Bricolage Grotesque'", fontWeight:700, fontSize:20, color:avgColor(avg) }}>
                              {avg.toFixed(1)}
                            </span>
                            {partial && <span style={{ fontSize:11, color:"#F59E0B" }}>*</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal */}
      {modal && currentSub && (() => {
        const c     = CATEGORIES[currentSub.category]
        const evals = getEvals(currentSub, bim, editP1)
        const previewGrades = { ...grades, [bim]: { ...grades[bim], [modal]: editG } }
        const preview = calcBimAvg(currentSub, bim, previewGrades, editP1)

        return (
          <div onClick={closeModal} style={{
            position:"fixed", inset:0, background:"rgba(0,0,0,.78)", backdropFilter:"blur(6px)",
            display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:16,
          }}>
            <div className="fade-in" onClick={e => e.stopPropagation()} style={{
              background:"#141720", border:`1px solid ${c.color}44`, borderRadius:16,
              padding:22, width:"min(calc(100vw - 32px), 380px)",
              boxShadow:`0 24px 80px rgba(0,0,0,.6), 0 0 60px ${c.shadow}`,
              maxHeight:"90vh", overflowY:"auto",
            }}>

              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18 }}>
                <div>
                  <div style={{ fontSize:10, color:c.color, textTransform:"uppercase", letterSpacing:"1.5px", marginBottom:3 }}>
                    {CATEGORIES[currentSub.category].label} · {bim}° Bimestre
                    <span style={{ color:"#334155", marginLeft:6 }}>
                      ({BIM_TYPE[bim] === "feira" ? "Feira" : "Teste"})
                    </span>
                  </div>
                  {currentSub.category === "tecnica" ? (
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      style={{
                        fontFamily:"'Bricolage Grotesque'", fontSize:18, fontWeight:700, lineHeight:1.2,
                        background:"transparent", border:"none", borderBottom:`1px dashed ${c.color}55`,
                        color:"#E2E8F0", outline:"none", width:"100%", padding:"2px 0",
                      }}
                    />
                  ) : (
                    <h2 style={{ fontFamily:"'Bricolage Grotesque'", fontSize:19, fontWeight:700, lineHeight:1.2 }}>
                      {getName(currentSub)}
                    </h2>
                  )}
                </div>
                <button onClick={closeModal} className="tog-btn" style={{
                  background:"#1E2130", color:"#64748B", width:30, height:30,
                  borderRadius:8, fontSize:18, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0,
                }}>×</button>
              </div>

              {/* Toggles parte 1 — só em bimestres normais, não especiais */}
              {isNormal && !currentSub.special && (
                <div style={{ marginBottom:16 }}>
                  <div style={{ fontSize:10, color:"#475569", textTransform:"uppercase", letterSpacing:"1px", marginBottom:8 }}>
                    Parte 1
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    {["teste","trabalho"].map(k => {
                      const active = editP1.includes(k)
                      return (
                        <button key={k} className="tog-btn" onClick={() => toggleP1(k)} style={{
                          flex:1, padding:"8px 4px", borderRadius:8, fontSize:12, fontWeight:500,
                          background: active ? `${c.color}22` : "#1A1D27",
                          color:      active ? c.color : "#334155",
                          outline:    active ? `1.5px solid ${c.color}55` : "1px solid #1E2130",
                        }}>
                          {EVAL_LABEL[k]}
                          <span style={{ fontSize:10, opacity:.5, marginLeft:4 }}>(até {EVAL_MAX[k]})</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Avaliação final — renomeável só para técnicas em bimestres normais */}
              {isNormal && !currentSub.special && currentSub.category === "tecnica" && (
                <div style={{ marginBottom:16 }}>
                  <div style={{ fontSize:10, color:"#475569", textTransform:"uppercase", letterSpacing:"1px", marginBottom:8 }}>
                    Avaliação final
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    {["Prova","Simulado","Trabalho Final"].map(lbl => {
                      const active = editFinalLbl === lbl
                      return (
                        <button key={lbl} className="tog-btn" onClick={() => setEditFinalLbl(lbl)} style={{
                          flex:1, padding:"8px 4px", borderRadius:8, fontSize:12, fontWeight:500,
                          background: active ? `${c.color}22` : "#1A1D27",
                          color:      active ? c.color : "#334155",
                          outline:    active ? `1.5px solid ${c.color}55` : "1px solid #1E2130",
                        }}>
                          {lbl}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Inputs */}
              <div style={{ display:"flex", flexDirection:"column", gap:11, marginBottom:16 }}>
                {evals.map(e => {
                  const val      = editG[e] ?? ""
                  const rounded  = val !== "" ? round(val) : null
                  const showHint = rounded !== null && rounded !== Number(val)
                  const lbl      = e === "prova" && currentSub.category === "tecnica" ? editFinalLbl : EVAL_LABEL[e]
                  return (
                    <div key={e}>
                      <label style={{ fontSize:10, color:"#475569", textTransform:"uppercase", letterSpacing:"1px", display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                        <span>{lbl}</span>
                        <span style={{ color:"#334155" }}>até {EVAL_MAX[e]}</span>
                      </label>
                      <div style={{ position:"relative" }}>
                        <input
                          type="number" min="0" max={EVAL_MAX[e]} step="0.1"
                          value={val}
                          onChange={ev => setEditG(p => ({ ...p, [e]: ev.target.value }))}
                          placeholder="Não lançada"
                          style={{
                            width:"100%", padding:"10px 36px 10px 13px", borderRadius:9,
                            border:`1px solid ${val !== "" ? c.color+"55" : "#1E2130"}`,
                            background:"#0D0F17", color:"#E2E8F0",
                            fontSize:16, fontFamily:"'DM Sans'", outline:"none",
                          }}
                          onFocus={ev => ev.target.style.borderColor = c.color+"99"}
                          onBlur={ev  => ev.target.style.borderColor = val !== "" ? c.color+"55" : "#1E2130"}
                        />
                        {val !== "" && (
                          <button onClick={() => setEditG(p => ({ ...p, [e]:"" }))} style={{
                            position:"absolute", right:10, top:"50%", transform:"translateY(-50%)",
                            background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:17, padding:0,
                          }}>×</button>
                        )}
                      </div>
                      {showHint && (
                        <div style={{ fontSize:11, color:"#64748B", marginTop:4 }}>
                          Escola arredonda para <span style={{ color:c.color, fontWeight:600 }}>{rounded.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Prévia */}
              {preview.avg !== null && (
                <div style={{ background:"#0D0F17", borderRadius:10, padding:"10px 14px", marginBottom:16, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontSize:12, color:"#475569" }}>
                    Prévia {preview.partial && <span style={{ color:"#F59E0B" }}>(parcial)</span>}
                  </span>
                  <div style={{ display:"flex", alignItems:"baseline", gap:2 }}>
                    <span style={{ fontFamily:"'Bricolage Grotesque'", fontWeight:700, fontSize:22, color:avgColor(preview.avg) }}>
                      {preview.avg.toFixed(1)}
                    </span>
                    {preview.partial && <span style={{ fontSize:12, color:"#F59E0B" }}>*</span>}
                  </div>
                </div>
              )}

              <button onClick={saveModal} style={{
                width:"100%", padding:12, borderRadius:10, border:"none",
                background:c.color, color:"#0D0F17", fontSize:15, fontWeight:700,
                fontFamily:"'DM Sans'", cursor:"pointer", transition:"opacity .15s",
              }}
                onMouseEnter={e => e.currentTarget.style.opacity=".88"}
                onMouseLeave={e => e.currentTarget.style.opacity="1"}
              >
                Salvar
              </button>
            </div>
          </div>
        )
      })()}
    </div>
  )
}