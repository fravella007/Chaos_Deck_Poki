import { Info, X, Copy, Zap, Waves, Wind, Gem } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

export const CHAOS_DECK_RULES = [
  { title: "Obiettivo", text: "Riduci la tua mano a zero oppure resta l’ultimo giocatore attivo. Il server determina sempre eliminazioni e vincitore." },
  { title: "Il deck", text: "Il deck contiene 200 carte originali bilanciate: 80 Node, 40 Action, 32 Rift, 32 Chaos e 16 Core. Ogni fazione — EMBER, TIDE, STORM e VOID — ha la stessa quantità di Node e Action; Rift, Chaos e Core sono distribuite in copie uniformi." },
  { title: "Il turno e il matching", text: "Le carte Node e Action sono giocabili se condividono lo stesso colore/fazione, lo stesso numero oppure la stessa Ability esatta con l’ultima carta. Se colore, numero e Ability sono tutti diversi, la carta non è valida. Rift, Chaos e Core sono jolly: puoi giocarle sopra qualsiasi carta, purché applichi l’effetto specifico descritto nella loro scheda. Se non puoi o non vuoi giocare, pesca una carta." },
  { title: "Effetti speciali", text: "SURGE fa pescare 1 carta all’avversario successivo; SEAL salta il prossimo giocatore; FLUX inverte il giro; PURGE fa pescare 2 al prossimo; BLACKOUT elimina definitivamente 1 carta casuale dalla mano dell’avversario successivo senza metterla negli scarti. PHASE SHIFT inverte il giro e fa pescare 1 all’avversario successivo; ECHO crea un evento breve; GRAVITY WELL fa pescare 1 a tutti gli avversari; MIRROR scambia la tua mano con quella del prossimo avversario." },
  { title: "Chaos Meter, Core e Chaos Break", text: "FRACTURE fa pescare 1 carta all’avversario successivo; STORMFRONT fa pescare tutti gli avversari; VOID CALL danneggia il Core dell’avversario successivo e gli fa pescare 1; WILDFIRE ricicla gli scarti nel deck. REPAIR CORE recupera un Core, DRAIN CORE ruba 1 Core al giocatore successivo e lo aggiunge a chi gioca la carta, e OVERCLOCK potenzia il tuo Core aumentando anche il meter. A 10/10 la carta successiva non usa il suo effetto normale: Node/Ability trasferiscono il colore a un avversario scelto, Core aggiunge 2 Core a chi la gioca, Chaos toglie 2 Core a un avversario scelto e Rift ruba 1 Core a ogni avversario; poi il meter torna a 0." },
  { title: "Last Stand", text: "Quando la mano raggiunge la soglia configurata, entri in LAST STAND. Lo stato è mostrato agli altri giocatori, ma non esiste più una meccanica Rileva/Challenge." },
  { title: "Partite", text: "Le stanze supportano da 2 a 8 giocatori. L’host avvia la partita; il codice stanza e gli inviti CrazyGames permettono agli altri giocatori di entrare senza login esterno obbligatorio." },
] as const;

export const CHAOS_DECK_CARD_EXAMPLES = [
  { type: "NODE", name: "EMBER 6", detail: "Carta base: abbinala alla fazione EMBER o a un altro 6.", className: "card-ember", icon: Copy },
  { type: "ACTION", name: "SURGE", detail: "Fa pescare 1 carta all’avversario successivo.", className: "card-tide", icon: Zap },
  { type: "ACTION", name: "SEAL", detail: "Blocca il turno del prossimo giocatore nella direzione attiva.", className: "card-ember", icon: Zap },
  { type: "ACTION", name: "FLUX", detail: "Inverte la direzione del turno per cambiare il ritmo della partita.", className: "card-storm", icon: Zap },
  { type: "ACTION", name: "PURGE", detail: "Fa pescare 2 carte al prossimo giocatore.", className: "card-void", icon: Zap },
  { type: "ACTION", name: "BLACKOUT", detail: "Elimina definitivamente 1 carta casuale dalla mano dell’avversario successivo.", className: "card-tide", icon: Zap },
  { type: "RIFT", name: "PHASE SHIFT", detail: "Inverte il giro e fa pescare 1 carta all’avversario successivo.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "ECHO", detail: "Attiva un evento ECHO temporaneo visibile sul Chaos Meter.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "GRAVITY WELL", detail: "Fa pescare 1 carta a tutti gli avversari viventi.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "MIRROR", detail: "Scambia la tua mano con quella del prossimo avversario.", className: "card-rift", icon: Waves },
  { type: "CHAOS", name: "FRACTURE", detail: "Fa pescare 1 carta al prossimo e carica il Chaos Meter.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "STORMFRONT", detail: "Fa pescare 1 carta a tutti gli avversari e aumenta il caos.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "VOID CALL", detail: "Danneggia il Core del prossimo e gli fa pescare 1 carta.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "WILDFIRE", detail: "Ricicla gli scarti nel mazzo, lasciando in cima la carta attuale.", className: "card-chaos", icon: Wind },
  { type: "CORE", name: "REPAIR CORE", detail: "Recupera 1 punto Core senza superare il limite iniziale.", className: "card-core-special", icon: Gem },
  { type: "CORE", name: "DRAIN CORE", detail: "Toglie 1 Core al giocatore successivo e lo aggiunge a chi gioca la carta.", className: "card-core-special", icon: Gem },
  { type: "CORE", name: "OVERCLOCK", detail: "Potenzia il Core e aggiunge energia al Chaos Meter.", className: "card-core-special", icon: Gem },
] as const;

const CHAOS_DECK_RULES_EN = [
  { title: "Objective", text: "Reduce your hand to zero or remain the last active player. The server always determines eliminations and the winner." },
  { title: "The deck", text: "The deck contains 200 original, balanced cards: 80 Node, 40 Action, 32 Rift, 32 Chaos and 16 Core. Each faction — EMBER, TIDE, STORM and VOID — has the same amount of Node and Action cards; Rift, Chaos and Core are distributed evenly." },
  { title: "Turn and matching", text: "Node and Action cards are playable when they share the same faction, the same number or the exact same Ability as the last card. If faction, number and Ability are all different, the card is not valid. Rift, Chaos and Core are wild cards: you can play them on any card as long as you apply their specific effect. If you cannot or do not want to play, draw a card." },
  { title: "Special effects", text: "SURGE makes the next opponent draw 1 card; SEAL skips the next player; FLUX reverses the direction; PURGE makes the next player draw 2; BLACKOUT permanently removes 1 random card from the next opponent's hand without placing it in the discard pile. PHASE SHIFT reverses the direction and makes the next opponent draw 1; ECHO creates a short event; GRAVITY WELL makes every opponent draw 1; MIRROR swaps your hand with the next opponent's hand." },
  { title: "Chaos Meter, Core and Chaos Break", text: "FRACTURE makes the next opponent draw 1 card; STORMFRONT makes all opponents draw; VOID CALL damages the next opponent's Core and makes them draw 1; WILDFIRE recycles the discard pile. REPAIR CORE restores a Core, DRAIN CORE steals 1 Core from the next player and gives it to the player using the card, and OVERCLOCK powers up your Core while increasing the meter. At 10/10, the next card does not use its normal effect: Node/Ability transfers its faction to a chosen opponent, Core adds 2 Core to its player, Chaos removes 2 Core from a chosen opponent and Rift steals 1 Core from every opponent; then the meter returns to 0." },
  { title: "Last Stand", text: "When your hand reaches the configured threshold, you enter LAST STAND. The state is shown to other players, but there is no Rileva/Challenge mechanic." },
  { title: "Matches", text: "Rooms support 2 to 8 players. The host starts the game; the room code and CrazyGames invites let other players join without an external login being mandatory." },
] as const;

const CHAOS_DECK_CARD_EXAMPLES_EN = [
  { type: "NODE", name: "EMBER 6", detail: "Base card: match it with the EMBER faction or another 6.", className: "card-ember", icon: Copy },
  { type: "ACTION", name: "SURGE", detail: "Makes the next opponent draw 1 card.", className: "card-tide", icon: Zap },
  { type: "ACTION", name: "SEAL", detail: "Blocks the next player's turn in the active direction.", className: "card-ember", icon: Zap },
  { type: "ACTION", name: "FLUX", detail: "Reverses the turn direction and changes the pace of the game.", className: "card-storm", icon: Zap },
  { type: "ACTION", name: "PURGE", detail: "Makes the next player draw 2 cards.", className: "card-void", icon: Zap },
  { type: "ACTION", name: "BLACKOUT", detail: "Permanently removes 1 random card from the next opponent's hand.", className: "card-tide", icon: Zap },
  { type: "RIFT", name: "PHASE SHIFT", detail: "Reverses the direction and makes the next opponent draw 1 card.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "ECHO", detail: "Activates a temporary ECHO event visible on the Chaos Meter.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "GRAVITY WELL", detail: "Makes every living opponent draw 1 card.", className: "card-rift", icon: Waves },
  { type: "RIFT", name: "MIRROR", detail: "Swaps your hand with the next opponent's hand.", className: "card-rift", icon: Waves },
  { type: "CHAOS", name: "FRACTURE", detail: "Makes the next opponent draw 1 card and charges the Chaos Meter.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "STORMFRONT", detail: "Makes every opponent draw 1 card and increases chaos.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "VOID CALL", detail: "Damages the next opponent's Core and makes them draw 1 card.", className: "card-chaos", icon: Wind },
  { type: "CHAOS", name: "WILDFIRE", detail: "Recycles the discard pile while keeping the current top card.", className: "card-chaos", icon: Wind },
  { type: "CORE", name: "REPAIR CORE", detail: "Restores 1 Core point without exceeding the starting limit.", className: "card-core-special", icon: Gem },
  { type: "CORE", name: "DRAIN CORE", detail: "Removes 1 Core from the next player and gives it to the player using the card.", className: "card-core-special", icon: Gem },
  { type: "CORE", name: "OVERCLOCK", detail: "Powers up the Core and adds energy to the Chaos Meter.", className: "card-core-special", icon: Gem },
] as const;

function CardExamples() {
  const { language, t } = useLanguage();
  const examples = language === "en" ? CHAOS_DECK_CARD_EXAMPLES_EN : CHAOS_DECK_CARD_EXAMPLES;
  return <section className="mt-6" aria-labelledby="chaos-card-examples-title">
    <div className="flex items-end justify-between gap-3 mb-3"><div><p className="text-xs tracking-[0.25em] text-red-300">{t("readCards")}</p><h3 id="chaos-card-examples-title" className="text-xl font-black">{t("deckExamples")}</h3></div><span className="text-xs text-slate-500">{t("cardSummary")}</span></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {examples.map(example => { const Icon = example.icon; return <article key={`${example.type}-${example.name}`} tabIndex={0} className="group rounded-xl border border-white/10 bg-black/20 p-3 flex gap-3 items-center transition-all duration-200 ease-out hover:-translate-y-1 hover:border-red-400/60 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-red-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:-translate-y-1">
        <div className={`w-16 h-20 rounded-lg ${example.className} border-2 border-white/50 shadow-lg p-2 flex flex-col justify-between shrink-0 transition-transform duration-200 group-hover:rotate-2 group-hover:scale-105 group-focus-visible:rotate-2 group-focus-visible:scale-105`}><Icon className="w-4 h-4" /><span className="text-[0.58rem] font-black leading-tight">{example.name}</span><span className="text-[0.48rem] font-black tracking-widest">{example.type}</span></div>
        <div><h4 className="font-black text-white text-sm">{example.type} · {example.name}</h4><p className="text-xs text-slate-400 mt-1 leading-relaxed">{example.detail}</p></div>
      </article>; })}
    </div>
  </section>;
}

export function RulesInfoDialog() {
  const { language, t } = useLanguage();
  const activeRules = language === "en" ? CHAOS_DECK_RULES_EN : CHAOS_DECK_RULES;
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).has("openInfo"));
  const dialog = open ? <div className="modal-backdrop rules-info-backdrop global-game-overlay" role="dialog" aria-modal="true" aria-labelledby="chaos-rules-title">
      <div className="modal-card max-w-4xl max-h-[90vh] overflow-y-auto text-left">
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs tracking-[0.3em] text-cyan-300">CHAOS DECK</p><h2 id="chaos-rules-title" className="text-2xl sm:text-3xl font-black">{t("howToPlay")}</h2></div><Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label={t("closeRules")}><X className="w-5 h-5" /></Button></div>
        <div className="grid gap-4 mt-5 text-sm text-slate-300">{activeRules.map(rule => <section key={rule.title}><h3 className="font-black text-white">{rule.title}</h3><p>{rule.text}</p></section>)}</div>
        <CardExamples />
        <Button onClick={() => setOpen(false)} className="mt-6 w-full bg-cyan-600 text-black hover:bg-cyan-500">{t("backToTable")}</Button>
      </div>
    </div> : null;
  return <>
    <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="bg-black/30 border-cyan-400/30 text-cyan-200" aria-label={t("openRules")}><Info className="w-4 h-4 mr-1" />{t("info")}</Button>
    {dialog && typeof document !== "undefined" ? createPortal(dialog, document.body) : null}
  </>;
}
