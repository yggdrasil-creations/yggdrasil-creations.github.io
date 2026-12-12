# Yggdrasil Creations

[Visit the portfolio](https://yggdrasil-creations.github.io/) · [Prepare a game](https://yggdrasil-creations.github.io/add-game.html) · [View releases](releases/)

## Publish a game without editing code

1. Open [Add a game](https://yggdrasil-creations.github.io/add-game.html). Enter the title, platform, genre, release date, a short description and the store link. A trailer is optional.
2. Select 1–6 screenshots together. PNG, JPG and WebP work. Check the cover and links in the preview, then choose **Download game file**. The browser puts the images and details into one JSON file.
3. Sign in to GitHub with write access. [Upload the file to releases](https://github.com/yggdrasil-creations/yggdrasil-creations.github.io/upload/main/releases) and choose **Commit changes** on `main`.
4. Wait for [GitHub Pages](https://github.com/yggdrasil-creations/yggdrasil-creations.github.io/actions) to finish. Refresh [Games](https://yggdrasil-creations.github.io/#work) to check the new gallery and links.

Every file committed to this repository is public. Keep drafts on your device until launch.

Use a unique filename for each game. To update an entry, upload a new file with the same name. Remove any extra suffix like ` (1)` from the download. Filenames should start with a letter or number and use only letters, numbers and hyphens before `.json`.

## How it works

GitHub Pages uses Jekyll to build `catalog.json` from the JSON files in `releases/`. Dated games appear newest first. The hero links to the latest available trailer. VoidRunner Adventures is also in the HTML as a fallback for offline previews and browsers without JavaScript. Keep that fallback in sync when editing VoidRunner.

Adding a game needs no version change. For changes to the site itself, update the version in `release.txt`, `index.html` and `add-game.html` together. Use YYYYMMDD-N and increase N for each update that day. Use fresh filenames for replaced artwork. Keep the Play ad declaration, Google verification file and verification meta tag intact.

The intro plays once per tab. **Replay intro** runs it again. The motion control disables the effects for the tab, and the page respects the device's reduced motion setting by default.
