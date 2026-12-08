// Dropi — relais Cloudflare : reçoit le travail d'un élève et le dépose dans le dossier Nuage de sa classe.
// Variable à régler dans Cloudflare (Settings > Variables) : CLASSES, au format JSON
//   {"4e B": "https://nuage03.apps.education.fr/s/AbCdEf123", "3e A": "https://nuage03.apps.education.fr/s/XyZ987"}
// Chaque lien est un partage public du Nuage réglé sur « Dépôt de fichiers » (sans mot de passe).

// shortcut: Cloudflare (offre gratuite) refuse les envois de plus de 100 Mo ; passer à l'offre payante pour plus.
export const MAX = 100 * 1024 * 1024;
export const EXT = ['pdf', 'doc', 'docx', 'odt', 'mp4', 'mov', 'mp3', 'm4a', 'webm', 'ogg', 'wav'];

// « Le Coadou » → « le-coadou » : sans accents ni caractères gênants pour un nom de fichier
export const clean = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function fileName({ nom, prenom, classe, ext, n }) {
  return [clean(nom), clean(prenom), clean(classe)].join('.') + (n > 1 ? '-' + n : '') + '.' + ext;
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Dropi-Classe, X-Dropi-Nom, X-Dropi-Prenom, X-Dropi-Ext, X-Dropi-N',
};
const reply = (status, data) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

function classes(env) {
  try { return JSON.parse(env.CLASSES || '{}'); } catch { return {}; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET' && url.pathname === '/classes') return reply(200, { classes: Object.keys(classes(env)) });
    if (request.method !== 'POST' || url.pathname !== '/depot') return reply(404, { error: 'Adresse inconnue.' });

    // Les infos arrivent dans des en-têtes (encodés) pour ne pas avoir à lire le fichier en mémoire.
    const h = (k) => { try { return decodeURIComponent(request.headers.get('X-Dropi-' + k) || '').trim(); } catch { return ''; } };
    const classe = h('Classe'), nom = h('Nom'), prenom = h('Prenom'), ext = h('Ext').toLowerCase();
    const n = Math.max(1, Math.min(50, parseInt(h('N'), 10) || 1));
    const share = classes(env)[classe];
    if (!share) return reply(400, { error: 'Classe inconnue.' });
    if (!clean(nom) || !clean(prenom)) return reply(400, { error: 'Nom et prénom obligatoires.' });
    if (!EXT.includes(ext)) return reply(400, { error: 'Type de fichier non accepté.' });
    const size = Number(request.headers.get('Content-Length'));
    if (!size) return reply(400, { error: 'Fichier vide.' });
    if (size > MAX) return reply(413, { error: 'Fichier trop lourd (100 Mo maximum).' });

    let host, token;
    try {
      const u = new URL(share);
      host = u.origin;
      token = u.pathname.split('/s/')[1].split('/')[0];
    } catch { return reply(500, { error: 'Lien Nuage mal réglé pour cette classe.' }); }

    const name = fileName({ nom, prenom, classe, ext, n });
    const res = await fetch(host + '/public.php/webdav/' + encodeURIComponent(name), {
      method: 'PUT',
      headers: {
        Authorization: 'Basic ' + btoa(token + ':'),
        'Content-Type': request.headers.get('Content-Type') || 'application/octet-stream',
        'If-None-Match': '*', // ne jamais écraser le travail précédent d'un élève
      },
      body: request.body,
    });
    if (res.ok) return reply(200, { ok: true, name });
    // Un fichier de ce nom existe déjà : la page renvoie avec le numéro suivant (-2, -3…)
    if (res.status === 412 || res.status === 403 || res.status === 409) return reply(409, { exists: true, name });
    return reply(502, { error: 'Le Nuage a refusé le dépôt (' + res.status + ').' });
  },
};
