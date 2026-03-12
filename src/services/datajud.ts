/**
 * DataJud API Integration Service
 * Based on: https://datajud-wiki.cnj.jus.br/api-publica/
 */

const DATAJUD_API_KEY = 'cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==';
const BASE_URL = 'https://api-publica.datajud.cnj.jus.br/api_publica';

export interface DataJudProcessRequest {
  numeroProcesso: string;
}

export interface DataJudResponse {
  hits: {
    hits: Array<{
      _source: any;
    }>;
  };
}

export const searchProcess = async (caseNumber: string): Promise<any | null> => {
  // Clean case number (remove dots, dashes, etc if needed, but the API usually expects the full CNJ format)
  const cleanedNumber = caseNumber.replace(/[^\d]/g, '');
  
  try {
    const response = await fetch('/api/datajud/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        numeroProcesso: cleanedNumber
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Proxy API error:', response.status, response.statusText, errorData);
      return null;
    }

    const data: DataJudResponse = await response.json();
    if (data.hits.hits.length > 0) {
      return data.hits.hits[0]._source;
    }
    return null;
  } catch (error) {
    console.error('Error fetching from local proxy:', error);
    return null;
  }
};
