<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- AI report calls use the server-only AI Gateway SDK through authenticated server functions; verified Cloud roles authorize spending independently of the existing local demo roles.
- Report insight inputs contain validated creation-cohort aggregates only, with UTC-inclusive dates and an equal-duration prior cohort; never send ticket prose or user identities to the model.
- Keep the existing local demo workspace unchanged; secure Cloud sign-in is scoped to AI access until the ticket system is explicitly migrated.
