import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { GameDirection } from "@shared/gameTypes";
import { getDirectionLabel, isFastActionKey } from "@/lib/gameInteraction";

type Props = { direction:GameDirection; showLastStand?:boolean; lastStandPending?:boolean; onLastStand?:()=>void; showDirection?:boolean; };
export function GameInteractionControls(props:Props){const fastKey=(event:React.KeyboardEvent<HTMLButtonElement>,action:()=>void)=>{if(!isFastActionKey(event.key))return;event.preventDefault();action();};return <>{props.showDirection!==false&&<Badge className="bg-slate-800 text-slate-100 border border-slate-600" aria-label={`Verso ${props.direction==="clockwise"?"orario":"antiorario"}`}>{getDirectionLabel(props.direction)}</Badge>}{props.showLastStand&&<Button type="button" disabled={props.lastStandPending} onPointerDown={e=>{e.preventDefault();props.onLastStand?.();}} onKeyDown={e=>fastKey(e,()=>props.onLastStand?.())} className="bg-violet-600 hover:bg-violet-500 font-black animate-bounce">{props.lastStandPending?"STANDBY...":"LAST STAND"}</Button>}</>;}
