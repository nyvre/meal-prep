import type { IScannerControls } from '@zxing/browser';
import { useEffect, useRef, useState } from 'react';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { auth, firebaseConfigured } from '../firebase';
import { createHousehold, createHouseholdInvite, joinHousehold, updateHouseholdNickname, type HouseholdRef } from '../services/householdCloud';
import type { PantryItem } from '../types/mealPlan';

type Props = {
  user: User | null;
  household?: HouseholdRef;
  pantry: PantryItem[];
  onHouseholdChanged: (household?: HouseholdRef) => void;
};

export function FirebaseHouseholdSettings({ user, household, pantry, onHouseholdChanged }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [createAccount, setCreateAccount] = useState(false);
  const [householdName, setHouseholdName] = useState('Our household');
  const [nickname, setNickname] = useState('');
  const [invite, setInvite] = useState('');
  const [newInvite, setNewInvite] = useState('');
  const [inviteQr, setInviteQr] = useState('');
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls>();

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(firebaseMessage(error)); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!scanning || !videoRef.current) return;
    let active = true;
    let controls: IScannerControls | undefined;
    void import('@zxing/browser').then(async ({ BrowserQRCodeReader }) => {
      if (!active || !videoRef.current) return;
      controls = await new BrowserQRCodeReader().decodeFromVideoDevice(undefined, videoRef.current, result => {
        if (!result || !active) return;
        active = false;
        controls?.stop();
        setScanning(false);
        setInvite(result.getText());
        void run(async () => onHouseholdChanged(await joinHousehold(result.getText(), nickname)));
      });
      controlsRef.current = controls;
    }).catch(error => {
      if (!active) return;
      setScanning(false);
      setMessage(`Camera could not start: ${error instanceof Error ? error.message : String(error)}`);
    });
    return () => { active = false; controls?.stop(); };
  }, [scanning]);

  return <section className="firebase-household">
    <h2>Household sync</h2>
    <p>My shopping stays personal. Shared shopping and Pantry sync between household members.</p>
    {!firebaseConfigured ? <p className="firebase-message" role="status">Firebase sync needs the VITE_FIREBASE_API_KEY deployment secret.</p> : !user ? <form onSubmit={event => {
      event.preventDefault();
      void run(async () => {
        if (createAccount) await createUserWithEmailAndPassword(auth, email.trim(), password);
        else await signInWithEmailAndPassword(auth, email.trim(), password);
      });
    }}>
      <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label>Password<input type="password" autoComplete={createAccount ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={event => setPassword(event.target.value)} /></label>
      <button type="submit" disabled={busy}>{busy ? 'Please wait…' : createAccount ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="text-button" onClick={() => setCreateAccount(value => !value)}>{createAccount ? 'Already have an account? Sign in' : 'Create an account'}</button>
      {!createAccount && <button type="button" className="text-button" disabled={!email.trim() || busy} onClick={() => void run(() => sendPasswordResetEmail(auth, email.trim()))}>Reset password</button>}
    </form> : <>
      <div className="firebase-account-row"><span>Signed in as <b>{user.email}</b></span><button type="button" onClick={() => void run(() => signOut(auth))}>Sign out</button></div>
      {!household ? <div className="household-actions">
        <label>Your nickname<input maxLength={32} value={nickname} onChange={event => setNickname(event.target.value)} placeholder="e.g. Alex" /></label>
        <label>Household name<input maxLength={60} value={householdName} onChange={event => setHouseholdName(event.target.value)} /></label>
        <button type="button" disabled={busy} onClick={() => void run(async () => onHouseholdChanged(await createHousehold(householdName, nickname, pantry)))}>Create household and sync this Pantry</button>
        <label>One-time invite<input autoCapitalize="none" autoCorrect="off" value={invite} onChange={event => setInvite(event.target.value.trim())} placeholder="Paste invite code" /></label>
        <button type="button" disabled={busy || !invite.trim()} onClick={() => void run(async () => onHouseholdChanged(await joinHousehold(invite.trim(), nickname)))}>Join household</button>
        <button type="button" disabled={busy} onClick={() => { setMessage(''); setScanning(true); }}>Scan household invite QR</button>
      </div> : <div className="household-active">
        <p><b>{household.name}</b> · {household.memberCount} of 2 members</p>
        <label>Your nickname<input maxLength={32} value={nickname || household.nickname} onChange={event => setNickname(event.target.value)} /></label>
        <button type="button" disabled={busy} onClick={() => void run(async () => onHouseholdChanged(await updateHouseholdNickname(household.id, nickname || household.nickname)))}>Save nickname</button>
        {household.memberCount < 2 && <button type="button" disabled={busy} onClick={() => void run(async () => {
          const code = await createHouseholdInvite(household.id);
          const { toDataURL } = await import('qrcode');
          setNewInvite(code);
          setInviteQr(await toDataURL(code, { errorCorrectionLevel: 'M', margin: 3, width: 960 }));
        })}>Create one-time invite QR</button>}
        {newInvite && <div className="household-invite"><p>Have the other person scan this from Settings.</p><img src={inviteQr} alt="One-time household invite QR code" /><label>Backup code<input readOnly value={newInvite} onFocus={event => event.currentTarget.select()} /></label><button type="button" onClick={() => void navigator.clipboard.writeText(newInvite).then(() => setMessage('Invite code copied.'))}>Copy code</button></div>}
        <button type="button" className="text-button" onClick={() => { localStorage.removeItem('meal-prep-household-id'); onHouseholdChanged(undefined); }}>Disconnect this household</button>
      </div>}
    </>}
    {scanning && <div className="modal" role="dialog" aria-modal="true" aria-label="Scan household invitation"><article className="shared-scan-dialog"><h2>Scan household invite</h2><video ref={videoRef} muted playsInline /><button type="button" onClick={() => { setScanning(false); controlsRef.current?.stop(); }}>Cancel</button></article></div>}
    {message && <p className="firebase-message" role="status">{message}</p>}
  </section>;
}

function firebaseMessage(error: unknown) {
  if (!(error instanceof Error)) return 'Firebase could not complete that action.';
  const code = 'code' in error ? String(error.code) : '';
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'An account already uses this email. Sign in instead.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'That email and password did not match.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/unauthorized-domain': 'This app domain is not authorized in Firebase Authentication settings.',
    'permission-denied': 'Firebase denied access. Check that the deployed Firestore rules match this app version.',
  };
  return messages[code] ?? error.message;
}
