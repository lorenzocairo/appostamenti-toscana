# Setup Sistema di Autenticazione

## ✅ Implementazione Completata

Il sistema di autenticazione con Supabase è stato completamente implementato con le seguenti funzionalità:

### Database
- ✅ Tabella `user_profiles` con ruoli (admin, user, pending)
- ✅ Campo `approved` per controllo approvazione amministratore
- ✅ Trigger automatico per creare profilo utente alla registrazione
- ✅ RLS (Row Level Security) - solo utenti approvati possono vedere i dati
- ✅ Helper functions per gestione utenti

### Frontend
- ✅ Componente Login (`/login`)
- ✅ Componente Registrazione (`/register`)
- ✅ Componente Pending Approval (`/pending-approval`)
- ✅ Admin Dashboard (`/admin`) - solo per admin
- ✅ Auth Guards per protezione route
- ✅ SupabaseService completo con tutti i metodi

### Flusso Utente
1. Utente si registra → account creato con `approved: false` e `role: pending`
2. Utente fa login → reindirizzato a `/pending-approval`
3. Admin approva l'utente → `approved: true` e `role: user`
4. Utente può accedere alla mappa

---

## 🚀 Come Completare il Setup

### 1. Creare il Primo Amministratore

Dopo aver registrato il tuo primo account, devi promuoverlo ad admin.

**Opzione A - Via Dashboard Supabase:**
1. Vai su [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Apri il tuo progetto: `epvwzcfecoblatfqmpzz`
3. Vai su "SQL Editor"
4. Esegui questa query (sostituisci con la tua email):

```sql
SELECT promote_user_to_admin('tua@email.com');
```

**Opzione B - Via MCP (se configurato):**
```sql
SELECT promote_user_to_admin('tua@email.com');
```

### 2. Verificare le RLS Policies

Le RLS policies sono già configurate. Per verificarle:

```sql
-- Verifica policies su appostamenti_fissi
SELECT * FROM pg_policies WHERE tablename = 'appostamenti_fissi';

-- Verifica policies su user_profiles
SELECT * FROM pg_policies WHERE tablename = 'user_profiles';
```

### 3. Testare il Flusso Completo

1. **Registra un nuovo utente:**
   - Vai su `http://localhost:4200/register`
   - Crea un account
   - Dovresti vedere la pagina "Pending Approval"

2. **Login come Admin:**
   - Esci e fai login con l'account admin
   - Vai su `http://localhost:4200/admin`
   - Dovresti vedere l'utente in attesa

3. **Approva l'utente:**
   - Clicca "Approva" sull'utente pending
   - L'utente diventa `approved: true` e `role: user`

4. **Login come utente approvato:**
   - Esci e fai login con l'utente approvato
   - Dovresti essere reindirizzato alla mappa

---

## 📋 Routes Disponibili

| Route                | Accesso          | Descrizione                           |
|----------------------|------------------|---------------------------------------|
| `/`                  | Pubblico         | Redirect a `/login`                   |
| `/login`             | Pubblico         | Pagina di login                       |
| `/register`          | Pubblico         | Pagina di registrazione               |
| `/pending-approval`  | Autenticato      | Messaggio "in attesa di approvazione" |
| `/map`               | Utente approvato | Mappa con appostamenti                |
| `/admin`             | Solo admin       | Dashboard approvazione utenti         |

---

## 🔐 Ruoli e Permessi

### `pending`
- Account creato ma non ancora approvato
- Può fare login ma non può vedere i dati
- Vede solo pagina "Pending Approval"

### `user`
- Account approvato dall'admin
- Può accedere alla mappa
- Può vedere gli appostamenti

### `admin`
- Tutti i permessi di `user`
- Può accedere alla dashboard admin
- Può approvare/rifiutare nuovi utenti
- Può vedere tutti gli utenti

---

## 🛠️ Helper Functions SQL

### Promuovere un utente ad admin
```sql
SELECT promote_user_to_admin('user@example.com');
```

### Approvare un utente (via SQL)
```sql
SELECT approve_user('user@example.com', 'admin_user_id');
```

### Vedere tutti gli utenti pending
```sql
SELECT * FROM user_profiles WHERE approved = false;
```

### Vedere tutti gli admin
```sql
SELECT * FROM user_profiles WHERE role = 'admin';
```

---

## 🎨 Personalizzazioni Possibili

### Aggiungere conferma email
Nel `SupabaseService.signUp()`, puoi abilitare la conferma email:

```typescript
const { data, error } = await this.supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: `${window.location.origin}/confirm`,
    data: { full_name: fullName }
  }
});
```

### Aggiungere più ruoli
Modifica la tabella `user_profiles`:

```sql
ALTER TABLE user_profiles
DROP CONSTRAINT user_profiles_role_check;

ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('admin', 'user', 'pending', 'moderator', 'viewer'));
```

### Notifiche email per approvazione
Puoi configurare un trigger che invia email quando un utente viene approvato usando Supabase Edge Functions.

---

## ⚠️ Note Importanti

1. **Chiave Anon pubblica** - La chiave `anonKey` in `environment.ts` è pubblica e va bene per il frontend. Le RLS policies proteggono i dati sensibili.

2. **Password Reset** - Il link di reset password è configurato per tornare a `/reset-password` (da implementare se necessario).

3. **Session Storage** - Supabase salva la sessione in localStorage, quindi l'utente rimane loggato anche dopo il refresh.

4. **Primo Admin** - DEVI creare il primo admin manualmente con la funzione `promote_user_to_admin()`, altrimenti nessuno potrà approvare nuovi utenti!

---

## 🐛 Troubleshooting

### "Forbidden" quando provo ad accedere ai dati
- Verifica che l'utente sia `approved: true`
- Controlla le RLS policies con la query sopra

### Non riesco a fare login
- Verifica che email e password siano corrette
- Controlla la console browser per errori

### L'admin dashboard è vuota
- Verifica di essere loggato come admin
- Controlla che il ruolo sia `admin` e `approved: true`

### Gli utenti non vengono creati in `user_profiles`
- Verifica che il trigger `on_auth_user_created` sia attivo
- Controlla i log di Supabase

---

## 📞 Supporto

Per problemi o domande:
- Controlla i log del browser (F12 → Console)
- Verifica i log di Supabase nel dashboard
- Esegui query SQL per debug diretto al database

Buon lavoro! 🚀
