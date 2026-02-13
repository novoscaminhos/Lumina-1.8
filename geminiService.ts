
import { GoogleGenAI } from "@google/genai";
import { LENORMAND_CARDS, LENORMAND_HOUSES, AFRODITE_HOUSES } from "./constants";
import { SpreadType, StudyLevel, ReadingTheme } from "./types";
import * as Geometry from "./geometryService";

const getCardName = (id: number | null) => {
  if (id === null) return "Vazio";
  return LENORMAND_CARDS.find(c => c.id === id)?.name || "Desconhecido";
};

export const getDetailedCardAnalysis = async (
  boardState: (number | null)[], 
  selectedIndex: number, 
  theme: ReadingTheme = 'Geral',
  spreadType: SpreadType = 'mesa-real',
  level: StudyLevel = 'Iniciante',
  isStudyMode: boolean = false,
  accessType: string = 'full' // Novo parâmetro para controle de conteúdo
) => {
  if (!process.env.API_KEY) return "Configuração de API pendente.";
  
  const selectedCardId = boardState[selectedIndex];
  if (selectedCardId === null) return "Selecione uma casa ocupada para análise.";

  const card = LENORMAND_CARDS.find(c => c.id === selectedCardId);
  
  let house;
  if (spreadType === 'relogio') {
    if (selectedIndex === 12) {
      // Manual object creation for the center card context
      house = { id: 113, name: "Tom da Leitura", theme: "Síntese Anual", month: "Centro", zodiac: "N/A" } as any; 
    } else {
      house = LENORMAND_HOUSES.find(h => h.id === (101 + selectedIndex));
    }
  } else if (spreadType === 'templo-afrodite') {
    house = AFRODITE_HOUSES[selectedIndex];
  } else {
    house = LENORMAND_HOUSES[selectedIndex];
  }

  if (!house) return "Erro ao localizar contexto da casa.";

  // Contexto Geométrico Base
  let geometries: any = {};

  // Se for Trial, enviamos menos contexto geométrico para economizar tokens e focar no básico
  const includeDeepGeometry = accessType === 'full' || accessType === 'premium' || accessType === 'admin';

  if (spreadType === 'mesa-real') {
    // Uso da nova função agregadora para o Modo Estudo
    const rawGeometry = Geometry.getCardGeometry(selectedIndex, spreadType);
    
    if (rawGeometry && includeDeepGeometry) {
      geometries = {
        card_at_house_meaning: `A carta ${card?.name} na casa ${house.name} (Casa ${selectedIndex + 1})`,
        technical_connections: {
          mirrors: rawGeometry.mirrors.map(idx => ({ card: getCardName(boardState[idx]), house: idx + 1 })),
          knights: rawGeometry.knights.map(idx => ({ card: getCardName(boardState[idx]), house: idx + 1 })),
          diagonals: rawGeometry.diagonals.map(idx => ({ card: getCardName(boardState[idx]), house: idx + 1 }))
        },
        frame_cards: rawGeometry.frame.map(idx => getCardName(boardState[idx]))
      };
    } else {
      // Fallback simplificado para Trial ou erro
      geometries = {
        significado_basico: "Análise direta da carta na casa.",
        nota: "Geometria avançada restrita ao plano Premium."
      };
    }
  } else if (spreadType === 'relogio') {
    const centerCardName = getCardName(boardState[12]);
    geometries = {
        temporal_context: {
            month: house.month,
            zodiac: house.zodiac,
            house_theme: house.theme
        },
        central_influence: {
            center_card: centerCardName,
            role: "Filtro Central e Regente do Ano"
        },
        // Oculta eixos complexos no Trial
        oposto: includeDeepGeometry ? getCardName(boardState[Geometry.getOposicaoRelogio(selectedIndex)]) : "Conteúdo Premium",
        eixo_conceitual: includeDeepGeometry ? Geometry.getEixoConceitualRelogio(selectedIndex) : "Conteúdo Premium",
    };
  } else if (spreadType === 'mesa-9') {
     const isCenter = selectedIndex === 4;
     geometries = {
         posicao_na_grade: isCenter ? "CENTRO (Foco)" : "Periferia/Influência",
         foco_central_leitura: getCardName(boardState[4])
     };
  } else if (spreadType === 'templo-afrodite') {
      geometries = {
          plano_relacional: house.theme,
          tipo_de_fluxo: "Comparativo entre polos"
      };
  }

  const context = {
    spreadType,
    level,
    selected: { 
        card: card?.name, 
        house: house.name, 
        house_theme_original: house.theme,
        polarity: card?.polarity,
    },
    reading_expansion_theme: theme,
    geometries
  };

  // LÓGICA DE PROMPT DUAL (ORÁCULO vs PROFESSOR) + RESTRIÇÃO TRIAL
  let systemBase = isStudyMode 
  ? `Aja como um Professor Sênior de Lenormand (Escola Alemã). Foco: Didática, Sintaxe e Mecânica.`
  : `Aja como um Oráculo Moderno e Místico. Foco: Interpretação, Aconselhamento e Síntese.`;

  // INJEÇÃO DA TRAVA DE CONTEÚDO
  let restrictions = "";
  if (accessType === 'trial') {
    restrictions = `
    ATENÇÃO - MODO DEMONSTRAÇÃO (TRIAL):
    1. Seja extremamente conciso. Responda em no máximo 500 caracteres.
    2. Não forneça detalhes profundos sobre geometria (cavalos, espelhos).
    3. Finalize a resposta com uma frase convidando o usuário a desbloquear a análise completa.
    `;
  } else {
    restrictions = `
    MODO PREMIUM (ACESSO TOTAL):
    1. Forneça uma análise técnica profunda, detalhada e sem limites de tamanho.
    2. Explique as conexões geométricas (espelhos, cavalos, diagonais) se aplicável.
    3. Cruze os significados da Carta com a Casa de forma rica.
    `;
  }

  const systemPrompt = `${systemBase}\n${restrictions}`;

  const userPrompt = `
      DADOS DA LEITURA:
      Carta: ${card?.name}
      Casa: ${house.name} (Tema: ${house.theme})
      Contexto: ${JSON.stringify(geometries)}
      Nível do Estudante: ${level}
       Tema da Pergunta: ${theme}
      
      Gere a resposta em Markdown estruturado.
  `;

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: systemPrompt + "\n" + userPrompt,
    });
    return response.text || "Erro na síntese.";
  } catch (error) {
    return "Erro de conexão com o Mentor.";
  }
};
