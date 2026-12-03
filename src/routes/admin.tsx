import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import { changeAdminAccount } from "@/lib/admin-account";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { portfolioCategories } from "@/lib/portfolio-categories";
import { lovable } from "@/integrations/lovable/index";
import triaLogo from "@/assets/tria-logo-transparente.png.asset.json";
import "@/styles/admin.css";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Área administrativa | TRIA+ Soluções Digitais" },
    { name: "description", content: "Gerenciamento das fotos do portfólio TRIA+." },
    { property: "og:title", content: "Área administrativa | TRIA+" },
    { property: "og:description", content: "Gerenciamento das fotos do portfólio TRIA+." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminPage,
});

type Photo = { id: string; category: string; title: string; description: string; image_url: string; storage_path: string | null; sort_order: number };

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(false); return; }
    supabase.rpc("has_role", { _user_id: session.user.id, _role: "admin" }).then(({ data }) => setIsAdmin(!!data));
  }, [session]);

  if (!ready) return <main className="admin-shell grid place-items-center p-8">Carregando…</main>;
  return (
    <main className="admin-shell p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="admin-panel grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <img src={triaLogo.url} alt="TRIA+" className="h-10 w-auto shrink-0" />
            <div className="min-w-0">
              <h1 className="break-words text-xl font-bold md:text-2xl">Área administrativa</h1>
              <p className="text-sm text-muted-foreground">Gerencie o portfólio da TRIA+</p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button asChild variant="outline" className="bg-transparent"><Link to="/portfolio">Ver portfólio</Link></Button>
            {session && <Button variant="ghost" onClick={() => supabase.auth.signOut()}>Sair</Button>}
          </div>
        </header>
        {!session ? <LoginForm /> : !isAdmin ? (
          <div className="admin-panel mx-auto max-w-md space-y-3 p-6 text-center">
            <p className="font-semibold">Esta conta ({session.user.email}) não tem acesso administrativo.</p>
            <p className="text-sm text-muted-foreground">Peça a um administrador para adicionar este e-mail na lista de acessos.</p>
          </div>
        ) : <><AdminAccess session={session} /><AccountSettings session={session} /><Manager /></>}
      </div>
    </main>
  );
}

const GoogleLogo = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.480-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.490-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.950 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AdminAccess({ session }: { session: Session }) {
  const [invites, setInvites] = useState<{ email: string }[]>([]);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data } = await supabase.from("admin_invites").select("email").order("created_at");
    setInvites(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    const value = email.trim().toLowerCase();
    const { error } = await supabase.from("admin_invites").insert({ email: value });
    if (error) setMsg(error.message.includes("Limite") ? "Limite de 5 e-mails adicionais atingido." : error.code === "23505" ? "Este e-mail já está na lista." : "Não foi possível adicionar este e-mail.");
    else { setEmail(""); setMsg("E-mail adicionado. A pessoa pode criar a própria senha aqui em /admin ou entrar com Google."); load(); }
  }
  async function remove(value: string) {
    if (!confirm(`Remover o acesso de ${value}?`)) return;
    await supabase.from("admin_invites").delete().eq("email", value); load();
  }
  return (
    <section className="admin-panel space-y-4 p-5" aria-labelledby="access-title">
      <div>
        <h2 id="access-title" className="text-xl font-semibold">Administradores adicionais <span className="text-sm font-normal text-muted-foreground">({invites.length}/5)</span></h2>
        <p className="text-sm text-muted-foreground">Você é o administrador principal ({session.user.email}). Adicione até 5 e-mails que também podem gerenciar o portfólio.</p>
      </div>
      <form onSubmit={add} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input type="email" required placeholder="email@exemplo.com" aria-label="Novo e-mail de administrador" value={email} onChange={e => setEmail(e.target.value)} disabled={invites.length >= 5} />
        <Button type="submit" disabled={invites.length >= 5}>Adicionar e-mail</Button>
      </form>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <ul className="space-y-2">
        {invites.map(i => (
          <li key={i.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2 pl-3">
            <span className="truncate text-sm">{i.email}</span>
            <Button size="sm" variant="ghost" onClick={() => remove(i.email)}>Remover</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminExists, setAdminExists] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [msg, setMsg] = useState("");
  useEffect(() => { supabase.rpc("admin_exists").then(({ data }) => setAdminExists(!!data)); }, []);
  async function google() {
    setMsg("");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/admin` });
    if (result.error) setMsg("Não foi possível entrar com Google.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("E-mail ou senha incorretos.");
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
      if (error) setMsg(error.message);
      else if (!data.session) setMsg("Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.");
    }
  }
  return (
    <Card className="admin-panel mx-auto max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{mode === "login" ? "Entrar" : "Criar conta de administrador"}</CardTitle>
        <p className="text-sm text-muted-foreground">{mode === "login" ? "Acesse para gerenciar as fotos do portfólio." : "Use um e-mail autorizado por um administrador."}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <Button type="button" onClick={google} className="admin-google h-10 w-full rounded-md"><GoogleLogo />Continuar com Google</Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />ou com e-mail<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="password">Senha</Label><Input id="password" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} /></div>
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
          <Button type="submit" className="w-full">{mode === "login" ? "Entrar" : "Criar conta"}</Button>
          {(
            <Button type="button" variant="link" className="h-auto min-h-10 w-full whitespace-normal" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
              {mode === "login" ? adminExists ? "E-mail autorizado? Criar minha senha" : "Primeiro acesso? Criar conta de administrador" : "Já tenho conta"}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function AccountSettings({ session }: { session: Session }) {
  const [kind, setKind] = useState<"email" | "password">("email");
  const [value, setValue] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !session.user.email) return;
    setBusy(true); setMessage(""); setFailed(false);
    const client = createClient(import.meta.env['VITE_SUPABASE_URL'], import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'], {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    try {
      await changeAdminAccount(client, {
        userId: session.user.id, currentEmail: session.user.email, currentPassword,
        kind, value, confirmation, redirectTo: `${window.location.origin}/admin`,
      });
      setValue(""); setConfirmation("");
      if (kind === "password") {
        await supabase.auth.signOut();
        return;
      }
      setMessage("Solicitação enviada. Confirme a alteração pelos links recebidos no e-mail atual e no novo e-mail, conforme solicitado. Até a confirmação, continue usando o e-mail atual.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar o acesso.");
    } finally {
      setCurrentPassword("");
      await client.auth.signOut({ scope: "local" }).catch(() => undefined);
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel space-y-4 p-5" aria-labelledby="account-title">
      <h2 id="account-title" className="text-xl font-semibold">Segurança da conta</h2>
      <p className="break-all text-sm text-muted-foreground">E-mail atual: {session.user.email}</p>
      <div className="flex gap-2" role="group" aria-label="Dados de acesso">
        <Button type="button" variant={kind === "email" ? "default" : "outline"} disabled={busy} aria-pressed={kind === "email"} onClick={() => { setKind("email"); setValue(""); setConfirmation(""); setCurrentPassword(""); setMessage(""); }}>Trocar e-mail</Button>
        <Button type="button" variant={kind === "password" ? "default" : "outline"} disabled={busy} aria-pressed={kind === "password"} onClick={() => { setKind("password"); setValue(""); setConfirmation(""); setCurrentPassword(""); setMessage(""); }}>Trocar senha</Button>
      </div>
      <form onSubmit={submit} className="max-w-md space-y-4">
        <div className="space-y-2">
          <Label htmlFor="account-current-password">Senha atual</Label>
          <Input id="account-current-password" type="password" autoComplete="current-password" required disabled={busy} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-new-value">{kind === "email" ? "Novo e-mail" : "Nova senha"}</Label>
          <Input key={kind} id="account-new-value" type={kind === "email" ? "email" : "password"} autoComplete={kind === "email" ? "email" : "new-password"} minLength={kind === "password" ? 8 : undefined} required disabled={busy} value={value} onChange={e => setValue(e.target.value)} />
        </div>
        {kind === "password" && <div className="space-y-2">
          <Label htmlFor="account-confirm-password">Confirmar nova senha</Label>
          <Input id="account-confirm-password" type="password" autoComplete="new-password" minLength={8} required disabled={busy} value={confirmation} onChange={e => setConfirmation(e.target.value)} />
        </div>}
        {message && <p role={failed ? "alert" : "status"} className={failed ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{message}</p>}
        <Button type="submit" disabled={busy} className="h-auto min-h-10 whitespace-normal">{busy ? "Confirmando…" : kind === "email" ? "Solicitar troca de e-mail" : "Salvar senha e sair"}</Button>
      </form>
    </section>
  );
}

function Manager() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("portfolio_photos").select("*").order("sort_order").order("created_at");
    setPhotos((data as Photo[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-8">
      {portfolioCategories.map(cat => (
        <section key={cat.id} className="admin-panel space-y-3 p-5">
          <h2 className="text-xl font-semibold">{cat.title}</h2>
          <AddPhoto category={cat.id} nextOrder={photos.filter(p => p.category === cat.id).length + 1} onDone={load} />
          <div className="grid gap-4 md:grid-cols-2">
            {photos.filter(p => p.category === cat.id).map(p => <PhotoEditor key={p.id} photo={p} onDone={load} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

async function uploadImage(file: File) {
  const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
  const { error } = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("portfolio").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2 || !data) throw e2;
  return { path, url: data.signedUrl };
}

function AddPhoto({ category, nextOrder, onDone }: { category: string; nextOrder: number; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!file) return; setBusy(true); setErr("");
    try {
      const { path, url } = await uploadImage(file);
      const { error } = await supabase.from("portfolio_photos").insert({ category, title, description, image_url: url, storage_path: path, sort_order: nextOrder });
      if (error) throw error;
      setFile(null); setTitle(""); setDescription(""); (e.target as HTMLFormElement).reset(); onDone();
    } catch { setErr("Não foi possível enviar a foto."); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="grid gap-2 rounded-lg border border-dashed p-3 md:grid-cols-[1fr_1fr_2fr_auto] md:items-end">
      <Input type="file" accept="image/*" required onChange={e => setFile(e.target.files?.[0] ?? null)} aria-label="Foto" />
      <Input placeholder="Título" value={title} onChange={e => setTitle(e.target.value)} />
      <Input placeholder="Descrição" value={description} onChange={e => setDescription(e.target.value)} />
      <Button type="submit" disabled={busy}>{busy ? "Enviando…" : "Adicionar foto"}</Button>
      {err && <p className="text-sm text-destructive md:col-span-4">{err}</p>}
    </form>
  );
}

function PhotoEditor({ photo, onDone }: { photo: Photo; onDone: () => void }) {
  const [title, setTitle] = useState(photo.title);
  const [description, setDescription] = useState(photo.description);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    await supabase.from("portfolio_photos").update({ title, description }).eq("id", photo.id);
    setBusy(false); onDone();
  }
  async function replace(file: File) {
    setBusy(true);
    try {
      const { path, url } = await uploadImage(file);
      await supabase.from("portfolio_photos").update({ image_url: url, storage_path: path }).eq("id", photo.id);
      if (photo.storage_path) await supabase.storage.from("portfolio").remove([photo.storage_path]);
    } finally { setBusy(false); onDone(); }
  }
  async function remove() {
    if (!confirm("Remover esta foto do portfólio?")) return;
    setBusy(true);
    await supabase.from("portfolio_photos").delete().eq("id", photo.id);
    if (photo.storage_path) await supabase.storage.from("portfolio").remove([photo.storage_path]);
    setBusy(false); onDone();
  }
  return (
    <Card>
      <CardContent className="space-y-2 p-3">
        <img src={photo.image_url} alt={photo.title} className="aspect-video w-full rounded object-cover" />
        <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título" aria-label="Título" />
        <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descrição" aria-label="Descrição" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={save} disabled={busy}>Salvar</Button>
          <Button size="sm" variant="outline" asChild><label className="cursor-pointer">Trocar foto<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && replace(e.target.files[0])} /></label></Button>
          <Button size="sm" variant="destructive" onClick={remove} disabled={busy}>Remover</Button>
        </div>
      </CardContent>
    </Card>
  );
}
