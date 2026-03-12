import { GoogleGenAI } from "@google/genai";
import { Case, Client } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const generateLegalDocument = async (
  docType: string,
  caseData: Case,
  clientData: Client,
  additionalInstructions: string = ""
): Promise<string> => {
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `
    Você é um assistente jurídico especializado. Gere um documento jurídico profissional do tipo: "${docType}".
    
    DETALHES DO CASO:
    - Título: ${caseData.title}
    - Número do Processo: ${caseData.caseNumber}
    - Tribunal: ${caseData.court}
    - Status: ${caseData.status}
    
    DETALHES DO CLIENTE:
    - Nome: ${clientData.name}
    - E-mail: ${clientData.email || 'N/A'}
    - Telefone: ${clientData.phone || 'N/A'}
    - Endereço: ${clientData.address || 'N/A'}
    
    INSTRUÇÕES ADICIONAIS:
    ${additionalInstructions}
    
    Por favor, forneça o documento em formato Markdown jurídico profissional. Inclua campos para assinaturas e datas onde apropriado.
    O idioma deve ser Português do Brasil, seguindo as normas da ABNT e do CNJ.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    return response.text || "Falha ao gerar o documento.";
  } catch (error) {
    console.error("Error generating document:", error);
    return "Ocorreu um erro ao gerar o documento.";
  }
};
