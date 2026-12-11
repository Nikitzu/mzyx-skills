# Save Path Conventions

## Default: Display Only

By default, `read` shows converted content inline. No file is created unless the user explicitly requests it.

## When to Save

Save to `~/Downloads/{title}.md` when any of these are true:

- User explicitly asks: "save", "download", "", "", "keep this"
- User says "save" or "" after seeing the output (do not re-fetch, use thread content)

## Naming

- Use the page title, sanitized: lowercase, spaces to hyphens, strip special chars
- If the file already exists, append `-1`, `-2`, etc. Never overwrite without confirmation
- Tell the user the full saved path

## What Not to Save

- Do not save login pages, paywalled content stubs, or empty responses
- Do not save without telling the user the path
- Do not create directories unless the user asks
