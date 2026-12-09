import { youtubeId as y } from '../../lib/video';
const id='dQw4w9WgXcQ'; const ok:[string,string|null][]=[
[`https://www.youtube.com/watch?v=${id}`,id],[`https://youtu.be/${id}?si=abc`,id],[`https://youtube.com/shorts/${id}`,id],[`https://www.youtube.com/live/${id}?feature=share`,id],
[`https://m.youtube.com/watch?feature=share&v=${id}&t=10s`,id],[`https://www.youtube.com/embed/${id}`,id],[` ${id} `,id],[`youtu.be/${id}`,id],
['https://vimeo.com/123456789',null],['https://evil.com/watch?v='+id,null],['https://www.youtube.com/playlist?list=PL123',null],['lixo',null],[`https://www.youtube.com/embed/videoseries?list=PL1`,null],['https://www.youtube.com/embed/live_stream?channel=UC1',null],['geometria',null],['aulaquimica',null]];
let f=0; for(const [i,e] of ok){const r=y(i); if(r!==e){f++;console.log('FALHA',i,r)}} console.log(f?'falhas '+f:'todos ok');
