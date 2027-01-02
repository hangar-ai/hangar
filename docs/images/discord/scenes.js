// What each picture shows. `payload` is what the bot sends, as Components V2.
const N = 1798036000; // a moment
const ago = (min) => `<t:${N - min * 60}:R>`;
const at = (min) => `<t:${N - min * 60}:t>`;
const text = (content) => ({ type: 10, content });
const row = (...components) => ({ type: 1, components });
const button = (style, label) => ({ type: 2, style, label });
const menu = (...items) => ({ type: 25, groups: [{ components: items }] });
const section = (content, accessory) => ({ type: 9, components: [text(content)], accessory });
const box = (...components) => ({ type: 17, components });
const line = () => ({ type: 14 });
const gap = () => ({ type: 14, divider: false });
const picture = (...urls) => ({ type: 12, items: urls.map((url) => ({ media: { url } })) });
const fold = (...items) => ({ type: 24, items });
const item = (label, ...components) => ({ label, components });
const says = (who, at, ...components) => ({ who, at, payload: { components } });
const steps = `- A lu cart.rs, checkout.rs et 3 autres fichiers
- A cherché « PaymentIntent »
- A modifié checkout.rs et pay.rs
- A lancé \`npm test\``;

const permission = box(
  text('<@42> **Leo veut lancer une commande**'),
  text('```\nnpm publish --tag next\n```'),
  row(button(1, 'Autoriser'), button(2, 'Refuser'), menu({ label: 'Toujours autoriser ici' }, { label: 'Refuser et dire pourquoi' })),
);

const SCENES = {
  now: N,
  who: {
    me: { name: 'Camille', color: '#7a5af5' },
    bot: { name: 'HangarAI', color: '#2b2f3a', app: true },
    leo: { name: 'Leo', color: '#3f7f6b', app: true },
    ada: { name: 'Ada', color: '#b2623d', app: true },
  },
  channels: { shop: 'boutique', site: 'site-vitrine', app: 'app-mobile', facts: 'factures', blog: 'blog', data: 'analyses' },
  server: [
    { id: 'home', name: 'accueil', topic: 'Tous tes projets, et l’Accueil à qui écrire' },
    { cat: 'Clients' },
    { id: 'shop', name: 'boutique', badge: 1, new: true },
    { id: 'site', name: 'site-vitrine', new: true },
    { cat: 'À moi' },
    { id: 'app', name: 'app-mobile' },
    { id: 'facts', name: 'factures' },
    { id: 'blog', name: 'blog' },
    { id: 'data', name: 'analyses' },
  ],
  scenes: {
    home: {
      channel: 'home',
      items: [
        { pin: true },
        says('bot', '14:20',
          text('## 3 choses t’attendent'),
          box(
            section(`**Publier la version 2 ?**\n-# <#shop> · Leo · ${ago(4)}`, button(5, 'Répondre')),
            line(),
            section(`**Page d’accueil en trois étapes**\n-# <#site> · terminé par Ada · ${ago(9)}`, button(5, 'Voir')),
            line(),
            section(`**Leo s’est arrêté**\n-# <#facts> · limite du compte atteinte`, button(2, 'Relancer')),
          ),
          text('### En cours · 2'),
          section(`<#site>\nBo · Formulaire de contact\nCy · Photos allégées`, menu({ label: 'Voir l’équipe' }, { label: 'Arrêter', style: 2 })),
          section(`<#app>\nLeo · Connexion par lien`, menu({ label: 'Voir l’équipe' }, { label: 'Arrêter', style: 2 })),
          fold(item('Terminé · 12'), item('Au repos · 2')),
          text('-# Écris ici pour parler à l’Accueil, il connaît tous tes projets.'),
        ),
        { who: 'me', at: '14:22', text: 'Où en est la boutique ?' },
        says('leo', '14:22', text('Le paiement en trois étapes est prêt et testé. Il reste une décision pour toi : publier la version 2 maintenant, ou attendre lundi. La question est dans <#shop>.')),
      ],
    },
    menu: {
      channel: 'home',
      items: [
        { pin: true },
        says('bot', '14:31',
          text('## Rien ne t’attend'),
          text('### En cours · 2'),
          section(`<#site>\nBo · Formulaire de contact\nCy · Photos allégées`, menu({ label: 'Voir l’équipe' }, { label: 'Arrêter', style: 2 })),
          section(`<#app>\nLeo · Connexion par lien`, menu({ label: 'Voir l’équipe' }, { label: 'Arrêter', style: 2 })),
          fold({ ...item('Terminé · 13', text(`- **Version 2 publiée**, <#shop> ${ago(6)}\n- **Page d’accueil en trois étapes**, <#site> ${ago(8)}\n- **Paiement en trois étapes**, <#shop> ${ago(41)}\n-# et 10 autres`)), expanded: true }, item('Au repos · 3')),
          text('-# Écris ici pour parler à l’Accueil, il connaît tous tes projets.'),
        ),
      ],
      menu: { nth: 0, groups: [{ items: [{ label: 'Voir l’équipe' }, { label: 'Arrêter', style: 2 }] }] },
    },
    conversation: {
      channel: 'shop',
      items: [
        { who: 'me', at: '13:40', text: 'Le paiement est trop long, on peut le faire en trois étapes ?' },
        says('leo', '13:46',
          text('C’est fait : **panier, adresse, paiement**. L’adresse se remplit toute seule pour un client connu, et le bouton dit toujours le montant.\n\nUn paiement refusé ramène à la carte sans vider le panier.'),
          picture('after'),
          fold({ ...item('12 étapes · 6 min', text(steps)), expanded: true }),
        ),
        { who: 'me', at: '14:02', text: 'Super. Et le montant est calculé où ?' },
        says('leo', '14:02',
          text('Au même endroit pour les trois étapes :\n```rust\npub fn total(cart: &Cart) -> Money {\n    cart.lines.iter().map(Line::price).sum()\n}\n```'),
        ),
      ],
    },
    working: {
      channel: 'shop',
      items: [
        { who: 'me', at: '14:22', text: 'Ajoute Apple Pay' },
        says('leo', '14:22', text(`-# Modifie checkout.rs\n-# Commencé ${ago(4)} · 7 étapes`), row(button(2, 'Lire maintenant'), button(2, 'Arrêter'))),
        { who: 'me', at: '14:25', text: 'Et Google Pay aussi', react: '⏳' },
      ],
    },
    asks: {
      channel: 'shop',
      items: [
        says('leo', '14:10', permission),
        says('leo', '14:12', box(
          text('<@42> **Leo te demande**\n### Quand publier la version 2 ?'),
          text('- **Maintenant** : tout est testé\n- **Lundi matin** : avec l’équipe pour surveiller'),
          row(button(2, 'Maintenant'), button(2, 'Lundi matin'), button(2, 'Autre réponse')),
        )),
        { day: 'Une fois répondu' },
        says('leo', '14:10', text(`-# Autorisé : \`npm publish --tag next\` · ${at(5)}`)),
        { ...says('leo', '14:12', text(`-# Quand publier la version 2 ? **Lundi matin** · ${at(3)}`)), on: true },
      ],
    },
    questions: {
      channel: 'shop',
      items: [says('leo', '14:12', box(
        text('<@42> **Leo a 3 questions**\n1. Quels moyens de paiement ?\n2. Le compte est-il obligatoire ?\n3. Quel nom sur le reçu ?'),
        row(button(1, 'Répondre')),
      ))],
      modal: {
        title: 'Leo a 3 questions',
        components: [
          { type: 18, label: 'Quels moyens de paiement ?', component: { type: 22, options: [{ label: 'Carte', default: true }, { label: 'Apple Pay', default: true }, { label: 'Virement', description: 'Deux jours de plus' }] } },
          { type: 18, label: 'Le compte est-il obligatoire ?', component: { type: 21, options: [{ label: 'Non, on peut acheter sans', default: true }, { label: 'Oui' }] } },
          { type: 18, label: 'Quel nom sur le reçu ?', component: { type: 4, style: 1, required: false, placeholder: 'Ta réponse' } },
        ],
      },
    },
    plan: {
      channel: 'app',
      items: [says('leo', '15:02', box(
        text('<@42> **Leo te propose un plan**'),
        text('### Connexion par lien\nPlus de mot de passe : on reçoit un lien, on touche, on est connecté.\n\n1. Le lien vit quinze minutes et sert une fois\n2. Le mot de passe reste pour ceux qui en ont un\n3. Les anciennes sessions ne sont pas coupées'),
        fold(item('La suite du plan')),
        row(button(1, 'Lancer'), button(2, 'Changer quelque chose')),
      ))],
    },
    delivery: {
      channel: 'site',
      items: [
        says('ada', '14:11', box(
          text('<@42> **Ada a terminé**\n### Page d’accueil en trois étapes\nLa page dit ce que vous faites dès l’ouverture, et le bouton reste visible sur un téléphone.'),
          picture('before', 'after'),
          fold(item('8 fichiers changés')),
          text('-# Tests passés · relu par Finn'),
          row(button(1, 'Fusionner'), button(2, 'Demander un changement')),
        )),
        { day: 'Une fois répondu' },
        says('ada', '14:11', text(`-# Fusionné : **Page d’accueil en trois étapes** · ${at(2)}`)),
      ],
    },
    files: {
      channel: 'site',
      items: [
        { who: 'me', at: '16:20', text: 'Envoie-moi le devis et une image pour le partage' },
        says('leo', '16:24', text('Voilà les deux. Le devis reprend les trois options dont on a parlé, la deuxième est celle que je te conseille.'),
          picture('after'), { type: 13, file: { url: 'attachment://devis-site.pdf' }, size: '184 Ko' }, fold(item('9 étapes · 4 min'))),
      ],
    },
    team: {
      channel: 'site',
      items: [
        { ...says('bot', '14:25',
          text('### L’équipe · 3'),
          section(`**Bo** travaille\nFormulaire de contact`, button(2, 'Suivre')),
          section(`**Cy** travaille\nPhotos allégées`, button(2, 'Suivre')),
          section(`**Leo** suit l’équipe`, button(5, 'Écrire')),
        ), only: true },
      ],
    },
  },
};
