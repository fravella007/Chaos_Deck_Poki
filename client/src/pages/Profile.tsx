import { useState, type ComponentType } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Award, BarChart3, CalendarDays, Copy, KeyRound, ShieldCheck, Trophy, UserRound } from "lucide-react";
import { toast } from "sonner";
import { MUSIC_TRACKS, useAmbientMusic } from "@/lib/audio";
import { AudioToggle } from "@/components/AudioToggle";
import { AudioSettings } from "@/components/AudioSettings";
import { isCrazyGamesStaticBuild } from "@/lib/runtime";

export default function Profile() {
  const [, setLocation] = useLocation();
  const staticBuild = isCrazyGamesStaticBuild;
  const music = useAmbientMusic(MUSIC_TRACKS.home);
  const { data, isLoading } = trpc.auth.profile.useQuery(undefined, { enabled: !staticBuild });
  const leaderboard = trpc.auth.leaderboard.useQuery({ limit: 50 }, { enabled: !staticBuild });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const changePassword = trpc.auth.changePassword.useMutation({ onSuccess: () => { setCurrentPassword(""); setNewPassword(""); toast.success("Password aggiornata"); }, onError: error => toast.error(error.message) });
  const regenerate = trpc.auth.regenerateRecoveryCode.useMutation({ onSuccess: data => { setRecoveryCode(data.recoveryCode); toast.success("Nuovo codice generato: salvalo subito"); }, onError: error => toast.error(error.message) });

  if (staticBuild) return <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-zinc-950 text-white grid place-items-center p-6"><Card className="bg-slate-900 border-amber-500/30 text-white max-w-lg"><CardHeader><CardTitle>Profilo locale</CardTitle><CardDescription className="text-slate-400">CrazyGames usa un nickname locale. Nessuna password, account o database è necessario.</CardDescription></CardHeader><CardContent className="space-y-4"><p className="text-amber-200">Le statistiche online sono disponibili solo con un backend multiplayer esterno configurato.</p><Button onClick={() => setLocation("/")} className="bg-red-600 hover:bg-red-500">Torna al menu</Button></CardContent></Card></div>;
  if (isLoading) return <div className="min-h-screen bg-slate-950 text-white grid place-items-center">Caricamento profilo...</div>;
  if (!data) return <div className="min-h-screen bg-slate-950 text-white grid place-items-center p-6"><Card className="bg-slate-900 border-slate-800 text-white max-w-md"><CardHeader><CardTitle>Accedi per vedere il profilo</CardTitle></CardHeader><CardContent><Link href="/"><Button className="bg-red-600 hover:bg-red-500">Torna al menu</Button></Link></CardContent></Card></div>;

  const stats = data.stats;
  const winRate = stats && stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
  const metrics: Array<{ label: string; value: string | number; Icon: ComponentType<{ className?: string }> }> = [
    { label: "Partite", value: stats?.gamesPlayed ?? 0, Icon: BarChart3 },
    { label: "Vittorie", value: stats?.wins ?? 0, Icon: Trophy },
    { label: "Sconfitte", value: stats?.losses ?? 0, Icon: Award },
    { label: "Win rate", value: `${winRate}%`, Icon: ShieldCheck },
  ];
  const copyCode = async () => { if (recoveryCode) { await navigator.clipboard?.writeText(recoveryCode); toast.success("Codice copiato"); } };

  return <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-zinc-950 text-white font-sans">
    <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-6 py-3 flex items-center justify-between gap-3"><Link href="/"><Button variant="outline" size="sm" className="border-slate-700 text-slate-200"><ArrowLeft className="w-4 h-4 mr-2" /> Menu</Button></Link><div className="flex items-center gap-2"><AudioToggle status={music.status} toggle={music.toggle} /><AudioSettings /></div></header>
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"><div><Badge className="bg-red-500/15 text-red-300 border-red-500/30">Account giocatore</Badge><h1 className="text-3xl sm:text-4xl font-black mt-3 flex items-center gap-3"><UserRound className="text-red-500" /> {data.user?.username || data.user?.displayName || data.user?.name || "Giocatore"}</h1><p className="text-slate-400 mt-2">Il tuo percorso competitivo in CHAOS DECK.</p></div><Button onClick={() => setLocation("/")} className="bg-red-600 hover:bg-red-500">Gioca una partita</Button></section>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">{metrics.map(({ label, value, Icon }) => <Card key={label} className="bg-slate-900/80 border-slate-800 text-white"><CardContent className="p-4"><Icon className="w-5 h-5 text-amber-400 mb-3" /><p className="text-xs text-slate-400">{label}</p><p className="text-2xl font-black mt-1">{String(value)}</p></CardContent></Card>)}</div>
      <Tabs defaultValue="history" className="w-full"><TabsList className="bg-slate-900 grid grid-cols-3 w-full max-w-xl"><TabsTrigger value="history">Cronologia</TabsTrigger><TabsTrigger value="security">Sicurezza</TabsTrigger><TabsTrigger value="ranking">Classifica</TabsTrigger></TabsList>
        <TabsContent value="history" className="mt-5"><Card className="bg-slate-900/80 border-slate-800 text-white"><CardHeader><CardTitle>Cronologia partite</CardTitle><CardDescription className="text-slate-400">Le ultime 30 partite registrate sul tuo account.</CardDescription></CardHeader><CardContent>{data.history.length === 0 ? <p className="text-slate-500 py-8 text-center">Nessuna partita completata ancora.</p> : <div className="space-y-2">{data.history.map((match: any) => <div key={match.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/70 border border-slate-800 p-3"><div className="min-w-0"><p className="font-semibold truncate">{match.roomName || "Partita CHAOS"}</p><p className="text-xs text-slate-500 flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {new Date(match.playedAt).toLocaleString()}</p></div><div className="text-right"><Badge className={match.result === "win" ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-red-500/15 text-red-300 border-red-500/30"}>{match.result === "win" ? "Vittoria" : "Sconfitta"}</Badge><p className="text-xs text-slate-500 mt-1">{match.score} punti</p></div></div>)}</div>}</CardContent></Card></TabsContent>
        <TabsContent value="security" className="mt-5 space-y-4"><Card className="bg-slate-900/80 border-slate-800 text-white"><CardHeader><CardTitle>Cambia password</CardTitle><CardDescription className="text-slate-400">La nuova password deve avere almeno 8 caratteri.</CardDescription></CardHeader><CardContent><form className="max-w-md space-y-3" onSubmit={event => { event.preventDefault(); changePassword.mutate({ currentPassword, newPassword }); }}><Input type="password" placeholder="Password attuale" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} className="bg-slate-950 border-slate-700" /><Input type="password" minLength={8} placeholder="Nuova password" value={newPassword} onChange={event => setNewPassword(event.target.value)} className="bg-slate-950 border-slate-700" /><Button disabled={changePassword.isPending} className="bg-red-600 hover:bg-red-500"><KeyRound className="w-4 h-4 mr-2" /> Aggiorna password</Button></form></CardContent></Card><Card className="bg-slate-900/80 border-slate-800 text-white"><CardHeader><CardTitle>Codice di recupero</CardTitle><CardDescription className="text-slate-400">Genera un nuovo codice se hai perso quello precedente. Il codice vecchio verrà invalidato.</CardDescription></CardHeader><CardContent><Button variant="outline" onClick={() => regenerate.mutate()} className="border-slate-700"><ShieldCheck className="w-4 h-4 mr-2" /> Genera nuovo codice</Button>{recoveryCode && <div className="flex gap-2 mt-4 max-w-md"><Input readOnly value={recoveryCode} className="bg-slate-950 border-amber-500/40 text-amber-200 font-mono text-xs" /><Button variant="outline" onClick={copyCode} className="border-slate-700"><Copy className="w-4 h-4" /></Button></div>}</CardContent></Card></TabsContent>
        <TabsContent value="ranking" className="mt-5"><Card className="bg-slate-900/80 border-slate-800 text-white"><CardHeader><CardTitle>Leaderboard globale</CardTitle><CardDescription className="text-slate-400">Classifica ordinata per vittorie e poi per partite giocate.</CardDescription></CardHeader><CardContent><div className="space-y-2">{(leaderboard.data ?? []).map((player: any, index: number) => <div key={player.userId} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-lg bg-slate-950/70 border border-slate-800 p-3"><span className="font-black text-amber-400">#{index + 1}</span><div className="min-w-0"><p className="font-semibold truncate">{player.username || player.displayName || "Player"}</p><p className="text-xs text-slate-500">{player.gamesPlayed} partite · {player.losses} sconfitte</p></div><span className="font-bold text-emerald-300">{player.wins} W</span></div>)}{leaderboard.data?.length === 0 && <p className="text-slate-500 py-8 text-center">La classifica si popolerà con le prime partite.</p>}</div></CardContent></Card></TabsContent>
      </Tabs>
    </main>
  </div>;
}

