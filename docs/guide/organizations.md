# Your organization's sign-in

[← Guide](README.md)

An Enterprise organization can have its people sign in to HangarAI with its own provider:
Okta, Microsoft Entra ID, Google Workspace, or any other that speaks OpenID Connect. An owner
or an administrator sets it up on the account page, **Organization › Security & Policies**.

1. **Verify a domain.** Under « Verified domains », add your email domain and the DNS record
   the page gives. The sign-in opens only to addresses of a domain you proved is yours.
2. **Register HangarAI at your provider**, as a web application. It asks for a redirect
   address (« redirect URI »): copy the one shown under « Single Sign-On », exactly as it is.
   It looks like `https://account.hangarai.dev/v1/auth/sso/org_…/callback`.
3. **Copy back** the issuer's address, the client ID and the client secret, then « Test
   connection », turn the sign-in on, and save.

The redirect address is your organization's own. It stays the same if you change the
organization's name or its slug: there is nothing to do again at your provider.

If the provider says that the redirect address does not match, the one it has is not the one
of the page: copy it again.
