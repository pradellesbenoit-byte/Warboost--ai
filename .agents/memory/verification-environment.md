---
name: Verification environment
description: Environment assumptions for local previews, beta checks, and deployment verification.
---

The full legacy beta verification suite must run with Supabase URL and service-role variables removed from the test process when it asserts the unconfigured invite-registry state.

**Why:** Replit injects the workspace Supabase secrets, so `betaConfig()` correctly reports a configured registry even when no invite registry is intended for a local verification run.

**How to apply:** Unset the Supabase variables only for that local test command; never alter the workspace secrets or production database.

The beta-code acceptance test has a fixed production cutoff. When that date is in the past, freeze the test process clock before it reaches the API and seed invitation expiries against the same synthetic date; leave the production cutoff unchanged.

**Why:** Node's application clock and the isolated PostgreSQL clock can diverge, so a partial clock override produces misleading owner-mismatch errors instead of exercising the intended expiration path.

**How to apply:** Keep the test clock scoped to the isolated script, make expired/future fixture timestamps explicit, and restore the original `Date` in `finally`.

The anonymous browser preview also masks private Player data and clears `#squadList`; interactive squad tests therefore need an authenticated beta session or a temporary test-only render fixture.

**Why:** A blank squad list in preview is the privacy boundary, not evidence that squad rendering or accordion handlers failed.

**How to apply:** Distinguish access masking from UI behavior before diagnosing squad DOM interactions; use a controlled fixture only for local interaction verification.

The public beta hostname may be served outside the current Replit deployment. Workspace changes and a clean local preview do not prove that beta.warboost.fr has been updated.

**Why:** The current workspace can report no associated Replit deployment while the public beta continues serving an earlier release.

**How to apply:** Treat workspace and public beta as separate until verified; after the actual hosting path is updated, confirm the public health endpoint reports the intended build before saying phones will receive it.

Le scan statique générique de lecture de fichiers peut conserver une alerte HIGH malgré des
contrôles de racine, de realpath et de liens symboliques effectivement vérifiés.

**Why:** Le détecteur ne reconnaît pas nécessairement le résolveur validé comme frontière de nettoyage ;
renforcer les contrôles n'a pas supprimé automatiquement son signal.

**How to apply:** Tester la traversée et les cibles de liens symboliques avec des fichiers synthétiques,
documenter le signal résiduel et sa revue ; ne pas le masquer ou annoncer zéro alerte sans preuve.

Un résultat positif Android de Capacitor Doctor ne prouve ni la présence du JDK/SDK ni
la compilation native ; la synchronisation iOS peut réussir sous Linux sans Xcode.

**Why:** La préparation des wrappers a obtenu ces résultats avec aucun outil de compilation natif disponible.

**How to apply:** Distinguer cohérence/sync des projets, simulations et builds signés réellement produits,
et vérifier explicitement le toolchain avant d'annoncer un AAB ou une archive iOS.