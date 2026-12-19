export async function consult(kind:string, value:string, options = {}) {
  const response = await fetch('/api/consulta/'+kind,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({value:value.replace(/[.\s\/-]/g,''), ...options})
  });
  const data=await response.json();
  if(!response.ok) throw new Error(data.error || 'Consulta indisponível.');
  return data;
}

export async function searchProcess(number:string) {
  const records=await consult('processo',number);
  return records[0] ?? null;
}
