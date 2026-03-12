import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // DataJud Proxy Route
  app.post("/api/datajud/search", async (req, res) => {
    const { numeroProcesso } = req.body;
    const DATAJUD_API_KEY = process.env.DATAJUD_API_KEY || 'cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==';
    
    // Determine the correct index based on the process number (CNJ format)
    // NNNNNNN-DD.YYYY.J.TR.OOOO
    // Digits: 0-6 (N), 7-8 (D), 9-12 (Y), 13 (J), 14-15 (TR), 16-19 (O)
    const getIndex = (num: string) => {
      if (num.length !== 20) return 'api_publica';
      
      const j = num.charAt(13);
      const tr = num.substring(14, 16);
      
      if (j === '8') { // Justiça Estadual
        const tjMap: Record<string, string> = {
          '01': 'tjac', '02': 'tjal', '03': 'tjap', '04': 'tjam', '05': 'tjba',
          '06': 'tjce', '07': 'tjdft', '08': 'tjes', '09': 'tjgo', '10': 'tjma',
          '11': 'tjmt', '12': 'tjms', '13': 'tjmg', '14': 'tjpa', '15': 'tjpb',
          '16': 'tjpr', '17': 'tjpe', '18': 'tjpi', '19': 'tjrj', '20': 'tjrn',
          '21': 'tjrs', '22': 'tjro', '23': 'tjrr', '24': 'tjsc', '25': 'tjsp',
          '26': 'tjse', '27': 'tjto'
        };
        return tjMap[tr] ? `api_publica_${tjMap[tr]}` : 'api_publica';
      }
      
      if (j === '4') return `api_publica_trf${parseInt(tr)}`; // Justiça Federal
      if (j === '5') return `api_publica_trt${parseInt(tr)}`; // Justiça do Trabalho
      
      return 'api_publica';
    };

    const index = getIndex(numeroProcesso);
    const BASE_URL = `https://api-publica.datajud.cnj.jus.br/${index}`;

    try {
      const response = await fetch(`${BASE_URL}/_search`, {
        method: 'POST',
        headers: {
          'Authorization': `APIKey ${DATAJUD_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: {
            match: {
              numeroProcesso: numeroProcesso
            }
          }
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`DataJud API error (${index}):`, response.status, errorText);
        
        // If specific index fails with 404 or 403, try the global one as fallback
        if (index !== 'api_publica' && (response.status === 404 || response.status === 403)) {
          console.log('Trying fallback to api_publica...');
          const fallbackResponse = await fetch(`https://api-publica.datajud.cnj.jus.br/api_publica/_search`, {
            method: 'POST',
            headers: {
              'Authorization': `APIKey ${DATAJUD_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query: {
                match: {
                  numeroProcesso: numeroProcesso
                }
              }
            }),
          });
          
          if (fallbackResponse.ok) {
            const data = await fallbackResponse.json();
            return res.json(data);
          }
        }
        
        return res.status(response.status).json({ error: 'DataJud API error', details: errorText });
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error('Error proxying DataJud request:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
