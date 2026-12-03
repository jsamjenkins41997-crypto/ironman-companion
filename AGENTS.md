# Ironman Companion engineering instructions

- Start from case-sensitive `Develop` or a feature branch based on it. Submit feature changes in pull requests to `Develop`. Obtain explicit user approval before changing production or merging into `main`.
- Production is GitHub Pages on `main` and Supabase project `uifbypnmarhfpsrfjmha`. Development uses project `lxswwnspqvwrqcjsklke`. Keep their database, auth sessions, local progress, and service worker caches isolated.
- Preserve existing progress, including older backups and profiles. Keep Supabase RLS and user-specific access. Client code may use public publishable keys. Keep secret and service-role keys out of client code, Git, artifacts, and logs.
- Use free infrastructure. Obtain explicit approval for costs. Test locally and on staging before recommending production release. Update the repository's architecture, setup, decisions, and open work.
- Use reliable OSRS sources to verify mechanics. Treat collection log unlocks and equipment actually owned as distinct state.
- This application adapts Ironman progression for TheHardDong toward the Infernal cape, Dizana's quiver, raid upgrades, and all three megarares. Maintain up to three active skill objectives and three active PvM/equipment objectives, replace completed objectives, and reprioritize unexpected drops. Preserve the AFK planner, supply tracking and forecasts, desktop/iPhone compatibility, and cross-device cloud progress.
- Run `node --test` and the two build targets in `SETUP.txt`. Verify staging auth and progress on desktop and iPhone before release.
