import assert from 'node:assert/strict';
const base=process.argv[2] || 'http://127.0.0.1:4317';
async function run(kind,value,options={}) {
 const r=await fetch(base+'/api/consulta/'+kind,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({value,...options})});
 if(!r.headers.get('content-type')?.includes('application/json')) throw Error(kind+' HTTP '+r.status+' resposta não JSON');
 const d=await r.json();
 console.log(kind,r.status,d.error??d.total??d['Razão social']??d.Logradouro??d.length);
 return d
}
const results=await Promise.allSettled([
 run('cnpj','00000000000191').then(d=>assert.match(d['Razão social'],/BANCO DO BRASIL/)),
 run('cep','01001000').then(d=>assert.equal(d.Município,'São Paulo')),
 run('processo','00008323520184013202').then(d=>assert.ok(d[0]?.numeroProcesso)),
 run('djen','00008323520184013202',{from:'2025-05-01',to:'2025-05-15'}).then(d=>assert.ok(Array.isArray(d.items))),
 run('djen','123456',{uf:'SP',from:'2025-05-01',to:'2025-05-31'}).then(d=>assert.ok(Array.isArray(d.items))),
 run('cnpj','123').then(d=>assert.ok(d.error))
])

for(const r of results) if(r.status==='rejected'){console.error(r.reason.message);process.exitCode=1;}
