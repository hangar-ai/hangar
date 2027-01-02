/* ═══════════════════════════════════════════════════════════════
   HangarAI account: hangarai.dev/account

   Signs in with the HangarAI account (Google, Apple or GitHub, through
   the account server: account/signin.js) and shows what it holds: its plan and credits (and their
   history), its computers (rename, sign out, connect one that has no
   browser), and the downloads; subscribes to Pro or Max, buys
   credits, opens Stripe's customer portal for the subscription (Pro
   to Max and back are changed there) and the invoices. Signed in, it
   is an app: a sidebar (who, the tabs, the invoices, signing out)
   beside the tab's page.
   The tabs are the address's hash: Plan & credits (the default);
   #referral, "Invite & earn", drawn by account/referral.js;
   #computers; #account, the ways to sign in and the account's deletion
   (#delete too, where the iPhone app leads). ?connect=<code> is the address `hangar-ai account
   sign-in` prints, and its QR code: a page of its own, which says which
   computer asks and from where, with one button; opening it links
   nothing. ?phone=web|app is where the phone's app comes to sign in: the
   page signs in as usual, then goes back to the phone; the iPhone app is
   given nothing of a session open before without a press. The server's side of it is docs/native/accounts-v2.md;
   ?mock=1 runs it against account/mock.js.

   Everything is drawn from `state` by render(), with DOM calls and
   textContent only: nothing the server sends becomes HTML.

     1. strings, English and French
     2. formats: numbers, prices, dates
     3. state, and the calls that change it
     4. the views
     5. start
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var Lang = window.HangarLang;
  var A = window.HangarAccount;
  var params = new URLSearchParams(location.search);
  var MOCK_ENT = params.get('mock') === 'enterprise';
  var MOCK = params.get('mock') === '1' || MOCK_ENT;
  var ENTERPRISE_PRODUCTS = ['enterprise_software_monthly', 'enterprise_software_yearly', 'enterprise_cloud_monthly', 'enterprise_cloud_yearly'];
  var ALL_PRODUCTS = (A && A.PRODUCTS ? A.PRODUCTS : []).concat(ENTERPRISE_PRODUCTS);
  var PENDING = 'hangar.signin';
  var SIGN_IN_TTL = 10 * 60 * 1000;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Only whether this browser was signed in last time, so that the page
  // waits in the shape it is about to take: nothing of the account.
  var SEEN = 'hangar.account.seen';

  function seen(value) {
    // The site's header says "Account" rather than "Sign in" while it is set.
    if (value === true || value === false) document.documentElement.classList.toggle('signed', value);
    try {
      if (value === true) localStorage.setItem(SEEN, '1');
      else if (value === false) localStorage.removeItem(SEEN);
      else return localStorage.getItem(SEEN) === '1';
    } catch (e) { /* storage refused */ }
    return false;
  }


  /* ── 1. strings ────────────────────────────────────────────── */

  var STR = {
    en: {
      signin_title: 'Your HangarAI account',
      signin_lede: 'Sign in to see your plan, your credits and your computers, and to manage your subscription and invoices.',
      signin_title_buy: 'Sign in to buy',
      signin_lede_buy: 'What you buy goes on your HangarAI account. Sign in, and the checkout opens.',
      signin_lede_connect: 'Sign in to see which computer is asking to be connected.',
      signin_lede_phone: 'Sign in, and your computers open on this phone.',
      phone_back: 'Back to HangarAI…',
      phone_ask: 'Open your computers on this iPhone?',
      phone_ask_as: 'The HangarAI app signs in to the account of {name}, and opens all its computers.',
      phone_ask_go: 'Sign in as {name}',
      phone_ask_not: 'You did not ask for this? Close this page: nothing is signed in.',
      phone_open: 'Open HangarAI',
      signin_fine: 'We only receive your name, email address and picture.',
      signin_privacy: 'Privacy',
      signin_new: 'No account yet? It is made the first time you sign in.',
      signing_in: 'Signing you in…',
      err_denied: 'The sign-in was cancelled. Start again whenever you like.',
      err_provider: 'The sign-in did not go through. Try again in a moment.',
      err_expired: 'That sign-in expired or was already used. Sign in again.',
      err_session: 'Your session ended. Sign in again.',
      err_signed_out: 'You are signed out.',
      err_rate: 'Too many attempts. Try again in a minute.',
      down_title: 'The account server can’t be reached',
      down_text: 'Check your connection, or try again in a moment. HangarAI keeps working in the app meanwhile.',
      suspended_title: 'This account is suspended',
      suspended_text: 'HangarAI is paused on this account. If that is a mistake, write to us and we will look at it.',
      suspended_write: 'Write to us',
      retry: 'Try again',
      loading: 'Loading your account…',
      sign_out: 'Sign out',
      sign_out_failed: 'Couldn’t confirm sign-out.',
      with_github: 'GitHub',

      plan: 'Plan',
      plan_pro: 'HangarAI Pro',
      plan_max: 'HangarAI Max',
      plan_lifetime: 'HangarAI Lifetime',
      plan_trial: 'Free trial',
      plan_free: 'Free plan',
      plan_none: 'No plan yet',
      plan_ended: 'Plan ended',
      plan_pro_monthly: 'Monthly',
      plan_pro_yearly: 'Yearly',
      plan_max_monthly: 'Monthly',
      plan_max_yearly: 'Yearly',
      st_active: 'Active',
      st_trial: 'Trial',
      st_free: 'Free',
      st_canceling: 'Won’t renew',
      st_past_due: 'Payment refused',
      st_ended: 'Ended',
      st_none: 'Nothing yet',
      renews: 'Renews on {date}',
      per_month: '{price} a month',
      per_year: '{price} a year',
      canceling_text: 'Active until {date}. Changed your mind? Renew it from Manage subscription.',
      plan_refused: 'The payment was refused',
      past_due_text: 'Your card was not accepted for the renewal. Your subscription is still there: update your card to keep it.',
      past_due_free: 'Your card was not accepted for the renewal. Your subscription is still there, and you are on your free plan until you update your card.',
      trial_left: '{n} days left · ends on {date}',
      trial_left_one: '1 day left · ends on {date}',
      trial_today: 'Ends today',
      trial_day: 'Day {n} of 14',
      trial_ended: 'Your trial ended on {date}.',
      trial_data: 'Your cloud data is kept until {date}. Take a plan or a pack of credits before then and it stays.',
      ended_text: 'Ended on {date}. HangarAI is locked until you subscribe again; your purchased credits are kept.',
      lifetime_text: 'The app and every update, forever.',
      free_text: 'Thank you for using HangarAI before it was paid. Your free plan works on every computer you sign in on: the app and 30 credits a month. Hangar Mobile, your computers together and the statistics synced across them are part of it.',
      none_text: 'Nothing on this account yet. The 14-day free trial starts when you open HangarAI and sign in.',
      used_text: 'The free trial has already been used, with this account or on one of your computers. Choose a plan to go on: it goes on this account.',
      manage: 'Manage subscription',
      update_card: 'Update my card',
      invoices: 'Invoices',
      plan_computers: 'Your computers',
      offers_trial: 'Keep HangarAI after your trial',
      offers_free: 'Support HangarAI',
      offers_free_lede: 'If HangarAI helps you, a paid plan keeps it going, and adds cloud machines, images, share links and more credits. It replaces your free plan.',
      offers_ended: 'Pick HangarAI up again',
      offers_none: 'Get HangarAI',
      offers_none_lede: 'Download HangarAI for a 14-day free trial, or buy a plan now: it goes on this account.',
      offer_pro_monthly: 'Pro, monthly',
      offer_pro_yearly: 'Pro, yearly',
      offer_max_monthly: 'Max, monthly',
      offer_max_yearly: 'Max, yearly',
      offer_save: 'Save {price}',
      offer_credits: '{n} credits a month',
      offer_month: '/ month',
      offer_year: '/ year',
      upgrade_title: 'Need more? Move up to Max',
      upgrade_lede: '{n} credits a month instead of {m}, and your Cloud Builds first in the queue on {k} machines at once. {month} a month or {year} a year: Stripe prorates the change, and the new credits start with your next period.',
      upgrade: 'Upgrade to Max',
      offers_fine: 'Prices include VAT. Payment and invoices by Stripe, our merchant of record.',
      dl_get: 'Download {ext}',

      credits: 'Credits',
      // What one credit buys, from the server's rate: 1 credit ≈ 1.5 min of dictation.
      per_credit: '1 credit ≈ {n} {unit} of {feature}',
      // A rate of a credit or more a unit: Cloud build: 7.4 credits per min.
      per_unit: '{feature}: {n} credits per {unit}',
      equiv_hours: 'About {n} hours of {feature}',
      equiv_minutes: 'About {n} minutes of {feature}',
      credits_left: 'credits left',
      allowance: 'Monthly allowance',
      allowance_trial: 'Trial credits',
      allowance_left: '{left} of {total} left',
      resets: 'Resets on {date}. What is left doesn’t carry over.',
      trial_until: 'Until the trial ends, on {date}.',
      purchased: 'Purchased',
      purchased_left: '{n} left',
      purchased_fine: 'They never expire, and are spent once the allowance is gone.',
      purchased_ended: 'Kept on your account for when you subscribe again.',
      purchased_none: 'Buy a pack any time: it goes on your account, even before you open the app.',
      spent_period: 'This period',
      spent_none: 'Nothing spent yet this period.',
      buy_pack: 'Buy {n}',
      packs_fine: 'Packs never expire.',
      payg_title: 'Pay as you go',
      payg_lede: 'When your credits run out, hosted features keep going at {price} per {n} credits, up to the monthly limit you set.',
      payg_limit: 'Monthly limit',
      payg_other: 'Other',
      payg_custom: 'Limit in euros, {min} to {max}',
      payg_set: 'Set',
      payg_used: '{spent} of {limit} used this month',
      payg_credits: '{n} credits',
      payg_resets: 'The count starts again on {date}.',
      payg_off_note: 'Off: hosted features stop when your credits run out.',
      payg_checkout_note: 'Turning it on saves your card with Stripe, on a free subscription that carries what you use.',
      payg_r_first_purchase: 'Available after your first purchase.',
      payg_r_invoice_unpaid: 'Paused: an invoice is unpaid. Pay it from Manage subscription to turn it back on.',
      payg_r_ended: 'Comes back with your subscription.',
      payg_on_toast: 'Pay as you go is on, up to {limit} a month.',
      payg_off_toast: 'Pay as you go is off.',
      payg_limit_toast: 'Monthly limit: {limit}.',
      err_payg_unavailable: 'Pay as you go isn’t available on this account right now.',
      err_bad_request: 'That value isn’t one we can take. Check it and try again.',
      h_payg: '{feature} · pay as you go',

      computers: 'Computers',
      computers_title: 'Your computers',
      computers_fine: 'HangarAI works on every computer you sign in on. Sign one out here and the app there asks to sign in again.',
      computers_empty_title: 'No computer yet',
      computers_empty: 'Open HangarAI and sign in from Settings › Account, or connect a computer that has no browser below. It shows here as soon as it is signed in.',
      computer_legacy: 'HangarAI 3.0, not signed in yet',
      computer_legacy_short: '3.0, not signed in',
      computer_unnamed: 'Computer #{hash}',
      seen: 'seen {when}',
      added: 'signed in {date}',
      signed_out_on: 'Signed out {date}',
      computers_out: 'Signed out',
      rename: 'Rename',
      rename_label: 'Rename {name}',
      rename_field: 'Name of the computer',
      rename_save: 'Save',
      renamed: 'Renamed to {name}.',
      err_rename: 'That name isn’t accepted: one line, 1 to 100 characters.',
      sign_out_computer: 'Sign out',
      sign_out_label: 'Sign out {name}',
      confirm_title: 'Sign out {name}?',
      confirm_text: 'HangarAI on it will ask to sign in again. Its projects and settings stay on it, and you can sign it in again later.',
      confirm_text_legacy: 'HangarAI 3.0 on it stops at its next check and asks to sign in. Its projects and settings stay on it.',
      cancel: 'Cancel',
      signed_out_toast: '{name} is signed out.',

      connect_title: 'Connect a computer',
      connect_lede: 'For a server, a build machine or any computer without a browser: run {cmd} there, then scan the QR code it shows, or open its link.',
      connect_manual: 'It shows neither?',
      connect_label: 'Type its code',
      connect_look: 'Continue',
      connect_asks_title: 'Connect {name} to your account?',
      connect_asks_text: 'Connect it only if you are the one setting it up right now. It will open your other computers, and use your plan.',
      connect_from_here: 'Asked from the same network as you',
      connect_from: 'Asked from {address}, not the network you are on',
      connect_from_unknown: 'Where it asks from is not known any more',
      connect_code: 'Its code: {code}',
      connect_as: 'Your account: {name}',
      connect_looking: 'Looking for the computer…',
      connect_over: 'This link no longer works',
      connect_see: 'Your computers',
      connect_go: 'Connect',
      connect_refuse: 'It’s not me',
      connect_done_title: '{name} is connected',
      connect_done_text: 'It signs in by itself in a few seconds.',
      connect_another: 'Connect another',
      connect_refused_title: 'Nothing was connected',

      phones_title: 'Your phones',
      phones_empty: 'Open account.hangarai.dev/mobile on your phone and sign in: your computers are there.',
      phones_fine: 'A phone opens every computer of your account. Signed out here, it is cut at once.',
      phone_out: '{name} is signed out.',
      connect_refused_text: '{name} stays signed out, and its code stops working by itself.',
      connect_invalid: 'That code isn’t valid any more. It works once, for ten minutes: run hangar-ai account sign-in again for a new one.',
      connect_format: 'A code is 8 letters and digits, like K7QD-M2XP.',
      err_invalid_code: 'That code isn’t valid any more. It works once, for ten minutes: run hangar-ai account sign-in again for a new one.',

      history: 'Credit history',
      history_caption: 'Credits granted and spent, newest first',
      col_date: 'Date',
      col_what: 'What',
      col_credits: 'Credits',
      h_allowance: 'Monthly allowance',
      h_trial: 'Trial credits',
      h_lifetime: 'Included with Lifetime',
      h_purchase: 'Credit pack · {n}',
      h_purchase_any: 'Credit pack',
      h_gift: 'Gift',
      h_refund: 'Refund',
      h_admin: 'Adjustment',
      h_referral: 'Invite bonus',
      history_empty: 'Nothing yet. What you are granted and what hosted features spend shows here.',
      history_more: 'Show more',
      history_error: 'The history couldn’t be loaded.',

      nav_plan: 'Plan & credits',
      nav_plan_short: 'Plan',
      nav_referral: 'Invite',
      nav_computers: 'Computers',
      nav_billing_short: 'Billing',
      nav_billing: 'Billing & invoices',
      nav_billing_where: '(at Stripe)',
      page_plan: 'Your plan, your credits and their history.',
      page_referral: '30 % of what each friend pays, for as long as they pay.',
      page_computers: 'The computers and phones signed in to your account, and HangarAI for the next one.',

      downloads: 'Download HangarAI',
      version: 'Version {v}',
      this_computer: 'Your system',
      all_files: 'Every file of the latest release',
      downloads_fallback: 'The downloads are on the home page.',
      downloads_link: 'Go to downloads',

      key_title: 'An old HANGAR- key?',
      key_lede: 'Bought HangarAI before accounts? Type its key once: its plan moves to your account.',
      key_label: 'Key',
      key_add: 'Add to my account',
      key_added: 'The plan is on your account now.',
      err_invalid_key: 'That isn’t a key we know. It starts with HANGAR-, and works once.',
      err_claimed_elsewhere: 'That key is already on another HangarAI account.',

      feature_dictation: 'Dictation',
      feature_dictation_mai: 'Dictation · MAI-Transcribe',
      feature_dictation_scribe: 'Dictation · Scribe',
      feature_dictation_voxtral: 'Dictation · Voxtral',
      feature_cloud_build: 'Cloud Builds',
      feature_hosted_node: 'Hosted nodes',
      feature_image_draft: 'Images, draft',
      feature_image_standard: 'Images, standard',
      feature_image_best: 'Images, best',
      feature_image_edit: 'Image edits',
      feature_share_month: 'Share links',
      'feature_data.gb_month': 'Project data',
      unit_minute: 'min',
      unit_megapixel: 'MP',
      'unit_GB-month': 'GB-month',
      'unit_50 MB for 30 days': '× 50 MB for 30 days',

      thanks: 'Thank you! Your purchase shows here within a minute.',
      err_already_subscribed: 'Your plan already has that. Manage it from Manage subscription.',
      err_billing_unavailable: 'Payments are unavailable right now. Try again in a few minutes.',
      err_no_customer: 'Nothing bought on this account yet: invoices appear after your first purchase.',
      err_generic: 'That didn’t work. Try again in a moment.',
      err_network: 'The account server can’t be reached. Check your connection.',

      mock_label: 'Mock mode',
      mock_text: 'Made-up data, and nothing leaves this page.',
      mock_account: 'Account',
      mock_go: 'Mock mode: here HangarAI would open {url}',
      mock_hint_connect: 'Codes to try: K7QD-M2XP (build-01), M4CB-0K23 (MacBook de Léa).',
      mock_hint_key: 'An old key ending in TAKEN is another account’s; any other well-formed one works.',
      ok: 'OK',
      today: 'today',
      just_now: 'just now'
    },
    fr: {
      signin_title: 'Ton compte HangarAI',
      signin_lede: 'Connecte-toi pour voir ton offre, tes crédits et tes ordinateurs, et gérer ton abonnement et tes factures.',
      signin_title_buy: 'Connecte‑toi pour acheter',
      signin_lede_buy: 'Ce que tu achètes va sur ton compte HangarAI. Connecte-toi, et le paiement s’ouvre.',
      signin_lede_connect: 'Connecte-toi pour voir quel ordinateur demande à être connecté.',
      signin_lede_phone: 'Connecte-toi, et tes ordinateurs s’ouvrent sur ce téléphone.',
      phone_back: 'Retour à HangarAI…',
      phone_ask: 'Ouvrir tes ordinateurs sur cet iPhone ?',
      phone_ask_as: 'L’app HangarAI se connecte au compte de {name} et ouvre tous ses ordinateurs.',
      phone_ask_go: 'Se connecter comme {name}',
      phone_ask_not: 'Tu n’as rien demandé ? Ferme cette page : rien n’est connecté.',
      phone_open: 'Ouvrir HangarAI',
      signin_fine: 'On ne reçoit que ton nom, ton adresse mail et ta photo.',
      signin_privacy: 'Confidentialité',
      signin_new: 'Pas encore de compte ? Il est créé à ta première connexion.',
      signing_in: 'Connexion…',
      err_denied: 'La connexion a été annulée. Recommence quand tu veux.',
      err_provider: 'La connexion n’a pas abouti. Réessaie dans un instant.',
      err_expired: 'Cette connexion a expiré ou a déjà servi. Connecte-toi à nouveau.',
      err_session: 'Ta session a pris fin. Connecte-toi à nouveau.',
      err_signed_out: 'Tu es déconnecté.',
      err_rate: 'Trop de tentatives. Réessaie dans une minute.',
      down_title: 'Le serveur de comptes est injoignable',
      down_text: 'Vérifie ta connexion, ou réessaie dans un instant. HangarAI continue de fonctionner dans l’app en attendant.',
      suspended_title: 'Ce compte est suspendu',
      suspended_text: 'HangarAI est en pause sur ce compte. Si c’est une erreur, écris-nous et nous regarderons.',
      suspended_write: 'Nous écrire',
      retry: 'Réessayer',
      loading: 'Chargement de ton compte…',
      sign_out: 'Se déconnecter',
      sign_out_failed: 'Déconnexion non confirmée.',
      with_github: 'GitHub',

      plan: 'Offre',
      plan_pro: 'HangarAI Pro',
      plan_max: 'HangarAI Max',
      plan_lifetime: 'HangarAI Lifetime',
      plan_trial: 'Essai gratuit',
      plan_free: 'Offre gratuite',
      plan_none: 'Pas encore d’offre',
      plan_ended: 'Offre terminée',
      plan_pro_monthly: 'Mensuel',
      plan_pro_yearly: 'Annuel',
      plan_max_monthly: 'Mensuel',
      plan_max_yearly: 'Annuel',
      st_active: 'Active',
      st_trial: 'Essai',
      st_free: 'Gratuite',
      st_canceling: 'Ne sera pas renouvelé',
      st_past_due: 'Paiement refusé',
      st_ended: 'Terminée',
      st_none: 'Rien pour l’instant',
      renews: 'Renouvelé le {date}',
      per_month: '{price} par mois',
      per_year: '{price} par an',
      canceling_text: 'Active jusqu’au {date}. Tu changes d’avis ? Renouvelle-la depuis Gérer l’abonnement.',
      plan_refused: 'Le paiement a été refusé',
      past_due_text: 'Ta carte n’a pas été acceptée pour le renouvellement. Ton abonnement est toujours là : mets ta carte à jour pour le garder.',
      past_due_free: 'Ta carte n’a pas été acceptée pour le renouvellement. Ton abonnement est toujours là, et tu es sur ton offre gratuite tant que ta carte n’est pas à jour.',
      trial_left: 'Encore {n} jours · se termine le {date}',
      trial_left_one: 'Encore 1 jour · se termine le {date}',
      trial_today: 'Se termine aujourd’hui',
      trial_day: 'Jour {n} sur 14',
      trial_ended: 'Ton essai s’est terminé le {date}.',
      trial_data: 'Tes données cloud sont gardées jusqu’au {date}. Prends une offre ou un pack de crédits d’ici là, et elles restent.',
      ended_text: 'Terminée le {date}. HangarAI est verrouillé jusqu’à un nouvel abonnement ; tes crédits achetés sont conservés.',
      lifetime_text: 'L’app et toutes ses mises à jour, pour toujours.',
      free_text: 'Merci d’avoir utilisé HangarAI avant qu’il soit payant. Ton offre gratuite fonctionne sur tous les ordinateurs où tu te connectes : l’app et 30 crédits par mois. Hangar Mobile, tes ordinateurs reliés entre eux et leurs statistiques synchronisées en font partie.',
      none_text: 'Rien sur ce compte pour l’instant. L’essai gratuit de 14 jours commence quand tu ouvres HangarAI et te connectes.',
      used_text: 'L’essai a déjà été utilisé, avec ce compte ou sur un de tes ordinateurs. Choisis une offre pour continuer : elle va sur ce compte.',
      manage: 'Gérer l’abonnement',
      update_card: 'Mettre ma carte à jour',
      invoices: 'Factures',
      plan_computers: 'Tes ordinateurs',
      offers_trial: 'Garder HangarAI après l’essai',
      offers_free: 'Soutenir HangarAI',
      offers_free_lede: 'Si HangarAI t’aide, une offre payante le fait vivre, et ajoute les machines cloud, les images, les liens de partage et plus de crédits. Elle remplace ton offre gratuite.',
      offers_ended: 'Reprendre HangarAI',
      offers_none: 'Obtenir HangarAI',
      offers_none_lede: 'Télécharge HangarAI pour 14 jours d’essai gratuit, ou achète une offre maintenant : elle va sur ce compte.',
      offer_pro_monthly: 'Pro, mensuel',
      offer_pro_yearly: 'Pro, annuel',
      offer_max_monthly: 'Max, mensuel',
      offer_max_yearly: 'Max, annuel',
      offer_save: '{price} d’économie',
      offer_credits: '{n} crédits par mois',
      offer_month: '/ mois',
      offer_year: '/ an',
      upgrade_title: 'Besoin de plus ? Passe à Max',
      upgrade_lede: '{n} crédits par mois au lieu de {m}, et tes Cloud Builds en tête de file sur {k} machines à la fois. {month} par mois ou {year} par an : Stripe calcule le changement au prorata, et les nouveaux crédits arrivent avec ta période suivante.',
      upgrade: 'Passer à Max',
      offers_fine: 'Prix TTC. Paiement et factures par Stripe, notre revendeur officiel.',
      dl_get: 'Télécharger {ext}',

      credits: 'Crédits',
      per_credit: '1 crédit ≈ {n} {unit} de {feature}',
      per_unit: '{feature} : {n} crédits par {unit}',
      equiv_hours: 'Environ {n} heures de {feature}',
      equiv_minutes: 'Environ {n} minutes de {feature}',
      credits_left: 'crédits restants',
      allowance: 'Allocation du mois',
      allowance_trial: 'Crédits de l’essai',
      allowance_left: '{left} sur {total} restants',
      resets: 'Remise à zéro le {date}. Le reste n’est pas reporté.',
      trial_until: 'Jusqu’à la fin de l’essai, le {date}.',
      purchased: 'Achetés',
      purchased_left: '{n} restants',
      purchased_fine: 'Ils n’expirent jamais, et ne sont dépensés qu’une fois l’allocation épuisée.',
      purchased_ended: 'Gardés sur ton compte pour ton prochain abonnement.',
      purchased_none: 'Achète une recharge quand tu veux : elle va sur ton compte, même avant d’ouvrir l’app.',
      spent_period: 'Cette période',
      spent_none: 'Rien de dépensé pour l’instant sur cette période.',
      buy_pack: 'Acheter {n}',
      packs_fine: 'Les recharges n’expirent jamais.',
      payg_title: 'Paiement à l’usage',
      payg_lede: 'Quand tes crédits sont épuisés, les fonctions hébergées continuent à {price} les {n} crédits, jusqu’à la limite mensuelle que tu fixes.',
      payg_limit: 'Limite mensuelle',
      payg_other: 'Autre',
      payg_custom: 'Limite en euros, de {min} à {max}',
      payg_set: 'Valider',
      payg_used: '{spent} sur {limit} utilisés ce mois-ci',
      payg_credits: '{n} crédits',
      payg_resets: 'Le compteur repart le {date}.',
      payg_off_note: 'Désactivé : les fonctions hébergées s’arrêtent quand tes crédits sont épuisés.',
      payg_checkout_note: 'L’activer enregistre ta carte chez Stripe, sur un abonnement gratuit qui porte ce que tu utilises.',
      payg_r_first_purchase: 'Disponible après ton premier achat.',
      payg_r_invoice_unpaid: 'En pause : une facture est impayée. Règle-la depuis Gérer l’abonnement pour le réactiver.',
      payg_r_ended: 'Revient avec ton abonnement.',
      payg_on_toast: 'Le paiement à l’usage est activé, jusqu’à {limit} par mois.',
      payg_off_toast: 'Le paiement à l’usage est désactivé.',
      payg_limit_toast: 'Limite mensuelle : {limit}.',
      err_payg_unavailable: 'Le paiement à l’usage n’est pas disponible sur ce compte pour le moment.',
      err_bad_request: 'Cette valeur n’est pas acceptée. Vérifie-la et réessaie.',
      h_payg: '{feature} · à l’usage',

      computers: 'Ordinateurs',
      computers_title: 'Tes ordinateurs',
      computers_fine: 'HangarAI fonctionne sur tous les ordinateurs où tu te connectes. Déconnecte-en un ici et l’app qui y tourne demande à se reconnecter.',
      computers_empty_title: 'Aucun ordinateur pour l’instant',
      computers_empty: 'Ouvre HangarAI et connecte-toi depuis Réglages › Compte, ou connecte plus bas un ordinateur sans navigateur. Il s’affiche ici dès qu’il est connecté.',
      computer_legacy: 'HangarAI 3.0, pas encore connecté',
      computer_legacy_short: '3.0, pas connecté',
      computer_unnamed: 'Ordinateur #{hash}',
      seen: 'vu {when}',
      added: 'connecté {date}',
      signed_out_on: 'Déconnecté {date}',
      computers_out: 'Déconnectés',
      rename: 'Renommer',
      rename_label: 'Renommer {name}',
      rename_field: 'Nom de l’ordinateur',
      rename_save: 'Enregistrer',
      renamed: 'Renommé en {name}.',
      err_rename: 'Ce nom n’est pas accepté : une ligne, de 1 à 100 caractères.',
      sign_out_computer: 'Déconnecter',
      sign_out_label: 'Déconnecter {name}',
      confirm_title: 'Déconnecter {name} ?',
      confirm_text: 'HangarAI y demandera de se reconnecter. Ses projets et réglages y restent, et tu pourras le reconnecter plus tard.',
      confirm_text_legacy: 'HangarAI 3.0 s’y arrête à sa prochaine vérification et demande de se connecter. Ses projets et réglages y restent.',
      cancel: 'Annuler',
      signed_out_toast: '{name} est déconnecté.',

      connect_title: 'Connecter un ordinateur',
      connect_lede: 'Pour un serveur, une machine de build ou tout ordinateur sans navigateur : lance {cmd} dessus, puis scanne le QR code qu’il affiche, ou ouvre son lien.',
      connect_manual: 'Il n’affiche ni l’un ni l’autre ?',
      connect_label: 'Saisis son code',
      connect_look: 'Continuer',
      connect_asks_title: 'Connecter {name} à ton compte ?',
      connect_asks_text: 'Ne le connecte que si c’est toi qui es en train de l’installer. Il ouvrira tes autres ordinateurs et utilisera ton offre.',
      connect_from_here: 'Demandé depuis le même réseau que toi',
      connect_from: 'Demandé depuis {address}, qui n’est pas ton réseau',
      connect_from_unknown: 'On ne sait plus d’où il le demande',
      connect_code: 'Son code : {code}',
      connect_as: 'Ton compte : {name}',
      connect_looking: 'Recherche de l’ordinateur…',
      connect_over: 'Ce lien ne marche plus',
      connect_see: 'Tes ordinateurs',
      connect_go: 'Connecter',
      connect_refuse: 'Ce n’est pas moi',
      connect_done_title: '{name} est connecté',
      connect_done_text: 'Il se connecte tout seul en quelques secondes.',
      connect_another: 'En connecter un autre',
      connect_refused_title: 'Rien n’a été connecté',

      phones_title: 'Tes téléphones',
      phones_empty: 'Ouvre account.hangarai.dev/mobile sur ton téléphone et connecte-toi : tes ordinateurs sont là.',
      phones_fine: 'Un téléphone ouvre tous les ordinateurs de ton compte. Déconnecté ici, il est coupé tout de suite.',
      phone_out: '{name} est déconnecté.',
      connect_refused_text: '{name} reste déconnecté, et son code cesse de fonctionner tout seul.',
      connect_invalid: 'Ce code n’est plus valable. Il sert une fois, pendant dix minutes : relance hangar-ai account sign-in pour en avoir un nouveau.',
      connect_format: 'Un code fait 8 lettres et chiffres, comme K7QD-M2XP.',
      err_invalid_code: 'Ce code n’est plus valable. Il sert une fois, pendant dix minutes : relance hangar-ai account sign-in pour en avoir un nouveau.',

      history: 'Historique des crédits',
      history_caption: 'Crédits reçus et dépensés, du plus récent au plus ancien',
      col_date: 'Date',
      col_what: 'Quoi',
      col_credits: 'Crédits',
      h_allowance: 'Allocation du mois',
      h_trial: 'Crédits de l’essai',
      h_lifetime: 'Inclus avec Lifetime',
      h_purchase: 'Recharge · {n}',
      h_purchase_any: 'Recharge',
      h_gift: 'Cadeau',
      h_refund: 'Remboursement',
      h_admin: 'Ajustement',
      h_referral: 'Bonus de parrainage',
      history_empty: 'Rien pour l’instant. Ce que tu reçois et ce que dépensent les fonctions hébergées s’affiche ici.',
      history_more: 'Afficher plus',
      history_error: 'L’historique n’a pas pu être chargé.',

      nav_plan: 'Offre et crédits',
      nav_plan_short: 'Offre',
      nav_referral: 'Parrainage',
      nav_computers: 'Ordinateurs',
      nav_billing_short: 'Factures',
      nav_billing: 'Factures et paiement',
      nav_billing_where: '(chez Stripe)',
      page_plan: 'Ton offre, tes crédits et leur historique.',
      page_referral: '30 % de ce que paie chaque filleul, tant qu’il paie.',
      page_computers: 'Les ordinateurs et les téléphones connectés à ton compte, et HangarAI pour le suivant.',

      downloads: 'Télécharger HangarAI',
      version: 'Version {v}',
      this_computer: 'Ton système',
      all_files: 'Tous les fichiers de la dernière version',
      downloads_fallback: 'Les téléchargements sont sur la page d’accueil.',
      downloads_link: 'Voir les téléchargements',

      key_title: 'Une ancienne clé HANGAR- ?',
      key_lede: 'Tu as acheté HangarAI avant les comptes ? Saisis sa clé une fois : son offre passe sur ton compte.',
      key_label: 'Clé',
      key_add: 'Ajouter à mon compte',
      key_added: 'L’offre est sur ton compte maintenant.',
      err_invalid_key: 'Cette clé n’est pas reconnue. Elle commence par HANGAR- et ne sert qu’une fois.',
      err_claimed_elsewhere: 'Cette clé est déjà sur un autre compte HangarAI',

      feature_dictation: 'Dictée',
      feature_dictation_mai: 'Dictée · MAI-Transcribe',
      feature_dictation_scribe: 'Dictée · Scribe',
      feature_dictation_voxtral: 'Dictée · Voxtral',
      feature_cloud_build: 'Cloud Builds',
      feature_hosted_node: 'Nœuds hébergés',
      feature_image_draft: 'Images, brouillon',
      feature_image_standard: 'Images, standard',
      feature_image_best: 'Images, meilleure qualité',
      feature_image_edit: 'Retouches d’images',
      feature_share_month: 'Liens de partage',
      'feature_data.gb_month': 'Données de projet',
      unit_minute: 'min',
      unit_megapixel: 'Mpx',
      'unit_GB-month': 'Go-mois',
      'unit_50 MB for 30 days': '× 50 Mo pendant 30 jours',

      thanks: 'Merci ! Ton achat s’affiche ici d’ici une minute.',
      err_already_subscribed: 'Ton offre l’a déjà. Gère-la depuis Gérer l’abonnement.',
      err_billing_unavailable: 'Les paiements sont indisponibles pour le moment. Réessaie dans quelques minutes.',
      err_no_customer: 'Rien d’acheté sur ce compte pour l’instant : les factures apparaissent après ton premier achat.',
      err_generic: 'Ça n’a pas marché. Réessaie dans un instant.',
      err_network: 'Le serveur de comptes est injoignable. Vérifie ta connexion.',

      mock_label: 'Mode démo',
      mock_text: 'Données inventées, et rien ne quitte cette page.',
      mock_account: 'Compte',
      mock_go: 'Mode démo : ici HangarAI ouvrirait {url}',
      mock_hint_connect: 'Codes à essayer\u00a0: K7QD-M2XP (build-01), M4CB-0K23 (MacBook de Léa).',
      mock_hint_key: 'Une ancienne clé qui finit par TAKEN est celle d’un autre compte\u00a0; toute autre clé bien formée marche.',
      ok: 'OK',
      today: 'aujourd’hui',
      just_now: 'à l’instant'
    }
  };

  // "Invite & earn" brings its own strings (account/referral.js).
  var RF_MOD = window.HangarReferral;
  if (RF_MOD) {
    Object.assign(STR.en, RF_MOD.STR.en);
    Object.assign(STR.fr, RF_MOD.STR.fr);
  }
  // Enterprise Admin Console brings its own strings (account/enterprise.js).
  var ENT_MOD = window.HangarEnterprise;
  if (ENT_MOD) {
    Object.assign(STR.en, ENT_MOD.STR.en);
    Object.assign(STR.fr, ENT_MOD.STR.fr);
  }

  // The ways to sign in bring theirs (account/signin.js).
  var SI_MOD = window.HangarSignIn;
  Object.assign(STR.en, SI_MOD.STR.en);
  Object.assign(STR.fr, SI_MOD.STR.fr);

  function lang() {
    return Lang ? Lang.get() : 'en';
  }

  function t(key, vars) {
    var text = STR[lang()][key];
    if (text === undefined) text = STR.en[key] !== undefined ? STR.en[key] : key;
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, function (m, name) {
        return vars[name] !== undefined ? vars[name] : m;
      });
    }
    return text;
  }

  /* ── 2. formats ────────────────────────────────────────────── */

  // French groups digits with a narrow no-break space (U+202F) that
  // the site's Inter subset has no glyph for: "1000" on screen. The
  // page's own copy writes a no-break space; numbers here do the same.
  function nbsp(text) {
    return text.replace(/\u202f/g, '\u00a0');
  }

  // Credits are counted in fractions (milli-credits on the server); one
  // decimal at most is shown.
  function num(n) {
    return nbsp(new Intl.NumberFormat(lang(), { maximumFractionDigits: 1 }).format(n));
  }

  function price(p) {
    if (!p) return '';
    var whole = p.amount % 100 === 0;
    return nbsp(new Intl.NumberFormat(lang(), {
      style: 'currency', currency: p.currency || 'EUR',
      minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2
    }).format(p.amount / 100));
  }

  // In French the first of a month is "1er" (le 1er décembre 2026).
  function date(ms) {
    var d = new Date(ms);
    var text = new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    return lang() === 'fr' && d.getDate() === 1 ? text.replace(/^1(?=\s)/, '1er') : text;
  }

  function shortDate(ms) {
    var d = new Date(ms);
    var sameYear = d.getFullYear() === new Date().getFullYear();
    return new Intl.DateTimeFormat(lang(), sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  }

  // "2 hours ago", "yesterday", "3 days ago", then a date.
  function ago(ms) {
    var diff = Date.now() - ms;
    if (diff < 60000) return t('just_now');
    var rtf = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
    if (diff < 3600000) return rtf.format(-Math.round(diff / 60000), 'minute');
    if (diff < 86400000) return rtf.format(-Math.round(diff / 3600000), 'hour');
    if (diff < 14 * 86400000) return rtf.format(-Math.round(diff / 86400000), 'day');
    return shortDate(ms);
  }

  // "About" figures: whole hours, and from 20 on, down to a multiple of 5
  // (as assets/offers.js does on the pricing pages).
  function approxHours(h) {
    return h >= 20 ? Math.floor(h / 5) * 5 : Math.max(1, Math.round(h));
  }

  function daysUntil(ms) {
    return Math.max(0, Math.ceil((ms - Date.now()) / 86400000));
  }

  function featureName(id) {
    var key = 'feature_' + id;
    return STR.en[key] ? t(key) : id;
  }

  function unitName(unit) {
    var key = 'unit_' + unit;
    return STR.en[key] ? t(key) : unit;
  }

  // How much of a feature was used, before what it cost: nothing for one
  // whose unit is the credit itself (Cloud Builds, hosted nodes: each
  // machine has its own rate), whose cost says it all.
  function unitsOf(rate, units) {
    return rate && units && rate.unit !== 'credit' ? num(units) + ' ' + unitName(rate.unit) : '';
  }

  // The rate that says what a credit buys: dictation's, else the first of
  // a unit people count in. The server lists them by feature id, Cloud
  // Builds first, whose unit is the credit: that one says nothing.
  function rateShown(rates) {
    var told = (rates || []).filter(function (r) { return r.credits_per_unit > 0 && r.unit !== 'credit'; });
    return told.filter(function (r) { return r.feature === 'dictation'; })[0] || told[0] || null;
  }

  function osName(os) {
    return { windows: 'Windows', macos: 'macOS', linux: 'Linux' }[os] || os || '';
  }

  /* ── 3. state ──────────────────────────────────────────────── */

  var api = null;
  var TABS = ['plan', 'organization', 'referral', 'computers', 'account'];

  // The tab is the address's hash: #organization / #org is the Enterprise
  // console; #referral is "Invite & earn" (the app's Settings › Account
  // links there); #computers the computers and downloads (#machines too);
  // anything else the plan and its credits.
  function tabOf(hash) {
    if (ENT_MOD && /^#(organization|org)$/.test(hash || '')) return 'organization';
    if (RF_MOD && /^#referral$/.test(hash || '')) return 'referral';
    if (/^#(account|delete)$/.test(hash || '')) return 'account';
    return /^#(computers|machines)$/.test(hash || '') ? 'computers' : 'plan';
  }

  // A code of `hangar-ai account sign-in`: 8 capitals and digits, as typed
  // with or without the hyphen in the middle.
  function cleanCode(raw) {
    var code = String(raw || '').toUpperCase().replace(/[\s-]/g, '');
    return /^[A-Z0-9]{8}$/.test(code) ? code : null;
  }

  function showCode(code) {
    return code.slice(0, 4) + '-' + code.slice(4);
  }

  // ?connect=<code>: the address the terminal printed.
  var asked = cleanCode(params.get('connect'));

  // ?phone=web, the phone's web app; ?phone=app&state=…&challenge=…, the
  // iPhone app, whose sheet opened this page: nothing else is taken.
  function phoneOf(p) {
    if (!p) return null;
    if (p.to === 'web') return { to: 'web' };
    var ok = p.to === 'app' && /^[A-Za-z0-9_-]{43}$/.test(p.challenge || '') && /^[A-Za-z0-9_-]{16,128}$/.test(p.state || '');
    return ok ? { to: 'app', state: p.state, challenge: p.challenge } : null;
  }

  var state = {
    // #delete: the iPhone app's « Delete my account ».
    erase: location.hash === '#delete',
    phone: phoneOf({ to: params.get('phone'), state: params.get('state'), challenge: params.get('challenge') }),
    tab: asked ? 'computers' : (MOCK_ENT && !location.hash ? 'organization' : tabOf(location.hash)),
    view: 'loading',      // loading | signedout | signingin | phoneask | phone | down | suspended | ready
    notice: null,         // { tone, key } over the sign-in card
    summary: null,        // GET /v1/portal/account
    history: null,        // { entries, next, loading, error, done } once asked
    downloads: null,      // { version, plats, all } once read from the home page
    busy: {},             // what is under way: 'buy:<product>', 'portal', 'out:<id>', 'key', 'signin'
    keyError: null,
    keyValue: '',
    flash: null,          // an error shown in the plan panel
    rename: null,         // { id, value, error, busy }: the computer being renamed
    // Connect a computer: idle (the field), looking, asking (the computer
    // that asks, with « Connect »), connecting, done, refused. `lead`: the
    // code came in the address, and the page is about nothing else.
    connect: { phase: 'idle', value: asked ? showCode(asked) : '', code: null, computer: null, error: null, lead: !!asked, auto: !!asked }
  };
  var after = null;       // a selector to focus once drawn

  function errorKey(err) {
    var code = err && err.code;
    if (code === 'network') return 'err_network';
    if (code === 'rate_limited') return 'err_rate';
    if (STR.en['err_' + code]) return 'err_' + code;
    return 'err_generic';
  }

  function readPending() {
    try {
      var raw = sessionStorage.getItem(PENDING);
      sessionStorage.removeItem(PENDING);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // The address bar without what a sign-in or a checkout came back with.
  function cleanUrl(keys) {
    var url = new URL(location.href);
    keys.forEach(function (k) { url.searchParams.delete(k); });
    history.replaceState(null, '', url.pathname + (url.search ? url.search : '') + url.hash);
  }

  // What the address asks to buy (?buy=<product>, from buy/ or a link):
  // `product`, and what its checkout is asked with. Null without one.
  function purchase() {
    var product = params.get('buy');
    if (ALL_PRODUCTS.indexOf(product) < 0) return null;
    var extra = {};
    if (ENTERPRISE_PRODUCTS.indexOf(product) >= 0) {
      var seats = parseInt(params.get('seats') || params.get('quantity') || '', 10);
      if (seats >= 3) extra.quantity = seats;
      if (params.get('org_id')) extra.org_id = params.get('org_id');
      else if (params.get('org_name')) extra.org_name = params.get('org_name');
    }
    // From buy/, the way back from Stripe is buy/'s too.
    if (params.get('from') === 'buy') extra['return'] = 'buy';
    return { product: product, extra: extra };
  }

  // The same, back from a provider, whose way back drops the address: kept
  // for the checkout, or for another try when the sign-in did not finish.
  function keepPurchase(kept) {
    params.set('buy', kept.product);
    var extra = kept.extra || {};
    if (extra.quantity) params.set('seats', extra.quantity);
    if (extra.org_id) params.set('org_id', extra.org_id);
    if (extra.org_name) params.set('org_name', extra.org_name);
    if (extra['return']) params.set('from', extra['return']);
  }

  // `add`: the way being added to the account, rather than a sign-in.
  function savePendingSignIn(p, add) {
    try {
      sessionStorage.setItem(PENDING, JSON.stringify({
        state: p.state, verifier: p.verifier, at: Date.now(),
        buy: purchase(),
        connect: state.connect.lead ? cleanCode(state.connect.value) : null,
        phone: state.phone,
        add: add || null,
        tab: state.tab,
        erase: state.erase || false
      }));
    } catch (e) { /* without storage the return is refused as expired, and says so */ }
  }

  function signIn(provider) {
    SI.started(provider);
    render();
    A.pkce().then(function (p) {
      savePendingSignIn(p);
      location.assign(SI.startUrl(provider, p));
    }, function () {
      SI.stopped();
      state.notice = { tone: 'error', key: 'err_generic' };
      render();
    });
  }

  function finishSignIn(code, returnedState, error, added) {
    var pending = readPending();
    cleanUrl(['code', 'state', 'error', 'added']);
    // The provider's way back drops the hash and the query: the tab, the code
    // of the computer that asks and the product to buy come from the sign-in.
    if (pending && TABS.indexOf(pending.tab) > 0) {
      state.tab = pending.tab;
      history.replaceState(null, '', location.pathname + location.search + '#' + pending.tab);
    }
    if (pending) state.phone = phoneOf(pending.phone);
    if (pending) state.erase = !!pending.erase;
    if (pending && pending.buy) keepPurchase(pending.buy);
    // A way added to the account, not a sign-in.
    if (added || (pending && pending.add)) {
      var ours = pending && pending.add && pending.state === returnedState && Date.now() - pending.at <= SIGN_IN_TTL;
      state.tab = 'account';
      return ours ? SI.finish(pending, added, error) : SI.expired();
    }
    var back = pending && cleanCode(pending.connect);
    if (back) {
      state.tab = 'computers';
      state.connect = { phase: 'idle', value: showCode(back), code: null, computer: null, error: null, lead: true, auto: true };
    }
    if (error) {
      state.view = 'signedout';
      SI.ready().then(render);
      state.notice = { tone: error === 'access_denied' ? 'warn' : 'error', key: error === 'access_denied' ? 'err_denied' : 'err_provider' };
      return render();
    }
    if (!pending || pending.state !== returnedState || Date.now() - pending.at > SIGN_IN_TTL) {
      state.view = 'signedout';
      state.notice = { tone: 'warn', key: 'err_expired' };
      return render();
    }
    state.view = 'signingin';
    render();
    api.session(code, pending.verifier).then(function () {
      // Signed in a moment ago, for this: nothing more to press.
      state.phoneAsked = !!state.phone;
      load({ focus: '#acct-title' });
    }, function (err) {
      state.view = err.code === 'network' ? 'down' : 'signedout';
      state.notice = { tone: 'error', key: err.code === 'invalid_code' ? 'err_expired' : errorKey(err) };
      render();
    });
  }

  // A refusal that is not the call's own: the session ended (the sign-in
  // again), or the account was suspended (its own screen). True when it
  // was handled.
  function gone(err) {
    if (err && err.status === 401) {
      load();
      return true;
    }
    if (err && err.code === 'account_suspended') {
      state.summary = null;
      state.view = 'suspended';
      render();
      return true;
    }
    return false;
  }

  function load(opts) {
    opts = opts || {};
    if (!state.summary) {
      state.view = 'loading';
      render();
    }
    return api.account().then(function (summary) {
      seen(true);
      state.summary = summary;
      if (state.phone) return toPhone();
      // The first page of the history before the page is drawn, the first
      // time: it comes in whole rather than growing under the reader.
      var first = state.view !== 'ready' && !state.history;
      var history = !state.history || opts.fresh ? loadHistory(true, first) : Promise.resolve();
      return (first ? history : Promise.resolve()).then(function () {
        state.view = 'ready';
        after = opts.focus || after;
        render();
        if (state.tab === 'referral' && RF) RF.load();
        if (state.tab === 'organization' && ENT) ENT.load();
        if (state.tab === 'account') SI.ready().then(function () {
          // Come to delete the account (the iPhone app's button): there.
          if (state.erase) after = '#delete-title';
          state.erase = false;
          render();
        });
        resume();
      });
    }, function (err) {
      if (err.status === 401) {
        seen(false);
        var was = state.view === 'ready';
        state.summary = null;
        // The card comes whole, with its ways.
        return SI.ready().then(function () {
          state.view = 'signedout';
          state.notice = was || opts.focus ? { tone: 'warn', key: 'err_session' } : state.notice;
          render();
        });
      } else if (err.code === 'account_suspended') {
        seen(true);
        state.summary = null;
        state.view = 'suspended';
      } else {
        state.view = 'down';
      }
      render();
    });
  }

  // Signed in for the phone: back to it. Its web app is served by the
  // account server, which gives it its place there (nothing of the session
  // goes with it); the iPhone app is given a code that is of use to it alone.
  // Any app can open this page and take what it answers, and a phone opens
  // every computer: with a session open before, the person is asked once.
  function toPhone() {
    var phone = state.phone;
    if (phone.to !== 'web' && !state.phoneAsked) {
      state.view = 'phoneask';
      after = '#phone-ask-title';
      return render();
    }
    state.view = 'phone';
    render();
    if (phone.to === 'web') return leaveFor(api.server + '/mobile/');
    return api.phoneCode(phone.challenge).then(function (drawn) {
      leaveFor('hangarai://signed-in?code=' + encodeURIComponent(drawn.code) + '&state=' + encodeURIComponent(phone.state));
    }, function (err) {
      state.phone = null;
      if (gone(err)) return;
      state.view = 'down';
      render();
    });
  }

  function leaveFor(url) {
    // What the link of the page is, for a browser that goes nowhere by itself.
    state.phone.url = url;
    render();
    if (!api.mock) location.replace(url);
  }

  // The first page holds a dozen lines; each "Show more" thirty.
  function loadHistory(fresh, quiet) {
    var h = state.history;
    if (!h || fresh) h = state.history = { entries: [], next: null, loading: false, error: false, done: false };
    if (h.loading) return Promise.resolve();
    h.loading = true;
    h.error = false;
    if (!quiet) render();
    var count = h.entries.length;
    return api.history(fresh ? null : h.next, count ? 30 : 12).then(function (page) {
      h.entries = h.entries.concat(page.entries || []);
      h.next = page.next || null;
      h.done = true;
      h.loading = false;
      if (!fresh && count) after = '#ledger-row-' + count;
      if (!quiet) render();
    }, function (err) {
      h.loading = false;
      h.error = true;
      if (!quiet && gone(err)) return;
      if (!quiet) render();
    });
  }

  // Where a checkout or the portal sends the browser: Stripe's own
  // pages, and in mock mode a dialog that says so instead.
  function go(url) {
    if (api.mock) {
      return dialog({ title: t('mock_label'), text: t('mock_go', { url: url }), confirm: t('ok'), cancel: null });
    }
    if (!A.isPaymentUrl(url)) {
      state.flash = 'err_billing_unavailable';
      return render();
    }
    location.assign(url);
  }

  function buy(product, extra) {
    var key = 'buy:' + product;
    if (state.busy[key]) return;
    state.busy[key] = true;
    state.flash = null;
    render();
    api.checkout(Object.assign({ product: product, 'return': 'account' }, extra || {})).then(function (res) {
      delete state.busy[key];
      render();
      go(res.url);
    }, function (err) {
      delete state.busy[key];
      if (gone(err)) return;
      state.flash = errorKey(err);
      after = '#flash';
      render();
    });
  }

  /* pay as you go ------------------------------------------------- */

  function payg() {
    return state.summary && state.summary.credits && state.summary.credits.payg;
  }

  function setPayg(body, toastKey) {
    if (state.busy.payg) return;
    state.busy.payg = true;
    state.paygError = null;
    render();
    api.setPayg(body).then(function (res) {
      delete state.busy.payg;
      state.summary.credits.payg = res.payg;
      state.paygCustom = false;
      toast(t(toastKey, { limit: price(res.payg.limit) }));
      after = '#payg-switch';
      render();
    }, function (err) {
      delete state.busy.payg;
      if (gone(err)) return;
      if (err.code === 'payg_checkout_needed') return buy('payg', { payg_limit: body.limit });
      state.paygError = errorKey(err);
      render();
    });
  }

  function togglePayg() {
    var p = payg();
    if (p.enabled) return setPayg({ enabled: false }, 'payg_off_toast');
    var presets = (p.limits && p.limits.presets) || [];
    var limit = p.limit || { amount: presets[1] || presets[0] || 1000, currency: 'EUR' };
    // Without a subscription to carry it, the first time goes through
    // Stripe to save a card; the webhook turns it on with this limit.
    if (p.setup === 'checkout') return buy('payg', { payg_limit: limit });
    setPayg({ enabled: true, limit: limit }, 'payg_on_toast');
  }

  function setLimit(amount) {
    var p = payg();
    setPayg({ enabled: true, limit: { amount: amount, currency: (p.limit && p.limit.currency) || 'EUR' } }, 'payg_limit_toast');
  }

  // What the address brought: ?buy=<product> (from buy/, signed out), once signed in, goes to its checkout; ?connect=<code> looks the
  // code up, so that « Connect » is one click.
  function resume() {
    if (params.get('buy') !== null) {
      var asked = purchase();
      var keys = ['buy', 'seats', 'quantity', 'org_name', 'org_id', 'from'];
      keys.forEach(function (k) { params.delete(k); });
      cleanUrl(keys);
      if (asked) buy(asked.product, asked.extra);
    }
    if (params.get('connect') !== null) {
      params.delete('connect');
      cleanUrl(['connect']);
    }
    if (state.connect.auto) {
      state.connect.auto = false;
      var code = cleanCode(state.connect.value);
      if (code) connectLook(state.connect.value);
    }
  }

  // From the plan panel, a refusal shows in it; from the sidebar,
  // which stays beside every tab, in a toast.
  function openPortal(opts) {
    var fromSide = !!(opts && opts.side);
    if (state.busy.portal) return;
    state.busy.portal = true;
    state.flash = null;
    render();
    api.billingPortal().then(function (res) {
      delete state.busy.portal;
      render();
      go(res.url);
    }, function (err) {
      delete state.busy.portal;
      if (gone(err)) return;
      if (fromSide) {
        toast(t(errorKey(err)));
        return render();
      }
      state.flash = errorKey(err);
      after = '#flash';
      render();
    });
  }

  /* computers ------------------------------------------------------ */

  function startRename(c) {
    state.rename = { id: c.id, value: c.name, error: null, busy: false };
    after = '#rename-input';
    render();
  }

  function stopRename(c) {
    state.rename = null;
    after = '[data-computer="' + c.id + '"] .machine__rename';
    render();
  }

  function saveRename(c) {
    var r = state.rename;
    var name = r.value.trim();
    if (!name || name.length > 100 || /[\r\n]/.test(name)) {
      r.error = 'err_rename';
      after = '#rename-input';
      return render();
    }
    if (name === c.name) return stopRename(c);
    r.busy = true;
    r.error = null;
    render();
    api.renameComputer(c.id, name).then(function () {
      state.rename = null;
      toast(t('renamed', { name: name }));
      after = '[data-computer="' + c.id + '"] .machine__rename';
      load();
    }, function (err) {
      r.busy = false;
      if (gone(err)) return;
      r.error = err.code === 'bad_request' ? 'err_rename' : errorKey(err);
      after = '#rename-input';
      render();
    });
  }

  function signOutComputer(c) {
    dialog({
      title: t('confirm_title', { name: c.name }),
      text: t(c.legacy ? 'confirm_text_legacy' : 'confirm_text'),
      confirm: t('sign_out_computer'),
      cancel: t('cancel'),
      danger: true
    }).then(function (yes) {
      if (!yes) return;
      var key = 'out:' + c.id;
      state.busy[key] = true;
      render();
      api.signOutComputer(c.id).then(function () {
        delete state.busy[key];
        toast(t('signed_out_toast', { name: c.name }));
        load({ focus: '#computers-title' });
      }, function (err) {
        delete state.busy[key];
        if (gone(err)) return;
        // Gone already (signed out from elsewhere): the list is drawn again.
        if (err.status === 404) return load({ focus: '#computers-title' });
        toast(t(errorKey(err)));
        render();
      });
    });
  }

  /* connect a computer ---------------------------------------------- */

  // Looks the code up: the computer that asks, with its name and system.
  function connectLook(raw) {
    var c = state.connect;
    var code = cleanCode(raw);
    c.value = String(raw || '');
    c.error = null;
    if (!code) {
      c.phase = 'idle';
      c.error = 'connect_format';
      after = '#connect-input';
      return render();
    }
    c.phase = 'looking';
    c.code = code;
    render();
    api.asking(code).then(function (who) {
      c.phase = 'asking';
      c.computer = who;
      // On its own page, a key pressed out of habit must not connect it.
      after = c.lead ? '#ask-title' : '#connect-go';
      render();
    }, function (err) {
      if (gone(err)) return;
      c.phase = 'idle';
      c.error = err.code === 'invalid_code' ? 'connect_invalid' : errorKey(err);
      after = '#connect-input';
      render();
    });
  }

  function connectGo() {
    var c = state.connect;
    if (c.phase !== 'asking') return;
    c.phase = 'connecting';
    render();
    api.connect(c.code).then(function (who) {
      c.phase = 'done';
      c.computer = who;
      after = c.lead ? '#ask-title' : '#connect-again';
      render();
      // It is on the list now.
      load();
    }, function (err) {
      if (gone(err)) return;
      c.phase = 'idle';
      c.error = err.code === 'invalid_code' ? 'connect_invalid' : errorKey(err);
      after = '#connect-input';
      render();
    });
  }

  function connectRefuse() {
    var c = state.connect;
    c.phase = 'refused';
    after = c.lead ? '#ask-title' : '#connect-again';
    render();
  }

  function connectAgain() {
    var led = state.connect.lead;
    state.connect = { phase: 'idle', value: '', code: null, computer: null, error: null, lead: false, auto: false, manual: !led };
    after = led ? '#computers-title' : '#connect-input';
    render();
  }

  /* the phones ------------------------------------------------------ */

  function signOutPhone(p) {
    var key = 'phone:' + p.id;
    if (state.busy[key]) return;
    state.busy[key] = true;
    render();
    api.signOutPhone(p.id).then(null, function (err) {
      // Gone already: signed out from elsewhere.
      if (err.status !== 404) throw err;
    }).then(function () {
      delete state.busy[key];
      toast(t('phone_out', { name: p.name }));
      load({ focus: '#phones-title' });
    }, function (err) {
      delete state.busy[key];
      if (gone(err)) return;
      toast(t(errorKey(err)));
      render();
    });
  }

  /* an old key ------------------------------------------------------ */

  function claimKey(key) {
    if (state.busy.key) return;
    state.busy.key = true;
    state.keyError = null;
    render();
    api.claimKey(key).then(function () {
      delete state.busy.key;
      state.keyValue = '';
      toast(t('key_added'));
      load({ focus: '#plan-title', fresh: true });
    }, function (err) {
      delete state.busy.key;
      if (gone(err)) return;
      state.keyError = errorKey(err);
      after = '#key-input';
      render();
    });
  }

  function signOut() {
    state.busy.signout = true;
    render();
    api.signOut().then(done, function (err) {
      if (err && err.status === 401) return done();
      delete state.busy.signout;
      render();
      toast(t('sign_out_failed') + ' ' + t(errorKey(err)));
    });
    function done() {
      toast(''); // Clear any error from a previous attempt.
      seen(false);
      if (RF) RF.reset();
      if (ENT) ENT.reset();
      state = Object.assign(state, { view: 'signedout', summary: null, history: null, busy: {}, flash: null, rename: null,
        connect: { phase: 'idle', value: '', code: null, computer: null, error: null, lead: false, auto: false },
        notice: { tone: 'info', key: 'err_signed_out' } });
      after = '#signin-title';
      render();
    }
  }

  /* ── 4. the views ──────────────────────────────────────────── */

  // h('p.cls#id', {attrs}, children…): an element, its text by
  // textContent. Children may be strings, nodes, arrays, or nothing.
  function h(spec, attrs) {
    var m = /^([a-z0-9]+)((?:[.#][\w-]+)*)$/.exec(spec);
    var el = document.createElement(m[1]);
    (m[2].match(/[.#][\w-]+/g) || []).forEach(function (part) {
      if (part[0] === '.') el.classList.add(part.slice(1));
      else el.id = part.slice(1);
    });
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'style') el.setAttribute('style', v);
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (function append(list) {
      list.forEach(function (kid) {
        if (kid === null || kid === undefined || kid === false) return;
        if (Array.isArray(kid)) return append(kid);
        el.appendChild(kid.nodeType ? kid : document.createTextNode(String(kid)));
      });
    })(kids);
    return el;
  }

  function svg(paths, size) {
    var ns = 'http://www.w3.org/2000/svg';
    var el = document.createElementNS(ns, 'svg');
    el.setAttribute('width', size || 16);
    el.setAttribute('height', size || 16);
    el.setAttribute('viewBox', '0 0 16 16');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = paths; // constant markup of this file, never data
    return el;
  }

  var ICON = {
    github: '<path fill="currentColor" d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/>',
    phone: '<rect x="4.25" y="1.75" width="7.5" height="12.5" rx="1.75" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M7.25 12h1.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    computer: '<rect x="1.75" y="2.75" width="12.5" height="8.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 13.75h5M8 11.25v2.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    offline: '<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.75v3.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11" r=".85" fill="currentColor"/>',
    external: '<path d="M6.5 3.25h-3a1 1 0 0 0-1 1v8.25a1 1 0 0 0 1 1h8.25a1 1 0 0 0 1-1v-3M9.25 2.5h4.25v4.25M13.25 2.75 7.5 8.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    plan: '<rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1.75 6.5h12.5M4.5 10h3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    pause: '<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M6.5 5.5v5M9.5 5.5v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    check: '<path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    gift: '<rect x="2.25" y="5.75" width="11.5" height="3" rx=".75" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3.25 8.75v4.5c0 .41.34.75.75.75h8c.41 0 .75-.34.75-.75v-4.5M8 5.75V14M8 5.75S6.75 2.25 4.9 2.5c-1.2.16-1.25 1.9-.05 2.55C5.9 5.6 8 5.75 8 5.75Zm0 0s1.25-3.5 3.1-3.25c1.2.16 1.25 1.9.05 2.55C10.1 5.6 8 5.75 8 5.75Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    receipt: '<path d="M3.5 1.75h9v12.5l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1V1.75Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.75 5.25h4.5M5.75 8h4.5M5.75 10.75H8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    signout: '<path d="M6.25 2.75h-2.5a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h2.5M10.25 5l3 3-3 3M13 8H6.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    org: '<path d="M2.5 13.75h11M3.75 13.75V3.25a1 1 0 0 1 1-1h4.5a1 1 0 0 1 1 1v10.5M9.25 6.25h2a1 1 0 0 1 1 1v6.5M6 5.25h1.5M6 7.75h1.5M6 10.25h1.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    person: '<circle cx="8" cy="5.25" r="2.75" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.75 13.5c.6-2.5 2.7-3.75 5.25-3.75s4.65 1.25 5.25 3.75" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    plus: '<path d="M8 3.25v9.5M3.25 8h9.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>'
  };

  function brandMark(size) {
    var ns = 'http://www.w3.org/2000/svg';
    var el = document.createElementNS(ns, 'svg');
    el.setAttribute('width', size);
    el.setAttribute('height', size);
    el.setAttribute('viewBox', '200 200 624 624');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<path fill="var(--fg-hi)" d="M200 200h260v624H200zM538 200h286v260H538zM538 538h286v286H538z"/>';
    return el;
  }

  function button(label, opts) {
    opts = opts || {};
    var cls = 'btn' + (opts.primary ? ' btn--primary' : '') + (opts.quiet ? ' btn--quiet' : '') +
      (opts.small ? ' btn--sm' : '') + (opts.block ? ' btn--block' : '') + (opts.cls ? ' ' + opts.cls : '');
    var el = h('button', {
      type: opts.submit ? 'submit' : 'button',
      'class': cls,
      'aria-busy': opts.busy ? 'true' : null,
      'aria-label': opts.label || null,
      id: opts.id || null,
      onclick: opts.busy ? null : opts.onclick
    }, opts.icon ? svg(ICON[opts.icon]) : null, label, opts.external ? svg(ICON.external, 14) : null);
    return el;
  }

  function pill(text, tone) {
    return h('span.pill.pill--' + tone, text);
  }

  /* the views of the page: one of them at a time ------------------ */

  function viewSignIn() {
    var notice = state.notice;
    var invite = state.tab === 'referral';
    var connect = state.connect.lead;
    var buying = purchase();
    var what = buying && A.PRODUCT_NAMES[buying.product];
    var inviteBanner = ENT ? ENT.inviteCardView(false) : null;
    return h('section.signin', { 'aria-labelledby': 'signin-title' },
      inviteBanner ? h('div', { style: 'width:min(440px,100%)' }, inviteBanner) : null,
      h('div.signin__card' + (invite ? '.signin__card--invite' : ''),
        h('div.signin__mark', brandMark(36)),
        h('h1.signin__title#signin-title', { tabindex: '-1' }, t(buying ? 'signin_title_buy' : invite ? 'rf_signin_title' : 'signin_title')),
        what ? h('p.signin__what', what[lang()]) : null,
        h('p.signin__lede', t(buying ? 'signin_lede_buy' : invite ? 'rf_signin_lede' : connect ? 'signin_lede_connect' : state.phone ? 'signin_lede_phone' : 'signin_lede')),
        notice ? h('div.notice.notice--' + notice.tone, { role: notice.tone === 'error' ? 'alert' : 'status' }, h('p', t(notice.key))) : null,
        state.view === 'signingin'
          ? h('p.signin__wait', { role: 'status' }, h('span.spinner', { 'aria-hidden': 'true' }), t('signing_in'))
          : [
            SI.buttons(),
            ENT ? ENT.ssoSignInView() : null
          ],
        h('p.signin__fine', t('signin_fine'), ' ', h('a', { href: '../privacy.html' }, t('signin_privacy')), '.')
      ),
      h('ul.signin__more',
        h('li', t('signin_new'))
      )
    );
  }

  // The iPhone app asks, and the account was signed in here already.
  function viewPhoneAsk() {
    var acct = state.summary.account || {};
    var name = acct.display_name || acct.email || '';
    return h('section.signin', { 'aria-labelledby': 'phone-ask-title' },
      h('div.signin__card',
        h('div.signin__mark', brandMark(36)),
        h('h1.signin__title#phone-ask-title', { tabindex: '-1' }, t('phone_ask')),
        h('p.signin__lede', t('phone_ask_as', { name: name })),
        button(t('phone_ask_go', { name: name }), { primary: true, block: true, cls: 'btn--lg', onclick: function () { state.phoneAsked = true; toPhone(); } }),
        h('p.signin__fine', t('phone_ask_not'))));
  }

  // Signed in, and on the way back to the phone's app.
  function viewPhone() {
    var url = state.phone && state.phone.url;
    return h('section.signin',
      h('div.signin__card.signin__card--wait',
        h('div.signin__mark', brandMark(36)),
        h('p.signin__wait', { role: 'status' }, h('span.spinner', { 'aria-hidden': 'true' }), t('phone_back')),
        url ? h('a.btn.btn--block', { href: url }, t('phone_open')) : null));
  }

  // The address a computer without a browser shows: which one asks, its
  // system, where from, and one button. Anybody can send such a link: it
  // links nothing by being opened, and what tells a stranger's computer is
  // said before the button.
  function viewAsk() {
    var c = state.connect;
    var who = c.computer || {};
    // Whole on its line: build-01 is not two words.
    var name = (who.name || '').replace(/-/g, '\u2011');
    var acct = state.summary.account || {};
    var over = c.phase === 'idle' && c.error;
    var card;
    if (c.phase === 'asking' || c.phase === 'connecting') {
      var busy = c.phase === 'connecting';
      var from = who.from;
      card = [
        h('div.signin__mark', svg(ICON.computer, 28)),
        h('h1.signin__title#ask-title', { tabindex: '-1' }, t('connect_asks_title', { name: name })),
        h('ul.asks',
          h('li', osName(who.os)),
          h('li' + (from && !from.here ? '.asks__away' : ''), !from ? t('connect_from_unknown') : from.here ? t('connect_from_here') : t('connect_from', { address: from.address })),
          h('li', t('connect_as', { name: acct.display_name || acct.email || '' }))),
        h('p.signin__lede', t('connect_asks_text')),
        button(t('connect_go'), { primary: true, block: true, cls: 'btn--lg', id: 'connect-go', busy: busy, onclick: connectGo }),
        button(t('connect_refuse'), { quiet: true, block: true, onclick: busy ? null : connectRefuse }),
        h('p.signin__fine', t('connect_code', { code: showCode(c.code) }))
      ];
    } else if (c.phase === 'done' || c.phase === 'refused' || over) {
      var done = c.phase === 'done';
      card = [
        h('div.signin__mark' + (done ? '.signin__mark--ok' : ''), svg(done ? ICON.check : ICON.computer, 28)),
        h('h1.signin__title#ask-title', { tabindex: '-1' }, over ? t('connect_over') : done ? t('connect_done_title', { name: name }) : t('connect_refused_title')),
        h('p.signin__lede', { role: over ? 'alert' : 'status' }, over ? t(c.error) : done ? t('connect_done_text') : t('connect_refused_text', { name: name })),
        button(t('connect_see'), { block: true, onclick: connectAgain })
      ];
    } else {
      card = h('p.signin__wait', { role: 'status' }, h('span.spinner', { 'aria-hidden': 'true' }), t('connect_looking'));
    }
    return h('section.signin', { 'aria-labelledby': 'ask-title' }, h('div.signin__card', card));
  }

  function viewDown() {
    return h('section.signin', { 'aria-labelledby': 'down-title' },
      h('div.signin__card',
        h('div.signin__mark.signin__mark--down', svg(ICON.offline, 28)),
        h('h1.signin__title#down-title', { tabindex: '-1' }, t('down_title')),
        h('p.signin__lede', t('down_text')),
        button(t('retry'), { primary: true, block: true, busy: state.busy.retry, onclick: function () {
          state.busy.retry = true;
          render();
          load().then(function () { delete state.busy.retry; render(); });
        } })
      )
    );
  }

  // The owner suspended the account (403 account_suspended): nothing to
  // draw but what to do, and the way out.
  function viewSuspended() {
    return h('section.signin', { 'aria-labelledby': 'susp-title' },
      h('div.signin__card',
        h('div.signin__mark.signin__mark--down', svg(ICON.pause, 28)),
        h('h1.signin__title#susp-title', { tabindex: '-1' }, t('suspended_title')),
        h('p.signin__lede', t('suspended_text')),
        h('a.btn.btn--primary.btn--block.btn--lg', { href: 'mailto:contact@hangarai.dev' }, t('suspended_write')),
        button(t('sign_out'), { block: true, busy: state.busy.signout, onclick: signOut })
      )
    );
  }

  // The sign-in card's frame, while the page learns whether it is needed.
  function viewWait() {
    return h('section.signin', { 'aria-busy': 'true' },
      h('div.signin__card.signin__card--wait',
        h('div.signin__mark', brandMark(36)),
        h('p.signin__wait', { role: 'status' }, h('span.spinner', { 'aria-hidden': 'true' }), t('loading'))
      )
    );
  }

  // The app's shape, drawn in lines while the account comes in: the
  // sidebar, the page's title and the panels of the tab asked for, so
  // that nothing moves when they arrive.
  function viewLoading() {
    function bone(cls) { return h('div.bone' + (cls ? '.' + cls : '')); }
    var body;
    if (state.tab === 'referral' && RF) {
      body = h('div.rf.rf--loading', { 'aria-hidden': 'true' },
        h('div.panel.panel--bones.rf-hero--bones', bone('bone--line'), bone('bone--hero'), bone('bone--line'), bone('bone--meter')),
        h('div.rf-row.rf-row--a',
          h('div.panel.panel--bones', bone('bone--line'), bone('bone--row'), bone('bone--row')),
          h('div.panel.panel--bones', bone('bone--line'), bone('bone--big'), bone('bone--line')),
          h('div.panel.panel--bones.rf-funnel', bone('bone--line'), bone('bone--row'), bone('bone--row'))));
    } else if (state.tab === 'computers') {
      body = h('div.acct-stack', { 'aria-hidden': 'true' },
        h('div.panel.panel--bones', bone('bone--line'), bone('bone--row'), bone('bone--row')),
        h('div.panel.panel--bones', bone('bone--line'), bone('bone--row')));
    } else {
      body = h('div.lic-grid', { 'aria-hidden': 'true' },
        h('div.lic-grid__a', h('div.panel.panel--bones.lic', bone('bone--line'), bone('bone--title'), bone('bone--line'), bone('bone--line'))),
        h('div.panel.panel--bones.credits', bone('bone--line'), bone('bone--big'), bone('bone--line'), bone('bone--line')),
        h('div.panel.panel--bones.history', bone('bone--line'), bone('bone--row'), bone('bone--row'), bone('bone--row')));
    }
    return h('div.acct-app.acct-app--loading', { 'aria-busy': 'true' },
      h('div.acct-side', { 'aria-hidden': 'true' },
        h('div.acct-side__in',
          h('div.acct-who', h('div.bone.bone--avatar'), h('div.bone-stack', bone('bone--name'), bone('bone--mail'))),
          h('div.acct-nav.acct-nav--bones', bone('bone--nav'), bone('bone--nav'), bone('bone--nav')))),
      h('div.acct-main',
        h('div.acct-page',
          h('p.sr-only', { role: 'status' }, t('loading')),
          h('div.acct-page__head', { 'aria-hidden': 'true' }, h('div.bone-stack', bone('bone--title'), bone('bone--line'))),
          body))
    );
  }

  // The app: the sidebar (who is signed in, the sections, the invoices,
  // signing out) and the tab's page beside it. On a phone the sidebar
  // becomes a row with the name and a tab bar that stays under the bar.
  function viewReady() {
    var s = state.summary;
    return h('div.acct-app',
      sidebar(s),
      h('div.acct-main', h('div.acct-page.acct-page--' + pageTab(), pageBody(s)))
    );
  }

  function pageTab() {
    if (state.tab === 'organization' && !ENT) return 'plan';
    return state.tab === 'referral' && !RF ? 'plan' : state.tab;
  }

  function pageBody(s) {
    var tab = pageTab();
    var inviteBanner = ENT ? ENT.inviteCardView(true) : null;
    var titleKey = tab === 'organization' ? 'nav_org' : tab === 'referral' ? 'tab_referral' : tab === 'computers' ? 'computers' : tab === 'account' ? 'si_nav' : 'nav_plan';
    var head = h('header.acct-page__head',
      h('h1.acct-page__title#acct-title', { tabindex: '-1' }, t(titleKey)),
      h('p.acct-page__lede', t(tab === 'account' ? 'si_lede' : 'page_' + tab)));
    if (tab === 'organization') return [head, inviteBanner, ENT.view()];
    if (tab === 'referral') return [head, inviteBanner, RF.view()];
    if (tab === 'account') return [head, inviteBanner, SI.view(s)];
    if (tab === 'computers') {
      return [head, inviteBanner, h('div.acct-stack',
        computersPanel(s), phonesPanel(s), connectPanel(), downloadsPanel())];
    }
    // Wide, the plan with an old key to type, its credits and their
    // history side by side; narrower, the plan over the two others; on a
    // phone, one column.
    return [head, inviteBanner,
      h('div.lic-grid',
        h('div.lic-grid__a', planPanel(s), keyPanel(s)),
        creditsPanel(s),
        historyPanel())];
  }

  // A link to another tab of the page: the hash says which, and the
  // browser's back button goes between them.
  function goTab(ev, tab) {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
    ev.preventDefault();
    if (tab === state.tab) return;
    history.pushState(null, '', location.pathname + location.search + '#' + tab);
    showTab(tab);
  }

  function showTab(tab) {
    if (tab === state.tab) return;
    state.tab = tab;
    if (tab === 'referral' && RF && state.view === 'ready') RF.load({ quiet: true });
    if (tab === 'organization' && ENT && state.view === 'ready') ENT.load({ quiet: true });
    render();
    // Another tab starts at its top, under the bar (and on a phone the
    // tab bar): never in the middle of a page that was not there.
    var main = document.querySelector('.acct-main');
    var bar = document.querySelector('.bar');
    var nav = document.querySelector('.acct-nav');
    if (!main) return;
    var over = (bar ? bar.offsetHeight : 0) +
      (nav && getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0);
    var top = main.getBoundingClientRect().top + window.scrollY - over;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  }

  function sidebar(s) {
    var a = s.account;
    var name = a.display_name || a.email || t('signin_title');
    return h('div.acct-side',
      h('div.acct-side__in',
        h('div.acct-who',
          avatarOf(a),
          h('div.acct-who__text',
            h('p.acct-who__name#acct-name', { title: name }, name),
            a.email ? h('p.acct-who__mail', { title: a.email }, a.email) : null)),
        h('nav.acct-nav', { 'aria-label': t('tabs_label') },
          navTab('plan', ICON.plan, 'nav_plan', 'nav_plan_short'),
          ENT ? navTab('organization', ICON.org, 'nav_org', 'nav_org_short',
            (s.organizations && s.organizations.length) ? h('span.acct-nav__count', { 'aria-hidden': 'true' }, String(s.organizations.length)) : null) : null,
          RF ? navTab('referral', ICON.gift, 'tab_referral', 'nav_referral',
            h('span.acct-nav__rate', { 'aria-hidden': 'true' }, '30 %')) : null,
          // (No count: a computer is never one of so many.)
          navTab('computers', ICON.computer, 'computers', 'nav_computers'),
          navTab('account', ICON.person, 'si_nav', 'si_nav_short'),
          // Invoices and the subscription live at Stripe, the merchant of
          // record: this one leaves the page, and says so.
          s.billing && s.billing.portal ? [
            h('span.acct-nav__sep', { 'aria-hidden': 'true' }),
            h('button.acct-nav__item.acct-nav__item--ext#nav-billing', {
              type: 'button',
              'aria-busy': state.busy.portal ? 'true' : null,
              onclick: state.busy.portal ? null : function () { openPortal({ side: true }); }
            },
              svg(ICON.receipt),
              navLabel('nav_billing', 'nav_billing_short'),
              h('span.sr-only', ' ' + t('nav_billing_where')),
              h('span.acct-nav__ext', svg(ICON.external, 13)))
          ] : null),
        h('div.acct-side__foot',
          h('button.acct-nav__item.acct-nav__item--out#nav-signout', {
            type: 'button',
            'aria-busy': state.busy.signout ? 'true' : null,
            onclick: state.busy.signout ? null : signOut
          }, svg(ICON.signout), h('span.acct-nav__label', t('sign_out'))))
      )
    );
  }

  // The sidebar's long name; the phone's tab bar, the short one.
  function navLabel(long, short) {
    return [h('span.acct-nav__label', t(long)), h('span.acct-nav__short', t(short))];
  }

  function navTab(tab, icon, long, short, extra) {
    return h('a.acct-nav__item', {
      href: '#' + tab, id: 'tab-' + tab,
      'aria-current': state.tab === tab ? 'page' : null,
      onclick: function (ev) { goTab(ev, tab); }
    }, svg(icon), navLabel(long, short), extra);
  }

  var avatarCache = { key: null, el: null };

  function initialsOf(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (word) {
      return Array.from(word)[0];
    }).join('').toUpperCase();
  }

  function avatarOf(a) {
    var url = a.avatar_url && /^https:\/\//.test(a.avatar_url) ? a.avatar_url : null;
    var initials = initialsOf(a.display_name || a.email);
    var key = url || 'initials:' + initials;
    if (avatarCache.key !== key) {
      avatarCache.key = key;
      avatarCache.el = url
        ? h('img.avatar', { src: url, alt: '', width: 40, height: 40, referrerpolicy: 'no-referrer', decoding: 'async' })
        : h('span.avatar.avatar--initials', { 'aria-hidden': 'true' }, initials);
      if (url) {
        avatarCache.el.addEventListener('error', function () {
          avatarCache.key = 'initials:' + initials;
          var fallback = h('span.avatar.avatar--initials', { 'aria-hidden': 'true' }, initials);
          if (avatarCache.el.parentNode) avatarCache.el.parentNode.replaceChild(fallback, avatarCache.el);
          avatarCache.el = fallback;
        });
      }
    }
    return avatarCache.el;
  }

  function planOf(s, product) {
    return (s.plans || []).filter(function (p) { return p.product === product; })[0] || null;
  }

  // What the account is on, in words: a name, a pill and a sentence, from
  // its plan, its subscription and its trial. `offers` says what the panel
  // sells under it, if anything.
  function situation(s) {
    var plan = s.plan;
    var sub = s.subscription;
    // The card was refused and the subscription is still there, whatever the
    // plan is meanwhile: the card is updated, and nothing is on sale.
    if (sub && sub.status === 'past_due' && plan !== 'enterprise' && plan !== 'lifetime') {
      return { id: 'due', name: t('plan_refused'), chip: STR.en['plan_' + sub.product] ? t('plan_' + sub.product) : null,
        pill: pill(t('st_past_due'), 'waiting'), text: t(plan === 'free' ? 'past_due_free' : 'past_due_text'), sub: true, due: true };
    }
    if (plan === 'trial') {
      var end = s.until || (s.trial && s.trial.ends_at) || Date.now();
      var left = daysUntil(end);
      return {
        id: 'trial', name: t('plan_trial'), pill: pill(t('st_trial'), 'yours'),
        text: left === 0 ? t('trial_today') : t(left === 1 ? 'trial_left_one' : 'trial_left', { n: left, date: date(end) }),
        trial: Math.min(14, Math.max(1, 14 - left + 1)), offers: 'offers_trial'
      };
    }
    if (plan === 'free') {
      return { id: 'free', name: t('plan_free'), pill: pill(t('st_free'), 'muted'), text: t('free_text'),
        offers: 'offers_free', lede: 'offers_free_lede' };
    }
    if (plan === 'enterprise') {
      var ao = s.active_org || {};
      var modeChip = ao.credits_mode === 'pooled' ? t('plan_enterprise_pooled') : t('plan_enterprise_sw');
      return {
        id: 'enterprise',
        name: t('plan_enterprise'),
        chip: modeChip,
        pill: pill(t('st_active'), 'ok'),
        text: t('plan_enterprise_seat', { org: ao.org_name || 'Organization', role: t('role_' + (ao.role || 'member')) }),
        enterprise: true
      };
    }
    if (plan === 'lifetime') {
      return { id: 'lifetime', name: t('plan_lifetime'), pill: pill(t('st_active'), 'ok'), text: t('lifetime_text') };
    }
    if (plan === 'pro' || plan === 'max') {
      var status = sub && sub.status;
      var product = sub && sub.product;
      var info = product && planOf(s, product);
      var perPrice = info ? t(info.interval === 'year' ? 'per_year' : 'per_month', { price: price(info.price) }) : null;
      var out = { id: plan, name: t('plan_' + plan), chip: product && STR.en['plan_' + product] ? t('plan_' + product) : null, sub: true };
      if (status === 'canceling') {
        return Object.assign(out, { pill: pill(t('st_canceling'), 'waiting'), text: t('canceling_text', { date: date((sub && sub.ends_at) || s.until || Date.now()) }) });
      }
      return Object.assign(out, {
        pill: pill(t('st_active'), 'ok'),
        text: [sub && sub.renews_at ? t('renews', { date: date(sub.renews_at) }) : null, perPrice].filter(Boolean).join(' · ')
      });
    }
    // None: a subscription that ended, a trial that ended, or an account
    // that never opened the app.
    if (sub && sub.status === 'ended') {
      return { id: 'ended', name: t('plan_ended'), pill: pill(t('st_ended'), 'muted'),
        text: t('ended_text', { date: date(sub.ends_at || Date.now()) }), offers: 'offers_ended' };
    }
    if (s.trial && s.trial.ends_at && !s.trial.available) {
      return { id: 'trial_ended', name: t('plan_ended'), pill: pill(t('st_ended'), 'muted'),
        text: [t('trial_ended', { date: date(s.trial.ends_at) }),
          s.trial.data_until > Date.now() ? t('trial_data', { date: date(s.trial.data_until) }) : null].filter(Boolean).join(' '),
        offers: 'offers_trial' };
    }
    // Its sign-in, its mailbox or its computers had a trial already: the app
    // would refuse another, so none is promised.
    if (s.trial && !s.trial.available) {
      return { id: 'trial_used', name: t('plan_none'), pill: pill(t('st_none'), 'muted'), text: t('used_text'),
        offers: 'offers_none' };
    }
    return { id: 'none', name: t('plan_none'), pill: pill(t('st_none'), 'muted'), text: t('none_text'),
      offers: 'offers_none', lede: 'offers_none_lede' };
  }

  function planPanel(s) {
    var st = situation(s);
    var portal = s.billing && s.billing.portal;
    var actions = [];
    if (st.enterprise && ENT) {
      actions.push(button(t('plan_enterprise_open'), {
        primary: true, onclick: function (ev) { goTab(ev, 'organization'); }
      }));
    }
    if (st.sub && portal) {
      actions.push(button(st.due ? t('update_card') : t('manage'), {
        primary: !!st.due, busy: state.busy.portal, external: true, onclick: openPortal
      }));
    }
    if (portal && !st.due) actions.push(button(t('invoices'), { busy: state.busy.portal && !st.sub, external: true, onclick: openPortal }));

    var offers = null;
    if (st.offers) offers = offersBlock(s, st.offers, st.lede);
    else if (st.id === 'pro' && portal && s.subscription && s.subscription.status !== 'canceling') offers = upgradeBlock(s);

    return h('section.panel.lic.lic--' + st.id, { 'aria-labelledby': 'plan-title' },
      h('div.lic__top',
        h('div.lic__main',
          h('p.panel__eyebrow', t('plan')),
          h('h2.lic__name#plan-title', { tabindex: '-1' }, st.name, st.chip ? h('span.chip', st.chip) : null),
          h('p.lic__status', st.pill, h('span', st.text))
        ),
        actions.length ? h('div.lic__actions', actions) : null
      ),
      st.trial ? trialBar(st.trial) : null,
      state.flash ? h('div.notice.notice--error#flash', { role: 'alert', tabindex: '-1' }, h('p', t(state.flash))) : null,
      offers,
      h('p.lic__more', h('a', { href: '#computers', onclick: function (ev) { goTab(ev, 'computers'); } },
        t('plan_computers'), ' ', h('span', { 'aria-hidden': 'true' }, '→')))
    );
  }

  function trialBar(day) {
    var pct = Math.round(day / 14 * 100);
    return h('div.trial',
      h('div.trial__bar', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + pct + '%' })),
      h('p.trial__label', t('trial_day', { n: day }))
    );
  }

  // What a year saves on twelve months of the same plan.
  function yearSaving(s, tier) {
    var month = planOf(s, tier + '_monthly');
    var year = planOf(s, tier + '_yearly');
    return month && year && month.price.currency === year.price.currency && month.price.amount * 12 > year.price.amount
      ? { amount: month.price.amount * 12 - year.price.amount, currency: year.price.currency } : null;
  }

  // Pro and Max, by the month and by the year: what the server has on
  // sale, two by two. A product this site no longer sells (Lifetime,
  // from a server before 3.0) is left out.
  function offersBlock(s, titleKey, ledeKey) {
    var plans = (s.plans || []).filter(function (p) {
      return A.PRODUCTS.indexOf(p.product) >= 0 && (p.interval === 'month' || p.interval === 'year');
    });
    var tiles = plans.map(function (p) {
      var tier = /^max_/.test(p.product) ? 'max' : 'pro';
      var per = p.interval === 'year' ? t('offer_year') : t('offer_month');
      var saving = p.interval === 'year' ? yearSaving(s, tier) : null;
      var credits = p.credits_per_month || (tier === 'max' ? 10000 : 3000);
      return h('button.offer' + (p.product === 'pro_yearly' ? '.offer--accent' : ''), {
        type: 'button',
        'aria-busy': state.busy['buy:' + p.product] ? 'true' : null,
        onclick: function () { buy(p.product); }
      },
        h('span.offer__name', STR.en['offer_' + p.product] ? t('offer_' + p.product) : p.product),
        h('span.offer__price', h('b', price(p.price)), ' ', per),
        h('span.offer__what', t('offer_credits', { n: num(credits) })),
        saving ? h('span.offer__extra', t('offer_save', { price: price(saving) })) : null
      );
    });
    return h('div.offers',
      titleKey ? h('h3.offers__title', t(titleKey)) : null,
      ledeKey ? h('p.offers__lede', t(ledeKey)) : null,
      // Nothing on sale (the server has no payment provider configured, or
      // none of its prices): say so, rather than draw nothing.
      tiles.length ? h('div.offers__tiles', tiles) : h('p.offers__none', { role: 'status' }, t('err_billing_unavailable')),
      tiles.length ? h('p.offers__fine', t('offers_fine')) : null
    );
  }

  // A Pro subscriber: Max, one step away. The plan is changed in Stripe's
  // customer portal (the same subscription, prorated), never by a second
  // checkout, which the server refuses (already_subscribed).
  function upgradeBlock(s) {
    var month = planOf(s, 'max_monthly');
    var year = planOf(s, 'max_yearly');
    if (!month || !year) return null;
    var mine = planOf(s, s.subscription && s.subscription.product);
    var allowance = s.credits && s.credits.allowance;
    return h('div.offers.upgrade',
      h('div.upgrade__text',
        h('h3.offers__title', t('upgrade_title')),
        h('p.offers__lede', t('upgrade_lede', {
          n: num(month.credits_per_month || 10000),
          m: num((mine && mine.credits_per_month) || (allowance && allowance.total) || 3000),
          k: num(month.build_machines || 5),
          month: price(month.price),
          year: price(year.price)
        }))),
      button(t('upgrade'), { primary: true, busy: state.busy.portal, external: true, cls: 'upgrade__btn', onclick: openPortal })
    );
  }

  function creditsPanel(s) {
    var c = s.credits || { allowance: null, purchased_left: 0, spent_this_period: [] };
    var a = c.allowance;
    var total = (a ? a.left : 0) + (c.purchased_left || 0);
    var none = s.plan === 'none';
    // What a credit buys, from a hosted feature's rate as the server has
    // it: never a figure of this page's own.
    var rate = rateShown(s.rates);
    var rateLine = null;
    var equiv = null;
    if (rate) {
      var feature = featureName(rate.feature).toLowerCase();
      rateLine = rate.credits_per_unit < 1
        ? t('per_credit', { n: num(1 / rate.credits_per_unit), unit: unitName(rate.unit), feature: feature })
        : t('per_unit', { feature: featureName(rate.feature), n: num(rate.credits_per_unit), unit: unitName(rate.unit) });
      if (rate.unit === 'minute' && total > 0) {
        var minutes = total / rate.credits_per_unit;
        equiv = minutes >= 120
          ? t('equiv_hours', { n: num(approxHours(minutes / 60)), feature: feature })
          : t('equiv_minutes', { n: num(Math.round(minutes)), feature: feature });
      }
    }
    // A pack is bought for the account, whatever its plan: before the app
    // ever ran too.
    var packs = s.packs || [];
    // The biggest spend first; the feature's name ends a tie.
    var spent = (c.spent_this_period || []).slice().sort(function (a, b) {
      return (b.credits - a.credits) || String(a.feature).localeCompare(String(b.feature));
    });

    return h('section.panel.credits', { 'aria-labelledby': 'credits-title' },
      h('div.panel__head',
        h('h2.panel__title#credits-title', t('credits')),
        rateLine ? h('p.panel__aside', rateLine) : null
      ),
      h('p.credits__total', h('span.credits__num', num(total)), h('span.credits__unit', t('credits_left'))),
      equiv ? h('p.credits__equiv', equiv) : null,
      a ? h('div.meter-row',
        h('div.meter-row__label', h('span', s.plan === 'trial' ? t('allowance_trial') : t('allowance')),
          h('span.meter-row__value', t('allowance_left', { left: num(a.left), total: num(a.total) }))),
        h('div.meter', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + (a.total ? Math.round(a.left / a.total * 100) : 0) + '%' })),
        h('p.meter-row__fine', s.plan === 'trial' ? t('trial_until', { date: date(a.resets_at) }) : t('resets', { date: date(a.resets_at) }))
      ) : null,
      h('div.meter-row',
        h('div.meter-row__label', h('span', t('purchased')),
          h('span.meter-row__value', t('purchased_left', { n: num(c.purchased_left || 0) }))),
        h('p.meter-row__fine', none ? t(c.purchased_left > 0 ? 'purchased_ended' : 'purchased_none') : t('purchased_fine'))
      ),
      h('div.spent',
        h('h3.spent__title', t('spent_period')),
        spent.length
          ? h('ul.spent__list', spent.map(function (x) {
            var r = (s.rates || []).filter(function (rr) { return rr.feature === x.feature; })[0];
            var used = unitsOf(r, x.units);
            return h('li', h('span', featureName(x.feature)),
              h('span.spent__n', used ? used + ' · ' : '', num(x.credits) + ' ' + t('credits').toLowerCase()));
          }))
          : h('p.spent__none', t('spent_none'))
      ),
      packs.length ? h('div.packs',
        packs.map(function (p) {
          return button(t('buy_pack', { n: num(p.credits) }) + ' · ' + price(p.price), {
            small: true, busy: state.busy['buy:' + p.product], onclick: function () { buy(p.product); }
          });
        }),
        h('p.packs__fine', t('packs_fine'))
      ) : null,
      paygBlock()
    );
  }

  function paygBlock() {
    var p = payg();
    if (!p) return null;
    var on = !!(p.enabled && p.available);
    var lede = p.price ? t('payg_lede', { price: price(p.price), n: num(p.price.credits) }) : null;
    var limits = p.limits || { presets: [], min: 100, max: 50000 };
    var current = p.limit && p.limit.amount;
    var custom = state.paygCustom || (current && limits.presets.indexOf(current) < 0);
    var body = null;
    if (!p.available) {
      body = h('p.payg__note', t(STR.en['payg_r_' + p.reason] ? 'payg_r_' + p.reason : 'err_payg_unavailable'));
    } else if (!on) {
      body = h('p.payg__note', t(p.setup === 'checkout' ? 'payg_checkout_note' : 'payg_off_note'));
    } else {
      var pct = p.limit && p.limit.amount ? Math.min(100, Math.round((p.spent ? p.spent.amount : 0) / p.limit.amount * 100)) : 0;
      body = [
        h('div.payg__limit',
          h('p.payg__label#payg-limit', t('payg_limit')),
          h('div.chips', { role: 'group', 'aria-labelledby': 'payg-limit' },
            limits.presets.map(function (amount) {
              return h('button.chip-btn', {
                type: 'button', 'aria-pressed': String(!custom && current === amount),
                onclick: function () { state.paygCustom = false; if (current !== amount) setLimit(amount); }
              }, price({ amount: amount, currency: 'EUR' }));
            }),
            h('button.chip-btn', {
              type: 'button', 'aria-pressed': String(!!custom),
              onclick: function () { state.paygCustom = true; after = '#payg-custom'; render(); }
            }, t('payg_other'))
          ),
          custom ? h('form.payg__custom', {
            onsubmit: function (ev) {
              ev.preventDefault();
              var euros = Math.round(parseFloat(document.getElementById('payg-custom').value.replace(',', '.')) * 100);
              if (!(euros >= limits.min && euros <= limits.max)) {
                state.paygError = 'err_bad_request';
                return render();
              }
              setLimit(euros);
            }
          },
            h('label', { 'for': 'payg-custom' }, t('payg_custom', { min: price({ amount: limits.min, currency: 'EUR' }), max: price({ amount: limits.max, currency: 'EUR' }) })),
            h('div.payg__row',
              h('input#payg-custom', {
                type: 'number', inputmode: 'decimal', min: limits.min / 100, max: limits.max / 100, step: 1,
                value: current ? current / 100 : null
              }),
              button(t('payg_set'), { small: true, submit: true, busy: state.busy.payg })
            )
          ) : null
        ),
        h('div.meter-row.payg__use',
          h('div.meter-row__label', h('span', t('payg_used', { spent: price(p.spent || { amount: 0, currency: 'EUR' }), limit: price(p.limit) })),
            p.credits ? h('span.meter-row__value', t('payg_credits', { n: num(p.credits) })) : null),
          h('div.meter', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + pct + '%' })),
          p.resets_at ? h('p.meter-row__fine', t('payg_resets', { date: date(p.resets_at) })) : null
        )
      ];
    }
    return h('div.payg' + (on ? '.is-on' : ''),
      h('div.payg__head',
        h('div.payg__text',
          h('h3.payg__title#payg-title', t('payg_title')),
          lede ? h('p.payg__lede#payg-lede', lede) : null
        ),
        p.available ? h('button.switch#payg-switch', {
          type: 'button', role: 'switch', 'aria-checked': String(on),
          'aria-labelledby': 'payg-title', 'aria-describedby': lede ? 'payg-lede' : null,
          'aria-busy': state.busy.payg || state.busy['buy:payg'] ? 'true' : null,
          onclick: function () { if (!state.busy.payg) togglePayg(); }
        }, h('i')) : null
      ),
      body,
      state.paygError ? h('p.payg__error', { role: 'alert' }, t(state.paygError)) : null
    );
  }

  /* the computers ------------------------------------------------- */

  // What the server calls a computer of HangarAI 3.0 that nothing named.
  var LEGACY_NAME = 'HangarAI 3.0';

  function computerName(c) {
    return c.name || t('computer_unnamed', { hash: c.machine || '' });
  }

  // The account's computers: those signed in (the ones that run HangarAI
  // 3.0 without being signed in yet among them), then, quieter, those
  // signed out. No count, no gap to fill: a computer is just there.
  function computersPanel(s) {
    var all = s.computers || [];
    // The most recently seen first, the id ending a tie; the signed-out ones
    // below, the latest signed out first.
    var live = all.filter(function (c) { return !c.revoked_at; }).sort(function (a, b) {
      return ((b.last_seen_at || 0) - (a.last_seen_at || 0)) || String(a.id).localeCompare(String(b.id));
    });
    var out = all.filter(function (c) { return c.revoked_at; }).sort(function (a, b) {
      return (b.revoked_at - a.revoked_at) || String(a.id).localeCompare(String(b.id));
    });
    return h('section.panel.machines', { 'aria-labelledby': 'computers-title' },
      h('div.panel__head',
        h('h2.panel__title#computers-title', { tabindex: '-1' }, t('computers_title') + (live.length ? ' · ' + num(live.length) : ''))
      ),
      live.length
        ? h('ul.machines__list', live.map(liveRow))
        : h('div.empty',
          h('span.empty__icon', svg(ICON.computer, 20)),
          h('p.empty__title', t('computers_empty_title')),
          h('p.empty__text', t('computers_empty'))),
      live.length ? h('p.panel__fine', t('computers_fine')) : null,
      out.length ? h('div.machines__out',
        h('h3.machines__out-title', t('computers_out') + ' · ' + num(out.length)),
        h('ul.machines__list.machines__list--out', out.map(outRow))) : null
    );
  }

  function liveRow(c) {
    var name = computerName(c);
    var editing = state.rename && state.rename.id === c.id;
    var seenAt = c.last_seen_at ? t('seen', { when: ago(c.last_seen_at) }) : null;
    // A computer of HangarAI 3.0 that no device of the account ever named
    // is called by what it is, with the start of its hash to tell it from
    // another.
    var unnamed = c.legacy && c.name === LEGACY_NAME;
    // Every card reads « name · state »: a 3.0 computer nobody named is
    // titled by its system when known, else by its hash.
    var title = unnamed ? (osName(c.os) || t('computer_unnamed', { hash: c.machine || '' })) : name;
    return h('li.machine' + (c.legacy ? '.machine--legacy' : ''), { 'data-computer': c.id },
      h('span.machine__icon', svg(ICON.computer, 18)),
      h('div.machine__text',
        editing ? renameForm(c) : h('p.machine__name', title),
        c.legacy ? h('p.machine__state', h('span.machine__tag', { title: t('computer_legacy'), 'aria-label': t('computer_legacy') }, t('computer_legacy_short'))) : null,
        h('p.machine__meta', [unnamed && osName(c.os) ? null : osName(c.os), c.legacy && c.machine && !(unnamed && !osName(c.os)) ? '#' + c.machine : null, seenAt].filter(Boolean).join(' · ')),
        c.legacy ? null : h('p.machine__meta', t('added', { date: date(c.created_at) }))
      ),
      editing ? null : h('div.machine__acts',
        // A computer of HangarAI 3.0 takes its name when it signs in.
        c.legacy ? null : button(t('rename'), {
          small: true, cls: 'machine__rename', label: t('rename_label', { name: name }),
          onclick: function () { startRename(c); }
        }),
        button(t('sign_out_computer'), {
          small: true, label: t('sign_out_label', { name: title }),
          busy: state.busy['out:' + c.id], onclick: function () { signOutComputer(c); }
        }))
    );
  }

  function renameForm(c) {
    var r = state.rename;
    return h('form.rename', {
      novalidate: true,
      onsubmit: function (ev) { ev.preventDefault(); if (!r.busy) saveRename(c); },
      onkeydown: function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); stopRename(c); } }
    },
      h('label.sr-only', { 'for': 'rename-input' }, t('rename_field')),
      h('div.rename__row',
        h('input#rename-input', {
          type: 'text', name: 'name', value: r.value, maxlength: 100, autocomplete: 'off', spellcheck: 'false',
          'aria-invalid': r.error ? 'true' : null, 'aria-describedby': r.error ? 'rename-error' : null,
          oninput: function (ev) { r.value = ev.target.value; }
        }),
        button(t('rename_save'), { small: true, submit: true, primary: true, busy: r.busy }),
        button(t('cancel'), { small: true, quiet: true, onclick: function () { stopRename(c); } })),
      r.error ? h('p.rename__error#rename-error', { role: 'alert' }, t(r.error)) : null
    );
  }

  function outRow(c) {
    return h('li.machine.machine--out', { 'data-computer': c.id },
      h('span.machine__icon', svg(ICON.computer, 18)),
      h('div.machine__text',
        h('p.machine__name', computerName(c)),
        h('p.machine__meta', [osName(c.os), t('signed_out_on', { date: ago(c.revoked_at) })].filter(Boolean).join(' · '))
      )
    );
  }

  /* the phones ---------------------------------------------------- */

  function phonesPanel(s) {
    // An older account server says nothing of phones.
    if (!s.phones) return null;
    var phones = s.phones;
    return h('section.panel.machines', { 'aria-labelledby': 'phones-title' },
      h('div.panel__head',
        h('h2.panel__title#phones-title', { tabindex: '-1' }, t('phones_title') + (phones.length ? ' · ' + num(phones.length) : ''))),
      phones.length ? h('ul.machines__list', phones.map(phoneRow)) : null,
      h('p.panel__fine', t(phones.length ? 'phones_fine' : 'phones_empty')));
  }

  function phoneRow(p) {
    return h('li.machine', { 'data-phone': p.id },
      h('span.machine__icon', svg(ICON.phone, 18)),
      h('div.machine__text',
        h('p.machine__name', p.name),
        h('p.machine__meta', t('seen', { when: ago(p.last_seen_at) })),
        h('p.machine__meta', t('added', { date: date(p.created_at) }))),
      h('div.machine__acts',
        button(t('sign_out_computer'), {
          small: true, label: t('sign_out_label', { name: p.name }),
          busy: state.busy['phone:' + p.id], onclick: function () { signOutPhone(p); }
        })));
  }

  /* connect a computer -------------------------------------------- */

  // The sign-in of a computer without a browser (`hangar-ai account
  // sign-in`): what it shows is enough (viewAsk). Its code is typed here
  // only from a terminal that can show neither a QR code nor a link.
  function connectPanel() {
    var c = state.connect;
    var parts = t('connect_lede', {}).split('{cmd}');
    var body;
    if (c.phase === 'asking' || c.phase === 'connecting') {
      var who = c.computer || {};
      var busy = c.phase === 'connecting';
      body = h('div.ask', { role: 'group', 'aria-labelledby': 'ask-title' },
        h('span.ask__icon', svg(ICON.computer, 20)),
        h('div.ask__text',
          h('h3.ask__title#ask-title', t('connect_asks_title', { name: who.name })),
          h('p.ask__meta', [osName(who.os), showCode(c.code)].filter(Boolean).join(' · ')),
          who.from ? h('p.ask__fine', who.from.here ? t('connect_from_here') : t('connect_from', { address: who.from.address })) : null,
          h('p.ask__fine', t('connect_asks_text'))),
        h('div.ask__acts',
          button(t('connect_go'), { primary: true, id: 'connect-go', busy: busy, onclick: connectGo }),
          button(t('connect_refuse'), { quiet: true, onclick: busy ? null : connectRefuse })));
    } else if (c.phase === 'done') {
      body = h('div.ask.ask--done', { role: 'status' },
        h('span.ask__icon.ask__icon--ok', svg(ICON.check, 20)),
        h('div.ask__text',
          h('h3.ask__title', t('connect_done_title', { name: (c.computer || {}).name })),
          h('p.ask__fine', t('connect_done_text'))),
        h('div.ask__acts', button(t('connect_another'), { id: 'connect-again', onclick: connectAgain })));
    } else if (c.phase === 'refused') {
      body = h('div.ask.ask--refused', { role: 'status' },
        h('span.ask__icon', svg(ICON.pause, 20)),
        h('div.ask__text',
          h('h3.ask__title', t('connect_refused_title')),
          h('p.ask__fine', t('connect_refused_text', { name: (c.computer || {}).name || '' }))),
        h('div.ask__acts', button(t('connect_another'), { id: 'connect-again', onclick: connectAgain })));
    } else {
      var looking = c.phase === 'looking';
      body = h('details.connect__manual', { open: c.manual || c.error || looking ? true : null, ontoggle: function (ev) { c.manual = ev.target.open; } },
        h('summary', t('connect_manual')), h('form.connect__form', {
        novalidate: true,
        onsubmit: function (ev) {
          ev.preventDefault();
          if (!looking) connectLook(document.getElementById('connect-input').value);
        }
      },
        h('label', { 'for': 'connect-input' }, t('connect_label')),
        h('div.connect__row',
          h('input#connect-input', {
            type: 'text', name: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 12,
            placeholder: 'K7QD-M2XP', value: c.value || null,
            'aria-invalid': c.error ? 'true' : null, 'aria-describedby': c.error ? 'connect-error' : null,
            oninput: function (ev) { c.value = ev.target.value; }
          }),
          button(t('connect_look'), { submit: true, primary: true, busy: looking })),
        c.error ? h('p.connect__error#connect-error', { role: 'alert' }, t(c.error)) : null));
    }
    return h('section.panel.connect', { 'aria-labelledby': 'connect-title' },
      h('div.panel__head', h('h2.panel__title#connect-title', t('connect_title'))),
      h('p.connect__lede', parts[0], h('code', 'hangar-ai account sign-in'), parts[1] || ''),
      body
    );
  }

  /* an old key ---------------------------------------------------- */

  // « Une ancienne clé HANGAR- ? »: one quiet field, there only while the
  // server says a key can still be typed.
  function keyPanel(s) {
    if (!s.can_claim_key) return null;
    var err = state.keyError;
    return h('section.panel.addkey',
      h('details', { open: err || state.busy.key ? true : null },
        h('summary', t('key_title')),
        h('form.addkey__form', {
          novalidate: true,
          onsubmit: function (ev) {
            ev.preventDefault();
            claimKey(document.getElementById('key-input').value.trim());
          }
        },
          h('p.addkey__lede', t('key_lede')),
          h('label', { 'for': 'key-input' }, t('key_label')),
          h('div.addkey__row',
            h('input#key-input', {
              type: 'text', name: 'key', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
              placeholder: 'HANGAR-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX',
              'aria-invalid': err ? 'true' : null, 'aria-describedby': err ? 'key-error' : null,
              value: state.keyValue || null,
              oninput: function (ev) { state.keyValue = ev.target.value; }
            }),
            button(t('key_add'), { submit: true, busy: state.busy.key })
          ),
          err ? h('p.addkey__error#key-error', { role: 'alert' }, t(err)) : null
        )
      )
    );
  }

  /* the history --------------------------------------------------- */

  function historyLabel(e) {
    if (e.type === 'spend') return e.payg ? t('h_payg', { feature: featureName(e.feature) }) : featureName(e.feature);
    if (e.type === 'removal') return e.source === 'refund' ? t('h_refund') : t('h_admin');
    if (e.source === 'allowance') return t('h_allowance');
    if (e.source === 'trial') return t('h_trial');
    if (e.source === 'lifetime') return t('h_lifetime');
    if (e.source === 'gift') return t('h_gift');
    if (e.source === 'referral') return t('h_referral');
    if (e.source === 'purchase') {
      var n = /^credits_(\d+)$/.exec(e.product || '');
      return n ? t('h_purchase', { n: num(+n[1]) }) : t('h_purchase_any');
    }
    return e.source || e.type;
  }

  // A ledger line's month: the spend's own day when it has one (its `at` is
  // the day's latest debit), else the moment.
  function ledgerMs(e) {
    return e.day ? Date.parse(e.day + 'T12:00:00Z') : e.at;
  }

  function monthKey(e) {
    var d = new Date(ledgerMs(e));
    return d.getFullYear() * 12 + d.getMonth();
  }

  function monthLabel(e) {
    var d = new Date(ledgerMs(e));
    var text = new Intl.DateTimeFormat(lang(), { month: 'long', year: 'numeric' }).format(d);
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function historyPanel() {
    var hist = state.history || { entries: [], loading: true };
    var rates = (state.summary.rates || []);
    var body;
    if (!hist.done && hist.loading) {
      body = h('div.ledger-wait', { role: 'status' }, h('span.spinner', { 'aria-hidden': 'true' }), h('span.sr-only', t('loading')));
    } else if (hist.error && !hist.entries.length) {
      body = h('div.notice.notice--error', { role: 'alert' }, h('p', t('history_error')),
        h('p', button(t('retry'), { small: true, onclick: function () { loadHistory(true); } })));
    } else if (!hist.entries.length) {
      body = h('p.ledger-empty', t('history_empty'));
    } else {
      body = h('table.ledger',
        h('caption.sr-only', t('history_caption')),
        h('thead', h('tr', h('th', { scope: 'col' }, t('col_date')), h('th', { scope: 'col' }, t('col_what')), h('th.num', { scope: 'col' }, t('col_credits')))),
        h('tbody', hist.entries.map(function (e, i) {
          var month = monthKey(e);
          var head = i === 0 || monthKey(hist.entries[i - 1]) !== month
            ? h('tr.ledger__month', h('th', { scope: 'colgroup', colspan: '3' }, monthLabel(e))) : null;
          var r = e.type === 'spend' ? rates.filter(function (rr) { return rr.feature === e.feature; })[0] : null;
          var used = unitsOf(r, e.units);
          var sign = e.credits > 0 ? '+' : e.credits < 0 ? '−' : '';
          var line = h('tr' + (e.credits > 0 ? '.is-grant' : ''), { id: 'ledger-row-' + i, tabindex: '-1' },
            h('td.ledger__date', h('time', { datetime: new Date(e.at).toISOString() }, shortDate(e.day ? Date.parse(e.day + 'T12:00:00Z') : e.at))),
            h('td.ledger__what', historyLabel(e), used ? h('span.ledger__units', used) : null),
            h('td.num.ledger__credits', sign + num(Math.abs(e.credits)))
          );
          return head ? [head, line] : line;
        }).reduce(function (all, x) { return all.concat(x); }, []))
      );
    }
    return h('section.panel.history', { 'aria-labelledby': 'history-title' },
      h('div.panel__head', h('h2.panel__title#history-title', t('history') + (hist.entries.length ? ' · ' + num(hist.entries.length) + (hist.next ? '+' : '') : ''))),
      body,
      hist.next ? h('div.ledger-more', button(t('history_more'), { small: true, busy: hist.loading, onclick: function () { loadHistory(false); } })) : null,
      hist.error && hist.entries.length ? h('p.panel__fine', { role: 'alert' }, t('history_error')) : null
    );
  }

  function downloadsPanel() {
    var d = state.downloads;
    var you = detectOs();
    return h('section.panel.downloads', { 'aria-labelledby': 'downloads-title' },
      h('div.panel__head',
        h('h2.panel__title#downloads-title', t('downloads')),
        d && d.version ? h('p.panel__aside', t('version', { v: d.version })) : null
      ),
      !d
        ? h('ul.dl', { 'aria-hidden': 'true' }, [0, 1, 2].map(function () {
          return h('li.dl__item.dl__item--bone', h('div.bone.bone--line'), h('div.bone.bone--btn'));
        }))
        : d.plats.length
        ? h('ul.dl', d.plats.map(function (p) {
          return h('li.dl__item' + (p.os === you ? '.is-you' : ''),
            h('p.dl__os', p.name, p.os === you ? h('span.plat__you', t('this_computer')) : null),
            h('a.btn.btn--sm' + (p.os === you ? '.btn--primary' : ''), { href: p.href },
              t('dl_get', { ext: '' }).trim(), ' ', h('span.ext', p.label)),
            p.alts.length ? h('p.dl__alts', p.alts.map(function (alt) { return h('a', { href: alt.href }, alt.label); })) : null
          );
        }))
        : h('p.panel__fine', t('downloads_fallback'), ' ', h('a', { href: '../#download' }, t('downloads_link'))),
      d && d.all ? h('p.panel__fine', h('a', { href: d.all }, t('all_files'))) : null
    );
  }

  function detectOs() {
    var ua = navigator.userAgent;
    if (/Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return null;
    return /Mac OS X|Macintosh/.test(ua) ? 'macos' : /Windows/.test(ua) ? 'windows' : /Linux|X11|CrOS/.test(ua) ? 'linux' : null;
  }

  // The downloads are the home page's: its cards are bumped at each
  // release (site/README.md), so this reads them rather than keeping a
  // second copy of every address.
  function readDownloads() {
    return fetch('../', { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var title = doc.getElementById('download-title');
      var version = title && (/(\d+\.\d+(?:\.\d+)?)/.exec(title.textContent) || [])[1];
      var plats = Array.prototype.map.call(doc.querySelectorAll('.plat[data-os]'), function (card) {
        var get = card.querySelector('.plat__get');
        var ext = get && get.querySelector('.ext');
        var label = get ? get.textContent.replace(/\s+/g, ' ').trim() : '';
        return {
          os: card.dataset.os,
          name: (card.querySelector('.plat__os') || {}).textContent || osName(card.dataset.os),
          href: get && get.getAttribute('href'),
          label: ext ? ext.textContent.trim() : label,
          alts: Array.prototype.map.call(card.querySelectorAll('.plat__alts a'), function (a) {
            return { href: a.getAttribute('href'), label: a.textContent.trim() };
          })
        };
      }).filter(function (p) { return p.href && /^https:\/\//.test(p.href); });
      var all = doc.querySelector('.after a[href*="releases/latest"]');
      state.downloads = { version: version, plats: plats, all: all && all.getAttribute('href') };
      render();
    }).catch(function () {
      state.downloads = { version: null, plats: [], all: null };
      render();
    });
  }

  /* the dialog and the toast ------------------------------------- */

  function dialog(o) {
    var dlg = document.getElementById('dlg');
    if (!dlg || typeof dlg.showModal !== 'function') {
      return Promise.resolve(o.cancel ? window.confirm(o.title + '\n\n' + o.text) : (window.alert(o.text), true));
    }
    var back = document.activeElement;
    dlg.textContent = '';
    var confirm = button(o.confirm, { primary: !o.danger, cls: o.danger ? 'btn--danger' : '' });
    var cancel = o.cancel ? button(o.cancel, {}) : null;
    dlg.appendChild(h('div.dlg__body', h('h2.dlg__title#dlg-title', o.title), h('p.dlg__text#dlg-text', o.text)));
    dlg.appendChild(h('div.dlg__actions', cancel, confirm));
    dlg.setAttribute('aria-labelledby', 'dlg-title');
    dlg.setAttribute('aria-describedby', 'dlg-text');
    return new Promise(function (resolve) {
      function close(value) {
        dlg.close();
        resolve(value);
        if (back && document.contains(back)) back.focus();
      }
      confirm.addEventListener('click', function () { close(true); });
      if (cancel) cancel.addEventListener('click', function () { close(false); });
      dlg.oncancel = function (ev) { ev.preventDefault(); close(false); };
      dlg.showModal();
      (cancel || confirm).focus();
    });
  }

  var toastTimer = null;
  var liveTimer = null;
  function toast(text) {
    var el = document.getElementById('toast');
    var live = document.getElementById('live');
    // The toast is for the eyes; the live region, always there, says it.
    if (live) {
      live.textContent = '';
      clearTimeout(liveTimer);
      if (text) liveTimer = setTimeout(function () { live.textContent = text; }, 60);
    }
    if (!el) return;
    el.textContent = text;
    el.hidden = !text;
    clearTimeout(toastTimer);
    if (text) toastTimer = setTimeout(function () { el.hidden = true; }, 5000);
  }

  /* drawing -------------------------------------------------------- */

  function mockBanner() {
    if (!api || !api.mock) return null;
    function pick(label, param, names, current) {
      return h('label', label, ' ',
        h('select', {
          onchange: function (ev) {
            var url = new URL(location.href);
            url.searchParams.set(param, ev.target.value);
            location.assign(url.toString());
          }
        }, names.map(function (name) {
          return h('option', { value: name, selected: name === current ? true : null }, name);
        })));
    }
    return h('div.mock', { role: 'note' },
      h('b', t('mock_label')), h('span', t('mock_text')),
      pick(t('mock_account'), 'as', api.scenarios, api.scenario),
      api.entRoles && state.tab === 'organization' ? pick(t('mem_col_role'), 'role', api.entRoles, api.entRole) : null,
      api.refScenarios && state.tab === 'referral' ? pick(t('tab_referral'), 'ref', api.refScenarios, api.refScenario) : null,
      state.view === 'ready' && state.tab === 'computers' ? h('span.mock__hint', t('mock_hint_connect')) : null,
      state.view === 'ready' && state.tab === 'plan' && state.summary && state.summary.can_claim_key ? h('span.mock__hint', t('mock_hint_key')) : null
    );
  }

  var lastKind = null;
  var lastTab = null;

  function render() {
    var app = document.getElementById('app');
    if (!app) return;
    var view = state.view === 'ready' && state.summary ? (state.connect.lead ? viewAsk() : viewReady())
      : state.view === 'phone' ? viewPhone()
      : state.view === 'phoneask' ? viewPhoneAsk()
      : state.view === 'down' ? viewDown()
        : state.view === 'suspended' ? viewSuspended()
          : state.view === 'loading' ? (seen() ? viewLoading() : viewWait())
            : viewSignIn();
    // Keep the field being typed, and the focus on the button that was
    // pressed when it is drawn again.
    var focused = document.activeElement;
    var focusId = focused && app.contains(focused) && focused.id ? focused.id : null;
    var caret = focusId && focused.tagName === 'INPUT' ? [focused.selectionStart, focused.selectionEnd] : null;
    var kind = state.view === 'loading' ? (seen() ? 'loading' : 'wait')
      : state.view === 'signingin' ? 'signedout' : state.view;
    // A new view rises whole; another tab of the same one, beside the
    // sidebar, which stays put.
    var page = view.querySelector('.acct-page');
    if (kind !== lastKind) view.classList.add('enter');
    else if (kind === 'ready' && state.tab !== lastTab && page) page.classList.add('enter-tab');
    lastKind = kind;
    lastTab = state.tab;
    app.textContent = '';
    var banner = mockBanner();
    if (banner) app.appendChild(banner);
    // The app (the account, and its shape while it loads) takes the
    // page's width; the sign-in and the rest sit in the middle.
    app.appendChild(view.classList.contains('acct-app') ? view : h('div.wrap.acct-wrap', view));
    // On a phone the tab bar scrolls sideways: the tab on screen in view.
    var nav = app.querySelector('.acct-nav');
    var cur = nav && nav.querySelector('[aria-current="page"]');
    if (cur && nav.scrollWidth > nav.clientWidth) {
      var left = cur.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
      if (left < nav.scrollLeft || left + cur.offsetWidth > nav.scrollLeft + nav.clientWidth) {
        nav.scrollLeft = Math.max(0, left - 16);
      }
    }
    var target = after ? app.querySelector(after) : focusId ? document.getElementById(focusId) : null;
    after = null;
    if (target) {
      target.focus({ preventScroll: !!focusId });
      if (caret && target.setSelectionRange) target.setSelectionRange(caret[0], caret[1]);
      if (!focusId && !reduced && target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }
    if (RF && state.view === 'ready' && state.tab === 'referral') RF.after(app.querySelector('.rf'));
  }

  /* ── 5. start ──────────────────────────────────────────────── */

  // What account/referral.js draws "Invite & earn" with: this page's
  // helpers, formats and state.
  var RF = RF_MOD ? RF_MOD.create({
    h: h, t: t, num: num, nbsp: nbsp, date: date, shortDate: shortDate, ago: ago, button: button, initialsOf: initialsOf,
    state: state, render: render, errorKey: errorKey, toast: toast, lang: lang,
    api: function () { return api; },
    reload: function () { return load(); },
    focus: function (selector) { after = selector; },
    announce: function (text) {
      var live = document.getElementById('live');
      if (!live) return;
      live.textContent = '';
      setTimeout(function () { live.textContent = text; }, 60);
    }
  }) : null;

  var SI = SI_MOD.create({
    h: h, t: t, date: date, button: button, dialog: dialog, state: state, render: render, errorKey: errorKey, gone: gone,
    api: function () { return api; },
    load: load, signIn: signIn, savePending: savePendingSignIn,
    focus: function (selector) { after = selector; },
    // The account is gone, and its session with it.
    deleted: function () {
      seen(false);
      state.summary = null;
      state.history = null;
      state.phone = null;
      state.erase = false;
      state.tab = 'plan';
      state.view = 'signedout';
      state.notice = { tone: 'ok', key: 'si_deleted' };
      history.replaceState(null, '', location.pathname + location.search);
      after = '#signin-title';
      SI.ready().then(render);
    }
  });

  var ENT = ENT_MOD ? ENT_MOD.create({
    h: h, t: t, num: num, featureName: featureName, nbsp: nbsp, date: date, shortDate: shortDate, ago: ago, button: button, initialsOf: initialsOf,
    dialog: dialog, state: state, render: render, errorKey: errorKey, toast: toast, lang: lang,
    gone: gone, go: go, cleanUrl: cleanUrl, savePendingSignIn: savePendingSignIn,
    api: function () { return api; },
    reload: function () { return load({ fresh: true }); },
    focus: function (selector) { after = selector; },
    openOrgTab: function () {
      history.pushState(null, '', location.pathname + location.search + '#organization');
      showTab('organization');
    }
  }) : null;

  window.addEventListener('popstate', function () { showTab(tabOf(location.hash)); });
  window.addEventListener('hashchange', function () { showTab(tabOf(location.hash)); });

  function loadMock() {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'mock.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function start() {
    api = MOCK
      ? window.HangarMock.create({
        as: MOCK_ENT && !params.get('as') ? 'enterprise' : params.get('as'),
        role: params.get('role'),
        autoSignIn: MOCK_ENT,
        ref: params.get('ref'),
        slow: params.get('slow') === '1',
        signin: params.get('signin'),
        ways: params.get('ways'),
        keys: params.get('keys')
      })
      : A.create();
    if (Lang) Lang.on(render);
    if (ENT) ENT.initInviteFromUrl();
    readDownloads();

    var code = params.get('code');
    var error = params.get('error');
    var added = params.get('added');
    // Asked at once, beside the account: the card needs them if nobody is
    // signed in, the account's page if somebody is.
    SI.ready();
    if ((code || error || added) && params.get('state') !== null) {
      return finishSignIn(code, params.get('state'), error, added);
    }
    if (params.get('checkout') === 'done') {
      // (A purchase from here lands on this account.)
      cleanUrl(['checkout', 'session']);
      toast(t('thanks'));
      load().then(function () { setTimeout(function () { if (state.view === 'ready') load({ fresh: true }); }, 4000); });
      return;
    }
    load();
  }

  (MOCK ? loadMock() : Promise.resolve()).then(start, function () {
    state.view = 'down';
    render();
  });
})();
