export type Faction = "ember" | "tide" | "storm" | "void";
export type CardSuit = Faction;
export type CardRank = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10";
export type CardType = "node" | "action" | "rift" | "chaos" | "core";
export type ActionCardType = "surge" | "seal" | "flux" | "purge" | "blackout";
export type RiftCardType = "phase_shift" | "echo" | "gravity_well" | "mirror";
export type ChaosCardType = "fracture" | "stormfront" | "void_call" | "wildfire";
export type CoreCardType = "repair_core" | "drain_core" | "overclock";
export type CardCategory = "NODE" | "ACTION" | "RIFT" | "CHAOS" | "CORE";
export interface Card { id:string; type:CardType; suit?:Faction; rank?:CardRank; actionType?:ActionCardType; riftType?:RiftCardType; chaosType?:ChaosCardType; coreType?:CoreCardType; category:CardCategory; chaosValue?:number; coreValue?:number; }
export interface GameCard extends Card { displayName:string; displayColor:string; }
export const CARD_SUITS:Faction[]=["ember","tide","storm","void"];
export const CARD_RANKS:CardRank[]=["1","2","3","4","5","6","7","8","9","10"];
export const ACTION_CARDS:ActionCardType[]=["surge","seal","flux","purge","blackout"];
export const RIFT_CARDS:RiftCardType[]=["phase_shift","echo","gravity_well","mirror"];
export const CHAOS_CARDS:ChaosCardType[]=["fracture","stormfront","void_call","wildfire"];
export const CORE_CARDS:CoreCardType[]=["repair_core","drain_core","overclock"];
export interface RuleConfig { chaosBreakEnabled:boolean; coreEnabled:boolean; coreStartingValue:number; lastStandThreshold:number; drawUntilPlayable:boolean; scoringEnabled:boolean; winningScore:number; turnTimerEnabled:boolean; turnTimeSeconds:number; }
export const DEFAULT_RULES:RuleConfig={chaosBreakEnabled:true,coreEnabled:true,coreStartingValue:3,lastStandThreshold:1,drawUntilPlayable:false,scoringEnabled:false,winningScore:500,turnTimerEnabled:false,turnTimeSeconds:30};
export const DECK_COMPOSITION={nodes:80,actions:40,rifts:32,chaos:32,core:16,total:200};
export const INITIAL_HAND_SIZE=10;
export const MAX_PLAYERS=8;
export const CHAOS_BREAK_THRESHOLD=10;
export const POINTS_PER_KNOCKOUT=100;
export type GameDirection="clockwise"|"counterclockwise";
export type GameStatus="not_started"|"in_progress"|"finished";
export type GameMode="CLASSIC_CHAOS"|"CHAOS_SURVIVAL"|"CUSTOM";
export type ChaosBreakEvent="GRAVITY_SHIFT"|"RIFT_STORM"|"HAND_COLLAPSE"|"VOID_CALL"|"CHAOS_SWAP"|"ECHO";
export interface PlayerState { id:number; userId:number; position:number; handCount:number; core:number; lastStand:boolean; isKnockedOut:boolean; left?:boolean; connected:boolean; score:number; displayName?:string; avatar?:string; }
export interface GameStateSnapshot { gameId:number; status:GameStatus; currentPlayerIndex:number; currentPlayerId?:number; direction:GameDirection; drawPileCount:number; discardPileTop:Card|null; players:PlayerState[]; winner:number|null; updatedAt:number; serverNowAt?:number; rules:RuleConfig; lastStandPlayerId?:number; lastStandDeadline?:number; turnDeadlineAt?:number; lastDrawEvent?:{playerId:number;count:number;at:number}; chaosLevel:number; chaosBreakCount:number; chaosBreakPending?:boolean; activeEvent?:ChaosBreakEvent; activeEventUntil?:number; gameMode:GameMode; initialCore:number; specialDiscardPile?: Card[]; }

export type GameActionType="play_card"|"draw_card"|"activate_effect"|"trigger_chaos"|"acknowledge_event"|"ready"|"leave_game"|"reconnect"|"enter_last_stand"|"knocked_out"|"game_won";
