/* ═══════════════════════════════════════════════════════════════
   HangarAI account: the ways to sign in

   The buttons of the sign-in card, one for each provider the account
   server has keys for (GET /v1/auth/ways: Google, Apple, GitHub), and
   the account's own page, #account: the ways that open it, adding one,
   removing one (never the last), and deleting the account.

   Adding a way is a sign-in at its provider that ends here: the page
   comes back with ?added=<ticket>&state=…, and only the page that
   started, signed in to the same account, can finish it. The contract
   is docs/native/portal.md, "The ways to sign in".

   account.js draws it with its own helpers and state (create(ctx)).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ORDER = ['google', 'apple', 'github'];
  var NAMES = { google: 'Google', apple: 'Apple', github: 'GitHub' };
  // The answer is waited for before the card is drawn, but not for ever.
  var PATIENCE = 2500;

  var STR = {
    en: {
      si_with: 'Continue with {name}',
      si_nav: 'Account',
      si_nav_short: 'Account',
      si_lede: 'How you sign in, and your account itself.',
      si_title: 'Ways to sign in',
      si_text: 'Each one opens this same account. With two, you still get in the day one of them doesn’t work.',
      si_added: 'Added on {date}',
      si_relay: 'Hidden address, from Apple',
      si_none_email: 'No address given',
      si_add: 'Add {name}',
      si_remove: 'Remove',
      si_remove_label: 'Remove {name} from the ways to sign in',
      si_last: 'It’s the only way into this account: add another one before removing it.',
      si_remove_ask: 'Remove {name}?',
      si_remove_text: '{name} will no longer open this account. Your computers stay signed in.',
      si_removed: '{name} no longer opens this account.',
      si_org: '{org}’s SSO',
      si_org_in: '{org}’s SSO',
      si_org_removed: '{org}’s SSO no longer opens this account.',
      si_org_text: '{org}’s SSO will no longer open this account, and the computers and phones signed in with it are signed out. If {org} requires its SSO, you’ll need a new invitation from its administrator to come back in.',
      si_done: '{name} now opens this account.',
      si_taken: 'This {name} account already opens another HangarAI account. Nothing changed.',
      si_already: 'This account already has a {name} sign-in. Remove it first to use another one.',
      si_failed: '{name} wasn’t added. Try again in a moment.',
      si_called_off: 'Nothing was added: the sign-in was cancelled.',
      si_expired: 'That took too long, or was opened elsewhere. Start again from here.',
      si_delete: 'Delete my account',
      si_delete_text: 'Deletes your account and what it holds on the server, at once and for good. Your subscription, if you have one, is cancelled first. Your projects stay on your computers.',
      si_delete_ask: 'Delete your account?',
      si_delete_sure: 'Your plan, your credits and your statistics go with it, and every computer is signed out. This cannot be undone.',
      si_delete_go: 'Delete for good',
      si_delete_refused: 'Something has to end first: hand over the organization you own, or cancel the subscription bought at Polar from Manage subscription.',
      si_deleted: 'Your account is deleted.'
    },
    fr: {
      si_with: 'Continuer avec {name}',
      si_nav: 'Compte',
      si_nav_short: 'Compte',
      si_lede: 'Ta façon de te connecter, et ton compte lui-même.',
      si_title: 'Façons de te connecter',
      si_text: 'Chacune ouvre ce même compte. Avec deux, tu entres encore le jour où l’une ne marche pas.',
      si_added: 'Ajouté le {date}',
      si_relay: 'Adresse masquée par Apple',
      si_none_email: 'Pas d’adresse donnée',
      si_add: 'Ajouter {name}',
      si_remove: 'Retirer',
      si_remove_label: 'Retirer {name} des façons de te connecter',
      si_last: 'C’est la seule entrée de ce compte : ajoutes-en une autre avant de la retirer.',
      si_remove_ask: 'Retirer {name} ?',
      si_remove_text: '{name} n’ouvrira plus ce compte. Tes ordinateurs restent connectés.',
      si_removed: '{name} n’ouvre plus ce compte.',
      si_org: 'SSO de {org}',
      si_org_in: 'le SSO de {org}',
      si_org_removed: 'Le SSO de {org} n’ouvre plus ce compte.',
      si_org_text: 'Le SSO de {org} n’ouvrira plus ce compte, et les ordinateurs et téléphones connectés avec sont déconnectés. Si {org} impose son SSO, il te faudra une nouvelle invitation de son administrateur pour y revenir.',
      si_done: '{name} ouvre maintenant ce compte.',
      si_taken: 'Ce compte {name} ouvre déjà un autre compte HangarAI. Rien n’a changé.',
      si_already: 'Ce compte a déjà une connexion {name}. Retire-la d’abord pour en utiliser une autre.',
      si_failed: '{name} n’a pas été ajouté. Réessaie dans un instant.',
      si_called_off: 'Rien n’a été ajouté : la connexion a été annulée.',
      si_expired: 'C’était trop long, ou ouvert ailleurs. Recommence d’ici.',
      si_delete: 'Supprimer mon compte',
      si_delete_text: 'Supprime ton compte et ce qu’il contient sur le serveur, tout de suite et pour de bon. Ton abonnement, si tu en as un, est résilié d’abord. Tes projets restent sur tes ordinateurs.',
      si_delete_ask: 'Supprimer ton compte ?',
      si_delete_sure: 'Ton offre, tes crédits et tes statistiques partent avec lui, et tous tes ordinateurs sont déconnectés. C’est irréversible.',
      si_delete_go: 'Supprimer pour de bon',
      si_delete_refused: 'Il reste une chose à terminer : confie à quelqu’un l’organisation que tu possèdes, ou résilie l’abonnement pris chez Polar depuis Gérer l’abonnement.',
      si_deleted: 'Ton compte est supprimé.'
    }
  };

  // Apple's logo and GitHub's, in the words' colour; Google's, in its own
  // colours, is an image (google.png). Their owners' artwork, as given.
  var APPLE = 'M28.2226562,20.3846154 C29.0546875,20.3846154 30.0976562,19.8048315 30.71875,19.0317864 C31.28125,18.3312142 31.6914062,17.352829 31.6914062,16.3744437 C31.6914062,16.2415766 31.6796875,16.1087095 31.65625,16 C30.7304687,16.0362365 29.6171875,16.640178 28.9492187,17.4494596 C28.421875,18.06548 27.9414062,19.0317864 27.9414062,20.0222505 C27.9414062,20.1671964 27.9648438,20.3121424 27.9765625,20.3604577 C28.0351562,20.3725366 28.1289062,20.3846154 28.2226562,20.3846154 Z M25.2929688,35 C26.4296875,35 26.9335938,34.214876 28.3515625,34.214876 C29.7929688,34.214876 30.109375,34.9758423 31.375,34.9758423 C32.6171875,34.9758423 33.4492188,33.792117 34.234375,32.6325493 C35.1132812,31.3038779 35.4765625,29.9993643 35.5,29.9389701 C35.4179688,29.9148125 33.0390625,28.9122695 33.0390625,26.0979021 C33.0390625,23.6579784 34.9140625,22.5588048 35.0195312,22.474253 C33.7773438,20.6382708 31.890625,20.5899555 31.375,20.5899555 C29.9804688,20.5899555 28.84375,21.4596313 28.1289062,21.4596313 C27.3554688,21.4596313 26.3359375,20.6382708 25.1289062,20.6382708 C22.8320312,20.6382708 20.5,22.5950413 20.5,26.2911634 C20.5,28.5861411 21.3671875,31.013986 22.4335938,32.5842339 C23.3476562,33.9129053 24.1445312,35 25.2929688,35 Z';
  var GITHUB = 'M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z';

  // A building, for an organization: ours to draw, like the page's other marks.
  var BUILDING = 'M3 1.5h6.5a1 1 0 0 1 1 1V6H13a1 1 0 0 1 1 1v7.5H2v-12a1 1 0 0 1 1-1Zm1.6 2.2v1.4h1.5V3.7H4.6Zm2.9 0v1.4H9V3.7H7.5ZM4.6 6.8v1.4h1.5V6.8H4.6Zm2.9 0v1.4H9V6.8H7.5Zm3 .8v5.4h2V7.6h-2ZM4.6 9.9v3.1h1.5V9.9H4.6Zm2.9 0v3.1H9V9.9H7.5Z';

  function known(list) {
    return ORDER.filter(function (p) { return (list || []).indexOf(p) >= 0; });
  }

  function makeClient(baseApi) {
    if (baseApi && baseApi.mock) return baseApi.signIns;
    var A = window.HangarAccount;
    var base = baseApi.server;

    function call(method, path, body, anonymous) {
      var init = { method: method, mode: 'cors', credentials: anonymous ? 'omit' : 'include', cache: 'no-store', headers: {} };
      if (body !== undefined) {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
      return fetch(base + path, init).then(function (res) {
        if (res.status === 204) return null;
        return res.json().then(null, function () { return null; }).then(function (data) {
          if (res.ok && data) return data;
          throw new A.ApiError(res.status, data && data.error, res.headers.get('Retry-After'));
        });
      }, function () {
        throw new A.ApiError(0, 'network');
      });
    }

    var q = encodeURIComponent;
    return {
      ways: function () { return call('GET', '/v1/auth/ways', undefined, true); },
      startUrl: function (provider, state, challenge) {
        return base + '/v1/auth/start?provider=' + q(provider) + '&client=web&state=' + q(state) + '&challenge=' + q(challenge);
      },
      add: function (provider, state, challenge) {
        return call('POST', '/v1/portal/sign-ins', { provider: provider, state: state, challenge: challenge });
      },
      finish: function (ticket, verifier) { return call('POST', '/v1/portal/sign-ins/finish', { ticket: ticket, verifier: verifier }); },
      remove: function (provider) { return call('DELETE', '/v1/portal/sign-ins/' + q(provider)); },
      deleteAccount: function () { return call('DELETE', '/v1/portal/account'); }
    };
  }

  // Where adding a way may send the browser: the provider's own page, over
  // HTTPS, or a server on this computer when the page is on it too.
  function isProviderUrl(url) {
    try {
      var u = new URL(url);
      if (u.username || u.password) return false;
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return true;
      return u.protocol === 'https:' && !u.port && ['accounts.google.com', 'appleid.apple.com', 'github.com'].indexOf(u.hostname) >= 0;
    } catch (e) {
      return false;
    }
  }

  function create(ctx) {
    var h = ctx.h;
    var t = ctx.t;
    var state = ctx.state;
    var client = null;
    // GitHub alone until the server said: every server has it.
    var ways = ['github'];
    var asked = null;
    var busy = {};
    // What became of the last change: { tone, text }.
    var notice = null;

    function api() {
      return client || (client = makeClient(ctx.api()));
    }

    // Asked once a page; settled whatever comes.
    function ready() {
      if (asked) return asked;
      var answer = api().ways().then(function (res) {
        var list = known(res && res.ways);
        if (list.length) ways = list;
      }, function () { /* GitHub alone */ });
      return (asked = Promise.race([answer, new Promise(function (resolve) { setTimeout(resolve, PATIENCE); })]));
    }

    function mark(provider, size) {
      if (provider.indexOf('oidc:') === 0) provider = 'organization';
      if (provider === 'google') return h('img.way__mark', { src: 'google.png', alt: '', width: size, height: size, decoding: 'async' });
      var ns = 'http://www.w3.org/2000/svg';
      var el = document.createElementNS(ns, 'svg');
      el.setAttribute('class', 'way__mark');
      el.setAttribute('width', size);
      el.setAttribute('height', size);
      el.setAttribute('viewBox', provider === 'apple' ? '18 15.25 20 20' : '0 0 16 16');
      el.setAttribute('aria-hidden', 'true');
      var path = document.createElementNS(ns, 'path');
      path.setAttribute('fill', 'currentColor');
      path.setAttribute('d', { apple: APPLE, organization: BUILDING }[provider] || GITHUB);
      el.appendChild(path);
      return el;
    }

    // One button for each way: Google's and Apple's the white their
    // guidelines ask, equals of one another; GitHub's quieter beside them,
    // and the main button alone.
    function buttons() {
      var several = ways.length > 1;
      return h('div.ways', ways.map(function (provider) {
        var led = provider !== 'github' || !several;
        return h('button.btn.btn--lg.btn--block.way.way--' + provider + (led ? '.btn--primary' : ''), {
          type: 'button', id: 'way-' + provider,
          'aria-busy': busy.signin === provider ? 'true' : null,
          onclick: busy.signin ? null : function () { ctx.signIn(provider); }
        }, h('span.way__in', mark(provider, 18), h('span', t('si_with', { name: NAMES[provider] }))));
      }));
    }

    function started(provider) {
      busy.signin = provider;
    }

    function startUrl(provider, p) {
      return api().startUrl(provider, p.state, p.challenge);
    }

    /* the account's page ------------------------------------------- */

    function add(provider) {
      if (busy.change) return;
      busy.change = 'add:' + provider;
      notice = null;
      ctx.render();
      var A = window.HangarAccount;
      A.pkce().then(function (p) {
        ctx.savePending(p, provider);
        return api().add(provider, p.state, p.challenge);
      }).then(function (res) {
        if (!ctx.api().mock && !isProviderUrl(res.url)) throw new A.ApiError(0, 'provider_error');
        // Off to the provider: the button stays busy until the page goes.
        location.assign(res.url);
      }).then(null, function (err) {
        busy.change = null;
        if (ctx.gone(err)) return;
        say('error', err && err.code === 'network' ? t('err_network') : t('si_failed', { name: NAMES[provider] }));
      });
    }

    // Back from the provider: the ticket and this page's verifier, or why not.
    function finish(pending, ticket, error) {
      var name = NAMES[pending.add];
      if (!ticket) {
        busy.change = null;
        var why = { access_denied: 'si_called_off', taken: 'si_taken', already: 'si_already' }[error] || 'si_failed';
        return ctx.load().then(function () { say(error === 'access_denied' ? 'warn' : 'error', t(why, { name: name })); });
      }
      return api().finish(ticket, pending.verifier).then(function () {
        return ctx.load().then(function () { say('ok', t('si_done', { name: name })); });
      }, function (err) {
        // Signed out meanwhile: the sign-in says so.
        if (err.status === 401) return ctx.load({ focus: '#acct-title' });
        var key = { wrong_state: 'si_taken', invalid_code: 'si_expired', network: 'err_network' }[err.code] || 'si_failed';
        return ctx.load().then(function () { say('error', t(key, { name: name })); });
      });
    }

    function expired() {
      return ctx.load().then(function () { say('warn', t('si_expired')); });
    }

    function say(tone, text) {
      notice = { tone: tone, text: text };
      ctx.focus('#ways-notice');
      ctx.render();
    }

    // An organization's own sign-in has its name.
    function nameOf(way) {
      if (way.organization) return t('si_org', { org: way.organization });
      return NAMES[way.provider] || way.provider;
    }

    // The same inside a sentence.
    function namedIn(way) {
      return way.organization ? t('si_org_in', { org: way.organization }) : nameOf(way);
    }

    function remove(way) {
      if (busy.change) return;
      var provider = way.provider;
      var name = nameOf(way);
      ctx.dialog({
        title: t('si_remove_ask', { name: namedIn(way) }),
        text: way.organization ? t('si_org_text', { org: way.organization }) : t('si_remove_text', { name: name }),
        confirm: t('si_remove'), cancel: t('cancel'), danger: true
      }).then(function (yes) {
        if (!yes) return;
        busy.change = 'remove:' + provider;
        notice = null;
        ctx.render();
        api().remove(provider).then(function (res) {
          busy.change = null;
          state.summary.sign_ins = res.sign_ins;
          say('ok', way.organization ? t('si_org_removed', { org: way.organization }) : t('si_removed', { name: name }));
        }, function (err) {
          busy.change = null;
          if (ctx.gone(err)) return;
          say('error', err.code === 'wrong_state' ? t('si_last') : t(ctx.errorKey(err)));
        });
      });
    }

    function deleteAccount() {
      if (busy.erase) return;
      ctx.dialog({
        title: t('si_delete_ask'), text: t('si_delete_sure'),
        confirm: t('si_delete_go'), cancel: t('cancel'), danger: true
      }).then(function (yes) {
        if (!yes) return;
        busy.erase = true;
        ctx.render();
        api().deleteAccount().then(function () {
          busy.erase = false;
          ctx.deleted();
        }, function (err) {
          busy.erase = false;
          if (ctx.gone(err)) return;
          busy.eraseError = err.code === 'wrong_state' ? 'si_delete_refused' : ctx.errorKey(err);
          ctx.focus('#delete-error');
          ctx.render();
        });
      });
    }

    function row(way, only) {
      var name = nameOf(way);
      var relay = /@privaterelay\.appleid\.com$/i.test(way.email || '');
      return h('li.machine',
        h('span.machine__icon', mark(way.provider, 18)),
        h('div.machine__text',
          h('p.machine__name', name),
          h('p.machine__meta', relay ? t('si_relay') : way.email || t('si_none_email')),
          h('p.machine__meta', t('si_added', { date: ctx.date(way.added_at) }))),
        only ? null : h('div.machine__acts', ctx.button(t('si_remove'), {
          small: true, label: t('si_remove_label', { name: namedIn(way) }),
          busy: busy.change === 'remove:' + way.provider,
          onclick: function () { remove(way); }
        })));
    }

    function view(s) {
      var mine = s.sign_ins || [];
      var has = mine.map(function (way) { return way.provider; });
      // An organization can end its own: one of the person's always stays.
      var own = mine.filter(function (way) { return !way.organization; });
      var missing = ways.filter(function (provider) { return has.indexOf(provider) < 0; });
      return h('div.acct-stack',
        h('section.panel.machines', { 'aria-labelledby': 'ways-title' },
          h('div.panel__head', h('h2.panel__title#ways-title', { tabindex: '-1' }, t('si_title'))),
          h('p.panel__fine', t('si_text')),
          notice ? h('div.notice.notice--' + notice.tone + '#ways-notice', { role: notice.tone === 'error' ? 'alert' : 'status', tabindex: '-1' }, h('p', notice.text)) : null,
          h('ul.machines__list.ways__list', mine.map(function (way) { return row(way, way.organization ? mine.length === 1 : own.length === 1); })),
          missing.length ? h('div.ways__add', missing.map(function (provider) {
            return h('button.btn', {
              type: 'button', id: 'add-' + provider,
              'aria-busy': busy.change === 'add:' + provider ? 'true' : null,
              onclick: busy.change ? null : function () { add(provider); }
            }, mark(provider, 16), t('si_add', { name: NAMES[provider] }));
          })) : null),
        h('section.panel', { 'aria-labelledby': 'delete-title' },
          h('div.panel__head', h('h2.panel__title#delete-title', { tabindex: '-1' }, t('si_delete'))),
          h('p.panel__fine', t('si_delete_text')),
          busy.eraseError ? h('div.notice.notice--error#delete-error', { role: 'alert', tabindex: '-1' }, h('p', t(busy.eraseError))) : null,
          h('div.ways__add', ctx.button(t('si_delete'), { id: 'delete-go', busy: busy.erase, cls: 'ways__delete', onclick: deleteAccount }))));
    }

    return {
      ready: ready, buttons: buttons, started: started, startUrl: startUrl,
      finish: finish, expired: expired, view: view,
      stopped: function () { busy.signin = null; }
    };
  }

  window.HangarSignIn = { STR: STR, ORDER: ORDER, create: create, known: known };
})();
