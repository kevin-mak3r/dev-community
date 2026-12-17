import { expect, test, vi } from "vitest";
import { api, type Page, type Post } from "../components/api";

test("demo independiente, sin red ni acceso a cuentas reales",async()=>{
  vi.stubEnv("NEXT_PUBLIC_DEMO","true");
  const network=vi.fn();
  vi.stubGlobal("fetch",network);
  try {
    const feed=await api<Page<Post>>("/posts");
    expect(feed.items).toHaveLength(4);
    expect((await api<Page<Post>>("/search?q=MongoDB&topic=datos")).items).toHaveLength(1);
    expect((await api<Page<Post>>("/posts?author=alex_dev&sort=old")).items[0].author.username).toBe("alex_dev");
    await api("/posts/indices/bookmark","PUT");
    await api("/posts/indices/reaction","PUT",{kind:"like"});
    await api("/posts/indices/reaction","PUT",{kind:"insightful"});
    expect((await api<Page<Post>>("/bookmarks")).items[0].myReaction).toBe("insightful");
    await api("/posts/indices/reaction","DELETE");
    await api("/posts/indices/comments","POST",{body:"Respuesta",parent:"c1"});
    expect((await api<Page<Comment>>("/posts/indices/comments?parent=c1")).items).toHaveLength(2);
    await expect(api("/posts/indices","PUT",{})).rejects.toThrow(/editar/);
    const {id}=await api<{id:string}>("/posts","POST",{title:"Mi publicación",tags:[],body:"Ejemplo"});
    await api("/posts/"+id,"PUT",{title:"Actualizada"});
    expect((await api<Post>("/posts/"+id)).title).toBe("Actualizada");
    await api("/users/me","PATCH",{displayName:"Ana",bio:"Perfil"});
    expect(await api("/users/alex_dev")).toMatchObject({displayName:"Ana"});
    await api("/notifications/n1","PATCH");
    expect(await api("/notifications")).toMatchObject({unreadCount:0});
    await api("/moderation/reports","POST",{target:"indices"});
    await expect(api("/moderation/reports","POST",{target:"indices"})).rejects.toThrow(/reportaste/);
    await expect(api("/auth/login","POST")).rejects.toThrow();
    await expect(api("/users/unknown")).rejects.toThrow();
    expect(await api("/topics")).toHaveLength(3);
    expect(await api("/tags")).toContainEqual({slug:"mongodb"});
    expect(network).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});
