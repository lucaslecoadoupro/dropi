// node worker.test.mjs — vérifie le relais sans toucher au vrai Nuage
import assert from 'node:assert/strict';
import worker, { fileName } from './worker.js';

assert.equal(fileName({ nom: 'Le Coadou', prenom: 'Léa-Zoé', classe: '4e B', ext: 'pdf' }), 'le-coadou.lea-zoe.4e-b.pdf');
assert.equal(fileName({ nom: 'Martín', prenom: 'José', classe: '3e A', ext: 'm4a', n: 2 }), 'martin.jose.3e-a-2.m4a');

const env = { CLASSES: JSON.stringify({ '4e B': 'https://nuage03.apps.education.fr/s/TOKEN123' }) };
const calls = [];
let nuageStatus = 201;
globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(null, { status: nuageStatus }); };

const depot = (headers, body = 'abc') => worker.fetch(new Request('https://relai.test/depot', {
  method: 'POST', body,
  headers: { 'Content-Length': String(body.length), 'X-Dropi-Classe': encodeURIComponent('4e B'), 'X-Dropi-Nom': 'Dupont', 'X-Dropi-Prenom': encodeURIComponent('Léa'), 'X-Dropi-Ext': 'pdf', ...headers },
}), env);

let r = await worker.fetch(new Request('https://relai.test/classes'), env);
assert.deepEqual(await r.json(), { classes: ['4e B'] });

r = await depot({});
assert.equal(r.status, 200);
assert.equal((await r.json()).name, 'dupont.lea.4e-b.pdf');
assert.equal(calls[0].url, 'https://nuage03.apps.education.fr/public.php/webdav/dupont.lea.4e-b.pdf');
assert.equal(calls[0].init.headers.Authorization, 'Basic ' + btoa('TOKEN123:'));
assert.equal(calls[0].init.headers['If-None-Match'], '*');

nuageStatus = 412;
r = await depot({ 'X-Dropi-N': '2' });
assert.equal(r.status, 409);
assert.equal((await r.json()).name, 'dupont.lea.4e-b-2.pdf');

assert.equal((await depot({ 'X-Dropi-Classe': '5e Z' })).status, 400);
assert.equal((await depot({ 'X-Dropi-Ext': 'exe' })).status, 400);
assert.equal((await depot({ 'X-Dropi-Nom': '' })).status, 400);
assert.equal((await depot({ 'Content-Length': String(200 * 1024 * 1024) })).status, 413);
assert.equal(calls.length, 2, 'les envois refusés ne doivent pas atteindre le Nuage');
console.log('worker OK');
