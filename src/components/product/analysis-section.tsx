// FILE: src/components/product/analysis-section.tsx
import { Sparkles, ThumbsUp, ThumbsDown, Minus } from 'lucide-react'

interface AnalysisSectionProps {
  analysis: {
    positives: string[]
    negatives: string[]
    neutral: string[]
  }
}

export function AnalysisSection({ analysis }: AnalysisSectionProps) {
  return (
    <div style={{ background:'linear-gradient(145deg,#FFFFFF,#F8F5F0)', borderRadius:24, border:'1px solid rgba(0,0,0,.06)', padding:24, marginBottom:20, boxShadow:'0 6px 24px rgba(0,0,0,.05)' }}>
      <div style={{ fontSize:15, fontWeight:800, color:'#0D0D0D', marginBottom:20, display:'flex', alignItems:'center', gap:8 }}>
        <Sparkles size={16} color="#C17B2F" /> Product Analysis
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
        {/* Positives */}
        <div style={{ padding:'16px', borderRadius:16, background:'rgba(26,107,60,.06)', border:'1px solid rgba(26,107,60,.15)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
            <div style={{ width:28, height:28, borderRadius:9, background:'rgba(26,107,60,.12)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ThumbsUp size={13} color="#1A6B3C"/>
            </div>
            <span style={{ fontSize:12, fontWeight:800, color:'#1A6B3C', textTransform:'uppercase', letterSpacing:'.06em' }}>Positives</span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {analysis.positives.length > 0 ? analysis.positives.map((p, i) => (
              <div key={i} style={{ display:'flex', gap:7, fontSize:12, color:'#2D6B47', lineHeight:1.5 }}>
                <span style={{ color:'#1A6B3C', fontWeight:800, flexShrink:0 }}>✓</span>{p}
              </div>
            )) : <span style={{ fontSize:12, color:'#aaa', fontStyle:'italic' }}>None identified</span>}
          </div>
        </div>

        {/* Negatives */}
        <div style={{ padding:'16px', borderRadius:16, background:'rgba(196,59,59,.05)', border:'1px solid rgba(196,59,59,.14)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
            <div style={{ width:28, height:28, borderRadius:9, background:'rgba(196,59,59,.1)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ThumbsDown size={13} color="#C43B3B"/>
            </div>
            <span style={{ fontSize:12, fontWeight:800, color:'#C43B3B', textTransform:'uppercase', letterSpacing:'.06em' }}>Concerns</span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {analysis.negatives.length > 0 ? analysis.negatives.map((n, i) => (
              <div key={i} style={{ display:'flex', gap:7, fontSize:12, color:'#B83232', lineHeight:1.5 }}>
                <span style={{ color:'#C43B3B', fontWeight:800, flexShrink:0 }}>✗</span>{n}
              </div>
            )) : <span style={{ fontSize:12, color:'#aaa', fontStyle:'italic' }}>No major concerns</span>}
          </div>
        </div>

        {/* Neutral */}
        <div style={{ padding:'16px', borderRadius:16, background:'rgba(0,0,0,.03)', border:'1px solid rgba(0,0,0,.08)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
            <div style={{ width:28, height:28, borderRadius:9, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Minus size={13} color="#777"/>
            </div>
            <span style={{ fontSize:12, fontWeight:800, color:'#777', textTransform:'uppercase', letterSpacing:'.06em' }}>Neutral</span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {analysis.neutral.length > 0 ? analysis.neutral.map((n, i) => (
              <div key={i} style={{ display:'flex', gap:7, fontSize:12, color:'#777', lineHeight:1.5 }}>
                <span style={{ color:'#aaa', flexShrink:0 }}>—</span>{n}
              </div>
            )) : <span style={{ fontSize:12, color:'#aaa', fontStyle:'italic' }}>No neutral points</span>}
          </div>
        </div>
      </div>
    </div>
  )
}