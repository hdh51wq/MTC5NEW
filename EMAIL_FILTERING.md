# Email filtering — company mailbox setup

Every form (devis, contact, QUESTIONS ?, newsletter) emails
`contact@marbrerietuniscarthage.com` with a tagged subject:

| Form | Subject example |
| --- | --- |
| Devis | `[DEVIS][FR] Calacatta Micheal Angelo — Ahmed B. · MTC-261216-A3F9` |
| Contact | `[CONTACT][FR] Bonjour, je cherche… — Sara M. · MTC-261216-B7K2` |
| QUESTIONS ? | `[QUESTIONS][EN] Do you deliver to… — John D. · MTC-261216-C9P4` |
| Newsletter | `[NEWSLETTER][FR] Nouvelle inscription — sara@example.com · MTC-261216-D2R8` |

- `[FR]` / `[EN]` = language of the page the visitor submitted from.
- The reference (`MTC-YYMMDD-XXXX`) is identical in the owner email,
  the visitor's confirmation email and the Google Sheet row.
- Reply-To is the visitor, so **Reply** answers the client directly.
- Headers `X-MTC-Form` and `X-MTC-Reference` carry the same info for
  filters that match on headers.

## Filters to create once in the mailbox

Create four folders/labels — `Devis`, `Contact`, `Questions`,
`Newsletter` — then one filter per tag (subject contains):

1. Subject contains `[DEVIS]` → move/label `Devis`, mark important,
   never send to spam.
2. Subject contains `[CONTACT]` → move/label `Contact`.
3. Subject contains `[QUESTIONS]` → move/label `Questions`.
4. Subject contains `[NEWSLETTER]` → move/label `Newsletter`, mark
   as read (keeps signups out of the main inbox).

In Gmail: search bar → Show search options → Subject `[DEVIS]` →
Create filter → Apply label + Mark important. Same idea in OVH
webmail (Roundcube: Settings → Filters → subject contains).
Note: if the company mailbox is on OVH and mail is read in Gmail via
POP/IMAP import, create the filters where the mail is actually read.

## Google Sheet follow-up

Each Devis/Contact row ends with `Référence | Statut suivi | Langue`.
`Statut suivi` starts at `Nouveau`; staff update it by hand
(Nouveau / En cours / Devis envoyé / Terminé) and can filter the
sheet on it. Search the reference to jump from an email to its row.

## Anti-spam already in place

Honeypot field on every form + per-IP rate limit (5 submissions per
form per 10 minutes). Cloudflare Turnstile can be added later once
its site/secret keys exist; it is not wired yet.
