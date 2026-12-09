// Servidor falso (só para testar o próprio script de carga, sem tocar em nada real).
import http from 'node:http';
const sessao = { access_token: 'x.y.z', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1' } };
http.createServer(async (req, res) => {
  if (req.url.startsWith('/auth/v1/token')) { let b = ''; for await (const c of req) b += c; const { password } = JSON.parse(b); if (password === 'errada') { res.writeHead(400); return res.end('{}'); } res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(sessao)); }
  const tem = /sb-[0-9a-z]+-auth-token/.test(req.headers.cookie || '');
  const ok = tem && /^base64-/.test((req.headers.cookie.match(/sb-[0-9a-z]+-auth-token(?:\.0)?=([^;]+)/) || [])[1] || '');
  if (!ok) { res.writeHead(307, { Location: '/entrar' }); return res.end(); }
  setTimeout(() => { if (req.url.includes('plano') && Math.random() < .3) { res.writeHead(500); return res.end('erro'); } res.writeHead(200); res.end('<html>ok</html>'); }, 20 + Math.random() * 60);
}).listen(Number(process.argv[2] || 8799), () => console.log('mock no ar'));
