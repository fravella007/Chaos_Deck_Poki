import { FormEvent, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { safeStorage } from "@/lib/safeStorage";
import { hasBlockedNicknameTerm } from "@/lib/profanity";
import { useAuth } from "@/_core/hooks/useAuth";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserRound, Loader2, LockKeyhole, KeyRound, Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

type Mode = "login" | "register" | "reset";

export function GuestLoginDialog({ open, onOpenChange, onAuthenticated, initialMode = "login" }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuthenticated?: () => void;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pendingRecoveryCode, setPendingRecoveryCode] = useState<string | null>(null);
  const [registeredToken, setRegisteredToken] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<{ displayName?: string | null; name?: string | null } | null>(null);
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const finish = async (user: { displayName?: string | null; name?: string | null }, token?: string) => {
    if (token) { safeStorage.setItem("local", "chaosdeck-session-token", token); if (Capacitor.isNativePlatform()) safeStorage.setItem("local", "chaosdeck-native-session-token", token); }
    safeStorage.setItem("local", "chaosdeck-player-name", user.displayName || user.name || username);
    await utils.auth.me.refetch();
    onAuthenticated?.();
    onOpenChange(false);
    setPendingRecoveryCode(null);
    toast.success(`Account pronto, ${user.displayName || user.name || username}!`);
  };

  const login = trpc.auth.login.useMutation({ onSuccess: data => finish(data.user, data.token), onError: error => toast.error(error.message) });
  const register = trpc.auth.register.useMutation({
    onSuccess: data => { setRegisteredUser(data.user); setRegisteredToken(data.token); setPendingRecoveryCode(data.recoveryCode); },
    onError: error => toast.error(error.message),
  });
  const reset = trpc.auth.resetPassword.useMutation({ onSuccess: () => { toast.success("Password aggiornata. Ora puoi accedere."); setMode("login"); setPassword(""); setNewPassword(""); setRecoveryCode(""); }, onError: error => toast.error(error.message) });
  const pending = login.isPending || register.isPending || reset.isPending;

  useEffect(() => {
    if (open && isAuthenticated && !pendingRecoveryCode) onOpenChange(false);
  }, [open, isAuthenticated, pendingRecoveryCode, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setUsername(safeStorage.getItem("local", "chaosdeck-player-name") || "");
    setPassword(""); setConfirmPassword(""); setRecoveryCode(""); setNewPassword("");
    setPendingRecoveryCode(null); setRegisteredUser(null); setRegisteredToken(null);
  }, [open, initialMode]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = username.trim().toLowerCase();
    if (mode === "register") {
      if (hasBlockedNicknameTerm(normalized)) return void toast.error("Scegli un nickname diverso");
      if (password !== confirmPassword) return void toast.error("Le password non coincidono");
      register.mutate({ username: normalized, password });
    } else if (mode === "reset") {
      reset.mutate({ username: normalized, recoveryCode: recoveryCode.trim(), newPassword });
    } else {
      login.mutate({ username: normalized, password });
    }
  };

  const copyRecoveryCode = async () => {
    if (!pendingRecoveryCode) return;
    await navigator.clipboard?.writeText(pendingRecoveryCode);
    toast.success("Codice copiato negli appunti");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-950 border-slate-800 text-white w-[calc(100vw-1.5rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2 text-xl"><UserRound className="h-5 w-5 text-red-500" /> Account giocatore</DialogTitle><DialogDescription className="text-slate-400">Account persistente, statistiche salvate e accesso sicuro alle lobby.</DialogDescription></DialogHeader>
        {pendingRecoveryCode ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4"><div className="flex items-center gap-2 text-amber-300 font-semibold"><ShieldCheck className="h-4 w-4" /> Salva il codice di recupero</div><p className="text-sm text-slate-300 mt-2">Ãˆ lâ€™unico modo per reimpostare la password se non puoi accedere. Non verrÃ  mostrato nuovamente.</p><div className="mt-3 flex gap-2"><Input readOnly value={pendingRecoveryCode} className="bg-slate-900 border-amber-500/40 text-amber-200 font-mono text-xs" /><Button type="button" variant="outline" onClick={copyRecoveryCode} className="border-slate-700"><Copy className="h-4 w-4" /></Button></div></div><Button type="button" onClick={() => registeredUser && finish(registeredUser, registeredToken ?? undefined)} className="w-full bg-red-600 hover:bg-red-500">Ho salvato il codice</Button>
          </div>
        ) : (
          <Tabs value={mode} onValueChange={value => setMode(value as Mode)}>
            <TabsList className="grid grid-cols-3 bg-slate-900 w-full"><TabsTrigger value="login">Accedi</TabsTrigger><TabsTrigger value="register">Registrati</TabsTrigger><TabsTrigger value="reset">Recupera</TabsTrigger></TabsList>
            <form onSubmit={submit} className="space-y-5 pt-5">
              <TabsContent value="login" className="mt-0 text-xs text-slate-500">Inserisci le credenziali del tuo account.</TabsContent>
              <TabsContent value="register" className="mt-0 text-xs text-slate-500">Username di 3â€“32 caratteri: lettere minuscole, numeri e underscore.</TabsContent>
              <TabsContent value="reset" className="mt-0 text-xs text-slate-500">Usa il codice di recupero salvato quando hai creato lâ€™account.</TabsContent>
              <div><label htmlFor="account-username" className="text-sm text-slate-300 mb-2 block">Username</label><Input id="account-username" autoFocus maxLength={32} autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} className="bg-slate-900 border-slate-700 text-white" /></div>
              {mode === "reset" ? <><div><label htmlFor="recovery-code" className="text-sm text-slate-300 mb-2 block">Codice di recupero</label><Input id="recovery-code" value={recoveryCode} onChange={event => setRecoveryCode(event.target.value)} className="bg-slate-900 border-slate-700 text-white font-mono" /></div><div><label htmlFor="new-password" className="text-sm text-slate-300 mb-2 block">Nuova password</label><Input id="new-password" type="password" minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} className="bg-slate-900 border-slate-700 text-white" /></div></> : <><div><label htmlFor="account-password" className="text-sm text-slate-300 mb-2 block">Password</label><Input id="account-password" type="password" minLength={mode === "register" ? 8 : 1} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} className="bg-slate-900 border-slate-700 text-white" /></div>{mode === "register" && <div><label htmlFor="account-confirm-password" className="text-sm text-slate-300 mb-2 block">Conferma password</label><Input id="account-confirm-password" type="password" minLength={8} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="bg-slate-900 border-slate-700 text-white" /></div>}</>}
              <DialogFooter><Button type="submit" disabled={pending} className="w-full bg-red-600 hover:bg-red-500 font-bold"><LockKeyhole className="h-4 w-4 mr-2" />{pending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Attendi...</> : mode === "login" ? "Accedi al gioco" : mode === "register" ? "Crea account" : <><KeyRound className="h-4 w-4 mr-2" /> Reimposta password</>}</Button></DialogFooter>
            </form>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}



