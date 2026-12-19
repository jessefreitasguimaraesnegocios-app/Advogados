import assert from 'node:assert/strict';
async function run(kind,value,options={}) {
 const r=await fetch('http://127.0.0.1:4317/api/consulta/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({value,...options})});
 const d=await r.json();
 console.log(kind,r.status,d.error??d.total??d['Razão social']??d.Logradouro??d.length);
 return d
}
await Promise.all([
 run('cnpj','00000000000191').then(d=>assert.match(d['Razão social'],/BANCO DO BRASIL/)),
 run('cep','01001000').then(d=>assert.equal(d.Município,'São Paulo')),
 run('processo','00008323520184013202').then(d=>assert.ok(d[0]?.numeroProcesso)),
 run('djen','00008323520184013202',{from:'2025-05-01',to:'2025-05-15'}).then(d=>assert.ok(Array.isArray(d.items))),
 run('cnpj','123').then(d=>assert.ok(d.error))
])
