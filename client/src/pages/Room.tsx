/**
 * Lobby: host-configurable Chaos rules.
 */

import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Users, Play, Copy, ArrowLeft, Settings2, Save, UserX, MessageCircle, Send, Smile, Share2, CheckCircle2 } from "lucide-react";
import { useRoute, useLocation } from "wouter";
import { toast } from "sonner";
import { DEFAULT_RULES, RuleConfig } from "@shared/gameTypes";
import { getRoomNavigation } from "@/lib/roomNavigation";
import { isRoomHost, playerHasHostBadge } from "@/lib/roomRole";
import { MUSIC_TRACKS, useAmbientMusic } from "@/lib/audio";
import { AudioToggle } from "@/components/AudioToggle";
import { AudioSettings } from "@/components/AudioSettings";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { getInviteLink, showInvite } from "@/lib/crazygames";
import { areAllPlayersReady, countReadyPlayers } from "@/lib/roomReady";
import { isCrazyGamesStaticBuild } from "@/lib/runtime";
import { platformCommercialBreak } from "@/lib/platform";
import { safeStorage } from "@/lib/safeStorage";

const lobbyEmojis = ["😀", "😂", "😍", "😎", "😅", "🤔", "😱", "🎉", "🔥", "👏", "👍", "❤️"];

const ruleLabelKeys = {
  chaosBreakEnabled: "chaosBreakEnabled",
  coreEnabled: "coreEnabled",
  coreStartingValue: "coreStartingValue",
  lastStandThreshold: "lastStandThreshold",
  drawUntilPlayable: "drawUntilPlayable",
  scoringEnabled: "scoringEnabled",
  winningScore: "winningScore",
  turnTimerEnabled: "turnTimerEnabled",
  turnTimeSeconds: "turnTimeSeconds",
} as const;

export default function Room() {
  const [, params] = useRoute("/room/:code");
  const roomCode = params?.code || "";
  const { user } = useAuth();
  const { t } = useLanguage();
  const staticBuild = isCrazyGamesStaticBuild;
  const labels = {
    chaosBreakEnabled: t("chaosBreakEnabled"),
    coreEnabled: t("coreEnabled"),
    coreStartingValue: t("coreStartingValue"),
    lastStandThreshold: t("lastStandThreshold"),
    drawUntilPlayable: t("drawUntilPlayable"),
    scoringEnabled: t("scoringEnabled"),
    winningScore: t("winningScore"),
    turnTimerEnabled: t("turnTimerEnabled"),
    turnTimeSeconds: t("turnTimeSeconds"),
  };
  const [, setLocation] = useLocation();
  const music = useAmbientMusic(MUSIC_TRACKS.lobby);
  const leaveRoomMutation = trpc.game.leaveRoom.useMutation({
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.message || t("leaveRoomError"));
      toast.success(result.closed ? t("lobbyClosed") : result.newHostId === user?.id ? t("newHost") : t("leftLobby"));
      setLocation("/");
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteRoomMutation = trpc.game.deleteRoom.useMutation({
    onSuccess: (data) => {
      if (data.success) { toast.success(t("roomDeleted")); setLocation("/"); }
      else toast.error(data.message || t("deleteRoomError"));
    },
    onError: (error) => toast.error(error.message),
  });

  const { data, refetch } = trpc.game.getRoomByCode.useQuery(
    { roomCode },
    { enabled: roomCode.length === 6 && !staticBuild, refetchInterval: 1500 }
  );
  const playerPresent = Boolean(data?.players && user && data.players.some((player) => player.userId === user.id));
  const currentPlayer = data?.players?.find((player) => player.userId === user?.id);
  const readyCount = countReadyPlayers(data?.players ?? [], data?.room?.createdBy);
  const [chatDraft, setChatDraft] = useState("");
  const chatLogRef = useRef<HTMLDivElement>(null);
  const { data: chatData } = trpc.game.getLobbyMessages.useQuery(
    { roomId: data?.room?.id || 0, afterId: 0 },
    { enabled: Boolean(data?.room?.id && data.room.status === "waiting" && playerPresent && !staticBuild), refetchInterval: 1200 }
  );
  useEffect(() => {
    const chatLog = chatLogRef.current;
    if (!chatLog) return;
    requestAnimationFrame(() => { chatLog.scrollTop = chatLog.scrollHeight; });
  }, [chatData?.messages?.length]);

  const sendChatMutation = trpc.game.sendLobbyMessage.useMutation({
    onSuccess: result => {
      if (!result.success) return toast.error(result.message || t("messageNotSent"));
      setChatDraft("");
    },
    onError: error => toast.error(error.message),
  });

  const joinRoomMutation = trpc.game.joinRoom.useMutation({
    onSuccess: (result) => {
      if (result.success) { toast.success(t("rejoinedLobby")); refetch(); }
      else toast.error(result.message || t("rejoinError"));
    },
    onError: (error) => toast.error(error.message),
  });

  const readyMutation = trpc.game.setPlayerReady.useMutation({
    onSuccess: result => {
      if (!result.success) return toast.error(result.message || t("readyError"));
      refetch();
    },
    onError: error => toast.error(error.message),
  });

  const kickPlayerMutation = trpc.game.kickPlayer.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(t("kicked"));
        refetch();
      } else toast.error(result.message || t("kickError"));
    },
    onError: (error) => toast.error(error.message),
  });

  const [rules, setRules] = useState<RuleConfig>(DEFAULT_RULES);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [isPublic, setIsPublic] = useState(true);
  const [rulesHydrated, setRulesHydrated] = useState(false);
  const [returningFromGame, setReturningFromGame] = useState(() => typeof window !== "undefined" && (safeStorage.getItem("session", `chaosdeck:return-to-room:${roomCode}`) === "1" || new URLSearchParams(window.location.search).get("rejoin") === "1"));
  const rejoinAttemptedRef = useRef(false);

  useEffect(() => {
    if (!data?.rules || rulesHydrated) return;
    setRules(data.rules as RuleConfig);
    if (data.room?.maxPlayers) setMaxPlayers(data.room.maxPlayers);
    if (data.room?.isPublic !== undefined) setIsPublic(data.room.isPublic);
    setRulesHydrated(true);
  }, [data?.rules, data?.room?.maxPlayers, data?.room?.isPublic, rulesHydrated]);

  const updateRules = trpc.game.updateRoomRules.useMutation({
    onSuccess: () => toast.success(t("rulesSaved")),
    onError: (e) => toast.error(e.message),
  });

  const startGameMutation = trpc.game.startGame.useMutation({
    onSuccess: (res) => {
      if (res.success && res.gameId) {
        toast.success(t("gameStarted"));
        setLocation(`/game/${res.gameId}?room=${encodeURIComponent(roomCode)}`);
      } else toast.error(res.message || t("startError"));
    },
    onError: (error) => toast.error(`${t("startFailed")}: ${error.message}`),
  });

  useEffect(() => {
    if (!returningFromGame || rejoinAttemptedRef.current || !data?.room || !user || joinRoomMutation.isPending) return;
    rejoinAttemptedRef.current = true;
    joinRoomMutation.mutate({ roomCode: data.room.roomCode });
  }, [data?.room?.roomCode, returningFromGame, user?.id]);

  useEffect(() => {
    if (returningFromGame && playerPresent && data?.room?.status === "waiting") {
      if (typeof window !== "undefined") {
        safeStorage.removeItem("session", `chaosdeck:return-to-room:${roomCode}`);
        window.history.replaceState({}, "", `/room/${encodeURIComponent(roomCode)}`);
      }
      setReturningFromGame(false);
    }
  }, [data?.room?.status, playerPresent, returningFromGame, roomCode]);

  useEffect(() => {
    const navigation = getRoomNavigation(data?.game, data?.room?.status, playerPresent && !returningFromGame, roomCode);
    if (!navigation) return;
    if (navigation.path === "/") toast.error(t("removedFromLobby"));
    setLocation(navigation.path);
  }, [data?.game, data?.room?.status, playerPresent, returningFromGame, setLocation]);

  if (staticBuild && !data?.room) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-xl rounded-2xl border border-amber-400/40 bg-amber-950/80 p-6 text-center shadow-2xl"><h2 className="text-2xl font-bold mb-3">{t("staticModeTitle")}</h2><p className="text-amber-100">{t("staticModeDescription")}</p><Button onClick={() => setLocation("/")} variant="outline" className="mt-5"><ArrowLeft className="w-4 h-4 mr-2"/>{t("backHomeButton")}</Button></div>
      </div>
    );
  }
  if (!data?.success || !data.room) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-4">
        <div className="text-center"><h2 className="text-2xl font-bold mb-4">{t("loadingLobby")}</h2>
          <Button onClick={() => setLocation("/")} variant="outline"><ArrowLeft className="w-4 h-4 mr-2"/>{t("backHomeButton")}</Button>
        </div>
      </div>
    );
  }

  const { room, players = [] } = data;
  const isCreator = isRoomHost(room, user?.id);

  const copyRoomCode = async () => {
    await navigator.clipboard?.writeText(room.roomCode);
    toast.success(t("copied"));
  };

  const inviteFriends = async () => {
    showInvite();
    const inviteLink = await getInviteLink();
    const fallbackLink = `${window.location.origin}/?room=${encodeURIComponent(room.roomCode)}`;
    const link = inviteLink || fallbackLink;
    if (navigator.share) {
      try {
        await navigator.share({ title: "CHAOS DECK", text: `${t("inviteText")} ${room.name}`, url: link });
        return;
      } catch {
        // Se la condivisione viene annullata, prosegui con il fallback copia.
      }
    }
    try {
      await navigator.clipboard?.writeText(link);
      toast.success(t("inviteCopied"));
    } catch {
      toast.info(`${t("shareCode")} ${room.roomCode}: ${link}`);
    }
  };

  const toggle = (key: keyof RuleConfig) => {
    setRules(prev => ({ ...prev, [key]: !prev[key] } as RuleConfig));
  };

  const isAdmin = user?.role === "admin";
  const canDeleteRoom = Boolean(user && (room?.createdBy === user.id || isAdmin) && room?.status === "waiting");

  return (
    <div className="app-screen room-skin text-white p-3 sm:p-8">
      <div className="room-skin-shell max-w-6xl mx-auto min-w-0">
        <header className="room-skin-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 sm:mb-6 min-w-0">
          <div className="room-skin-actions w-full flex flex-wrap items-center justify-end gap-2">
            <LanguageSelector />
            <AudioToggle status={music.status} toggle={music.toggle} />
            <AudioSettings />
            <Button variant="outline" size="sm" onClick={inviteFriends} className="bg-red-600 border-red-500 text-white hover:bg-red-500"><Share2 className="w-4 h-4 mr-2"/>{t("invite")}</Button>
            <Button variant="outline" onClick={() => playerPresent ? leaveRoomMutation.mutate({ roomId: room.id }) : setLocation("/")} disabled={leaveRoomMutation.isPending} className="bg-slate-900 border-slate-700">
            <ArrowLeft className="w-4 h-4 mr-2"/>{leaveRoomMutation.isPending ? t("leaving") : t("leave")}
            </Button>
          </div>
          <Badge className="self-end bg-red-600/20 text-red-300 border-red-500/30">LOBBY • {room.roomCode}</Badge>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 min-w-0">
          <Card className="room-skin-card bg-[#050a12]/90 border-white/15 text-white shadow-2xl">
            <CardHeader><CardTitle>{room.name}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <button onClick={copyRoomCode} className="w-full text-left bg-black/40 border border-slate-800 rounded-xl p-4 hover:border-red-500/50">
                <span className="text-xs text-slate-500 block">{t("roomCode")}</span>
                <span className="font-mono font-black text-2xl tracking-[.35em] text-red-400">{room.roomCode}</span>
                <Copy className="float-right w-5 h-5 text-slate-500 mt-1"/>
              </button>

              {!playerPresent && user && (room.status === "waiting" || room.status === "playing") && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
                  <div className="text-sm text-amber-100">{t("notInPlayerList")}</div>
                  <Button onClick={() => joinRoomMutation.mutate({ roomCode: room.roomCode })} disabled={joinRoomMutation.isPending} className="w-full bg-amber-500 text-black hover:bg-amber-400 font-black">
                    {joinRoomMutation.isPending ? t("rejoining") : room.status === "playing" ? t("rejoinGame") : t("rejoinLobby")}
                  </Button>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-black/20 p-4 space-y-3">
                <div className="flex justify-between text-sm"><span className="text-slate-400">{t("players")}</span><b>{players.length}/{maxPlayers}</b></div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-red-500" style={{width:`${Math.min(100, players.length/maxPlayers*100)}%`}}/></div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-slate-300">{t("readyLabel")}: <b className="text-emerald-300">{readyCount}/{players.length}</b></span><Badge className={areAllPlayersReady(players, room.createdBy) ? "bg-emerald-600 text-white" : "bg-amber-500/15 text-amber-200 border-amber-400/30"}>{areAllPlayersReady(players, room.createdBy) ? t("allReady") : t("waiting")}</Badge></div>
                {playerPresent && !isCreator && room.status === "waiting" && <Button type="button" onClick={() => readyMutation.mutate({ roomId: room.id, ready: !currentPlayer?.isReady })} disabled={readyMutation.isPending} className={currentPlayer?.isReady ? "w-full bg-emerald-600 hover:bg-emerald-500" : "w-full bg-slate-800 hover:bg-slate-700 border border-slate-600"}><CheckCircle2 className="w-4 h-4 mr-2" />{currentPlayer?.isReady ? t("ready") : t("markReady")}</Button>}
              </div>

              {isCreator && (
                <Button
                  onClick={async () => { await platformCommercialBreak(); startGameMutation.mutate({ roomId: room.id }); }}
                  disabled={startGameMutation.isPending || players.length < 2}
                  className="w-full bg-red-600 hover:bg-red-500 py-6 font-black"
                ><Play className="w-4 h-4 mr-2 fill-current"/>{t("startGame")}</Button>
              )}
              {canDeleteRoom && (
                <Button
                  variant="outline"
                  onClick={() => deleteRoomMutation.mutate({ roomId: room.id })}
                  disabled={deleteRoomMutation.isPending}
                  className="w-full border-red-500/40 bg-red-950/30 text-red-200 hover:bg-red-900/50"
                >{deleteRoomMutation.isPending ? t("deleting") : t("deleteRoom")}</Button>
              )}
            </CardContent>
          </Card>

          <Card className="room-skin-card lg:col-span-2 bg-[#050a12]/90 border-white/15 text-white shadow-2xl">
            <CardHeader><CardTitle className="flex items-center gap-2"><Settings2 className="w-5 h-5 text-red-400"/>{t("lobbyRules")}</CardTitle>
              <p className="text-sm text-slate-400">{t("originalRules")}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              {!isCreator && <Badge className="bg-slate-800 text-slate-300">{t("hostOnly")}</Badge>}
              <div className="rounded-xl border border-slate-800 bg-black/20 p-4 flex items-center justify-between gap-4">
                <div><p className="font-semibold">{t("publicLobby")}</p><p className="text-xs text-slate-500">{t("disableCodeAccess")}</p></div>
                <button type="button" disabled={!isCreator} onClick={() => setIsPublic(value => !value)} aria-pressed={isPublic} className={`w-12 h-7 rounded-full p-1 transition ${isPublic ? "bg-emerald-600" : "bg-slate-700"}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${isPublic ? "translate-x-5" : ""}`} /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(["chaosBreakEnabled","coreEnabled","drawUntilPlayable","scoringEnabled"] as const).map(key => (
                  <button key={key} disabled={!isCreator} onClick={() => toggle(key)}
                    className={`rounded-xl border p-4 text-left transition ${rules[key] ? "border-red-500/50 bg-red-500/10" : "border-slate-800 bg-black/20"}`}>
                    <div className="flex items-center justify-between"><span className="font-semibold">{labels[key]}</span>
                      <span className={`w-10 h-6 rounded-full p-1 ${rules[key] ? "bg-red-600" : "bg-slate-700"}`}><span className={`block w-4 h-4 rounded-full bg-white transition ${rules[key] ? "translate-x-4" : ""}`}/></span>
                    </div>
                    <span className="text-xs text-slate-500">{rules[key] ? t("active") : t("inactive")}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-black/20 p-4 flex items-center justify-between gap-4">
                <div><p className="font-semibold">{labels.turnTimerEnabled}</p><p className="text-xs text-slate-500">{t("turnPass")}</p></div>
                <button type="button" disabled={!isCreator} onClick={() => setRules(prev => ({ ...prev, turnTimerEnabled: !prev.turnTimerEnabled }))} aria-pressed={rules.turnTimerEnabled} className={`w-12 h-7 rounded-full p-1 transition ${rules.turnTimerEnabled ? "bg-red-600" : "bg-slate-700"}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${rules.turnTimerEnabled ? "translate-x-5" : ""}`} /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="bg-black/20 border border-slate-800 rounded-xl p-3"><span className="text-xs text-slate-400 block mb-1">{t("maxPlayers")}</span>
                  <select disabled={!isCreator} value={maxPlayers} onChange={e=>setMaxPlayers(Number(e.target.value))} className="w-full bg-slate-900 rounded-lg p-2"><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option><option value={5}>5</option><option value={6}>6</option><option value={7}>7</option><option value={8}>8</option></select>
                </label>
                <label className="bg-black/20 border border-slate-800 rounded-xl p-3"><span className="text-xs text-slate-400 block mb-1">{labels.coreStartingValue}</span>
                  <Input disabled={!isCreator || !rules.coreEnabled} type="number" min={1} max={9} value={rules.coreStartingValue} onChange={e=>setRules({...rules, coreStartingValue:Number(e.target.value)})} className="bg-slate-900 border-slate-700"/>
                </label>
                <label className="bg-black/20 border border-slate-800 rounded-xl p-3"><span className="text-xs text-slate-400 block mb-1">{labels.lastStandThreshold}</span>
                  <Input disabled={!isCreator} type="number" min={1} max={3} value={rules.lastStandThreshold} onChange={e=>setRules({...rules, lastStandThreshold:Number(e.target.value)})} className="bg-slate-900 border-slate-700"/>
                </label>
                <label className="bg-black/20 border border-slate-800 rounded-xl p-3"><span className="text-xs text-slate-400 block mb-1">{labels.turnTimeSeconds}</span>
                  <select disabled={!isCreator || !rules.turnTimerEnabled} value={rules.turnTimeSeconds} onChange={e=>setRules({...rules, turnTimeSeconds:Number(e.target.value)})} className="w-full bg-slate-900 rounded-lg p-2"><option value={15}>15 {t("seconds")}</option><option value={30}>30 {t("seconds")}</option><option value={45}>45 {t("seconds")}</option><option value={60}>60 {t("seconds")}</option><option value={90}>90 {t("seconds")}</option></select>
                </label>
              </div>

              {rules.scoringEnabled && <><label className="block bg-black/20 border border-slate-800 rounded-xl p-3 max-w-xs"><span className="text-xs text-slate-400 block mb-1">{labels.winningScore}</span>
                <Input disabled={!isCreator} type="number" min={100} max={5000} value={rules.winningScore} onChange={e=>setRules({...rules, winningScore:Number(e.target.value)})} className="bg-slate-900 border-slate-700"/>
                              </label><p className="text-xs text-slate-500 max-w-xl">La soglia viene conservata per il punteggio tra più mani; la mano corrente termina normalmente quando un giocatore resta senza carte.</p></>}

              {isCreator && <Button onClick={()=>updateRules.mutate({roomId:room.id,rules,maxPlayers,isPublic})} disabled={updateRules.isPending || players.length > maxPlayers} className="bg-emerald-600 hover:bg-emerald-500">
                <Save className="w-4 h-4 mr-2"/>{t("saveRules")}
              </Button>}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 bg-slate-950/90 border-slate-800 text-white">
            <CardHeader><CardTitle className="flex items-center gap-2"><Users className="w-5 h-5 text-red-400"/>{t("players")} ({players.length}/{maxPlayers})</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {players.map((p, i)=>(
                <div key={p.id} className="rounded-xl border border-slate-800 bg-black/20 p-4 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center font-black text-red-300">P{i+1}</div>
                  <div className="min-w-0"><p className="font-semibold truncate">{p.displayName || `Giocatore #${p.userId}`}</p><p className="text-xs text-emerald-400">{t("connected")}</p></div>
                  {p.userId !== room.createdBy && <Badge className={p.isReady ? "ml-auto bg-emerald-600 text-white" : "ml-auto bg-slate-800 text-slate-400 border-slate-700"}>{p.isReady ? t("readyLabel") : t("notReady")}</Badge>}
                  {playerHasHostBadge(p, room) && <Badge className="ml-auto">{t("host")}</Badge>}
                  {isAdmin && p.userId === user?.id && <Badge variant="outline" className="ml-auto border-amber-400/40 text-amber-300">{t("admin")}</Badge>}
                  {isCreator && p.userId !== room.createdBy && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title={`Espelli ${p.displayName || "giocatore"}`}
                      aria-label={`Espelli ${p.displayName || "giocatore"}`}
                      disabled={kickPlayerMutation.isPending}
                      onClick={() => kickPlayerMutation.mutate({ roomId: room.id, playerId: p.id })}
                      className="ml-auto h-8 w-8 text-red-300 hover:bg-red-500/15 hover:text-red-200"
                    ><UserX className="h-4 w-4" /></Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {room.status === "waiting" && playerPresent && (
            <Card className="lg:col-span-3 bg-slate-950/90 border-slate-800 text-white">
              <CardHeader><CardTitle className="flex items-center gap-2"><MessageCircle className="w-5 h-5 text-emerald-400"/>{t("chat")}</CardTitle><p className="text-sm text-slate-400">{t("chatHint")}</p></CardHeader>
              <CardContent>
                <div ref={chatLogRef} className="h-48 overflow-y-auto rounded-xl border border-slate-800 bg-black/25 p-3 space-y-2" aria-live="polite">
                  {(chatData?.messages || []).length === 0 && <p className="text-sm text-slate-500 text-center py-12">{t("noMessages")}</p>}
                  {(chatData?.messages || []).map((message: any) => (
                    <div key={message.id} className={`rounded-lg px-3 py-2 ${message.isSystem ? "bg-amber-500/10 border border-amber-500/20 text-amber-200" : "bg-slate-900/80"}`}>
                      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold">{message.displayName}</span><span className="text-[10px] text-slate-500">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
                      <p className="text-sm break-words">{message.message}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-black/20 p-2" aria-label={t("emojiChat")}>
                  <Smile className="w-4 h-4 text-slate-500 mr-1" />
                  {lobbyEmojis.map(emoji => <button key={emoji} type="button" onClick={() => setChatDraft(current => `${current}${emoji}`)} className="rounded-md px-1.5 py-1 text-lg leading-none hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" aria-label={`Inserisci emoji ${emoji}`}>{emoji}</button>)}
                </div>
                <form className="mt-2 flex gap-2" onSubmit={event => { event.preventDefault(); if (chatDraft.trim()) sendChatMutation.mutate({ roomId: room.id, message: chatDraft }); }}>
                  <Input value={chatDraft} maxLength={500} onChange={event => setChatDraft(event.target.value)} placeholder={t("writeLobby")} className="bg-slate-900 border-slate-700" aria-label={t("sendMessage")} />
                  <Button type="submit" disabled={sendChatMutation.isPending || !chatDraft.trim()} className="bg-emerald-600 hover:bg-emerald-500"><Send className="w-4 h-4"/></Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

