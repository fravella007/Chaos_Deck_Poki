/**
 * CHAOS DECK - Home & Lobby UI
 */

import React, { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, Trophy, Users, Play, LogOut, Sparkles, PlusCircle, LogIn, UserRound } from "lucide-react";
import { GuestLoginDialog } from "@/components/GuestLoginDialog";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { MUSIC_TRACKS, useAmbientMusic } from "@/lib/audio";
import { AudioToggle } from "@/components/AudioToggle";
import { AudioSettings } from "@/components/AudioSettings";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { RulesInfoDialog } from "@/components/RulesInfoDialog";
import { getInviteRoomCode, getCrazyUser, isCrazyGames } from "@/lib/crazygames";
import { getPublicRoomJoinMode, getPublicRoomPath } from "@/lib/publicRoomEntry";
import { isCrazyGamesStaticBuild } from "@/lib/runtime";
import { safeStorage } from "@/lib/safeStorage";

export default function Home() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const [roomName, setRoomName] = useState("");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [scoringEnabled, setScoringEnabled] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountMode, setAccountMode] = useState<"login" | "register">("login");
  const [pendingAction, setPendingAction] = useState<"create" | "join" | null>(null);
  const [nicknameConfirmed, setNicknameConfirmed] = useState(false);
  const music = useAmbientMusic(MUSIC_TRACKS.home);
  const crazyLaunch = isCrazyGames();
  const staticBuild = isCrazyGamesStaticBuild;
  React.useEffect(() => {
    const inviteCode = getInviteRoomCode();
    if (inviteCode) setRoomCodeInput(inviteCode.slice(0, 6));
    if (isCrazyGames()) getCrazyUser().then(profile => { if (profile?.username) safeStorage.setItem("local", "crazygames-player-name", profile.username); });
  }, []);

  // TRPC queries & mutations
  const { data: publicRoomsData, refetch: refetchRooms } = trpc.game.getPublicRooms.useQuery(undefined, { enabled: !staticBuild });
  const { data: playerStats } = trpc.auth.stats.useQuery(undefined, { enabled: isAuthenticated && !staticBuild });
  const utils = trpc.useUtils();
  const guestLoginMutation = trpc.auth.loginGuest.useMutation({ onSuccess: async () => { await utils.auth.me.invalidate(); setNicknameConfirmed(true); }, onError: error => toast.error(error.message) });
  const createRoomMutation = trpc.game.createRoom.useMutation({
    onError: error => toast.error(error.message || "Impossibile creare la stanza"),
    onSuccess: (data) => {
      if (data.success && data.roomCode) {
        toast.success("Stanza creata con successo!");
        setLocation(`/room/${data.roomCode}`);
      } else {
        toast.error("Errore nella creazione della stanza");
      }
    },
  });

  const joinRoomMutation = trpc.game.joinRoom.useMutation({
    onError: error => toast.error(error.message || "Impossibile entrare nella stanza"),
    onSuccess: (data) => {
      if (data.success) {
        toast.success("Entrato nella stanza!");
        setLocation(getPublicRoomPath(roomCodeInput));
      } else {
        toast.error(data.message || "Impossibile entrare nella stanza");
      }
    },
  });

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (staticBuild) {
      if (!roomName.trim()) { toast.error("Inserisci il nome della stanza"); return; }
      setLocation(`/game/1?room=LOCAL&name=${encodeURIComponent(roomName.trim())}`);
      return;
    }
    if (loading) return;
    if (!roomName.trim()) {
      toast.error("Inserisci il nome della stanza");
      return;
    }
    setPendingAction("create");
    if (crazyLaunch) { if (!isAuthenticated) guestLoginMutation.mutate({ displayName: safeStorage.getItem("local", "crazygames-player-name") || `Pilot-${Math.floor(Math.random()*9000+1000)}` }); else setNicknameConfirmed(true); }
    else if (isAuthenticated) setNicknameConfirmed(true);
    else setLoginOpen(true);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (staticBuild) {
      if (!roomCodeInput.trim() || roomCodeInput.length !== 6) { toast.error("Inserisci un codice stanza valido di 6 caratteri"); return; }
      setLocation(`/game/1?room=${roomCodeInput.toUpperCase()}`);
      return;
    }
    if (loading) return;
    if (!roomCodeInput.trim() || roomCodeInput.length !== 6) {
      toast.error("Inserisci un codice stanza valido di 6 caratteri");
      return;
    }
    setPendingAction("join");
    if (crazyLaunch) { if (!isAuthenticated) guestLoginMutation.mutate({ displayName: safeStorage.getItem("local", "crazygames-player-name") || `Pilot-${Math.floor(Math.random()*9000+1000)}` }); else setNicknameConfirmed(true); }
    else if (isAuthenticated) setNicknameConfirmed(true);
    else setLoginOpen(true);
  };

  React.useEffect(() => {
    const inviteCode = getInviteRoomCode();
    if (!inviteCode || loading) return;
    if (isAuthenticated) { setPendingAction("join"); setNicknameConfirmed(true); }
    else { setPendingAction("join"); if (crazyLaunch) guestLoginMutation.mutate({ displayName: safeStorage.getItem("local", "crazygames-player-name") || `Pilot-${Math.floor(Math.random()*9000+1000)}` }); else setLoginOpen(true); }
  }, [isAuthenticated, loading]);

  React.useEffect(() => {
    if (!isAuthenticated || !nicknameConfirmed || !pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setNicknameConfirmed(false);
    if (action === "create") createRoomMutation.mutate({ name: roomName.trim(), isPublic, scoringEnabled });
    if (action === "join") joinRoomMutation.mutate({ roomCode: roomCodeInput.toUpperCase() });
  }, [isAuthenticated, nicknameConfirmed, pendingAction, roomName, roomCodeInput, scoringEnabled, isPublic]);

  return (
    <div className="app-screen home-skin text-white flex flex-col font-sans">
      {/* Header */}
      <header className="home-header home-skin-header border-b border-white/10 bg-[#05070d]/75 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-red-600 text-white font-black px-2.5 sm:px-3 py-1.5 rounded-xl shadow-lg shadow-red-600/30 text-lg sm:text-xl tracking-wider shrink-0">
            CHAOS!
          </div>
          <div className="min-w-0">
            <h1 className="hidden sm:block text-sm sm:text-lg font-bold tracking-tight bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 bg-clip-text text-transparent truncate">
              CHAOS DECK
            </h1>
            <p className="hidden sm:block text-xs text-slate-400">{t("homeTagline")}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          {isAuthenticated ? (

            <div className="flex items-center space-x-3">
              <div className="home-account-summary text-right hidden lg:block">
                <p className="text-sm font-semibold">{user?.username || user?.displayName || user?.name || t("player")}</p>
                <p className="text-xs text-emerald-400">{playerStats ? `${playerStats.wins}W Â· ${playerStats.losses}L Â· ${playerStats.gamesPlayed} ${t("players").toLowerCase()}` : t("accountActive")}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setLocation("/profile")} className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"><UserRound className="w-4 h-4 mr-1.5" /> <span className="hidden sm:inline">{t("profile")}</span></Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => logout()}
                className="h-9 w-9 border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
                aria-label={t("logout")}
                title={t("logout")}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => { setAccountMode("login"); setLoginOpen(true); }} className="border-red-500/50 bg-red-600/10 hover:bg-red-600/20 text-red-300" aria-label={t("login")} title={t("login")}>
              <LogIn className="w-5 h-5" />
            </Button>
          )}
          <LanguageSelector />
          <AudioToggle status={music.status} toggle={music.toggle} />
          <AudioSettings />
        </div>
      </header>

      {/* Main Content */}
      <main className="home-skin-main flex-1 container max-w-5xl mx-auto px-3 sm:px-4 py-8 sm:py-10 flex flex-col items-center justify-center safe-area-content">
        {staticBuild && <div className="w-full max-w-4xl mb-5 rounded-xl border border-amber-400/40 bg-amber-950/70 px-4 py-3 text-center text-amber-100 shadow-lg"><strong className="block">{t("staticModeTitle")}</strong><span className="block text-sm mt-1">{t("staticModeDescription")}</span><span className="block text-xs mt-1 text-amber-200/80">{t("staticModeAudio")}</span></div>}
        <div className="text-center mb-10 space-y-3">
          <Badge className="home-hero-badge bg-red-500/20 text-red-400 border-red-500/30 px-3 py-1 text-sm font-medium">
            {t("homeBadge")}
          </Badge>
          <h2 className="home-hero-title text-[clamp(2rem,8vw,3rem)] sm:text-5xl font-black tracking-tight text-white break-words">
            {t("homeTitlePrefix")} <span className="text-red-500">CHAOS DECK</span> {t("homeTitleSuffix")}
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base">
            {t("homeDescription")}
          </p>
          <div className="flex justify-center pt-2"><RulesInfoDialog /></div>
        </div>

        <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 min-w-0">
            {/* Create Room Card */}
            <Card className="home-skin-card bg-[#07101b]/90 border-white/15 text-white shadow-2xl flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="flex items-center text-xl">
                  <PlusCircle className="w-5 h-5 mr-2 text-red-500" /> {t("createRoom")}
                </CardTitle>
                <CardDescription className="text-slate-400">
                  {t("createRoomDescription")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateRoom} className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 mb-1 block">{t("roomName")}</label>
                    <Input
                      placeholder={t("roomPlaceholder")}
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm text-slate-300">{t("publicLobby")}</span>
                    <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="w-4 h-4 accent-red-600 rounded bg-slate-950 border-slate-800" />
                  </div>
                  <p className="text-xs text-slate-500">{t("privateRoomHint")}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm text-slate-300">{t("scoring")}</span>
                    <input
                      type="checkbox"
                      checked={scoringEnabled}
                      onChange={(e) => setScoringEnabled(e.target.checked)}
                      className="w-4 h-4 accent-red-600 rounded bg-slate-950 border-slate-800"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={createRoomMutation.isPending}
                    className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold mt-2"
                  >
                    {createRoomMutation.isPending ? t("creating") : t("createRoom")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Join Room Card */}
            <Card className="home-skin-card bg-[#07101b]/90 border-white/15 text-white shadow-2xl flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="flex items-center text-xl">
                  <LogIn className="w-5 h-5 mr-2 text-emerald-500" /> {t("joinRoom")}
                </CardTitle>
                <CardDescription className="text-slate-400">
                  {t("joinRoomDescription")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinRoom} className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 mb-1 block">{t("roomCode")} (ABC123)</label>
                    <Input
                      placeholder={t("codePlaceholder")}
                      maxLength={6}
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      className="bg-slate-950 border-slate-800 text-white uppercase tracking-widest text-center font-mono text-lg"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={joinRoomMutation.isPending}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold mt-2"
                  >
                    {joinRoomMutation.isPending ? t("joining") : t("enterRoom")}
                  </Button>
                </form>
              </CardContent>
            </Card>
                  </div>
        {/* Public Rooms List */}
        <div className="w-full max-w-3xl mt-8 sm:mt-10 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center">
              <Users className="w-5 h-5 mr-2 text-cyan-400" /> {t("publicRooms")}
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchRooms()}
              className="border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            >
              {t("refresh")}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {publicRoomsData?.rooms && publicRoomsData.rooms.length > 0 ? (
              publicRoomsData.rooms.map((room: any) => (
                <div
                  key={room.id}
                  className="home-skin-room bg-[#07101b]/75 border border-white/15 rounded-xl p-4 flex items-center justify-between hover:border-red-500/70 transition"
                >
                  <div>
                    <h4 className="font-bold text-white">{room.name}</h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{t("codeLabel")}: {room.roomCode}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setRoomCodeInput(room.roomCode);
                      setPendingAction("join");
                      const joinMode = getPublicRoomJoinMode(isAuthenticated, crazyLaunch);
                      if (joinMode === "authenticated") {
                        setNicknameConfirmed(true);
                      } else if (joinMode === "guest-login") {
                        guestLoginMutation.mutate({ displayName: safeStorage.getItem("local", "crazygames-player-name") || `Pilot-${Math.floor(Math.random() * 9000 + 1000)}` });
                      } else {
                        setAccountMode("login");
                        setLoginOpen(true);
                      }
                    }}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white"
                  >
                    {t("enterPublic")}
                  </Button>
                </div>
              ))
            ) : (
              <div className="col-span-2 text-center py-8 text-slate-500 bg-slate-900/30 rounded-xl border border-slate-800/50">
                {t("noPublicRooms")}
              </div>
            )}
          </div>
        </div>
      </main>

      <GuestLoginDialog open={loginOpen} initialMode={accountMode} onOpenChange={setLoginOpen} onAuthenticated={() => setNicknameConfirmed(true)} />

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        {t("online")}
      </footer>
    </div>
  );
}

