/**
 * CHAOS DECK - responsive multiplayer table.
 * Card faces use original CHAOS DECK artwork and styling.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, RefreshCw, Layers, Trophy, Shuffle, ShieldAlert, Swords, Menu } from "lucide-react";
import { useRoute, useLocation } from "wouter";
import { toast } from "sonner";
import { Card as CardType, CardSuit, GameStateSnapshot } from "@shared/gameTypes";
import { getPlayerLabel } from "@/lib/playerLabel";
import { getVictorySummary, getRoomReturnPath, getMenuPath } from "@/lib/victory";
import { getSeatCoordinates } from "@/lib/tableLayout";
import { MUSIC_TRACKS, playCardSound, useAmbientMusic } from "@/lib/audio";
import { getCardVisualTheme, getCardFeedbackKind, isCardPlayable as canPlayInHand } from "@/lib/cardPresentation";
import { GameInteractionControls } from "@/components/GameInteractionControls";
import { DrawToHandAnimation } from "@/components/DrawToHandAnimation";
import { AudioToggle } from "@/components/AudioToggle";
import { AudioSettings } from "@/components/AudioSettings";
import { shouldNotifyTurn, vibrateTurnStart } from "@/lib/turnFeedback";
import { gameplayStart, gameplayStop } from "@/lib/crazygames";
import { platformGameplayStart, platformGameplayStop } from "@/lib/platform";
import { RulesInfoDialog } from "@/components/RulesInfoDialog";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { isCrazyGamesStaticBuild } from "@/lib/runtime";
import { safeStorage } from "@/lib/safeStorage";
import { createLocalSession, localDraw, localPlay, localPlayable, type LocalSession } from "@/lib/localGame";

const visualMeta: Record<string, {name:string; symbol:string; className:string}> = { ember:{name:"EMBER",symbol:"✦",className:"card-ember"}, tide:{name:"TIDE",symbol:"≈",className:"card-tide"}, storm:{name:"STORM",symbol:"ϟ",className:"card-storm"}, void:{name:"VOID",symbol:"◈",className:"card-void"}, rift:{name:"RIFT",symbol:"◇",className:"card-rift"}, chaos:{name:"CHAOS",symbol:"☄",className:"card-chaos"}, core:{name:"CORE",symbol:"⬢",className:"card-core-special"} };

function cardLabel(card: CardType) {
  if (card.type === "node") return card.rank;
  if (card.type === "action") return ({surge:"SURGE",seal:"SEAL",flux:"FLUX",purge:"PURGE",blackout:"BLACKOUT"} as any)[card.actionType!] || String(card.actionType);
  if (card.type === "rift") return ({phase_shift:"PHASE SHIFT",echo:"ECHO",gravity_well:"GRAVITY WELL",mirror:"MIRROR"} as any)[card.riftType!] || "RIFT";
  if (card.type === "chaos") return ({fracture:"FRACTURE",stormfront:"STORMFRONT",void_call:"VOID CALL",wildfire:"WILDFIRE"} as any)[card.chaosType!] || "CHAOS";
  if (card.type === "core") return ({repair_core:"REPAIR CORE",drain_core:"DRAIN CORE",overclock:"OVERCLOCK"} as any)[card.coreType!] || "CORE";
  return "CORE";
}

function CardBacks({ count, isSelf = false }: { count: number; isSelf?: boolean }) {
  const visible = Math.min(Math.max(count, 1), 5);
  return <div className={`card-back-stack ${isSelf ? "card-back-stack-self" : ""}`} aria-label={`${count} carte in mano`}>
    {Array.from({ length: visible }).map((_, index) => <span key={index} className="card-back-mini"><span>CHAOS</span></span>)}
    <strong className="card-count-badge">{count}</strong>
  </div>;
}

function CardFace({ card, small=false, onClick, playable=false, motion, forcedColor }: {card: CardType; small?: boolean; onClick?:()=>void; playable?:boolean; motion?: "playing" | "discard" | "ability"; forcedColor?: CardSuit}) {
  const label = cardLabel(card);
  const visualTheme = getCardVisualTheme(card, forcedColor);
  const visual = visualMeta[visualTheme] ?? visualMeta.void;
  const isSpecial = card.type !== "node";
  return (
    <button onClick={onClick} disabled={!onClick} aria-label={label} className={`chaos-card ${small?"chaos-card-small":""} ${visual.className} card-type-${card.type} ${isSpecial?"chaos-card-special":""} ${playable?"chaos-card-playable":""} ${motion === "playing" ? "card-playing" : motion === "ability" ? "ability-reveal" : motion === "discard" ? "discard-enter" : ""}`}>
      <span className="chaos-card-symbol">{visual.symbol}</span><span className="chaos-card-faction">{visual.name}</span><span className={`chaos-card-core ${isSpecial ? "chaos-card-ability-label" : ""}`}><span>{label}</span></span><span className="chaos-card-effect">{isSpecial ? "ABILITY" : "NODE"}</span>
    </button>
  );
}

export default function Game() {
  const [, params] = useRoute("/game/:id");
  const gameId = Number(params?.id || 0);
  const roomCode = new URLSearchParams(window.location.search).get("room") || "";
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [drawPulse, setDrawPulse] = useState(false);
  const [drawRevealCount, setDrawRevealCount] = useState(0);
  const [playingCardId, setPlayingCardId] = useState<string | null>(null);
  const [chaosTargetCard, setChaosTargetCard] = useState<CardType | null>(null);
  const [abilityFlash, setAbilityFlash] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [headerMenuOpen, setHeaderMenuOpen] = useState(() => new URLSearchParams(window.location.search).has("openMenu"));
  const [exitDialogOpen, setExitDialogOpen] = useState(() => new URLSearchParams(window.location.search).has("openExit"));
  const [serverClockOffset, setServerClockOffset] = useState(0);
  const [drawTarget, setDrawTarget] = useState<{ left: string; top: string }>();
  const previousTurnRef = useRef<number | null>(null);
  const previousTopCardIdRef = useRef<string | null>(null);
  const music = useAmbientMusic(MUSIC_TRACKS.game);
  const { language, t } = useLanguage();
  const staticBuild = isCrazyGamesStaticBuild;
  const [localSession, setLocalSession] = useState<LocalSession | null>(() => staticBuild ? createLocalSession() : null);
  useEffect(() => { gameplayStart(); platformGameplayStart(); return () => { gameplayStop(); platformGameplayStop(); }; }, []);

  const { data: stateData, refetch: refetchState } = trpc.game.getGameState.useQuery({gameId}, {enabled: !staticBuild, refetchInterval: 1000});
  const { data: roomData } = trpc.game.getRoomByCode.useQuery({ roomCode }, { enabled: roomCode.length === 6 && !staticBuild });
  const state = staticBuild ? localSession?.state ?? null : stateData?.success ? stateData.gameState as GameStateSnapshot : null;
  useEffect(() => {
    if (!stateData?.success) return;
    const serverTimestamp = stateData.gameState?.serverNowAt;
    if (serverTimestamp) setServerClockOffset(serverTimestamp - Date.now());
    const timer = window.setInterval(() => setClockNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [stateData?.success, stateData?.gameState?.serverNowAt]);
  const me = state?.players.find(p => p.userId === user?.id);
  const viewerId = me?.id ?? -1;
  const isHost = Boolean(roomData?.room && user?.id && roomData.room.createdBy === user.id);

  const { data: handData, refetch: refetchHand } = trpc.game.getPlayerHand.useQuery(
    {playerId: me?.id || 0}, {enabled: !!me && !staticBuild, refetchInterval: 1000}
  );
  const hand = staticBuild ? localSession?.hands[1] ?? [] : handData?.success ? handData.cards as CardType[] : [];
  const isMyTurn = !!state && !!me && state.players[state.currentPlayerIndex]?.id === me.id;
  const serverNow = clockNow + serverClockOffset;
  const turnSecondsLeft = state?.rules.turnTimerEnabled && state.turnDeadlineAt
    ? Math.max(0, Math.ceil((state.turnDeadlineAt - serverNow) / 1000))
    : null;
  const victory = state ? getVictorySummary(state, me?.id) : { winnerName: "", isViewerWinner: false };

  const play = trpc.game.playCard.useMutation({
    onSuccess: r => {
      if (!r.success) { setPlayingCardId(null); return toast.error(r.message); }
      setChaosTargetCard(null);
      window.setTimeout(() => setPlayingCardId(null), 420);
      refetchState(); refetchHand();
    },
    onError: e => { setPlayingCardId(null); toast.error(e.message); },
  });
  const draw = trpc.game.drawCard.useMutation({
    onSuccess: r => { if(!r.success) toast.error(r.message); else { refetchState(); refetchHand(); } },
    onError: e => toast.error(e.message),
  });
  const enterLastStand = trpc.game.enterLastStand.useMutation({
    onSuccess: r => { if(!r.success) toast.error(r.message); else { toast.success("CHAOS!"); refetchState(); } },
  });
  const leaveGame = trpc.game.leaveGame.useMutation({
    onSuccess: r => {
      if (!r.success) return toast.error(r.message);
      if ((r as any).returnToMenu) {
        toast.success(t("exitedRoom"));
        setLocation(getMenuPath());
        return;
      }
      toast.success(t("returnedLobby"));
      if (typeof window !== "undefined") safeStorage.setItem("session", `chaosdeck:return-to-room:${roomCode}`, "1");
      const roomPath = getRoomReturnPath(roomCode);
      setLocation(`${roomPath}${roomPath.includes("?") ? "&" : "?"}rejoin=1`);
    },
    onError: e => toast.error(e.message),
  });

  const leaveFromGame = useCallback((keepInLobby: boolean) => {
    if (staticBuild) {
      setLocalSession(null);
      setExitDialogOpen(false);
      setHeaderMenuOpen(false);
      if (typeof window !== "undefined") {
        safeStorage.removeItem("session", `chaosdeck:return-to-room:${roomCode}`);
      }
      gameplayStop();
      platformGameplayStop();
      setLocation("/");
      return;
    }
    leaveGame.mutate({ gameId, playerId: me?.id ?? viewerId, keepInLobby });
  }, [gameId, leaveGame, me?.id, roomCode, setLocation, staticBuild, viewerId]);

  const top = state?.discardPileTop || null;
  const activeColor: CardSuit | undefined = undefined;
  const isCardPlayable = (card: CardType) => staticBuild ? localPlayable(card, top) : canPlayInHand(card, top);
  const drawEvent = state?.lastDrawEvent;
  const drawAnimationPlayerId = drawEvent?.playerId ?? null;
  const drawAnimationCount = drawEvent?.count ?? 0;
  const revealedDrawCount = Math.min(drawRevealCount, drawAnimationCount);

  useEffect(() => {
    setDrawRevealCount(0);
  }, [drawEvent?.at, drawEvent?.playerId, drawEvent?.count]);

  const displayedHandCount = useCallback((player: GameStateSnapshot["players"][number]) => {
    if (!drawEvent || player.id !== drawAnimationPlayerId) return player.handCount;
    return Math.max(0, player.handCount - drawAnimationCount + revealedDrawCount);
  }, [drawAnimationCount, drawAnimationPlayerId, drawEvent, revealedDrawCount]);
  const visibleHand = useMemo(() => {
    if (drawAnimationPlayerId !== me?.id || drawAnimationCount <= 0) return hand;
    const visibleCount = Math.min(hand.length, Math.max(0, hand.length - drawAnimationCount + revealedDrawCount));
    return hand.slice(0, visibleCount);
  }, [drawAnimationCount, drawAnimationPlayerId, hand, me?.id, revealedDrawCount]);

  useLayoutEffect(() => {
    const drawPlayerId = state?.lastDrawEvent?.playerId;
    if (!drawPlayerId) {
      setDrawTarget(undefined);
      return;
    }
    const icon = document.querySelector<HTMLElement>(`[data-player-icon="${drawPlayerId}"]`);
    if (!icon) return;
    const rect = icon.getBoundingClientRect();
    setDrawTarget({
      left: `${((rect.left + rect.width / 2) / window.innerWidth) * 100}%`,
      top: `${((rect.top + rect.height / 2) / window.innerHeight) * 100}%`,
    });
  }, [state?.lastDrawEvent?.at, state?.players.length]);

  useEffect(() => {
    const nextTop = state?.discardPileTop ?? null;
    if (!nextTop) return;
    const previousTop = previousTopCardIdRef.current;
    previousTopCardIdRef.current = nextTop.id;
    if (!previousTop || previousTop === nextTop.id) return;
    const isAbility = getCardFeedbackKind(nextTop) === "ability";
    playCardSound(isAbility ? "ability" : "discard");
    if (isAbility) {
      setAbilityFlash(true);
      const timer = window.setTimeout(() => setAbilityFlash(false), 1100);
      return () => window.clearTimeout(timer);
    }
  }, [state?.discardPileTop?.id]);

  useEffect(() => {
    const nextTurnId = state?.players[state.currentPlayerIndex]?.id ?? null;
    if (me && nextTurnId === me.id && shouldNotifyTurn(previousTurnRef.current, nextTurnId)) {
      vibrateTurnStart(typeof navigator !== "undefined" ? navigator : null);
    }
    previousTurnRef.current = nextTurnId;
  }, [state?.currentPlayerIndex, state?.players, me?.id]);

  useEffect(() => {
    if (state?.status === "finished") { gameplayStop(); platformGameplayStop(); }
    if (state?.status === "finished" && state.winner) toast.success(state.winner === me?.id ? t("youWon") : t("matchEnded"));
  }, [state?.status, state?.winner, me?.id]);

  const enterLastStandFast = () => {
    if (!me || enterLastStand.isPending || hand.length !== 1) return;
    enterLastStand.mutate({ gameId, playerId: me.id });
  };

  const revealDrawnCard = useCallback((revealed: number) => {
    setDrawRevealCount(revealed);
    refetchHand();
  }, [refetchHand]);

  const finishDrawAnimation = useCallback(() => {
    setDrawRevealCount(drawAnimationCount);
    refetchHand();
    refetchState();
  }, [drawAnimationCount, refetchHand, refetchState]);

  const drawCard = () => {
    if (!me || !isMyTurn) return;
    setDrawPulse(true);
    window.setTimeout(() => setDrawPulse(false), 620);
    if (staticBuild && localSession) { setLocalSession(localDraw(localSession)); return; }
    draw.mutate({gameId, playerId: me.id});
  };

  const playCard = (card: CardType, targetPlayerId?: number) => {
    if (!isMyTurn) return toast.error(t("notYourTurn"));
    if (!isCardPlayable(card)) return toast.error(activeColor ? `${t("playNext")} ${activeColor}` : t("cardNotPlayable"));
    const needsChaosTarget = Boolean(state.chaosBreakPending && (card.type === "node" || card.type === "action" || card.type === "chaos"));
    if (needsChaosTarget && !targetPlayerId) {
      setChaosTargetCard(card);
      return;
    }
    playCardSound("select");
    setPlayingCardId(card.id);
    if (staticBuild && localSession) { setLocalSession(localPlay(localSession, card.id)); window.setTimeout(() => setPlayingCardId(null), 420); return; }
    play.mutate({gameId, playerId: me!.id, cardId: card.id, targetPlayerId});
  };


  if (staticBuild && !state) return (
    <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center p-4"><div className="w-full max-w-xl rounded-2xl border border-amber-400/40 bg-amber-950/80 p-6 text-center shadow-2xl"><h2 className="text-2xl font-bold mb-3">{t("staticModeTitle")}</h2><p className="text-amber-100">{t("staticModeDescription")}</p><Button className="mt-5" onClick={()=>setLocation("/")}>{t("backHomeButton")}</Button></div></div>
  );
  if (!state) return (
    <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center">
      <div className="text-center"><div className="text-3xl font-black animate-pulse">{t("loadingTable")}</div><Button className="mt-5" onClick={()=>setLocation("/")}>{t("home")}</Button></div>
    </div>
  );

  return (
    <div className="app-screen game-table text-white px-2 py-3 sm:px-5 sm:py-5">
      <header className="game-hud max-w-7xl mx-auto mb-3">
        <div className="game-hud-main game-hud-main-v3" data-hud-layout="menu-meter-status">
          <div className="game-top-meter game-hud-meter-v3 game-hud-tooltip-anchor" tabIndex={0} aria-describedby="chaos-meter-tooltip"><div className="chaos-meter-label"><span>{t("chaosMeter")}</span><strong>{state.chaosLevel ?? 0}/10</strong></div><div className="chaos-meter-track"><span style={{width:`${Math.min(100,((state.chaosLevel ?? 0)/10)*100)}%`}} /></div><div className="chaos-event-label">{state.chaosBreakPending ? t("chaosBreakNext") : state.activeEvent ? `${t("chaosBreakTitle")} · ${state.activeEvent.replaceAll("_"," ")}` : t("stableField")}</div><span id="chaos-meter-tooltip" role="tooltip" className="game-hud-tooltip">{t("chaosMeterTooltip")}</span></div>
          <div className="game-hud-brand game-hud-status-v3"><div className="game-turn-summary game-turn-summary-interactive game-hud-tooltip-anchor" tabIndex={0} aria-describedby="turn-indicator-tooltip"><strong>{!me ? t("spectator") : isMyTurn ? t("yourTurn") : `${t("turnOf")} ${getPlayerLabel(state.players[state.currentPlayerIndex], state.currentPlayerIndex)}`}</strong><span className="game-direction">{state.direction === "clockwise" ? `↻ ${t("clockwise")}` : `↺ ${t("counterClockwise")}`}</span><span id="turn-indicator-tooltip" role="tooltip" className="game-hud-tooltip">{t("turnTooltip")}</span></div></div>
          <div className="game-menu-wrap game-hud-menu-v3"><Button variant="outline" size="sm" onClick={() => setHeaderMenuOpen(value => !value)} aria-expanded={headerMenuOpen} aria-controls="game-header-menu" aria-label={t("openGameMenu")} className="game-hud-menu-trigger bg-black/30 border-white/10 text-white"><Menu className="w-4 h-4 mr-1"/><span className="hidden sm:inline">{t("menu")}</span></Button>{headerMenuOpen && typeof document !== "undefined" && createPortal(<div id="game-header-menu" className="game-header-menu game-header-menu-global" role="menu"><span className="game-header-menu-title">{t("gameActions")}</span><RulesInfoDialog /><div className="game-menu-labeled"><AudioToggle status={music.status} toggle={music.toggle} /><span>{t("music")}</span></div><div className="game-menu-labeled"><LanguageSelector /><span>{t("language")}</span></div><div className="game-menu-labeled"><AudioSettings /><span>{t("audio")}</span></div><Button variant="outline" size="sm" onClick={()=>{refetchState();refetchHand();setHeaderMenuOpen(false)}} className="justify-start border-white/10 bg-black/30 text-white">{t("refreshTable")}</Button>{me ? <AlertDialog open={exitDialogOpen} onOpenChange={setExitDialogOpen}><AlertDialogTrigger asChild><Button variant="outline" size="sm" disabled={leaveGame.isPending} className="justify-start border-white/10 bg-black/30 text-white"><ArrowLeft className="w-4 h-4 mr-2"/>{leaveGame.isPending ? t("leaving") : t("logout")}</Button></AlertDialogTrigger><AlertDialogContent className="w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] sm:max-w-lg bg-slate-950 border-slate-700 text-white"><AlertDialogHeader><AlertDialogTitle>{isHost ? t("hostExitQuestion") : t("exitQuestion")}</AlertDialogTitle><AlertDialogDescription className="text-slate-300">{isHost ? t("hostExitDescription") : t("exitDescription")}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end"><AlertDialogCancel className="w-full whitespace-normal text-center leading-tight bg-slate-800 border-slate-700 text-white hover:bg-slate-700 sm:w-auto">{t("cancel")}</AlertDialogCancel><Button variant="outline" onClick={() => leaveFromGame(true)} className="w-full whitespace-normal text-center leading-tight border-emerald-500/50 text-emerald-200 sm:w-auto">{t("backLobby")} {isHost ? t("backLobbyHost") : ""}</Button><AlertDialogAction onClick={() => leaveFromGame(false)} className="w-full whitespace-normal text-center leading-tight bg-red-600 text-white hover:bg-red-500 sm:w-auto">{t("backMenu")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog> : <Button variant="outline" size="sm" disabled className="justify-start border-white/10 bg-black/30 text-white"><ArrowLeft className="w-4 h-4 mr-2"/>{t("logout")}</Button>}</div>, document.body)}</div>
        </div>
        {turnSecondsLeft !== null && <div className="game-hud-controls"><Badge className={turnSecondsLeft <= 5 ? "bg-red-600 text-white animate-pulse" : "bg-amber-400 text-black"}>⏱ {turnSecondsLeft}s</Badge></div>}
      </header>

      <DrawToHandAnimation event={state.lastDrawEvent} target={drawTarget} onStep={revealDrawnCard} onComplete={finishDrawAnimation} />

      <main className="max-w-7xl mx-auto">
        <section className="player-ring" aria-label={t("playersAroundTable")}>
          <div className="ring-felt ring-felt-artwork"><div className="table-center-zone"><button onClick={drawCard} disabled={!me || !isMyTurn || draw.isPending} className={`deck-pile ${isMyTurn?"deck-ready":""} ${drawPulse ? "draw-pulse" : ""}`} aria-label={t("drawCard")}><span className="deck-logo">CHAOS DECK</span><span className="text-xs">{t("deckLabel")} • {state.drawPileCount}</span></button>{top && <><CardFace key={top.id} card={top} small motion={abilityFlash ? "ability" : "discard"} /><span className={`ability-burst ${abilityFlash && top.type !== "node" ? "ability-burst-visible" : ""}`} aria-live="polite"><strong>{t("abilityActivated")}</strong><em>{cardLabel(top)}</em></span></>}<div className="special-discard-pile" aria-label={t("specialDiscard")}><span>{t("specialDiscard")}</span>{state.specialDiscardPile?.length ? <CardFace card={state.specialDiscardPile[state.specialDiscardPile.length - 1]} small motion="discard" /> : <strong>{t("empty")}</strong>}<small>{state.specialDiscardPile?.length ?? 0} {t("specialCardsSummary")}</small></div></div></div>
          {state.players.map((p, i) => {
            const position = getSeatCoordinates(i, state.players.length);
            const active = p.id === state.players[state.currentPlayerIndex]?.id;
            return <div key={p.id} className={`ring-seat ${active ? "player-active" : ""} ${p.isKnockedOut ? "opacity-45" : ""}`} style={position}>
              <div className="ring-seat-name">{getPlayerLabel(p, i)} {p.id === viewerId ? `(${t("youLabel")})` : ""}</div>
              <div data-player-icon={p.id} className="player-iconChallengeor" aria-label={active ? t("yourTurn") : undefined}>
                <CardBacks count={displayedHandCount(p)} isSelf={p.id === viewerId} />
              </div>
              <div className="ring-seat-status">{p.left ? t("disconnected") : p.isKnockedOut ? t("eliminated") : `${displayedHandCount(p)} ${t("cards")}`} · {t("coreShort")} {p.core ?? 3}</div>{(p.lastStand || displayedHandCount(p) === 1) && <div className="last-stand-chip">{t("lastStandLabel")}</div>}
            </div>;
          })}
        </section>


        <section className="mt-2 rounded-3xl bg-black/30 border border-white/10 backdrop-blur p-2 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div><div className="font-black">{t("yourHand")} <span className="text-ember-400">{visibleHand.length}</span></div><div className="text-xs text-slate-500">{t("rules")}: {state.rules.coreEnabled?`${t("coreBreak")} ${state.rules.coreStartingValue}`:t("coreOff")} • {state.rules.chaosBreakEnabled?t("chaosOn"):t("chaosOff")}</div></div>
            {me && <GameInteractionControls direction={state.direction} showDirection={false} showLastStand={visibleHand.length===1 && !me.lastStand} lastStandPending={enterLastStand.isPending} onLastStand={enterLastStandFast} /> }
          </div>
          <div className="chaos-hand flex gap-1 overflow-x-auto pb-1 pt-1 min-h-[118px]">
            {visibleHand.map(card=>{
              const playable = isMyTurn && isCardPlayable(card);
              return <CardFace key={card.id} card={card} forcedColor={activeColor} onClick={playable && playingCardId !== card.id ? ()=>playCard(card):undefined} playable={playable} motion={playingCardId === card.id ? "playing" : undefined}/>;
            })}
          </div>
        </section>
      </main>

      {chaosTargetCard && state.chaosBreakPending && <div className="modal-backdrop chaos-target-backdrop"><div className="modal-card chaos-target-card"><h2 className="text-2xl font-black text-cyan-200">{t("chaosBreakTitle")}</h2><p className="text-slate-300 mt-2">{t("chooseTarget")} {cardLabel(chaosTargetCard)}.</p><div className="grid gap-2 mt-5">{state.players.filter(candidate => candidate.id !== me?.id && !candidate.left && !candidate.isKnockedOut).map(candidate => <Button key={candidate.id} type="button" onClick={() => playCard(chaosTargetCard, candidate.id)} disabled={play.isPending} className="justify-between bg-cyan-700 hover:bg-cyan-600 text-white"><span>{getPlayerLabel(candidate, candidate.position)}</span><span>{t("coreShort")} {candidate.core}</span></Button>)}</div><Button type="button" variant="outline" onClick={() => setChaosTargetCard(null)} className="w-full mt-3 border-slate-600 text-white">{t("cancel")}</Button></div></div>}

      {state.status==="finished" && <div className="modal-backdrop"><div className="modal-card text-center"><Trophy className="mx-auto w-14 h-14 text-purple-400"/><h2 className="text-3xl font-black mt-3">{victory.isViewerWinner ? t("victory") : t("gameOver")}</h2><p className="text-xl font-black text-purple-300 mt-3">{victory.winnerName}</p><p className="text-slate-400 mt-2">{t("victoryMessage")}</p><div className="flex flex-col sm:flex-row gap-2 mt-5"><Button className="bg-red-600 flex-1" onClick={()=>leaveFromGame(true)}>{t("backLobby")}</Button><Button variant="outline" className="border-slate-600 flex-1" onClick={()=>leaveFromGame(false)}>{t("backMenu")}</Button></div></div></div>}
    </div>
  );
}
