import type { Comment, Post, User } from "./api";

function person(username: string, displayName: string, bio: string): User {
  return { _id: username, username, displayName, bio, role: "member", createdAt: "2025-10-12T12:00:00Z" };
}

const me = person("alex_dev", "Alex Rivera", "Desarrollo productos web y pruebo ideas en esta comunidad. Me interesan la accesibilidad y el diseño de APIs.");
const nina = person("nina_codes", "Nina Torres", "Ingeniera de datos. Comparto experimentos de rendimiento con MongoDB y Node.js.");
const leo = person("leo_ui", "Leo Vega", "Diseño interfaces accesibles para la web. Trabajo con React y TypeScript.");
const topics = [{ slug:"backend",name:"Backend" },{ slug:"frontend",name:"Frontend" },{ slug:"datos",name:"Datos" }];
const date = (hours = 0) => new Date(Date.now() - hours * 3600000).toISOString();
function article(id:string, author:User, topic:string, title:string, body:string, tags:string[], code:string, hours:number): Post {
  return { _id:id, author, topic, title, body, tags, createdAt:date(hours),
    reactions:{ like:12 + hours, insightful:4 }, snippets:code ? [{ language:"js", code }] : [] };
}
const posts = [
  article("indices",nina,"datos","¿Qué índice necesita un feed de publicaciones?",
    "Quería listar las publicaciones de cada tema en orden cronológico. Puse el campo de igualdad primero y añadí un desempate por identificador. ¿Cómo comprobarías si MongoDB aprovecha el índice?",
    ["mongodb","rendimiento"],"db.posts.createIndex({ topic: 1, createdAt: -1, _id: -1 })",2),
  article("teclado",leo,"frontend","Navegar con Tab también es probar una interfaz",
    "Desconecta el ratón y recorre el menú. Al cerrar con Escape, el foco debería regresar al botón que lo abrió. Una prueba pequeña que detecta muchos errores.",
    ["react","accesibilidad"],"",5),
  article("sesiones",me,"backend","Cómo evito mostrar datos de la sesión anterior",
    "Al cambiar de cuenta restablezco las consultas activas y vuelvo a pedir el perfil. En el servidor también revoco la sesión anterior.",
    ["node","react"],"await queryClient.resetQueries()",21),
  article("paginacion",nina,"backend","Paginación estable cuando llegan nuevas entradas",
    "El orden por fecha no basta si dos publicaciones comparten el mismo instante. Uso el identificador como segundo criterio de orden.",
    ["mongodb","node"],"posts.sort({ createdAt: -1, _id: -1 })",45)
];
posts[1].bookmarked=true;
const comments: (Comment & {post:string})[] = [
  { _id:"c1", post:"indices", author:leo, depth:0, body:"Revisaría executionStats y compararía las claves examinadas con los documentos devueltos.",createdAt:date(1) },
  { _id:"c2", post:"indices", parent:"c1", author:nina, depth:1, body:"Buena idea. También miraría si aparece una etapa SORT.",createdAt:date() }
];
const notice = { _id:"n1", kind:"comment", actor:leo, post:"indices", read:false, createdAt:date(1) };
let sequence=0;
const page = (items:unknown[]) => ({items,page:1,hasMore:false});
const reports = new Set<string>();

// Estado efímero por pestaña. Ninguna operación usa la red ni credenciales.
export function simulate(path:string, method:string, input?:unknown):unknown {
  const url = new URL("/"+path.replace(/^\/+/, ""), "https://demo.invalid");
  const [,resource,id,action] = url.pathname.split("/");
  const param = (key:string) => url.searchParams.get(key);
  const data = (input ?? {}) as Record<string,string>;
  if (resource==="users") {
    if (id==="me" && method==="PATCH") Object.assign(me,{displayName:data.displayName,bio:data.bio});
    const user = id==="me" ? me : [me,nina,leo].find(u=>u.username===id);
    if (!user) throw Error("Perfil fuera de la demo");
    return user;
  }
  if (resource==="topics") return topics;
  if (resource==="tags") return [...new Set(posts.flatMap(p=>p.tags))].map(slug=>({slug}));
  if (resource==="notifications") {
    if (method==="PATCH") notice.read=true;
    return {...page([notice]),unreadCount:notice.read?0:1};
  }
  if (resource==="moderation" && id==="reports" && method==="POST") {
    if (reports.has(data.target)) throw Error("Ya reportaste este contenido en la demo");
    reports.add(data.target);
    return {id:"report-"+reports.size};
  }
  if (!["posts","bookmarks","search"].includes(resource)) throw Error("Acción no disponible en la demo");
  if (!id && method==="POST") {
    const key="nuevo-"+(++sequence);
    posts.unshift({...input as Post, _id:key,author:me,createdAt:date()});
    return {id:key};
  }
  if (!id) {
    const q=param("q")?.trim().toLowerCase().replace(/^#/, "");
    const rows=posts.filter(p=>(resource!=="bookmarks"||p.bookmarked) &&
      (!param("author")||p.author.username===param("author")) && (!param("topic")||param("topic")===p.topic) &&
      (!param("tag")||p.tags.includes(param("tag")!)) && (!q||[p.title,p.body,p.author.username,p.author.displayName,p.topic,...p.snippets.map(s=>s.code),...p.tags].join(" ").toLowerCase().includes(q)));
    if (param("sort")==="old") rows.reverse();
    if (param("sort")==="relevance" && q) rows.sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q)));
    return page(rows);
  }
  const post=posts.find(p=>p._id===id);
  if (!post) throw Error("Esta publicación ya no está disponible en la demo");
  if (action==="comments") {
    if (method==="POST") {
      const parent=comments.find(c=>c._id===data.parent && c.post===id);
      const key="comentario-"+(++sequence);
      comments.push({_id:key,post:id,author:me,body:data.body,parent:parent?._id,depth:parent?parent.depth+1:0,createdAt:date()});
      return {id:key};
    }
    return page(comments.filter(c=>c.post===id && (c.parent??null)===param("parent")));
  }
  if (action==="bookmark") post.bookmarked=method==="PUT";
  else if (action==="reaction") {
    const counts=post.reactions??={};
    if(post.myReaction) counts[post.myReaction]--;
    post.myReaction=method==="DELETE"?undefined:data.kind;
    if(post.myReaction) counts[post.myReaction]=(counts[post.myReaction]??0)+1;
  } else if (method==="PUT") {
    if(post.author!==me) throw Error("Solo puedes editar tus publicaciones");
    Object.assign(post,input,{author:me,_id:id});
    return {id};
  }
  return post;
}
