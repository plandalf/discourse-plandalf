# Plandalf for Discourse

Add a Buy button, Checkout or Deadline timer to a forum post. Sellers need a Plandalf account. Checkouts are **Free for your first $2k in sales**.

## Install

This remote theme component targets Discourse 2026.11.0 and the following development branch. Test on a private forum first.

1. In **Admin → Appearance → Themes & components → Components**, choose **Install**, then the Git repository option.
2. Enter `https://github.com/plandalf/discourse-plandalf`. You can also install the archive from the latest release on your device.
3. Add Plandalf to each active theme, including the one signed-out readers use. See [Discourse’s installation guide](https://meta.discourse.org/t/installing-a-theme-or-theme-component/63682).
4. Open the component’s settings. Enter `admin.plandalf.dev` (default) or your shop host under `plandalf.dev`. Omit the protocol, port and path. An invalid host disables the component. **Deadline timers need your shop’s own host.**
5. Choose **test** before trying a Checkout. The default is **live**. Save and reload. For a Deadline timer above topic lists, enter its slug in **Banner timer**. Leave it blank to hide the banner.

## Test safely

For a signed-out buyer, add the forum address under **Settings → Advanced → Test domains** in Plandalf and connect a Stripe test account under **Settings → Payments & Tax Integrations → Test mode**. Without both, a regular Checkout can run live even when you select test. Check for the yellow **Test mode** strip before using a test card. The ordinary links in email and disabled themes can lead to live Checkouts. See [Test mode](https://plandalf.com/docs/get-started/test-mode).

## Write a new post

Use the shopping cart button in the Markdown toolbar. Select the element, enter the slug, and choose **Insert**. The preview shows a label. You can also paste one of these blocks in its own paragraph with blank lines around it. Replace the example host and slugs. Use 1 to 128 letters, digits, underscores or hyphens, starting with a letter or digit.

**Buy button** opens a Checkout when clicked. The Markdown link gives email and feed readers a way to buy.

    [wrap=plandalf kind=button id=course frame=modal]
    [Join for $249](https://school.plandalf.dev/o/course)
    [/wrap]

Choose modal, slideout, bottom or fullscreen. Optional button settings include a Checkout size and a Deadline timer slug, for example `timer=sale`. Keep the link in sync with the host and slug. Changing component settings does not rewrite saved links.

**Checkout** displays the payment form inside the post.

    [wrap=plandalf kind=checkout id=course]
    [Open the checkout](https://school.plandalf.dev/o/course)
    [/wrap]

**Deadline timer** shows a countdown. Choose inline, bar or banner. Bar and banner are page-level placements.

    [wrap=plandalf kind=timer id=sale frame=inline]
    This post has a countdown. Open it on the forum to see the time left.
    [/wrap]

## Who can publish

**Publishers** decides whose posts can show an element: staff (admins and moderators), or admins only. In anyone else's post, the block stays a plain link or text. Wiki posts never show an element.

Discourse tells the component who wrote a post, but not who edited it last. If people who aren't staff can edit staff posts on your forum, such as trust level 4 members or category moderators, turn off **Show in edited posts**. A block then goes back to a plain link or text once its post is edited.

Put each block on its own, not inside a quote or list. These rules cover elements only. They don't stop members posting ordinary links. Don't add another copy of the Plandalf script to the forum.

## Visitor requests

The visitor’s browser loads `https://<host>/js/plandalf-sdk.js` asynchronously once when an eligible element or banner first appears. The SDK stays loaded across in-app navigation and can contact Plandalf and payment services. The component stores no API key and sends no server requests to Plandalf. See the [content security policy list](https://plandalf.com/docs/help/troubleshooting#csp).

## Go live or remove

Check the saved topic while signed out. Confirm the product, price and destination. Set **Default mode** to **live**, reload and confirm the test strip is gone. To remove, detach Plandalf from your themes and delete the component. Reload open tabs. The link or text inside each block remains in the post. Edit it out if you want to stop sharing the link.

## Development

Use Node 24 and pnpm 12. Run `pnpm install`, `pnpm test` and `pnpm lint`. To include both parser checks, pass a Discourse checkout containing the v2026.11.0 tag and main at HEAD to `pnpm test /path/to/discourse`. The standalone runner uses QUnit and jsdom. Check the installed component separately in Discourse.

MIT licence. Mountain logo by Plandalf.
