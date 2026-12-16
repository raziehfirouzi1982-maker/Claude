---
name: "project-assets-github"
description: "When the user sends a project's core files (fonts, logo, brand elements) in a chat, also save a copy to their GitHub assets repo and reuse them from there in later chats."
---

# Project assets in GitHub

The user keeps one private GitHub repo for the core assets of all their projects: `raziehfirouzi1982-maker/claude` (shown as "Claude" on GitHub; use lowercase `claude` with add_repo).

## Layout
One top-level folder per project, with subfolders by asset type:
- `rasama/`, `nareen-tib/`, `nosakhe-mehr/`, `maha/`, `revayat-ensan/`, `janfada/`
- inside a project: `fonts/<family>/`, `logo/`, `brand/` (palette, identity, elements)
- Create a new top-level folder when the user starts a new project, using a short English slug.

## At the start of work on a project
1. Attach the repo with add_repo (owner `raziehfirouzi1982-maker`, repo `claude`, access `push`), then do one shallow clone (`git clone --depth 1`) with a generous timeout, and call register_repo_root.
2. Look in the project's folder. If fonts, logo or brand files are there, use them. Do not ask the user to upload them again.

## When the user sends core files in a chat
Core files are fonts, logos, logo animations (if small), brand/identity elements and key reference graphics for the project.
1. Work out which project the chat belongs to (project name or what the user says). If unclear, ask once.
2. Copy the files into that project's folder with clear file names (e.g. `fonts/kahroba/Kahroba-B.ttf`, `logo/<project>-logo.png`). Do not duplicate files already in the repo (compare with cmp).
3. Commit with a short message and push (`git -c push.negotiate=true push origin HEAD`). Update the repo README if a folder is new.
4. Tell the user in one line what was saved and where.

## Limits
- Leave out big files such as raw or final videos (GitHub rejects files over 100 MB and large repos get slow). Say so and suggest Google Drive instead.
- Never commit passwords, tokens or personal documents.
- If the repo is not reachable (not in the repo list), tell the user plainly and continue the task with the files in the chat.