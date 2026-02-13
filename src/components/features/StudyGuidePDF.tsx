
import React from 'react';
import { LENORMAND_CARDS } from '../../../constants';
import { SpreadType } from '../../../types';
import * as Geometry from '../../../geometryService';

interface StudyGuidePDFProps {
  board: (number | null)[];
  spreadType: SpreadType;
  selectedHouse: number | null;
  cardAnalysis: string | null;
  userName: string;
}

export const StudyGuidePDF = React.forwardRef<HTMLDivElement, StudyGuidePDFProps>(
  ({ board, spreadType, selectedHouse, cardAnalysis, userName }, ref) => {
    
    // Preparação dos dados de Geometria para Overlay SVG
    const lines: { x1: number, y1: number, x2: number, y2: number, color: string, type: string, strokeDash?: string }[] = [];

    if (selectedHouse !== null && spreadType === 'mesa-real') {
      const origin = Geometry.getRelativeCoords(selectedHouse);

      // 1. Espelhamento (Azul - Tracejado)
      const mirrors = Geometry.getEspelhamentos(selectedHouse);
      mirrors.forEach(target => {
        const dest = Geometry.getRelativeCoords(target);
        lines.push({ 
          x1: origin.x, y1: origin.y, 
          x2: dest.x, y2: dest.y, 
          color: '#3b82f6', // blue-500
          type: 'Espelho',
          strokeDash: '4, 2'
        }); 
      });

      // 2. Cavalos (Roxo - Sólido)
      const knights = Geometry.getCavalo(selectedHouse);
      knights.forEach(target => {
        const dest = Geometry.getRelativeCoords(target);
        lines.push({ 
          x1: origin.x, y1: origin.y, 
          x2: dest.x, y2: dest.y, 
          color: '#a855f7', // purple-500
          type: 'Cavalo' 
        }); 
      });

      // 3. Diagonais (Laranja - Sólido Fino)
      const diags = [...Geometry.getDiagonaisSuperiores(selectedHouse), ...Geometry.getDiagonaisInferiores(selectedHouse)];
      diags.forEach(target => {
        const dest = Geometry.getRelativeCoords(target);
        lines.push({ 
          x1: origin.x, y1: origin.y, 
          x2: dest.x, y2: dest.y, 
          color: '#f97316', // orange-500
          type: 'Diagonal' 
        }); 
      });
    }

    return (
      <div id="printable-guide" ref={ref} className="bg-white text-slate-900 font-inter w-[297mm] h-[210mm] p-8 relative overflow-hidden flex flex-col">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-end border-b-4 border-indigo-600 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-cinzel font-black text-indigo-950 uppercase tracking-[0.2em]">LUMINA</h1>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Guia de Estudo Técnico • Laboratório</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-slate-900">{userName}</p>
            <p className="text-xs text-slate-500">{new Date().toLocaleDateString('pt-BR')} • {spreadType.replace('-', ' ').toUpperCase()}</p>
          </div>
        </div>

        <div className="flex gap-8 h-full">
          
          {/* Coluna Esquerda: Wireframe da Mesa */}
          <div className="w-2/3 flex flex-col relative">
            <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 mb-3 bg-indigo-50 p-2 rounded-lg inline-block w-fit">
              Diagrama de Conexões
            </h3>
            
            {/* Grid Container */}
            <div className="relative border-2 border-slate-200 rounded-xl bg-slate-50/30 p-4 flex-grow">
              
              {/* Renderização do Grid (Mesa Real) */}
              {spreadType === 'mesa-real' && (
                <div className="grid grid-cols-8 gap-2 h-full content-start">
                  {/* Primeiras 32 Cartas */}
                  {Array.from({ length: 32 }).map((_, i) => {
                    const cardId = board[i];
                    // Guard Clause: Verifica se o ID existe antes de buscar
                    const card = cardId ? LENORMAND_CARDS.find(c => c.id === cardId) : null;
                    const isSelected = i === selectedHouse;
                    
                    return (
                      <div key={i} className={`relative aspect-[2/3] border rounded flex flex-col items-center justify-center p-1 text-center transition-all ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white z-10 shadow-lg' : 'bg-white border-slate-300 text-slate-400'}`}>
                        <span className={`text-[8px] font-black absolute top-0.5 left-1 ${isSelected ? 'text-indigo-200' : 'text-slate-300'}`}>{i + 1}</span>
                        {card ? (
                          <>
                            <span className="text-sm font-bold leading-none mb-1 mt-1">{card.id}</span>
                            <span className="text-[6px] uppercase font-bold truncate w-full px-0.5">{card.name}</span>
                          </>
                        ) : (
                           // Renderização vazia segura
                           null 
                        )}
                      </div>
                    );
                  })}
                  
                  {/* Veredito (Casas 33-36) - Visualmente centralizado na grade de 8 colunas */}
                  <div className="col-span-8 flex justify-center gap-2 mt-4 pt-4 border-t border-slate-200 border-dashed">
                     {Array.from({ length: 4 }).map((_, i) => {
                        const idx = 32 + i;
                        const cardId = board[idx];
                        const card = cardId ? LENORMAND_CARDS.find(c => c.id === cardId) : null;
                        const isSelected = idx === selectedHouse;
                        return (
                          <div key={idx} className={`w-[11%] aspect-[2/3] border rounded flex flex-col items-center justify-center p-1 text-center ${isSelected ? 'bg-indigo-600 text-white' : 'bg-white border-slate-300 text-slate-400'}`}>
                            <span className="text-[8px] font-black">{idx + 1}</span>
                            {card ? (
                                <>
                                    <span className="text-sm font-bold leading-none mb-1">{card.id}</span>
                                    <span className="text-[6px] uppercase font-bold truncate w-full">{card.name}</span>
                                </>
                            ) : null}
                          </div>
                        );
                     })}
                  </div>
                </div>
              )}

              {/* Overlay SVG para Linhas Geométricas */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible p-4">
                 <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                      <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
                    </marker>
                 </defs>
                 {lines.map((line, i) => {
                    // Converter coordenadas relativas da grade (0-7, 0-3) para porcentagem do SVG
                    // Grid principal (32 cartas) ocupa aproximadamente a parte superior do container.
                    // Ajuste fino baseado no layout visual CSS (grid gap, padding)
                    
                    const xStart = (line.x1 * 12.5) + 6.25; // 100 / 8 = 12.5% por coluna, centro = +6.25%
                    const yStart = (line.y1 * 18) + 10;     // Estimativa visual ajustada para a altura das linhas no PDF
                    
                    const xEnd = (line.x2 * 12.5) + 6.25;
                    const yEnd = (line.y2 * 18) + 10;

                    return (
                        <g key={i}>
                           <line 
                             x1={`${xStart}%`} y1={`${yStart}%`} 
                             x2={`${xEnd}%`} y2={`${yEnd}%`} 
                             stroke={line.color} 
                             strokeWidth="2" 
                             strokeDasharray={line.strokeDash || "0"}
                             opacity="0.7"
                             markerEnd="url(#arrowhead)"
                           />
                           <circle cx={`${xStart}%`} cy={`${yStart}%`} r="3" fill={line.color} />
                        </g>
                    );
                 })}
              </svg>
            </div>
            
            {/* Legenda */}
            <div className="flex gap-6 mt-4 justify-center text-[10px] uppercase font-bold text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
               <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-blue-500 border-t border-dashed border-blue-500"></div> Espelho (Reflexo)</div>
               <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-purple-500"></div> Cavalo (Indireto)</div>
               <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-orange-500"></div> Diagonal (Modulador)</div>
            </div>
          </div>

          {/* Coluna Direita: Análise Técnica IA */}
          <div className="w-1/3 flex flex-col">
            <h3 className="text-xs font-black uppercase tracking-widest text-indigo-600 mb-3 bg-indigo-50 p-2 rounded-lg inline-block w-fit">
              Análise Técnica do Mentor
            </h3>
            <div className="flex-grow bg-slate-50 rounded-xl border border-slate-200 p-6 overflow-hidden relative">
               {cardAnalysis ? (
                 <div className="prose prose-sm prose-indigo text-[10px] leading-relaxed font-medium text-slate-700 h-full overflow-hidden">
                    {/* Renderização simplificada do Markdown para PDF */}
                    {cardAnalysis.split('\n').map((line, k) => {
                       if (line.startsWith('###')) return <h4 key={k} className="text-indigo-800 font-bold uppercase mt-4 mb-2 border-b border-indigo-200 pb-1">{line.replace(/#/g, '')}</h4>;
                       if (line.startsWith('**')) return <p key={k} className="font-bold text-indigo-900 mt-2 mb-1">{line.replace(/\*\*/g, '')}</p>;
                       if (line.startsWith('-')) return <li key={k} className="ml-2 mb-1 marker:text-indigo-400">{line.replace('-', '')}</li>;
                       return <p key={k} className="mb-2 text-justify">{line}</p>;
                    })}
                 </div>
               ) : (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                    <p className="text-4xl mb-4">⚖️</p>
                    <p className="text-xs font-bold uppercase">Aguardando Análise.</p>
                    <p className="text-[9px]">Selecione uma casa e peça ajuda ao Mentor.</p>
                 </div>
               )}
               
               {/* Watermark */}
               <div className="absolute bottom-4 right-4 opacity-10 pointer-events-none">
                  <span className="text-4xl font-black font-cinzel text-indigo-900">LUMINA</span>
               </div>
            </div>
            
            <div className="mt-4 bg-amber-50 border border-amber-200 p-3 rounded-lg">
               <p className="text-[9px] text-amber-800 font-bold uppercase text-center">
                  Documento Didático • IA Generativa • Não substitui consultoria profissional.
               </p>
            </div>
          </div>
        </div>

      </div>
    );
  }
);

StudyGuidePDF.displayName = 'StudyGuidePDF';
