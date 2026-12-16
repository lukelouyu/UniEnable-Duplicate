# M1b: Login and Register (mock sign-in) — requirements and tests

Step 4 of the auth-aligned plan. Everything here is **PROVISIONAL**: there is no backend sign-in yet (M1c is BLOCKED), so the app uses an in-memory mock behind the same `AuthService` contract. M1c will swap the mock for the API without changing the screens.

## 1. The five reference lookups (process condition 1)

Run with the `unienabler-resources` skill on 16 Dec 2026, before any screen was designed. Pages read with `show` before citing; PDF page numbers. Online standards are the ones Luke cited for D-A…D-F (not re-fetched in this step).

| # | Lookup | What the sources say | → Requirement | → Test |
|---|---|---|---|---|
| L1 | Accessible authentication, memory | Users recall passwords they choose themselves better than ones given to them or forced into composition rules [HCI Handbook p.81]. Short-term memory is limited and cognitive disabilities affect memory and sequencing [Cook, *Assistive Technologies* pp.390–391]. WCAG 2.2 SC 3.3.8: paste and password managers count as help. | FR-01, FR-02, FR-05 | T-PW-*, T-LOGIN-02, T-REG-01 |
| L2 | Error messages | Error messages need enough clear information, without jargon, to fix the error, placed right after the input [Thoughtworks Handbook p.35]. Errors are an interface-design problem, and security burden belongs in the design, not on the user [HCI Handbook p.674]. WCAG 3.3.3 Error Suggestion. | FR-06, FR-07 | T-LOGIN-03…05, T-REG-02…04 |
| L3 | Password fields | Same as L1. NIST SP 800-63B-4: max ≥ 64, no composition rules, allow paste. Luke's D-D: min 8, one field, show/hide toggle, no confirm field. | FR-03, FR-04 | T-PW-*, T-LOGIN-02 |
| L4 | Screen-reader labels and focus | Every field has a visible, descriptive label next to it; success and failure feedback for all users; native widgets carry accessibility for free; ≥ 44 px targets [Thoughtworks Handbook p.35–36]. | FR-08, FR-09 | T-LOGIN-01, T-REG-01, T-ACCT-* |
| L5 | Calm, simple forms (autistic, ADHD, dyslexic, intellectual disability) | Logical navigation, simple language, enough reading time for forms; avoid bright, busy visuals for autistic users [SG Enable Playbook p.14]. | FR-10, FR-11 | T-LOGIN-06, T-REG-05 |

Source quality: the HCI Handbook (2007) and Cook are principle-level and predate phone sign-in; WCAG 2.2 and NIST lead on specifics. Nothing in the books contradicts D-D or D-E.

## 2. Requirements

- **FR-01** An account is optional. Guest stays the default and Today and Talk never need an account (already guarded by `screenAccess.ts`).
- **FR-02** Paste and password managers work: no paste blocking; `autoComplete` = `email`, `current-password` (sign in), `new-password` (register).
- **FR-03** Password rules (D-D, provisional): at least 8 characters, at most 128 (≥ 64), any characters, spaces allowed, no composition rules, nothing trimmed.
- **FR-04** One password field with a **Show password / Hide password** toggle (no confirm field).
- **FR-05** Redundant entry (WCAG 3.3.7): moving between Sign in and Create an account keeps the email typed.
- **FR-06** Field errors are checked when the button is pressed (not while typing), shown in plain words directly under their field, and read out.
- **FR-07** Sign-in failures use one message for an unknown email and a wrong password (non-enumerating). "Account exists" offers **Sign in instead**.
- **FR-08** Every field has a visible label; every button has a role, a label and is ≥ 48 tall.
- **FR-09** While a request runs, the button says so and can't send twice; the screen is marked busy.
- **FR-10** Short, plain sentences; one task per screen; a way back on every screen.
- **FR-11** No time limits on the forms.
- **FR-12** Web session in memory only (D-E): nothing about the account or tokens is saved on the phone or in the browser; reloading signs you out.
- **FR-13** Signed in: Account shows the email and **Sign out**. Sign-out always works; if no server confirmed it, the app says only this phone forgot the session.

## 3. Test list

| ID | What it checks |
|---|---|
| T-PW-01…05 | Email and password rules: blank, too short, 8 ok, 128 ok / 129 too long, spaces and symbols allowed, no composition rule |
| T-MAUTH-01…07 | In-memory mock: guest start, register, duplicate → account-exists, sign in, wrong password same message as unknown email, sign out, no tokens in state, nothing persisted |
| T-LOGIN-01…06 | Labels and autocomplete; show/hide; field errors after press; service error shown; busy and no double send; success returns to Account; Create-an-account keeps email |
| T-REG-01…05 | Labels, hint, new-password; field errors; account-exists → Sign in instead with email kept; success signs in; back |
| T-ACCT-01…03 | Guest: Sign in + Create account buttons; signed in: email + Sign out; sign-out message |
