# Your organization

[← Guide](README.md)

## Its sign-in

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

## Its rules

The same page says what its people's HangarAI may do. The rules reach each computer by
themselves and hold until your organization changes them, or the person leaves it or signs
out: a computer that is offline, or a sign-in to do again, does not lift them.

- **Allowed agents.** An agent whose box is not ticked does not start: not in a chat, a pane,
  a worker or a delegation. Its line in the menus is grey and says « Not allowed by your
  organization ». Hangar Harness has a box of its own: unticking another agent does not take
  it away. A choice saved before that box was there keeps it allowed.
- **Permissions.** Where agents have to ask, « Allow everything » is no longer in the list of
  a workspace's permissions.
- **Zero-Cloud.** Nothing goes to HangarAI's hosted services, statistics and error
  reports included.
